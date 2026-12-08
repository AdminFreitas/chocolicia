import { and, asc, desc, eq, ilike, isNotNull, lt, or, sql, type SQL } from "drizzle-orm";
import { recipes, tipTopics, tips } from "../drizzle/schema";
import { getDb } from "./db";
import { normalizePublicRecipeImageVariants, resolvePublicRecipeImageUrl } from "./recipeImageUrl";

export type UnifiedContentKind = "receita" | "dica";
export type UnifiedContentFilter = "all" | "receitas" | "dicas";

export type UnifiedContentItem = {
  id: string;
  type: UnifiedContentKind;
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl: string;
  coverImageAlt: string;
  publishedAt: string;
  category?: string;
  subcategory?: string | null;
  subcategorySlug?: string | null;
  topicName?: string | null;
  topicSlug?: string | null;
  coverImageVariants?: {
    w480?: string;
    w800?: string;
    w1280?: string;
    avif480?: string;
    avif800?: string;
    avif1280?: string;
  };
};

type CursorPayload = { at: string; type: UnifiedContentKind; id: string };
type InternalContentItem = UnifiedContentItem & { cursorAt: string };
type ContentFeedOptions = {
  type: UnifiedContentFilter;
  limit: number;
  cursor?: string;
  category?: string;
  subcategory?: string;
  subcategorySlug?: string;
  topicSlug?: string;
  q?: string;
};

function typeRank(type: UnifiedContentKind): number {
  return type === "dica" ? 1 : 0;
}

export function encodeUnifiedContentCursor(cursor: CursorPayload): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

export function decodeUnifiedContentCursor(value: string): CursorPayload {
  if (!value || value.length > 512) throw new Error("Cursor inválido");
  try {
    const decoded = JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Record<string, unknown>;
    const at = typeof decoded.at === "string" ? decoded.at : "";
    const type = decoded.type;
    const id = typeof decoded.id === "string" ? decoded.id : "";
    const timestamp = /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z$/;
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!timestamp.test(at) || !Number.isFinite(Date.parse(at))
        || (type !== "receita" && type !== "dica") || !uuid.test(id)) {
      throw new Error("Cursor inválido");
    }
    return { at, type, id };
  } catch {
    throw new Error("Cursor inválido");
  }
}

export function sortUnifiedContentItems<T extends Pick<InternalContentItem, "cursorAt" | "type" | "id">>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.cursorAt !== b.cursorAt) return a.cursorAt > b.cursorAt ? -1 : 1;
    const rankDifference = typeRank(b.type) - typeRank(a.type);
    if (rankDifference !== 0) return rankDifference;
    if (a.id === b.id) return 0;
    return a.id > b.id ? -1 : 1;
  });
}

function afterCursorCondition(
  publishedAtColumn: typeof recipes.publishedAt | typeof tips.publishedAt,
  idColumn: typeof recipes.id | typeof tips.id,
  type: UnifiedContentKind,
  cursor: CursorPayload,
) {
  const earlier = sql`${publishedAtColumn} < ${cursor.at}::timestamptz`;
  const sameInstant = sql`${publishedAtColumn} = ${cursor.at}::timestamptz`;
  const rowRank = typeRank(type);
  const cursorRank = typeRank(cursor.type);

  if (rowRank < cursorRank) return or(earlier, sameInstant)!;
  if (rowRank > cursorRank) return earlier;
  return or(earlier, and(sameInstant, lt(idColumn, cursor.id)))!;
}

function searchPattern(query: string): string {
  return "%" + query.replace(/[\\%_]/g, "\\$&") + "%";
}

