import { createHash, timingSafeEqual } from "node:crypto";
import express, { type Request } from "express";
import { tipInputSchema } from "../shared/tips";
import { persistTipCoverBase64 } from "./recipeImageStorage";
import { createTipIdempotently, getPublishedTipBySlug, listPublishedTips, listTipHistoryForAgent, TipPersistenceError, updatePublishedTipCover } from "./tipsDb";
import { toSlug } from "./recipeDb";

function tokenMatches(received: string, expected: string) {
  const a = createHash("sha256").update(received).digest();
  const b = createHash("sha256").update(expected).digest();
  return received.length > 0 && timingSafeEqual(a, b);
}

function bearer(req: Request) {
  const header = req.header("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
}

function sanitizeString(value: string, preserveLineBreaks = false) {
  const clean = value
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");

  if (!preserveLineBreaks) return clean.replace(/\s+/g, " ").trim();

  // O corpo da dica é Markdown: normaliza os espaços, mas preserva os blocos.
  return clean
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[\t ]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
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

export function buildTipRequestHash(input: Record<string, unknown>): string {
  const stableInput = {
    ...input,
    publishedAt: undefined,
    createdAt: undefined,
    updatedAt: undefined,
    agentRequestHash: undefined,
  };
  return createHash("sha256").update(stableStringify(stableInput)).digest("hex");
}

function sanitizeDeep<T>(value: T, fieldName?: string): T {
  if (typeof value === "string") return sanitizeString(value, fieldName === "content") as T;
  if (Array.isArray(value)) return value.map((item) => sanitizeDeep(item, fieldName)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, sanitizeDeep(item, key)]),
    ) as T;
  }
  return value;
}

export function hasValidAgentHistoryToken(received: string, expected: string) {
  return Boolean(expected) && tokenMatches(received, expected);
}

export function resolveTipsAgentToken(tipsToken?: string, recipesToken?: string): string {
  return tipsToken?.trim() || recipesToken?.trim() || "";
}

export function hasAutomatedPublicationValidation(generationMeta: unknown): boolean {
  if (!generationMeta || typeof generationMeta !== "object" || Array.isArray(generationMeta)) return false;
  const editorial = (generationMeta as Record<string, unknown>).editorial;
  if (!editorial || typeof editorial !== "object" || Array.isArray(editorial)) return false;
  const data = editorial as Record<string, unknown>;
  return data.automated_validation === "passed"
    && data.publication_mode === "automatic";
}

function hasHttpsHost(value: unknown, allowedDomains?: string[]): boolean {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password
        || host === "localhost" || host === "127.0.0.1" || host === "::1") return false;
    if (!allowedDomains) return !/^\d+(?:\.\d+){3}$/.test(host) && !host.includes(":");
    return allowedDomains.some((domain) => host === domain || host.endsWith("." + domain));
  } catch {
    return false;
  }
}

function coverMetadata(generationMeta: unknown): Record<string, unknown> | null {
  if (!generationMeta || typeof generationMeta !== "object" || Array.isArray(generationMeta)) return null;
  const cover = (generationMeta as Record<string, unknown>).cover;
  return cover && typeof cover === "object" && !Array.isArray(cover)
    ? cover as Record<string, unknown>
    : null;
}

