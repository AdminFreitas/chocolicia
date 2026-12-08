import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, Search } from "lucide-react";
import { WA_ORCAMENTO } from "@/config/site";
import RecipeSiteChrome from "@/components/RecipeSiteChrome";
import RecipePageMeta from "@/components/RecipePageMeta";
import { Input } from "@/components/ui/input";
import ContentCard from "@/components/ContentCard";
import { fetchContent, type ContentItem, type ContentTopic, type ContentTypeFilter } from "@/lib/content";
import { RECIPE_CATEGORIES, RECIPE_TAXONOMY, fetchFeaturedRecipes, type RecipeCategory, type RecipeSummary } from "@/lib/recipes";

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function CardSkeleton({ count = 6 }: { count?: number }) {
  return <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-label="Carregando conteúdos" aria-busy="true">{Array.from({ length: count }, (_, index) => <div key={index} className="overflow-hidden rounded-2xl border border-[#D9A83E]/20 bg-[#FFF9F0]"><div className="recipe-skeleton aspect-[4/3]" /><div className="space-y-3 p-5"><div className="recipe-skeleton h-3 w-1/3 rounded" /><div className="recipe-skeleton h-6 w-4/5 rounded" /><div className="recipe-skeleton h-4 w-full rounded" /><div className="recipe-skeleton h-4 w-2/3 rounded" /></div></div>)}</div>;
}

function initialType(): ContentTypeFilter {
  if (typeof window === "undefined") return "all";
  const params = new URLSearchParams(window.location.search);
  const value = params.get("tipo");
  if (value === "receitas" || value === "dicas") return value;
  // Preserve older category URLs created before the type filter existed.
  if (params.has("category") || params.has("subcategory") || params.has("subcategorySlug")) return "receitas";
  return "all";
}

