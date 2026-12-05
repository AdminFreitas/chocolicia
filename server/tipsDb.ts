import { and, desc, eq, inArray, isNotNull, or } from "drizzle-orm";
import { authors, images, tags, tipImages, tipTags, tipTopics, tips } from "../drizzle/schema";
import type { TipInput } from "../shared/tips";
import { getDb } from "./db";

export class TipPersistenceError extends Error {
  constructor(public readonly code: string, message: string, public readonly statusCode: number) {
    super(message);
    this.name = "TipPersistenceError";
  }
}

async function existingByAgentKeys(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, input: TipInput) {
  const predicates = [];
  if (input.agentIdempotencyKey) predicates.push(eq(tips.agentIdempotencyKey, input.agentIdempotencyKey));
  if (!predicates.length) return null;
  const rows = await db.select().from(tips).where(or(...predicates)).limit(2);
  if (rows.length > 1) {
    throw new TipPersistenceError("idempotency_conflict", "A chave de idempotência corresponde a mais de uma dica; verifique os dados existentes.", 409);
  }
  return rows[0] ?? null;
}

function validateExisting(existing: typeof tips.$inferSelect, input: TipInput) {
  if (existing.agentRequestHash !== input.agentRequestHash) {
    throw new TipPersistenceError("idempotency_payload_conflict", "A chave de idempotência já foi usada com outro conteúdo.", 409);
  }
  return existing;
}

export async function createTipIdempotently(input: TipInput & { slug: string }) {
  const db = await getDb();
  if (!db) throw new TipPersistenceError("database_unavailable", "Banco de dados indisponível.", 503);

  const existing = await existingByAgentKeys(db, input);
  if (existing) return { tip: validateExisting(existing, input), created: false };

  const topicRows = await db.select({ id: tipTopics.id }).from(tipTopics)
    .where(and(eq(tipTopics.slug, input.topicSlug), eq(tipTopics.active, true))).limit(1);
  const topic = topicRows[0];
  if (!topic) throw new TipPersistenceError("topic_not_found", `Não existe tópico ativo com slug "${input.topicSlug}". Cadastre o tópico de referência antes de enviar a dica.`, 422);

  let authorId = input.authorId ?? null;
  if (input.authorId != null) {
    const authorRows = await db.select({ id: authors.id }).from(authors)
      .where(and(eq(authors.id, input.authorId), eq(authors.active, true))).limit(1);
    if (!authorRows[0]) throw new TipPersistenceError("author_not_found", "O autor informado não existe ou está inativo.", 422);
  } else {
    const defaultAuthors = await db.select({ id: authors.id }).from(authors)
      .where(and(eq(authors.slug, "equipe-chocolicia"), eq(authors.active, true))).limit(1);
    authorId = defaultAuthors[0]?.id ?? null;
  }

  const tagRows = input.tags.length
    ? await db.select({ id: tags.id, slug: tags.slug }).from(tags).where(inArray(tags.slug, input.tags))
    : [];
  const foundTagSlugs = new Set(tagRows.map((tag) => tag.slug));
  const missingTags = input.tags.filter((slug) => !foundTagSlugs.has(slug));
  if (missingTags.length) {
    throw new TipPersistenceError("tag_not_found", `Tags não cadastradas: ${missingTags.join(", ")}. Cadastre-as antes de enviar a dica.`, 422);
  }

  const imageIds = Array.from(new Set(input.images.flatMap((image) => image.imageId ? [image.imageId] : [])));
  if (imageIds.length) {
    const foundImages = await db.select({ id: images.id }).from(images).where(inArray(images.id, imageIds));
    const foundIds = new Set(foundImages.map((image) => image.id));
    const missingIds = imageIds.filter((id) => !foundIds.has(id));
    if (missingIds.length) throw new TipPersistenceError("image_not_found", "Uma ou mais imagens não existem no catálogo de imagens.", 422);
  }

  const now = new Date();
  const publishedAt = input.status === "published" ? (input.publishedAt ?? now) : null;
  let result: typeof tips.$inferSelect;
  try {
    result = await db.transaction(async (tx) => {
    const [tip] = await tx.insert(tips).values({
      slug: input.slug,
      title: input.title,
      excerpt: input.excerpt ?? null,
      content: input.content,
      tipType: input.tipType,
      topicId: topic.id,
      authorId,
      coverImageUrl: input.coverImageUrl ?? null,
      coverImageAlt: input.coverImageAlt ?? null,
      metaTitle: input.metaTitle ?? null,
      metaDescription: input.metaDescription ?? null,
      canonicalUrl: input.canonicalUrl ?? null,
      tags: input.tags,
      generationMeta: input.generationMeta,
      status: input.status,
      reviewStatus: input.reviewStatus,
      publishedAt,
      agentIdempotencyKey: input.agentIdempotencyKey ?? null,
      agentTopicSlug: input.agentTopicSlug ?? null,
      agentRequestHash: input.agentRequestHash ?? null,
      updatedAt: now,
    }).returning();

    if (input.images.length) {
      await tx.insert(tipImages).values(input.images.map((image) => ({
        tipId: tip.id,
        imageId: image.imageId ?? null,
        imageUrl: image.imageUrl ?? null,
        altText: image.altText ?? null,
        caption: image.caption ?? null,
        imageRole: image.imageRole,
        sortOrder: image.sortOrder,
      })));
    }
    if (tagRows.length) {
      await tx.insert(tipTags).values(tagRows.map((tag) => ({ tipId: tip.id, tagId: tag.id })));
    }
    return tip;
    });
  } catch (error) {
    const dbError = error as { code?: string };
    if (dbError.code === "23505") {
      const raced = await existingByAgentKeys(db, input);
      if (raced) return { tip: validateExisting(raced, input), created: false };
    }
    throw error;
  }
  return { tip: result, created: true };
}