export function hasValidEditorialCover(
  coverImageUrl: unknown,
  coverImageAlt: unknown,
  generationMeta: unknown,
  imageDataBase64?: unknown,
): boolean {
  if (typeof coverImageAlt !== "string" || coverImageAlt.trim().length < 8 || coverImageAlt.trim().length > 240) return false;
  const data = coverMetadata(generationMeta);
  if (!data) return false;
  const provider = typeof data.provider === "string" ? data.provider.toLowerCase() : "";
  const sourceImageUrl = data.sourceImageUrl ?? data.originalSourceImageUrl ?? coverImageUrl;
  if (typeof coverImageUrl !== "string" || coverImageUrl !== sourceImageUrl) return false;

  const imageDomains = provider === "pexels"
    ? ["images.pexels.com"]
    : provider === "pixabay"
      ? ["pixabay.com", "cdn.pixabay.com"]
      : provider === "wikimedia"
        ? ["upload.wikimedia.org"]
        : provider === "openverse"
          ? undefined
          : [];
  const sourceDomains = provider === "pexels"
    ? ["pexels.com"]
    : provider === "pixabay"
      ? ["pixabay.com"]
      : provider === "wikimedia"
        ? ["commons.wikimedia.org"]
        : provider === "openverse"
          ? undefined
          : [];
  const licenseDomains = provider === "wikimedia" || provider === "openverse"
    ? ["creativecommons.org"]
    : sourceDomains;

  if (imageDomains === undefined) {
    if (!hasHttpsHost(sourceImageUrl) || !hasHttpsHost(data.sourcePageUrl) || !hasHttpsHost(data.licenseUrl, licenseDomains)) return false;
  } else {
    if (!imageDomains.length || !hasHttpsHost(sourceImageUrl, imageDomains)
        || !hasHttpsHost(data.sourcePageUrl, sourceDomains)
        || !hasHttpsHost(data.licenseUrl, licenseDomains)) return false;
  }

  for (const field of ["author", "license", "attributionText"]) {
    if (typeof data[field] !== "string" || !(data[field] as string).trim()) return false;
  }
  const license = String(data.license).toLowerCase().replace(/\s+/g, " ").trim();
  if (provider === "openverse" && !/^(cc0|pdm|cc by(?: [0-9.]+)?)$/.test(license)) return false;

  const file = data.verifiedFile;
  if (!file || typeof file !== "object" || Array.isArray(file)) return false;
  const verified = file as Record<string, unknown>;
  const fileValid = typeof verified.width === "number"
    && Number.isInteger(verified.width)
    && verified.width >= 1280
    && typeof verified.height === "number"
    && Number.isInteger(verified.height)
    && verified.height > 0
    && verified.width >= verified.height
    && verified.mime === "image/webp"
    && typeof verified.sha256 === "string"
    && /^[a-f0-9]{64}$/i.test(verified.sha256);
  if (!fileValid) return false;

  const visual = data.visualValidation;
  if (!visual || typeof visual !== "object" || Array.isArray(visual)) return false;
  const validation = visual as Record<string, unknown>;
  if (validation.match !== true
      || typeof validation.confidence !== "number"
      || !Number.isFinite(validation.confidence)
      || validation.confidence < 0.8
      || validation.composition_ok !== true
      || validation.contains_people !== false
      || validation.contains_text_or_logo !== false) return false;

  if (imageDataBase64 !== undefined) {
    if (typeof imageDataBase64 !== "string" || imageDataBase64.length < 100 || imageDataBase64.length > 3_600_000) return false;
    const bytes = Buffer.from(imageDataBase64, "base64");
    const canonical = bytes.toString("base64").replace(/=+$/, "");
    if (!bytes.length || canonical !== imageDataBase64.replace(/=+$/, "")) return false;
    if (createHash("sha256").update(bytes).digest("hex") !== verified.sha256) return false;
  }
  return true;
}

export function hasPersistentEditorialCover(
  coverImageUrl: unknown,
  coverImageAlt: unknown,
  generationMeta: unknown,
): boolean {
  const cover = coverMetadata(generationMeta);
  if (!cover || !hasValidEditorialCover(
    cover.sourceImageUrl ?? cover.originalSourceImageUrl,
    coverImageAlt,
    generationMeta,
  )) return false;
  if (!hasHttpsHost(coverImageUrl, ["public.blob.vercel-storage.com"])) return false;
  const storage = cover.storage;
  if (!storage || typeof storage !== "object" || Array.isArray(storage)) return false;
  const blob = storage as Record<string, unknown>;
  return blob.provider === "vercel_blob"
    && blob.url === coverImageUrl
    && blob.contentType === "image/webp"
    && typeof blob.sha256 === "string"
    && /^[a-f0-9]{64}$/i.test(blob.sha256)
    && typeof blob.width === "number" && blob.width >= 1280
    && typeof blob.height === "number" && blob.height > 0
    && blob.width >= blob.height;
}