export default function Recipes() {
  const [type, setType] = useState<ContentTypeFilter>(initialType);
  const [category, setCategory] = useState<RecipeCategory | "">(() => {
    if (typeof window === "undefined" || initialType() !== "receitas") return "";
    const value = new URLSearchParams(window.location.search).get("category");
    return RECIPE_CATEGORIES.includes(value as RecipeCategory) ? value as RecipeCategory : "";
  });
  const [subcategory, setSubcategory] = useState(() => {
    if (typeof window === "undefined" || initialType() !== "receitas") return "";
    return new URLSearchParams(window.location.search).get("subcategory") ?? "";
  });
  const [subcategorySlug, setSubcategorySlug] = useState(() => {
    if (typeof window === "undefined" || initialType() !== "receitas") return "";
    return new URLSearchParams(window.location.search).get("subcategorySlug") ?? "";
  });
  const [topicSlug, setTopicSlug] = useState(() => {
    if (typeof window === "undefined" || initialType() !== "dicas") return "";
    return new URLSearchParams(window.location.search).get("assunto") ?? "";
  });
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<ContentItem[]>([]);
  const [topics, setTopics] = useState<ContentTopic[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [listRetry, setListRetry] = useState(0);
  const [featured, setFeatured] = useState<RecipeSummary[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState(false);
  const loadMoreController = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchFeaturedRecipes(controller.signal)
      .then((recipes) => setFeatured(recipes.slice(0, 4)))
      .catch((reason: unknown) => { if (!isAbortError(reason)) setFeaturedError(true); })
      .finally(() => { if (!controller.signal.aborted) setFeaturedLoading(false); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    loadMoreController.current?.abort();
    setLoadingMore(false);
    setLoading(true);
    setError(false);
    setItems([]);
    setNextCursor(null);
    setMoreError(false);
    fetchContent({
      type,
      limit: 9,
      category: type === "receitas" ? category || undefined : undefined,
      subcategory: type === "receitas" ? subcategory || undefined : undefined,
      subcategorySlug: type === "receitas" ? subcategorySlug || undefined : undefined,
      topicSlug: type === "dicas" ? topicSlug || undefined : undefined,
      q: query || undefined,
    }, controller.signal)
      .then((page) => {
        setItems(page.items);
        setNextCursor(page.nextCursor);
        setTopics(page.topics);
      })
      .catch((reason: unknown) => { if (!isAbortError(reason)) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [type, category, subcategory, subcategorySlug, topicSlug, query, listRetry]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    loadMoreController.current?.abort();
    const controller = new AbortController();
    loadMoreController.current = controller;
    setLoadingMore(true);
    setMoreError(false);
    try {
      const page = await fetchContent({
        type,
        limit: 9,
        cursor: nextCursor,
        category: type === "receitas" ? category || undefined : undefined,
        subcategory: type === "receitas" ? subcategory || undefined : undefined,
        subcategorySlug: type === "receitas" ? subcategorySlug || undefined : undefined,
        topicSlug: type === "dicas" ? topicSlug || undefined : undefined,
        q: query || undefined,
      }, controller.signal);
      setItems((current) => {
        const known = new Set(current.map((item) => item.type + ":" + item.id));
        return [...current, ...page.items.filter((item) => !known.has(item.type + ":" + item.id))];
      });
      setNextCursor(page.nextCursor);
      setTopics(page.topics);
    } catch (reason) {
      if (!isAbortError(reason)) setMoreError(true);
    } finally {
      if (!controller.signal.aborted) setLoadingMore(false);
    }
  }, [type, category, subcategory, subcategorySlug, topicSlug, loadingMore, nextCursor, query]);

  useEffect(() => () => loadMoreController.current?.abort(), []);

  const updateUrl = (
    nextType: ContentTypeFilter,
    nextCategory = "",
    nextSubcategory = "",
    nextSubcategorySlug = "",
    nextTopicSlug = "",
  ) => {
    const url = new URL(window.location.href);
    if (nextType === "all") url.searchParams.delete("tipo");
    else url.searchParams.set("tipo", nextType);
    if (nextCategory) url.searchParams.set("category", nextCategory);
    else url.searchParams.delete("category");
    if (nextSubcategory) url.searchParams.set("subcategory", nextSubcategory);
    else url.searchParams.delete("subcategory");
    if (nextSubcategorySlug) url.searchParams.set("subcategorySlug", nextSubcategorySlug);
    else url.searchParams.delete("subcategorySlug");
    if (nextTopicSlug) url.searchParams.set("assunto", nextTopicSlug);
    else url.searchParams.delete("assunto");
    window.history.replaceState({}, "", url.pathname + url.search + url.hash);
  };

  const selectType = (nextType: ContentTypeFilter) => {
    setType(nextType);
    setCategory("");
    setSubcategory("");
    setSubcategorySlug("");
    setTopicSlug("");
    updateUrl(nextType);
  };

  const selectCategory = (nextCategory: RecipeCategory) => {
    setCategory(nextCategory);
    setSubcategory("");
    setSubcategorySlug("");
    updateUrl(type, nextCategory);
  };

  const selectTopic = (nextTopicSlug: string) => {
    setTopicSlug(nextTopicSlug);
    updateUrl(type, "", "", "", nextTopicSlug);
  };

  const clearFilters = () => {
    setType("all");
    setCategory("");
    setSubcategory("");
    setSubcategorySlug("");
    setTopicSlug("");
    setSearchInput("");
    updateUrl("all");
  };

  const showFeatured = type === "receitas" && !category && !subcategory && !query;
  const emptyTitle = query || category || subcategory || topicSlug
    ? "Nenhum conteúdo encontrado"
    : "Novos conteúdos chegam em breve";

  return (
    <RecipeSiteChrome>
      <RecipePageMeta title="Receitas e Dicas da Chocolícia | Confeitaria" description="Encontre receitas, técnicas, orientações e ideias para preparar doces incríveis e desenvolver suas habilidades na confeitaria." path="/receitas" />
      <main>
        <section className="bg-[#F3E5D0]/55 px-4 py-10 md:px-6 md:py-14 lg:px-8 lg:py-16">
          <div className="mx-auto max-w-7xl">
            <p className="eyebrow mb-3">Conteúdos da Chocolícia</p>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div>
                <h1 className="section-title text-[#5A3428]">Receitas e Dicas da Chocolícia</h1>
                <p className="mt-3 max-w-2xl text-base leading-7 text-[#8A5A44] md:text-lg">Encontre receitas, técnicas, orientações e ideias para preparar doces incríveis e desenvolver suas habilidades na confeitaria.</p>
              </div>
              <BookOpen className="hidden h-14 w-14 text-[#D9A83E] md:block" aria-hidden="true" />
            </div>
          </div>
        </section>

        {showFeatured && <section className="px-4 pb-10 pt-8 md:px-6 lg:px-8" aria-labelledby="featured-recipes-title">
          <div className="mx-auto max-w-7xl">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div><p className="eyebrow mb-2">Escolhas para provar</p><h2 id="featured-recipes-title" className="font-display text-3xl text-[#5A3428] md:text-4xl">Receitas em destaque</h2></div>
              <button type="button" onClick={() => selectType("receitas")} className="text-cta">Ver todas as receitas <span aria-hidden="true">↓</span></button>
            </div>
            {featuredLoading && <div className="grid gap-4 lg:grid-cols-[2fr_1fr] lg:gap-6" aria-label="Carregando destaques" aria-busy="true"><div className="recipe-skeleton aspect-[4/3] rounded-2xl lg:row-span-3 lg:min-h-[32rem]" /><div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:col-start-2 lg:row-start-1 lg:grid-cols-1 lg:gap-6">{[0,1,2].map((item) => <div key={item} className={"recipe-skeleton aspect-[16/10] rounded-2xl " + (item === 2 ? "hidden md:block" : "")} />)}</div></div>}
            {featuredError && <p className="rounded-xl border border-[#D9A83E]/30 bg-white/60 p-5 text-sm text-[#8A5A44]" role="status">Não foi possível carregar os destaques. A listagem continua disponível.</p>}
            {!featuredLoading && !featuredError && featured.length === 0 && <p className="rounded-xl border border-dashed border-[#D9A83E]/50 p-5 text-sm text-[#8A5A44]">Novos destaques chegam em breve.</p>}
            {!featuredLoading && featured.length > 0 && <div className="grid items-stretch gap-4 lg:grid-cols-[2fr_1fr] lg:gap-6">
              <a href={"/receitas/" + encodeURIComponent(featured[0].slug)} className="group block overflow-hidden rounded-2xl border border-[#D9A83E]/25 bg-[#FFF9F0]">
                <img src={featured[0].coverImageVariants?.w1280 || featured[0].coverImageUrl} alt={featured[0].coverImageAlt} className="aspect-[4/3] w-full object-cover lg:aspect-auto lg:h-full lg:min-h-[32rem]" />
                <div className="p-5"><span className="text-xs font-semibold uppercase text-[#8A5A44]">{featured[0].category}</span><h3 className="mt-2 font-display text-3xl text-[#5A3428]">{featured[0].title}</h3><p className="mt-2 line-clamp-2 text-sm text-[#8A5A44]">{featured[0].excerpt}</p></div>
              </a>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-1 lg:gap-6">
                {featured.slice(1, 4).map((recipe) => <a key={recipe.id} href={"/receitas/" + encodeURIComponent(recipe.slug)} className="grid grid-cols-[7rem_1fr] gap-3 overflow-hidden rounded-2xl border border-[#D9A83E]/25 bg-[#FFF9F0] p-3 md:grid-cols-1 lg:grid-cols-[7rem_1fr]">
                  <img src={recipe.coverImageVariants?.w480 || recipe.coverImageUrl} alt={recipe.coverImageAlt} loading="lazy" className="h-28 w-full rounded-lg object-cover md:h-32 lg:h-28" />
                  <div className="self-center"><span className="text-[.65rem] font-semibold uppercase text-[#8A5A44]">{recipe.category}</span><h3 className="mt-1 line-clamp-2 font-display text-xl text-[#5A3428]">{recipe.title}</h3></div>
                </a>)}
              </div>
            </div>}
          </div>
        </section>}

        <section id="todos-os-conteudos" className="scroll-mt-24 bg-[#F3E5D0]/65 px-4 py-10 md:px-6 md:py-14 lg:px-8" aria-labelledby="all-content-title">
          <div className="mx-auto max-w-7xl">
            <div className="mb-6">
              <p className="eyebrow mb-2">Explore a nossa biblioteca</p>
              <h2 id="all-content-title" className="font-display text-3xl text-[#5A3428] md:text-4xl">Receitas e Dicas da Chocolícia</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#8A5A44]">Escolha o tipo de conteúdo e encontre o que precisa para sua próxima criação.</p>
            </div>

            <div className="mb-6 space-y-5">
              <div className="flex flex-wrap gap-2" aria-label="Filtrar por tipo de conteúdo">
                <button type="button" aria-pressed={type === "all"} onClick={() => selectType("all")} className={"recipe-filter " + (type === "all" ? "is-active" : "")}>Todas</button>
                <button type="button" aria-pressed={type === "receitas"} onClick={() => selectType("receitas")} className={"recipe-filter " + (type === "receitas" ? "is-active" : "")}>Receitas</button>
                <button type="button" aria-pressed={type === "dicas"} onClick={() => selectType("dicas")} className={"recipe-filter " + (type === "dicas" ? "is-active" : "")}>Dicas</button>
              </div>

              <div className="grid gap-4 lg:grid-cols-[minmax(16rem,1fr)_2fr] lg:items-start">
                <label className="relative block">
                  <span className="sr-only">Buscar receitas e dicas</span>
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8A5A44]" aria-hidden="true" />
                  <Input type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Buscar receitas, dicas ou ingredientes" className="min-h-12 w-full rounded-full border border-[#5A3428]/20 bg-white/80 py-3 pl-12 pr-4 text-sm text-[#5A3428] placeholder:text-[#8A5A44]/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9A83E]" />
                </label>

                {type === "receitas" && <div className="space-y-3" aria-label="Categorias e subcategorias de receitas">
                  <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-wrap lg:overflow-visible">
                    <button type="button" aria-pressed={!category} onClick={() => { setCategory(""); setSubcategory(""); setSubcategorySlug(""); updateUrl("receitas"); }} className={"recipe-filter " + (!category ? "is-active" : "")}>Todas as categorias</button>
                    {RECIPE_CATEGORIES.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => selectCategory(item)} className={"recipe-filter " + (category === item ? "is-active" : "")}>{item}</button>)}
                  </div>
                  {category && <div className="rounded-2xl border border-[#D9A83E]/25 bg-white/60 p-3">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-[#5A3428]">Subcategorias de {category}</p>
                      <button type="button" className="text-xs text-[#8A5A44] underline" onClick={() => { setSubcategory(""); setSubcategorySlug(""); updateUrl("receitas", category); }}>← Todas as subcategorias</button>
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
                      {RECIPE_TAXONOMY[category].map((item) => <button key={item.slug} type="button" aria-pressed={subcategorySlug === item.slug} onClick={() => { setSubcategory(item.name); setSubcategorySlug(item.slug); updateUrl("receitas", category, item.name, item.slug); }} className={"recipe-filter " + (subcategorySlug === item.slug ? "is-active" : "")}>{item.name}</button>)}
                    </div>
                  </div>}
                </div>}

                {type === "dicas" && topics.length > 0 && <div className="space-y-2" aria-label="Filtrar dicas por assunto">
                  <p className="text-xs font-bold uppercase tracking-[.14em] text-[#8A5A44]">Assuntos das dicas</p>
                  <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-wrap lg:overflow-visible">
                    <button type="button" aria-pressed={!topicSlug} onClick={() => selectTopic("")} className={"recipe-filter shrink-0 " + (!topicSlug ? "is-active" : "")}>Todos os assuntos</button>
                    {topics.map((topic) => <button key={topic.slug} type="button" aria-pressed={topicSlug === topic.slug} onClick={() => selectTopic(topic.slug)} className={"recipe-filter shrink-0 " + (topicSlug === topic.slug ? "is-active" : "")}>{topic.name}</button>)}
                  </div>
                </div>}
              </div>
            </div>

            <div aria-live="polite" aria-busy={loading}>
              {loading && <CardSkeleton />}
              {!loading && error && <div className="rounded-2xl border border-[#D9A83E]/35 bg-white/70 p-7 text-center" role="alert"><p className="font-display text-2xl">Não conseguimos carregar os conteúdos</p><p className="mt-2 text-sm text-[#8A5A44]">Verifique sua conexão e tente novamente.</p><button type="button" className="button-outline mt-5" onClick={() => { setError(false); setListRetry((value) => value + 1); }}>Tentar novamente</button></div>}
              {!loading && !error && items.length === 0 && <div className="rounded-2xl border border-dashed border-[#D9A83E]/45 px-5 py-12 text-center"><p className="font-display text-2xl text-[#5A3428]">{emptyTitle}</p><p className="mt-2 text-sm text-[#8A5A44]">{query || category || subcategory || topicSlug ? "Experimente outro termo ou filtro." : "Estamos preparando novidades gostosas para partilhar consigo."}</p>{(query || category || subcategory || topicSlug || type !== "all") && <button type="button" className="text-cta mt-4" onClick={clearFilters}>Limpar filtros</button>}</div>}
              {!loading && !error && items.length > 0 && <>
                <p className="mb-4 text-xs text-[#8A5A44]">{items.length} {items.length === 1 ? "conteúdo carregado" : "conteúdos carregados"}{type === "all" ? " — receitas e dicas" : " — " + (type === "dicas" ? "dicas" : "receitas")}</p>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{items.map((item) => <ContentCard key={item.type + ":" + item.id} item={item} />)}</div>
                {moreError && <p className="mt-5 text-center text-sm text-[#8A5A44]" role="alert">Não foi possível carregar mais conteúdos. Tente novamente.</p>}
                {nextCursor && <div className="mt-8 text-center"><button type="button" disabled={loadingMore} onClick={loadMore} className="button-outline min-w-44" aria-busy={loadingMore}>{loadingMore ? "Carregando…" : moreError ? "Tentar novamente" : "Carregar mais conteúdos"}</button></div>}
              </>}
            </div>
          </div>
        </section>

        <section className="bg-[#3A241D] px-4 py-12 text-center text-[#FFF9F0] md:px-6 md:py-16 lg:px-8" aria-labelledby="recipes-contact-title">
          <div className="mx-auto max-w-4xl"><p className="eyebrow text-[#D9A83E]">Celebrações com sabor</p><h2 id="recipes-contact-title" className="mt-3 font-display text-4xl md:text-6xl">Quer essa delícia para a sua festa?</h2><p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#FFF9F0]/75">A Chocolícia prepara doces e bolos artesanais para tornar cada momento ainda mais especial.</p><a href={WA_ORCAMENTO} target="_blank" rel="noreferrer" className="button-gold mt-6">Pedir orçamento pelo WhatsApp</a></div>
        </section>
      </main>
    </RecipeSiteChrome>
  );
}
