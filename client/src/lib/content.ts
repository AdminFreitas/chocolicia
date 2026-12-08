export type ContentTypeFilter = "all" | "receitas" | "dicas";
export type ContentKind = "receita" | "dica";

export type ParsedContentFilters = {
  type: ContentTypeFilter;
  category: string;
  subcategory: string;
  subcategorySlug: string;
  topicSlug: string;
};

export function parseContentFilters(search: string): ParsedContentFilters {
  const params = new URLSearchParams(search);
  const requestedType = params.get("tipo");
  const hasLegacyRecipeFilters = params.has("category") || params.has("subcategory") || params.has("subcategorySlug");
  const type: ContentTypeFilter = requestedType === "receitas" || requestedType === "dicas"
    ? requestedType
    : hasLegacyRecipeFilters ? "receitas" : "all";

  return {
    type,
    category: type === "receitas" ? params.get("category") ?? "" : "",
    subcategory: type === "receitas" ? params.get("subcategory") ?? "" : "",
    subcategorySlug: type === "receitas" ? params.get("subcategorySlug") ?? "" : "",
    topicSlug: type === "dicas" ? params.get("assunto") ?? "" : "",
  };
}

export type ContentItem = {
  id: string;
  type: ContentKind;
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

export type ContentTopic = { slug: string; name: string };
export type ContentPage = { items: ContentItem[]; nextCursor: string | null; topics: ContentTopic[] };

export async function fetchContent(
  params: {
    type?: ContentTypeFilter;
    limit?: number;
    cursor?: string;
    category?: string;
    subcategory?: string;
    subcategorySlug?: string;
    topicSlug?: string;
    q?: string;
  },
  signal?: AbortSignal,
): Promise<ContentPage> {
  const query = new URLSearchParams({ type: params.type ?? "all", limit: String(params.limit ?? 9) });
  if (params.cursor) query.set("cursor", params.cursor);
  if (params.category) query.set("category", params.category);
  if (params.subcategory) query.set("subcategory", params.subcategory);
  if (params.subcategorySlug) query.set("subcategorySlug", params.subcategorySlug);
  if (params.topicSlug) query.set("topicSlug", params.topicSlug);
  if (params.q?.trim()) query.set("q", params.q.trim());

  const response = await fetch("/api/content?" + query.toString(), {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("Não foi possível carregar os conteúdos.");
  const data: unknown = await response.json();
  if (!data || typeof data !== "object"
      || !Array.isArray((data as { items?: unknown }).items)
      || !Array.isArray((data as { topics?: unknown }).topics)
      || !((data as { nextCursor?: unknown }).nextCursor === null
        || typeof (data as { nextCursor?: unknown }).nextCursor === "string")) {
    throw new Error("A resposta da central de conteúdos é inválida.");
  }
  return data as ContentPage;
}

export function formatContentDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

export function contentHref(item: Pick<ContentItem, "type" | "slug">): string {
  return (item.type === "dica" ? "/dicas/" : "/receitas/") + encodeURIComponent(item.slug);
}