export function createTipsRouter() {
  const router = express.Router();

  router.get("/", async (req, res) => {
    const parsedLimit = Number(req.query.limit ?? 20);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
      res.status(400).json({ error: "O parâmetro limit deve ser um inteiro entre 1 e 50.", code: "invalid_limit" });
      return;
    }
    try {
      const rows = await listPublishedTips(parsedLimit);
      res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
      res.json({ items: rows });
    } catch (error) {
      console.error("[Tips] list:", error);
      res.status(503).json({ error: "Não foi possível carregar as dicas.", code: "tips_unavailable" });
    }
  });

  // Endpoint privado para o agente montar histórico editorial e deduplicar imagens.
  // Nunca expõe generationMeta, hashes ou ângulos editoriais na rota pública.
  router.get("/agent/history", async (req, res) => {
    const expected = resolveTipsAgentToken(process.env.TIPS_AGENT_TOKEN, process.env.RECIPES_AGENT_TOKEN);
    if (!hasValidAgentHistoryToken(bearer(req), expected)) {
      res.status(expected ? 401 : 503).json({
        error: expected ? "Não autorizado." : "A integração de dicas não está configurada.",
        code: expected ? "unauthorized" : "tips_api_unconfigured",
      });
      return;
    }

    const parsedLimit = Number(req.query.limit ?? 30);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
      res.status(400).json({ error: "O parâmetro limit deve ser um inteiro entre 1 e 50.", code: "invalid_limit" });
      return;
    }
    try {
      const items = await listTipHistoryForAgent(parsedLimit);
      res.setHeader("Cache-Control", "no-store");
      res.json({ items });
    } catch (error) {
      console.error("[Tips] agent history:", error);
      res.status(503).json({ error: "Não foi possível carregar o histórico editorial.", code: "tips_history_unavailable" });
    }
  });

  router.get("/:slug", async (req, res) => {
    const slug = String(req.params.slug);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      res.status(404).json({ error: "Dica não encontrada.", code: "tip_not_found" });
      return;
    }
    try {
      const tip = await getPublishedTipBySlug(slug);
      if (!tip) {
        res.status(404).json({ error: "Dica não encontrada.", code: "tip_not_found" });
        return;
      }
      res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
      res.json(tip);
    } catch (error) {
      console.error("[Tips] detail:", error);
      res.status(503).json({ error: "Não foi possível carregar esta dica.", code: "tips_unavailable" });
    }
  });

  router.post("/replace-cover", async (req, res) => {
    const expected = resolveTipsAgentToken(process.env.TIPS_AGENT_TOKEN, process.env.RECIPES_AGENT_TOKEN);
    if (!expected) {
      res.status(503).json({ error: "A API de dicas não está configurada.", code: "tips_api_unconfigured" });
      return;
    }
    if (!tokenMatches(bearer(req), expected)) {
      res.status(401).json({ error: "Não autorizado.", code: "unauthorized" });
      return;
    }
    const body = req.body as Record<string, unknown> | undefined;
    const slug = typeof body?.slug === "string" ? body.slug : "";
    const sourceImageUrl = body?.coverImageUrl;
    const coverImageAlt = body?.coverImageAlt;
    const coverImageDataBase64 = body?.coverImageDataBase64;
    const generationMeta = body?.generationMeta;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
        || !hasValidEditorialCover(sourceImageUrl, coverImageAlt, generationMeta, coverImageDataBase64)) {
      res.status(422).json({
        error: "A nova capa precisa dos bytes aprovados, hash correspondente, URL de origem, crédito, licença e autoria.",
        code: "invalid_replacement_cover",
      });
      return;
    }
    try {
      const existing = await getPublishedTipBySlug(slug);
      if (!existing) {
        res.status(404).json({ error: "Dica publicada não encontrada.", code: "tip_not_found" });
        return;
      }

      // A rota recebe exatamente os bytes aprovados pela visão, converte/otimiza
      // para WebP e persiste no Blob antes de atualizar o registro publicado.
      const stored = await persistTipCoverBase64(String(coverImageDataBase64), slug);
      const suppliedMeta = generationMeta as Record<string, unknown>;
      const suppliedCover = coverMetadata(suppliedMeta) ?? {};
      const nextMeta = {
        ...suppliedMeta,
        cover: {
          ...suppliedCover,
          originalSourceImageUrl: suppliedCover.originalSourceImageUrl ?? suppliedCover.sourceImageUrl ?? sourceImageUrl,
          sourceImageUrl: suppliedCover.sourceImageUrl ?? sourceImageUrl,
          sourceVerifiedFile: suppliedCover.sourceVerifiedFile ?? suppliedCover.verifiedFile,
          verifiedFile: {
            width: stored.width,
            height: stored.height,
            mime: stored.contentType,
            sha256: stored.sha256,
          },
          storage: { provider: "vercel_blob", ...stored },
        },
      };
      if (!hasPersistentEditorialCover(stored.url, coverImageAlt, nextMeta)) {
        res.status(422).json({
          error: "A imagem armazenada não passou na validação final do Vercel Blob.",
          code: "persistent_cover_verification_failed",
        });
        return;
      }

      const updated = await updatePublishedTipCover(
        slug, stored.url, String(coverImageAlt), nextMeta,
      );
      if (!updated) {
        res.status(404).json({ error: "Dica publicada não encontrada para atualização.", code: "tip_not_found" });
        return;
      }
      res.status(200).json({
        id: updated.id,
        slug,
        coverImageUrl: stored.url,
        coverImageSha256: stored.sha256,
        sourceImageUrl,
        replaced: true,
      });
    } catch (error) {
      console.error("[Tips] replace cover:", error);
      res.status(503).json({ error: "Não foi possível substituir a capa da dica.", code: "tip_cover_update_failed" });
    }
  });

  router.post("/", async (req, res) => {
    const expected = resolveTipsAgentToken(process.env.TIPS_AGENT_TOKEN, process.env.RECIPES_AGENT_TOKEN);
    if (!expected) {
      res.status(503).json({ error: "A API de dicas não está configurada.", code: "tips_api_unconfigured" });
      return;
    }
    if (!tokenMatches(bearer(req), expected)) {
      res.status(401).json({ error: "Não autorizado.", code: "unauthorized" });
      return;
    }

    const bodyLength = Buffer.byteLength(JSON.stringify(req.body ?? {}), "utf8");
    const contentLength = Number(req.header("content-length") ?? 0);
    if (Math.max(bodyLength, contentLength) > 4_000_000) {
      res.status(413).json({ error: "O conteúdo excede o limite permitido.", code: "payload_too_large" });
      return;
    }

    const parsed = tipInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Dica inválida.", code: "invalid_tip", details: parsed.error.flatten() });
      return;
    }
    const input = sanitizeDeep(parsed.data);
    if (input.status === "published") {
      if (!hasAutomatedPublicationValidation(input.generationMeta)) {
        res.status(422).json({
          error: "A publicação automática exige a validação técnica do próprio agente.",
          code: "automated_validation_required",
        });
        return;
      }
      if (!hasValidEditorialCover(
        input.coverImageUrl,
        input.coverImageAlt,
        input.generationMeta,
        input.coverImageDataBase64,
      )) {
        res.status(422).json({
          error: "A publicação exige uma imagem visualmente validada, com licença, autoria, crédito e texto alternativo.",
          code: "editorial_cover_required",
        });
        return;
      }
      if (!input.coverImageDataBase64) {
        res.status(422).json({
          error: "A publicação automática exige o arquivo da capa para armazenamento permanente.",
          code: "persistent_cover_payload_required",
        });
        return;
      }
      // O banco mantém reviewStatus por compatibilidade. "approved" aqui é
      // apenas o estado técnico de publicação liberada automaticamente;
      // não representa aprovação humana nem revisão por outro modelo.
      input.reviewStatus = "approved";
      input.publishedAt = input.publishedAt ?? new Date();
    } else {
      input.reviewStatus = "pending";
      input.publishedAt = null;
    }
    const slug = input.slug ?? toSlug(input.title);
    if (!slug) {
      res.status(400).json({ error: "Não foi possível gerar o slug da dica.", code: "invalid_slug" });
      return;
    }

    try {
      if (input.status === "published") {
        const sourceImageUrl = input.coverImageUrl;
        const stored = await persistTipCoverBase64(input.coverImageDataBase64!, slug);
        const previousMeta = (input.generationMeta ?? {}) as Record<string, unknown>;
        const previousCover = previousMeta.cover && typeof previousMeta.cover === "object" && !Array.isArray(previousMeta.cover)
          ? previousMeta.cover as Record<string, unknown>
          : {};
        input.coverImageUrl = stored.url;
        input.generationMeta = {
          ...previousMeta,
          cover: {
            ...previousCover,
            originalSourceImageUrl: previousCover.originalSourceImageUrl ?? sourceImageUrl,
            sourceImageUrl: previousCover.sourceImageUrl ?? sourceImageUrl,
            sourceVerifiedFile: previousCover.sourceVerifiedFile ?? previousCover.verifiedFile,
            verifiedFile: {
              width: stored.width,
              height: stored.height,
              mime: stored.contentType,
              sha256: stored.sha256,
            },
            storage: { provider: "vercel_blob", ...stored },
          },
        };
        delete input.coverImageDataBase64;
        if (!hasPersistentEditorialCover(input.coverImageUrl, input.coverImageAlt, input.generationMeta)) {
          res.status(422).json({
            error: "A capa armazenada não passou na validação final do Blob.",
            code: "persistent_cover_verification_failed",
          });
          return;
        }
      } else {
        delete input.coverImageDataBase64;
      }
      const requestHash = buildTipRequestHash(input as Record<string, unknown>);
      input.agentRequestHash = requestHash;
      const result = await createTipIdempotently({ ...input, slug });
      res.status(result.created ? 201 : 200).json({
        ...result,
        idempotent: !result.created,
      });
    } catch (error) {
      if (error instanceof TipPersistenceError) {
        res.status(error.statusCode).json({ error: error.message, code: error.code });
        return;
      }
      const dbError = error as { code?: string; constraint?: string };
      if (dbError.code === "23505") {
        res.status(409).json({
          error: dbError.constraint?.includes("slug")
            ? "Já existe uma dica com este slug."
            : "A chave de idempotência ou o tópico já foi utilizado.",
          code: "unique_conflict",
        });
        return;
      }
      if (dbError.code === "23514") {
        res.status(422).json({ error: "O tipo, status ou situação de revisão não é permitido pelo banco.", code: "invalid_tip_state" });
        return;
      }
      console.error("[Tips] create:", error);
      res.status(503).json({ error: "Não foi possível guardar a dica.", code: "tip_persistence_failed" });
    }
  });

  return router;
}
