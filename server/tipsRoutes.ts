import { createHash, timingSafeEqual } from "node:crypto";
import express, { type Request } from "express";
import { tipInputSchema } from "../shared/tips";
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

export function hasAutomatedPublicationValidation(generationMeta: unknown): boolean {
  if (!generationMeta || typeof generationMeta !== "object" || Array.isArray(generationMeta)) return false;
  const editorial = (generationMeta as Record<string, unknown>).editorial;
  if (!editorial || typeof editorial !== "object" || Array.isArray(editorial)) return false;
  const data = editorial as Record<string, unknown>;
  return data.automated_validation === "passed"
    && data.publication_mode === "automatic";
}

function hasHttpsHost(value: unknown, allowedDomains: string[]): boolean {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:"
      && allowedDomains.some((domain) => host === domain || host.endsWith("." + domain));
  } catch {
    return false;
  }
}

export function hasValidEditorialCover(
  coverImageUrl: unknown,
  coverImageAlt: unknown,
  generationMeta: unknown,
): boolean {
  if (!generationMeta || typeof generationMeta !== "object" || Array.isArray(generationMeta)) return false;
  if (typeof coverImageAlt !== "string" || coverImageAlt.trim().length < 8 || coverImageAlt.trim().length > 240) return false;

  const cover = (generationMeta as Record<string, unknown>).cover;
  if (!cover || typeof cover !== "object" || Array.isArray(cover)) return false;
  const data = cover as Record<string, unknown>;
  const provider = typeof data.provider === "string" ? data.provider.toLowerCase() : "";

  const imageDomains = provider === "pexels"
    ? ["images.pexels.com"]
    : provider === "pixabay"
      ? ["pixabay.com", "cdn.pixabay.com"]
      : provider === "wikimedia"
        ? ["upload.wikimedia.org"]
        : [];
  const sourceDomains = provider === "pexels"
    ? ["pexels.com"]
    : provider === "pixabay"
      ? ["pixabay.com"]
      : provider === "wikimedia"
        ? ["commons.wikimedia.org"]
        : [];
  const licenseDomains = provider === "wikimedia" ? ["creativecommons.org"] : sourceDomains;

  if (!imageDomains.length || !sourceDomains.length) return false;
  if (!hasHttpsHost(coverImageUrl, imageDomains)) return false;
  if (!hasHttpsHost(data.sourcePageUrl, sourceDomains)) return false;
  if (!hasHttpsHost(data.licenseUrl, licenseDomains)) return false;

  for (const field of ["author", "license", "attributionText"]) {
    if (typeof data[field] !== "string" || !data[field].trim()) return false;
  }

  const file = data.verifiedFile;
  if (!file || typeof file !== "object" || Array.isArray(file)) return false;
  const verified = file as Record<string, unknown>;
  const width = verified.width;
  const height = verified.height;
  const mime = verified.mime;
  const digest = verified.sha256;
  return typeof width === "number"
    && Number.isInteger(width)
    && width >= 1280
    && typeof height === "number"
    && Number.isInteger(height)
    && height > 0
    && width >= height
    && typeof mime === "string"
    && /^image\/(jpeg|png|webp)$/i.test(mime)
    && typeof digest === "string"
    && /^[a-f0-9]{64}$/i.test(digest);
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
    const expected = process.env.TIPS_AGENT_TOKEN ?? process.env.RECIPES_AGENT_TOKEN ?? "";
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
    const expected = process.env.TIPS_AGENT_TOKEN ?? process.env.RECIPES_AGENT_TOKEN;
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
    const coverImageUrl = body?.coverImageUrl;
    const coverImageAlt = body?.coverImageAlt;
    const generationMeta = body?.generationMeta;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
        || !hasValidEditorialCover(coverImageUrl, coverImageAlt, generationMeta)) {
      res.status(422).json({ error: "A nova capa precisa de URL, crédito, licença, autoria e arquivo verificado.", code: "invalid_replacement_cover" });
      return;
    }
    try {
      const existing = await getPublishedTipBySlug(slug);
      if (!existing) {
        res.status(404).json({ error: "Dica publicada não encontrada.", code: "tip_not_found" });
        return;
      }
      const updated = await updatePublishedTipCover(
        slug, String(coverImageUrl), String(coverImageAlt), generationMeta as Record<string, unknown>,
      );
      if (!updated) {
        res.status(404).json({ error: "Dica publicada não encontrada para atualização.", code: "tip_not_found" });
        return;
      }
      res.status(200).json({ id: updated.id, slug, coverImageUrl, replaced: true });
    } catch (error) {
      console.error("[Tips] replace cover:", error);
      res.status(503).json({ error: "Não foi possível substituir a capa da dica.", code: "tip_cover_update_failed" });
    }
  });

  router.post("/", async (req, res) => {
    const expected = process.env.TIPS_AGENT_TOKEN ?? process.env.RECIPES_AGENT_TOKEN;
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
    if (Math.max(bodyLength, contentLength) > 1_000_000) {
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
      if (!hasValidEditorialCover(input.coverImageUrl, input.coverImageAlt, input.generationMeta)) {
        res.status(422).json({
          error: "A publicação exige uma capa HTTPS validada, com licença, autoria, crédito e texto alternativo.",
          code: "editorial_cover_required",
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
    const requestHash = createHash("sha256").update(stableStringify({ ...input, agentRequestHash: undefined })).digest("hex");
    input.agentRequestHash = requestHash;
    const slug = input.slug ?? toSlug(input.title);
    if (!slug) {
      res.status(400).json({ error: "Não foi possível gerar o slug da dica.", code: "invalid_slug" });
      return;
    }

    try {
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