export async function listUnifiedContent(options: ContentFeedOptions) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");

  const cursor = options.cursor ? decodeUnifiedContentCursor(options.cursor) : null;
  const pattern = options.q?.trim() ? searchPattern(options.q.trim()) : null;

  const recipeConditions: SQL[] = [
    eq(recipes.status, "published"),
    isNotNull(recipes.publishedAt),
  ];
  if (options.type !== "dicas") {
    if (options.category) recipeConditions.push(eq(recipes.category, options.category));
    if (options.subcategory) recipeConditions.push(eq(recipes.subcategory, options.subcategory));
    if (options.subcategorySlug) recipeConditions.push(eq(recipes.subcategorySlug, options.subcategorySlug));
    if (pattern) {
      recipeConditions.push(or(
        ilike(recipes.title, pattern),
        ilike(recipes.excerpt, pattern),
        sql`${recipes.ingredients}::text ILIKE ${pattern}`,
      )!);
    }
    if (cursor) recipeConditions.push(afterCursorCondition(recipes.publishedAt, recipes.id, "receita", cursor));
  }

  const tipConditions: SQL[] = [
    eq(tips.status, "published"),
    eq(tips.reviewStatus, "approved"),
    isNotNull(tips.publishedAt),
  ];
  if (options.type !== "receitas") {
    if (options.topicSlug) tipConditions.push(eq(tipTopics.slug, options.topicSlug));
    if (pattern) {
      tipConditions.push(or(
        ilike(tips.title, pattern),
        ilike(tips.excerpt, pattern),
        ilike(tips.content, pattern),
        sql`${tips.tags}::text ILIKE ${pattern}`,
        ilike(tipTopics.name, pattern),
      )!);
    }
    if (cursor) tipConditions.push(afterCursorCondition(tips.publishedAt, tips.id, "dica", cursor));
  }

  const recipesPromise = options.type === "dicas"
    ? Promise.resolve([])
    : db.select({
      id: recipes.id,
      slug: recipes.slug,
      title: recipes.title,
      excerpt: recipes.excerpt,
      category: recipes.category,
      subcategory: recipes.subcategory,
      subcategorySlug: recipes.subcategorySlug,
      coverImageUrl: recipes.coverImageUrl,
      coverImageAlt: recipes.coverImageAlt,
      coverImageVariants: recipes.coverImageVariants,
      generationMeta: recipes.generationMeta,
      publishedAt: recipes.publishedAt,
      cursorAt: sql<string>`to_char(${recipes.publishedAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`.as("published_at_cursor"),
    }).from(recipes)
      .where(and(...recipeConditions))
      .orderBy(desc(recipes.publishedAt), desc(recipes.id))
      .limit(options.limit + 1);

  const tipsPromise = options.type === "receitas"
    ? Promise.resolve([])
    : db.select({
      id: tips.id,
      slug: tips.slug,
      title: tips.title,
      excerpt: tips.excerpt,
      coverImageUrl: tips.coverImageUrl,
      coverImageAlt: tips.coverImageAlt,
      topicName: tipTopics.name,
      topicSlug: tipTopics.slug,
      publishedAt: tips.publishedAt,
      cursorAt: sql<string>`to_char(${tips.publishedAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`.as("published_at_cursor"),
    }).from(tips)
      .leftJoin(tipTopics, eq(tips.topicId, tipTopics.id))
      .where(and(...tipConditions))
      .orderBy(desc(tips.publishedAt), desc(tips.id))
      .limit(options.limit + 1);

  const topicsPromise = options.type === "receitas"
    ? Promise.resolve([])
    : db.selectDistinct({ slug: tipTopics.slug, name: tipTopics.name })
      .from(tips)
      .innerJoin(tipTopics, eq(tips.topicId, tipTopics.id))
      .where(and(
        eq(tips.status, "published"),
        eq(tips.reviewStatus, "approved"),
        isNotNull(tips.publishedAt),
      ))
      .orderBy(asc(tipTopics.name));

  const [recipeRows, tipRows, topics] = await Promise.all([recipesPromise, tipsPromise, topicsPromise]);

  const recipeItems: InternalContentItem[] = recipeRows.flatMap((row) => {
    if (!row.publishedAt) return [];
    return [{
      id: row.id,
      type: "receita" as const,
      slug: row.slug,
      title: row.title,
      excerpt: row.excerpt,
      coverImageUrl: resolvePublicRecipeImageUrl(row.coverImageUrl, row.generationMeta),
      coverImageAlt: row.coverImageAlt,
      publishedAt: row.publishedAt.toISOString(),
      category: row.category,
      subcategory: row.subcategory,
      subcategorySlug: row.subcategorySlug,
      coverImageVariants: normalizePublicRecipeImageVariants(row.coverImageVariants),
      cursorAt: row.cursorAt,
    }];
  });

  const tipItems: InternalContentItem[] = tipRows.flatMap((row) => {
    if (!row.publishedAt) return [];
    return [{
      id: row.id,
      type: "dica" as const,
      slug: row.slug,
      title: row.title,
      excerpt: row.excerpt ?? "",
      coverImageUrl: row.coverImageUrl ?? "",
      coverImageAlt: row.coverImageAlt ?? row.title,
      publishedAt: row.publishedAt.toISOString(),
      topicName: row.topicName,
      topicSlug: row.topicSlug,
      cursorAt: row.cursorAt,
    }];
  });

  const merged = sortUnifiedContentItems([...recipeItems, ...tipItems]);
  const hasNext = merged.length > options.limit;
  const page = merged.slice(0, options.limit);
  const last = page.at(-1);
  const nextCursor = hasNext && last
    ? encodeUnifiedContentCursor({ at: last.cursorAt, type: last.type, id: last.id })
    : null;

  return {
    items: page.map(({ cursorAt: _cursorAt, ...item }) => item),
    nextCursor,
    topics,
  };
}
