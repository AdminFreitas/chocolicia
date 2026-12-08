import express from "express";
import { listUnifiedContent, type UnifiedContentFilter } from "./contentFeed";

const PUBLIC_CACHE = "public, s-maxage=60, stale-while-revalidate=300";

function readString(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim();
  return normalized && normalized.length <= maxLength ? normalized : undefined;
}

export function createContentRouter() {
  const router = express.Router();

  router.get("/", async (req, res) => {
    const rawType = readString(req.query.type, 16) ?? "all";
    if (rawType !== "all" && rawType !== "receitas" && rawType !== "dicas") {
      res.status(400).json({ error: "O filtro de tipo é inválido.", code: "invalid_content_type" });
      return;
    }

    const parsedLimit = Number(req.query.limit ?? 9);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 24) {
      res.status(400).json({ error: "O parâmetro limit deve ser um inteiro entre 1 e 24.", code: "invalid_limit" });
      return;
    }

    const rawCursor = readString(req.query.cursor, 512);
    if (req.query.cursor !== undefined && !rawCursor) {
      res.status(400).json({ error: "O cursor é inválido.", code: "invalid_cursor" });
      return;
    }

    const q = readString(req.query.q, 120);
    const category = rawType === "dicas" ? undefined : readString(req.query.category, 80);
    const subcategory = rawType === "dicas" ? undefined : readString(req.query.subcategory, 120);
    const subcategorySlug = rawType === "dicas" ? undefined : readString(req.query.subcategorySlug, 120);
    const topicSlug = rawType === "receitas" ? undefined : readString(req.query.topicSlug, 180);

    try {
      const result = await listUnifiedContent({
        type: rawType as UnifiedContentFilter,
        limit: parsedLimit,
        cursor: rawCursor,
        category,
        subcategory,
        subcategorySlug,
        topicSlug,
        q,
      });
      res.setHeader("Cache-Control", PUBLIC_CACHE);
      res.json(result);
    } catch (error) {
      if (error instanceof Error && error.message === "Cursor inválido") {
        res.status(400).json({ error: "O cursor é inválido.", code: "invalid_cursor" });
        return;
      }
      console.error("[Content] list unavailable");
      res.status(503).json({ error: "Não foi possível carregar os conteúdos.", code: "content_unavailable" });
    }
  });

  return router;
}
