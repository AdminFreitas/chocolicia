import { createHash, timingSafeEqual } from "node:crypto";
import express, { type Request, type Response } from "express";
import { RECIPE_TAXONOMY, recipeInputSchema, recipeListQuerySchema } from "../shared/recipes";
import { findRecipeByAgentKeys, getPublishedRecipeBySlug, getRecipeBySlug, insertRecipe, listFeaturedRecipes, listRecipes, toSlug, updatePublishedRecipeCover } from "./recipeDb";
import { runDailyRecipeGeneration } from "./recipeAgent";
import { hasMatchingRecipeRequestHash, hasRecipeIdempotencyKey } from "./recipeIdempotency";
import { persistRecipeCoverBase64 } from "./recipeImageStorage";

const PUBLIC_CACHE = "public, s-maxage=60, stale-while-revalidate=300";

function cachePublic(res: Response) {
  res.setHeader("Cache-Control", PUBLIC_CACHE);
}

function timingSafeTokenEquals(received: string, expected: string) {
  const left = createHash("sha256").update(received).digest();
  const right = createHash("sha256").update(expected).digest();
  return timingSafeEqual(left, right) && received.length > 0;
}

function readBearer(req: Request) {
  const value = req.header("authorization") ?? "";
  return value.startsWith("Bearer ") ? value.slice(7).trim() : "";
}

function sanitizeString(value: string): string {
  return value.replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<[^>]*>/g, " ").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ").trim();
}

function sanitizeDeep<T>(value: T): T {
  if (typeof value === "string") return sanitizeString(value) as T;
  if (Array.isArray(value)) return value.map((item) => sanitizeDeep(item)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, sanitizeDeep(item)])) as T;
  }
  return value;
}

function normalizeRecipeAgentFields(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const input = { ...(value as Record<string, unknown>) };
  const aliases: Array<[string, string]> = [
    ["agent_idempotency_key", "agentIdempotencyKey"],
    ["agent_topic_slug", "agentTopicSlug"],
    ["agent_request_hash", "agentRequestHash"],
    ["generation_meta", "generationMeta"],
    ["published_at", "publishedAt"],
    ["cover_image_url", "coverImageUrl"],
    ["cover_image_data_base64", "coverImageDataBase64"],
    ["cover_image_alt", "coverImageAlt"],
    ["image_prompt", "imagePrompt"],
    ["cover_image_variants", "coverImageVariants"],
    ["prep_time_min", "prepTimeMin"],
    ["cook_time_min", "cookTimeMin"],
    ["storage_notes", "storageNotes"],
    ["ai_model", "aiModel"],
  ];
  for (const [snake, camel] of aliases) {
    if (input[camel] === undefined && input[snake] !== undefined) input[camel] = input[snake];
    delete input[snake];
  }
  return input;
}