const publicTipSelection = {
  id: tips.id,
  slug: tips.slug,
  title: tips.title,
  excerpt: tips.excerpt,
  content: tips.content,
  tipType: tips.tipType,
  topicId: tips.topicId,
  authorId: tips.authorId,
  coverImageUrl: tips.coverImageUrl,
  coverImageAlt: tips.coverImageAlt,
  metaTitle: tips.metaTitle,
  metaDescription: tips.metaDescription,
  canonicalUrl: tips.canonicalUrl,
  tags: tips.tags,
  status: tips.status,
  publishedAt: tips.publishedAt,
  createdAt: tips.createdAt,
  updatedAt: tips.updatedAt,
};

export async function listPublishedTips(limit = 20) {
  const db = await getDb();
  if (!db) throw new TipPersistenceError("database_unavailable", "Banco de dados indisponível.", 503);
  const rows = await db.select({
    tip: { ...publicTipSelection, generationMeta: tips.generationMeta },
    topicName: tipTopics.name,
    topicSlug: tipTopics.slug,
    authorName: authors.name,
    authorSlug: authors.slug,
  }).from(tips)
    .leftJoin(tipTopics, eq(tips.topicId, tipTopics.id))
    .leftJoin(authors, eq(tips.authorId, authors.id))
    .where(and(eq(tips.status, "published"), eq(tips.reviewStatus, "approved"), isNotNull(tips.publishedAt)))
    .orderBy(desc(tips.publishedAt), desc(tips.id))
    .limit(Math.min(Math.max(limit, 1), 50));

  return rows.map((row) => {
    const coverCredit = readCoverCredit(row.tip.generationMeta);
    const { generationMeta: _internalGenerationMeta, ...publicTip } = row.tip;
    return { ...row, tip: publicTip, coverCredit };
  });
}

export async function listTipHistoryForAgent(limit = 30) {
  const db = await getDb();
  if (!db) throw new TipPersistenceError("database_unavailable", "Banco de dados indisponível.", 503);
  const rows = await db.select({
    slug: tips.slug,
    title: tips.title,
    excerpt: tips.excerpt,
    content: tips.content,
    topicSlug: tipTopics.slug,
    coverImageUrl: tips.coverImageUrl,
    generationMeta: tips.generationMeta,
  }).from(tips)
    .leftJoin(tipTopics, eq(tips.topicId, tipTopics.id))
    .where(and(eq(tips.status, "published"), eq(tips.reviewStatus, "approved"), isNotNull(tips.publishedAt)))
    .orderBy(desc(tips.publishedAt), desc(tips.id))
    .limit(Math.min(Math.max(limit, 1), 50));

  return rows.map((row) => {
    const meta = (row.generationMeta ?? {}) as Record<string, unknown>;
    const cover = meta.cover && typeof meta.cover === "object"
      ? meta.cover as Record<string, unknown>
      : {};
    const verifiedFile = cover.verifiedFile && typeof cover.verifiedFile === "object"
      ? cover.verifiedFile as Record<string, unknown>
      : {};
    const storage = cover.storage && typeof cover.storage === "object"
      ? cover.storage as Record<string, unknown>
      : {};
    const editorial = meta.editorial && typeof meta.editorial === "object"
      ? meta.editorial as Record<string, unknown>
      : {};

    return {
      slug: row.slug,
      title: row.title,
      excerpt: row.excerpt ?? "",
      content: row.content,
      topicSlug: row.topicSlug ?? "",
      coverImageUrl: row.coverImageUrl ?? "",
      coverImageSha256: String(verifiedFile.sha256 ?? storage.sha256 ?? ""),
      editorialAngle: String(editorial.angle ?? ""),
    };
  });
}