function stableStringify(value: unknown): string {
  if (value instanceof Date) return JSON.stringify(value.toISOString());
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export function buildRecipeRequestHash(input: Record<string, unknown>): string {
  const stableInput = {
    ...input,
    publishedAt: undefined,
    createdAt: undefined,
    updatedAt: undefined,
    agentRequestHash: undefined,
  };
  return createHash("sha256").update(stableStringify(stableInput)).digest("hex");
}

export function hasValidRecipeCoverMetadata(
  coverImageUrl: unknown,
  generationMeta: unknown,
  imageDataBase64?: unknown,
): boolean {
  if (typeof coverImageUrl !== "string" || !coverImageUrl.trim()) return false;
  if (!generationMeta || typeof generationMeta !== "object" || Array.isArray(generationMeta)) return false;
  const rawCover = (generationMeta as Record<string, unknown>).cover;
  if (!rawCover || typeof rawCover !== "object" || Array.isArray(rawCover)) return false;
  const cover = rawCover as Record<string, unknown>;
  const provider = typeof cover.provider === "string" ? cover.provider.toLowerCase() : "";
  if (!["pixabay", "pexels", "openverse", "wikimedia"].includes(provider)) return false;

  const sourceImageUrl = cover.sourceImageUrl ?? cover.originalSourceImageUrl;
  if (sourceImageUrl !== coverImageUrl) return false;
  const validHttpsUrl = (value: unknown, domains?: string[]): boolean => {
    if (typeof value !== "string" || !value.trim()) return false;
    try {
      const url = new URL(value);
      const host = url.hostname.toLowerCase();
      if (url.protocol !== "https:" || url.username || url.password
          || host === "localhost" || host === "127.0.0.1" || host === "::1") return false;
      if (!domains) return !/^\d+(?:\.\d+){3}$/.test(host) && !host.includes(":");
      return domains.some((domain) => host === domain || host.endsWith("." + domain));
    } catch {
      return false;
    }
  };

  const imageDomains = provider === "pixabay" ? ["pixabay.com", "cdn.pixabay.com"]
    : provider === "pexels" ? ["images.pexels.com"]
      : provider === "wikimedia" ? ["upload.wikimedia.org"] : undefined;
  const sourceDomains = provider === "pixabay" ? ["pixabay.com"]
    : provider === "pexels" ? ["pexels.com"]
      : provider === "wikimedia" ? ["commons.wikimedia.org"] : undefined;
  const licenseDomains = provider === "openverse" || provider === "wikimedia"
    ? ["creativecommons.org"] : sourceDomains;
  if (!validHttpsUrl(sourceImageUrl, imageDomains)
      || !validHttpsUrl(cover.sourcePageUrl, sourceDomains)
      || !validHttpsUrl(cover.licenseUrl, licenseDomains)) return false;

  for (const field of ["author", "license", "attributionText"]) {
    if (typeof cover[field] !== "string" || !(cover[field] as string).trim()) return false;
  }
  const license = String(cover.license).toLowerCase().replace(/\s+/g, " ").trim();
  if (provider === "openverse" && !/^(cc0|pdm|cc by(?: [0-9.]+)?)$/.test(license)) return false;

  const rawFile = cover.verifiedFile;
  if (!rawFile || typeof rawFile !== "object" || Array.isArray(rawFile)) return false;
  const file = rawFile as Record<string, unknown>;
  if (typeof file.width !== "number" || !Number.isInteger(file.width) || file.width < 1280
      || typeof file.height !== "number" || !Number.isInteger(file.height) || file.height <= 0
      || file.width < file.height || file.mime !== "image/webp"
      || typeof file.sha256 !== "string" || !/^[a-f0-9]{64}$/i.test(file.sha256)) return false;

  const rawVision = cover.visualValidation;
  if (!rawVision || typeof rawVision !== "object" || Array.isArray(rawVision)) return false;
  const vision = rawVision as Record<string, unknown>;
  const visualValid = vision.match === true
    && typeof vision.confidence === "number" && Number.isFinite(vision.confidence) && vision.confidence >= 0.8
    && vision.composition_ok === true
    && vision.contains_people === false
    && vision.contains_text_or_logo === false;
  if (!visualValid) return false;

  if (imageDataBase64 !== undefined) {
    if (typeof imageDataBase64 !== "string" || imageDataBase64.length < 100 || imageDataBase64.length > 3_600_000) return false;
    const bytes = Buffer.from(imageDataBase64, "base64");
    const canonical = bytes.toString("base64").replace(/=+$/, "");
    if (!bytes.length || canonical !== imageDataBase64.replace(/=+$/, "")) return false;
    if (createHash("sha256").update(bytes).digest("hex") !== file.sha256) return false;
  }
  return true;
}

function slugify(title: string) {
  return toSlug(title);
}

function publicRecipe<T>(row: T): T {
  return row;
}

export function createRecipesRouter() {
  const router = express.Router();

  router.get("/featured", async (_req, res) => {
    try {
      const rows = await listFeaturedRecipes();
      cachePublic(res);
      res.json(rows.map(publicRecipe));
    } catch (error) {
      console.error("[Recipes] featured:", error);
      res.status(503).json({ error: "As receitas estão temporariamente indisponíveis." });
    }
  });

  router.get("/", async (req, res) => {
    const parsed = recipeListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: "Parâmetros de pesquisa inválidos." });
      return;
    }
    try {
      const { items, nextCursor } = await listRecipes(parsed.data);
      cachePublic(res);
      res.json({ items: items.map(publicRecipe), nextCursor });
    } catch (error) {
      if (error instanceof Error && error.message === "Cursor inválido") {
        res.status(400).json({ error: error.message });
        return;
      }
      console.error("[Recipes] list:", error);
      res.status(503).json({ error: "Não foi possível carregar as receitas." });
    }
  });

  const dailyHandler = async (req: Request, res: Response) => {
    const expected = process.env.CRON_SECRET;
    if (!expected) {
      res.status(503).json({ error: "O cron diário não está configurado." });
      return;
    }
    if (!timingSafeTokenEquals(readBearer(req), expected)) {
      res.status(401).json({ error: "Não autorizado." });
      return;
    }
    try {
      const result = await runDailyRecipeGeneration();
      res.status(result.status === "failed" ? 500 : 201).json(result);
    } catch (error) {
      console.error("[Recipes] daily generation:", error);
      res.status(500).json({ error: "A geração diária falhou." });
    }
  };

  router.get("/generate-daily", dailyHandler);
  router.post("/generate-daily", dailyHandler);

  router.post("/repair-cover", async (req, res) => {
    const expected = process.env.RECIPES_AGENT_TOKEN;
    if (!expected) {
      res.status(503).json({ error: "A publicação por agente não está configurada." });
      return;
    }
    if (!timingSafeTokenEquals(readBearer(req), expected)) {
      res.status(401).json({ error: "Não autorizado." });
      return;
    }

    const body = req.body as { slug?: unknown; sourceImageUrl?: unknown; coverImageDataBase64?: unknown } | undefined;
    const slug = typeof body?.slug === "string" ? body.slug : "";
    const sourceImageUrl = typeof body?.sourceImageUrl === "string" ? body.sourceImageUrl : "";
    const coverImageDataBase64 = typeof body?.coverImageDataBase64 === "string" ? body.coverImageDataBase64 : "";
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !sourceImageUrl || coverImageDataBase64.length < 100 || coverImageDataBase64.length > 3_600_000) {
      res.status(400).json({ error: "Dados de restauração da capa inválidos." });
      return;
    }
    const requestBytes = Buffer.byteLength(JSON.stringify(body ?? {}), "utf8");
    const contentLength = Number(req.header("content-length") ?? 0);
    if (Math.max(requestBytes, contentLength) > 4_000_000) {
      res.status(413).json({ error: "O arquivo da capa excede o limite permitido." });
      return;
    }

    try {
      const existing = await getRecipeBySlug(slug);
      if (!existing || existing.status !== "published") {
        res.status(404).json({ error: "Receita publicada não encontrada." });
        return;
      }
      if (/\.public\.blob\.vercel-storage\.com$/i.test(new URL(existing.coverImageUrl).hostname)) {
        res.status(200).json({ id: existing.id, slug, coverImageUrl: existing.coverImageUrl, restored: false });
        return;
      }
      const meta = (existing.generationMeta ?? {}) as Record<string, unknown>;
      const rawCover = meta.cover;
      if (!rawCover || typeof rawCover !== "object" || Array.isArray(rawCover)) {
        res.status(422).json({ error: "A receita não possui proveniência de imagem para restauração." });
        return;
      }
      const cover = rawCover as Record<string, unknown>;
      const provider = typeof cover.provider === "string" ? cover.provider.toLowerCase() : "";
      const domains = provider === "pixabay"
        ? ["pixabay.com", "cdn.pixabay.com"]
        : provider === "pexels"
          ? ["images.pexels.com"]
          : [];
      const sourceDomains = provider === "pixabay" ? ["pixabay.com"] : provider === "pexels" ? ["pexels.com"] : [];
      let sourceUrl: URL;
      let sourcePage: URL;
      try {
        sourceUrl = new URL(sourceImageUrl);
        sourcePage = new URL(String(cover.sourcePageUrl ?? ""));
      } catch {
        res.status(422).json({ error: "Origem da imagem inválida." });
        return;
      }
      const allowedHost = (host: string, list: string[]) => list.some((domain) => host === domain || host.endsWith("." + domain));
      if (!domains.length || sourceUrl.protocol !== "https:" || !allowedHost(sourceUrl.hostname.toLowerCase(), domains)
          || sourcePage.protocol !== "https:" || !allowedHost(sourcePage.hostname.toLowerCase(), sourceDomains)) {
        res.status(422).json({ error: "A imagem não corresponde ao provedor registrado na receita." });
        return;
      }
      for (const field of ["author", "license", "attributionText"]) {
        if (typeof cover[field] !== "string" || !(cover[field] as string).trim()) {
          res.status(422).json({ error: "A proveniência da imagem não está completa." });
          return;
        }
      }

      const stored = await persistRecipeCoverBase64(coverImageDataBase64, slug);
      const nextCover = {
        ...cover,
        originalSourceImageUrl: cover.originalSourceImageUrl ?? cover.sourceImageUrl,
        sourceImageUrl,
        storage: { provider: "vercel_blob", ...stored },
      };
      const nextMeta = { ...meta, cover: nextCover };
      const updated = await updatePublishedRecipeCover(slug, stored.url, nextMeta);
      if (!updated) {
        res.status(404).json({ error: "Receita publicada não encontrada para atualização." });
        return;
      }
      res.status(200).json({ id: updated.id, slug, coverImageUrl: stored.url, restored: true });
    } catch (error) {
      console.error("[Recipes] restore cover:", error);
      res.status(503).json({ error: "Não foi possível restaurar a capa da receita." });
    }
  });

  router.post("/replace-cover", async (req, res) => {
    const expected = process.env.RECIPES_AGENT_TOKEN;
    if (!expected) {
      res.status(503).json({ error: "A publicação por agente não está configurada." });
      return;
    }
    if (!timingSafeTokenEquals(readBearer(req), expected)) {
      res.status(401).json({ error: "Não autorizado." });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const slug = typeof body?.slug === "string" ? body.slug : "";
    const sourceImageUrl = typeof body?.sourceImageUrl === "string" ? body.sourceImageUrl : "";
    const coverImageAlt = typeof body?.coverImageAlt === "string" ? body.coverImageAlt.trim() : "";
    const coverImageDataBase64 = typeof body?.coverImageDataBase64 === "string" ? body.coverImageDataBase64 : "";
    const rawCover = body?.cover;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !sourceImageUrl
        || coverImageAlt.length < 8 || coverImageAlt.length > 240
        || coverImageDataBase64.length < 100 || coverImageDataBase64.length > 3_600_000
        || !rawCover || typeof rawCover !== "object" || Array.isArray(rawCover)) {
      res.status(400).json({ error: "Dados de substituição da capa inválidos." });
      return;
    }
    const requestBytes = Buffer.byteLength(JSON.stringify(body ?? {}), "utf8");
    const contentLength = Number(req.header("content-length") ?? 0);
    if (Math.max(requestBytes, contentLength) > 4_000_000) {
      res.status(413).json({ error: "O arquivo da capa excede o limite permitido." });
      return;
    }

    try {
      const existing = await getRecipeBySlug(slug);
      if (!existing || existing.status !== "published") {
        res.status(404).json({ error: "Receita publicada não encontrada." });
        return;
      }
      const cover = rawCover as Record<string, unknown>;
      const provider = typeof cover.provider === "string" ? cover.provider.toLowerCase() : "";
      const imageDomains = provider === "pixabay" ? ["pixabay.com", "cdn.pixabay.com"]
        : provider === "pexels" ? ["images.pexels.com"]
          : provider === "wikimedia" ? ["upload.wikimedia.org"] : [];
      const sourceDomains = provider === "pixabay" ? ["pixabay.com"]
        : provider === "pexels" ? ["pexels.com"]
          : provider === "wikimedia" ? ["commons.wikimedia.org"] : [];
      const licenseDomains = provider === "wikimedia" ? ["creativecommons.org"] : sourceDomains;
      const source = new URL(sourceImageUrl);
      const page = new URL(String(cover.sourcePageUrl ?? ""));
      const license = new URL(String(cover.licenseUrl ?? ""));
      const allowed = (host: string, domains: string[]) => domains.some((domain) => host === domain || host.endsWith("." + domain));
      if (!imageDomains.length || source.protocol !== "https:" || !allowed(source.hostname.toLowerCase(), imageDomains)
          || page.protocol !== "https:" || !allowed(page.hostname.toLowerCase(), sourceDomains)
          || license.protocol !== "https:" || !allowed(license.hostname.toLowerCase(), licenseDomains)) {
        res.status(422).json({ error: "A nova capa precisa ter origem HTTPS válida no provedor declarado." });
        return;
      }
      for (const field of ["author", "license", "attributionText"]) {
        if (typeof cover[field] !== "string" || !(cover[field] as string).trim()) {
          res.status(422).json({ error: "A proveniência da nova capa está incompleta." });
          return;
        }
      }
      const verified = cover.verifiedFile;
      if (!verified || typeof verified !== "object" || Array.isArray(verified)) {
        res.status(422).json({ error: "A nova capa não possui comprovante de arquivo verificado." });
        return;
      }
      const receipt = verified as Record<string, unknown>;
      if (typeof receipt.width !== "number" || receipt.width < 1280
          || typeof receipt.height !== "number" || receipt.height <= 0 || receipt.width < receipt.height
          || typeof receipt.sha256 !== "string" || !/^[a-f0-9]{64}$/i.test(receipt.sha256)) {
        res.status(422).json({ error: "As dimensões ou o hash da nova capa são inválidos." });
        return;
      }

      const stored = await persistRecipeCoverBase64(coverImageDataBase64, slug);
      const previousMeta = (existing.generationMeta ?? {}) as Record<string, unknown>;
      const previousCover = previousMeta.cover && typeof previousMeta.cover === "object"
        ? previousMeta.cover as Record<string, unknown> : {};
      const replacedCovers = Array.isArray(previousMeta.replacedCovers) ? previousMeta.replacedCovers : [];
      const nextCover = {
        ...cover,
        sourceImageUrl,
        verifiedFile: {
          width: stored.width,
          height: stored.height,
          mime: stored.contentType,
          sha256: stored.sha256,
        },
        storage: { provider: "vercel_blob", ...stored },
      };
      const nextMeta = {
        ...previousMeta,
        replacedCovers: [...replacedCovers, { ...previousCover, replacedAt: new Date().toISOString() }].slice(-5),
        cover: nextCover,
      };
      const updated = await updatePublishedRecipeCover(slug, stored.url, nextMeta, coverImageAlt);
      if (!updated) {
        res.status(404).json({ error: "Receita publicada não encontrada para atualização." });
        return;
      }
      res.status(200).json({ id: updated.id, slug, coverImageUrl: stored.url, replaced: true });
    } catch (error) {
      console.error("[Recipes] replace cover:", error);
      res.status(503).json({ error: "Não foi possível substituir a capa da receita." });
    }
  });

  router.post("/", async (req, res) => {
    const expected = process.env.RECIPES_AGENT_TOKEN;
    if (!expected) {
      res.status(503).json({ error: "A publicação por agente não está configurada." });
      return;
    }
    if (!timingSafeTokenEquals(readBearer(req), expected)) {
      res.status(401).json({ error: "Não autorizado." });
      return;
    }
    const contentLength = Number(req.header("content-length") ?? 0);
    const parsedLength = Buffer.byteLength(JSON.stringify(req.body ?? {}), "utf8");
    if (Math.max(contentLength, parsedLength) > 4_000_000) {
      res.status(413).json({ error: "O conteúdo excede o limite permitido." });
      return;
    }
    const parsed = recipeInputSchema.safeParse(normalizeRecipeAgentFields(req.body));
    if (!parsed.success) {
      res.status(400).json({ error: "Receita inválida.", details: parsed.error.flatten() });
      return;
    }
    const clean = sanitizeDeep(parsed.data);
    // O endpoint autenticado do agente publica conteúdo validado diretamente em Production.
    clean.status = "published";
    clean.publishedAt = clean.publishedAt ?? new Date();
    if (clean.subcategorySlug) {
      const subcategories = RECIPE_TAXONOMY[clean.category] ?? [];
      const subcategory = subcategories.find((item) => item.slug === clean.subcategorySlug);
      if (!subcategory) {
        res.status(422).json({ error: "A subcategoria não pertence à categoria informada.", code: "invalid_subcategory" });
        return;
      }
      clean.subcategory = subcategory.name;
    }
    const imageUrl = new URL(clean.coverImageUrl);
    if (imageUrl.protocol !== "https:" && imageUrl.protocol !== "http:") {
      res.status(400).json({ error: "A imagem precisa de um URL HTTP ou HTTPS." });
      return;
    }
    if (!hasRecipeIdempotencyKey(clean.agentIdempotencyKey)) {
      res.status(400).json({ error: "Informe agentIdempotencyKey para cada solicitação.", code: "idempotency_key_required" });
      return;
    }
    const requestHash = buildRecipeRequestHash(clean as Record<string, unknown>);
    clean.agentRequestHash = requestHash;
    const slug = clean.slug ?? slugify(clean.title);
    if (!slug) {
      res.status(400).json({ error: "Não foi possível gerar o slug da receita." });
      return;
    }
    try {
      const existing = await findRecipeByAgentKeys(clean);
      if (existing) {
        if (!hasMatchingRecipeRequestHash(existing.agentRequestHash, requestHash)) {
          res.status(409).json({ error: "A chave de idempotência já foi usada com outro conteúdo ou não possui hash verificável.", code: "idempotency_payload_conflict" });
          return;
        }
        res.setHeader("Idempotent-Replay", "true");
        res.status(200).json(existing);
        return;
      }
      const incomingImageData = clean.coverImageDataBase64;
      if (!incomingImageData) {
        res.status(422).json({
          error: "A publicação automática exige o arquivo da capa para armazenamento permanente.",
          code: "persistent_cover_required",
        });
        return;
      }
      if (!hasValidRecipeCoverMetadata(clean.coverImageUrl, clean.generationMeta, incomingImageData)) {
        res.status(422).json({
          error: "A capa precisa ter proveniência, arquivo WebP verificado e validação visual efetiva aprovada.",
          code: "editorial_cover_validation_required",
        });
        return;
      }
      if (incomingImageData) {
        const stored = await persistRecipeCoverBase64(incomingImageData, slug);
        const generationMeta = { ...(clean.generationMeta ?? {}) };
        const rawCover = generationMeta.cover;
        const previousCover = rawCover && typeof rawCover === "object" && !Array.isArray(rawCover)
          ? rawCover as Record<string, unknown>
          : {};
        generationMeta.cover = {
          ...previousCover,
          originalSourceImageUrl: previousCover.originalSourceImageUrl ?? clean.coverImageUrl,
          sourceImageUrl: previousCover.sourceImageUrl ?? clean.coverImageUrl,
          verifiedFile: {
            width: stored.width,
            height: stored.height,
            mime: stored.contentType,
            sha256: stored.sha256,
          },
          storage: { provider: "vercel_blob", ...stored },
        };
        clean.generationMeta = generationMeta;
        clean.coverImageUrl = stored.url;
        clean.coverImageVariants = {};
        delete clean.coverImageDataBase64;
      }
      const recipe = await insertRecipe({ ...clean, slug });
      res.status(201).json(recipe);
    } catch (error) {
      const dbError = error as { code?: string };
      if (dbError.code === "23505") {
        try {
          const existing = await findRecipeByAgentKeys(clean);
          if (existing && hasMatchingRecipeRequestHash(existing.agentRequestHash, requestHash)) {
            res.setHeader("Idempotent-Replay", "true");
            res.status(200).json(existing);
            return;
          }
        } catch (lookupError) {
          console.error("[Recipes] idempotency lookup:", lookupError);
        }
        res.status(409).json({ error: "Já existe uma receita com este slug ou chave de idempotência.", code: "unique_conflict" });
        return;
      }
      console.error("[Recipes] create:", error);
      res.status(503).json({ error: "Não foi possível guardar a receita." });
    }
  });

  router.get("/:slug", async (req, res) => {
    const slug = String(req.params.slug);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      res.status(404).json({ error: "Receita não encontrada." });
      return;
    }
    try {
      const recipe = await getPublishedRecipeBySlug(slug);
      if (!recipe) {
        res.status(404).json({ error: "Receita não encontrada." });
        return;
      }
      cachePublic(res);
      res.json(recipe);
    } catch (error) {
      console.error("[Recipes] detail:", error);
      res.status(503).json({ error: "Não foi possível carregar esta receita." });
    }
  });

  return router;
}