export async function updatePublishedTipCover(
  slug: string,
  coverImageUrl: string,
  coverImageAlt: string,
  generationMeta: Record<string, unknown>,
) {
  const db = await getDb();
  if (!db) throw new TipPersistenceError("database_unavailable", "Banco de dados indisponível.", 503);
  const [existing] = await db.select({ generationMeta: tips.generationMeta }).from(tips)
    .where(and(
      eq(tips.slug, slug),
      eq(tips.status, "published"),
      eq(tips.reviewStatus, "approved"),
      isNotNull(tips.publishedAt),
    )).limit(1);
  if (!existing) return null;
  const previousMeta = (existing.generationMeta ?? {}) as Record<string, unknown>;
  const previousCovers = Array.isArray(previousMeta.replacedCovers) ? previousMeta.replacedCovers : [];
  const previousCover = previousMeta.cover && typeof previousMeta.cover === "object"
    ? [{ ...previousMeta.cover as Record<string, unknown>, replacedAt: new Date().toISOString() }]
    : [];
  const nextMeta = {
    ...previousMeta,
    ...generationMeta,
    replacedCovers: [...previousCovers, ...previousCover].slice(-5),
  };
  const [row] = await db.update(tips).set({
    coverImageUrl,
    coverImageAlt,
    generationMeta: nextMeta,
    updatedAt: new Date(),
  }).where(and(
    eq(tips.slug, slug),
    eq(tips.status, "published"),
    eq(tips.reviewStatus, "approved"),
    isNotNull(tips.publishedAt),
  )).returning();
  return row ?? null;
}

export async function getPublishedTipSlugs() {
  const db = await getDb();
  if (!db) throw new TipPersistenceError("database_unavailable", "Banco de dados indisponível.", 503);
  return db.select({ slug: tips.slug, updatedAt: tips.updatedAt })
    .from(tips)
    .where(and(eq(tips.status, "published"), eq(tips.reviewStatus, "approved"), isNotNull(tips.publishedAt)))
    .orderBy(desc(tips.publishedAt));
}

type TipCoverCredit = {
  provider: "pexels" | "pixabay" | "wikimedia" | "openverse";
  providerUrl: string;
  author: string;
  authorUrl: string | null;
  sourcePageUrl: string;
  attributionText: string;
};

function validProviderUrl(value: unknown, provider: TipCoverCredit["provider"]): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const allowed = provider === "pexels"
      ? host === "pexels.com" || host.endsWith(".pexels.com")
      : provider === "pixabay"
        ? host === "pixabay.com" || host.endsWith(".pixabay.com")
        : provider === "wikimedia"
          ? host === "commons.wikimedia.org" || host.endsWith(".wikimedia.org")
          : !/^\d+(?:\.\d+){3}$/.test(host) && !host.includes(":");
    return allowed ? url.toString() : null;
  } catch {
    return null;
  }
}

function readCoverCredit(generationMeta: unknown): TipCoverCredit | null {
  if (!generationMeta || typeof generationMeta !== "object" || Array.isArray(generationMeta)) return null;
  const meta = generationMeta as Record<string, unknown>;
  const raw = meta.cover;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const cover = raw as Record<string, unknown>;
  const provider = typeof cover.provider === "string" ? cover.provider.toLowerCase() : "";
  if (provider !== "pexels" && provider !== "pixabay" && provider !== "wikimedia" && provider !== "openverse") return null;
  const sourcePageUrl = validProviderUrl(cover.sourcePageUrl, provider);
  const author = typeof cover.author === "string" ? cover.author.trim() : "";
  if (!sourcePageUrl || !author) return null;
  const authorUrl = validProviderUrl(cover.authorUrl, provider);
  const providerUrl = provider === "pexels" ? "https://www.pexels.com/"
    : provider === "pixabay" ? "https://pixabay.com/"
      : provider === "wikimedia" ? "https://commons.wikimedia.org/"
        : "https://openverse.org/";
  const attributionText = typeof cover.attributionText === "string" && cover.attributionText.trim()
    ? cover.attributionText.trim()
    : "Foto de " + author + " via " + provider;
  return { provider, providerUrl, author, authorUrl, sourcePageUrl, attributionText };
}


export async function getPublishedTipBySlug(slug: string) {
  const db = await getDb();
  if (!db) throw new TipPersistenceError("database_unavailable", "Banco de dados indisponível.", 503);
  const rows = await db.select({
    tip: { ...publicTipSelection, generationMeta: tips.generationMeta },
    topicName: tipTopics.name,
    topicSlug: tipTopics.slug,
    authorName: authors.name,
    authorSlug: authors.slug,
  }).from(tips)
    .leftJoin(tipTopics, eq(tips.topicId, tipTopics.id))
    .leftJoin(authors, eq(tips.authorId, authors.id))
    .where(and(eq(tips.slug, slug), eq(tips.status, "published"), eq(tips.reviewStatus, "approved"), isNotNull(tips.publishedAt)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  const coverCredit = readCoverCredit(row.tip.generationMeta);
  const { generationMeta: _internalGenerationMeta, ...publicTip } = row.tip;

  const [relatedImages, relatedTags] = await Promise.all([
    db.select({
      imageId: tipImages.imageId,
      imageUrl: tipImages.imageUrl,
      altText: tipImages.altText,
      caption: tipImages.caption,
      imageRole: tipImages.imageRole,
      sortOrder: tipImages.sortOrder,
    }).from(tipImages).where(eq(tipImages.tipId, row.tip.id)).orderBy(tipImages.sortOrder),
    db.select({ slug: tags.slug, name: tags.name })
      .from(tipTags)
      .innerJoin(tags, eq(tipTags.tagId, tags.id))
      .where(eq(tipTags.tipId, row.tip.id)),
  ]);
  return { ...row, tip: publicTip, coverCredit, images: relatedImages, relatedTags };
}
