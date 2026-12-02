import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Lightbulb, Search, Sparkles } from "lucide-react";
import RecipeSiteChrome from "@/components/RecipeSiteChrome";
import RecipePageMeta from "@/components/RecipePageMeta";
import { Input } from "@/components/ui/input";
import { fetchTips, formatTipDate, type TipListItem } from "@/lib/tips";

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function CoverCreditCaption({ credit }: { credit: TipListItem["coverCredit"] }) {
  if (!credit) return null;
  return (
    <figcaption className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#D9A83E]/15 bg-[#FFF9F0] px-4 py-3 text-[.68rem] leading-5 text-[#8A5A44] md:px-5">
      <span>{credit.attributionText}</span>
      {credit.authorUrl && (
        <a href={credit.authorUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2 hover:text-[#5A3428]">
          perfil do fotógrafo
        </a>
      )}
      <a href={credit.sourcePageUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2 hover:text-[#5A3428]">
        ver imagem original
      </a>
      <a href={credit.providerUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2 hover:text-[#5A3428]">
        {credit.provider === "pexels" ? "Fotos fornecidas por Pexels" : "Imagens fornecidas pelo Pixabay"}
      </a>
    </figcaption>
  );
}

function TipCard({ item, featured = false }: { item: TipListItem; featured?: boolean }) {
  const { tip } = item;
  const date = formatTipDate(tip.publishedAt);
  const image = tip.coverImageUrl;

  if (featured) {
    return (
      <figure className="group/card relative overflow-hidden rounded-[1.75rem] border border-[#D9A83E]/30 bg-[#FFF9F0] shadow-[0_20px_60px_rgba(58,36,29,.10)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_26px_70px_rgba(58,36,29,.16)] focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[#D9A83E]">
        <a
          href={\`/dicas/\${encodeURIComponent(tip.slug)}\`}
          className="group/link grid lg:grid-cols-[1.05fr_.95fr]"
          aria-label={\`Ler dica: \${tip.title}\`}
        >
          <div className="flex flex-col justify-center p-6 md:p-9 lg:p-11">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#F3E5D0] px-3 py-1.5 text-[.68rem] font-bold uppercase tracking-[.13em] text-[#754632]"><Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Dica em destaque</span>
              <span className="rounded-full border border-[#D9A83E]/45 px-3 py-1.5 text-[.68rem] font-semibold text-[#8A5A44]">{item.topicName || "Dica prática"}</span>
            </div>
            {date && <time dateTime={tip.publishedAt ?? undefined} className="mt-5 text-xs text-[#8A5A44]">{date}</time>}
            <h2 className="mt-3 font-display text-3xl font-medium leading-tight text-[#5A3428] md:text-4xl">{tip.title}</h2>
            {tip.excerpt && <p className="mt-4 max-w-xl text-base leading-7 text-[#8A5A44] md:text-lg">{tip.excerpt}</p>}
            <span className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-[#D9A83E] px-5 py-3 text-sm font-bold text-[#3A241D] transition-colors group-hover/link:bg-[#E8BD5D]">Aprender agora <ArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-1" aria-hidden="true" /></span>
          </div>
          <div className="relative min-h-64 overflow-hidden bg-[#5A3428] lg:min-h-[25rem]">
            {image ? (
              <img src={image} alt={tip.coverImageAlt || tip.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover/link:scale-[1.04]" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_75%_20%,rgba(217,168,62,.32),transparent_35%),linear-gradient(135deg,#6B4030,#3A241D)]">
                <div className="absolute -right-12 -top-16 h-72 w-72 rounded-full border border-[#F3CD73]/20" />
                <div className="absolute -right-2 -top-6 h-52 w-52 rounded-full border border-[#F3CD73]/25" />
                <div className="absolute -bottom-24 -left-12 h-64 w-64 rounded-full border border-[#F3CD73]/15" />
                <div className="relative flex h-44 w-44 items-center justify-center rounded-full border border-[#F3CD73]/40 bg-[#F3CD73]/10 text-[#F3CD73] shadow-[0_0_80px_rgba(243,205,115,.12)]">
                  <Lightbulb className="h-24 w-24 stroke-[1.1]" aria-hidden="true" />
                </div>
                <span className="absolute bottom-6 left-6 text-xs font-semibold uppercase tracking-[.2em] text-[#F3CD73]/80">Conhecimento que transforma</span>
              </div>
            )}
          </div>
        </a>
        <CoverCreditCaption credit={item.coverCredit} />
      </figure>
    );
  }

  return (
    <figure className="group/card flex h-full flex-col overflow-hidden rounded-2xl border border-[#D9A83E]/25 bg-[#FFF9F0] shadow-[0_12px_36px_rgba(58,36,29,.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_44px_rgba(58,36,29,.12)] focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[#D9A83E]">
      <a
        href={\`/dicas/\${encodeURIComponent(tip.slug)}\`}
        className="group/link flex flex-1 flex-col"
        aria-label={\`Ler dica: \${tip.title}\`}
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-[#F3E5D0]">
          {image ? (
            <img src={image} alt={tip.coverImageAlt || tip.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover/link:scale-[1.04]" />
          ) : (
            <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_70%_25%,rgba(217,168,62,.24),transparent_35%),linear-gradient(135deg,#F3E5D0,#E8D1B4)] text-[#A66C37]"><Lightbulb className="h-16 w-16 stroke-[1.2]" aria-hidden="true" /></div>
          )}
          <span className="absolute left-4 top-4 rounded-full border border-[#F3CD73]/60 bg-[#3A241D]/80 px-3 py-1.5 text-[.65rem] font-semibold uppercase tracking-[.12em] text-[#F3CD73]">{item.topicName || "Dica"}</span>
        </div>
        <div className="flex flex-1 flex-col p-5 md:p-6">
          {date && <time dateTime={tip.publishedAt ?? undefined} className="text-xs text-[#8A5A44]">{date}</time>}
          <h2 className="mt-2 font-display text-2xl font-medium leading-tight text-[#5A3428]">{tip.title}</h2>
          {tip.excerpt && <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#8A5A44]">{tip.excerpt}</p>}
          <span className="mt-auto inline-flex items-center gap-2 pt-5 text-xs font-bold text-[#5A3428]">Ler dica <ArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-1" aria-hidden="true" /></span>
        </div>
      </a>
      <CoverCreditCaption credit={item.coverCredit} />
    </figure>
  );
}

export default function Tips() {
  const [items, setItems] = useState<TipListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    fetchTips(50, controller.signal)
      .then(setItems)
      .catch((reason: unknown) => { if (!isAbortError(reason)) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);

  const topics = useMemo(() => {
    const values = new Map<string, string>();
    for (const item of items) {
      if (item.topicSlug && item.topicName) values.set(item.topicSlug, item.topicName);
    }
    return Array.from(values.entries()).sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  }, [items]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("pt-BR");
    return items.filter(({ tip, topicSlug, topicName }) => {
      const matchesTopic = !topic || topicSlug === topic;
      const matchesQuery = !needle || [tip.title, tip.excerpt || "", tip.content, topicName || ""].some((value) => value.toLocaleLowerCase("pt-BR").includes(needle));
      return matchesTopic && matchesQuery;
    });
  }, [items, query, topic]);

  const hasFilters = Boolean(query.trim() || topic);

  return (
    <RecipeSiteChrome section="tips">
      <RecipePageMeta title="Dicas de confeitaria e preparo | Chocolícia" description="Aprenda técnicas, acabamento, preparo e uso de equipamentos com as dicas práticas da Chocolícia." path="/dicas" />
      <main>
        <section className="relative overflow-hidden bg-[#F3E5D0]/65 px-4 py-12 md:px-6 md:py-16 lg:px-8 lg:py-20">
          <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full border border-[#D9A83E]/25" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-10 -top-14 h-52 w-52 rounded-full border border-[#D9A83E]/20" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="eyebrow mb-3 inline-flex items-center gap-2"><Sparkles className="h-4 w-4" aria-hidden="true" /> Escola Chocolícia</p>
              <h1 className="section-title max-w-3xl text-[#5A3428]">Pequenos segredos para criar doces extraordinários.</h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-[#8A5A44] md:text-lg">Técnicas, cuidados e ideias de confeitaria explicados de um jeito simples para você aprender, testar e evoluir a cada preparo.</p>
              <a href="#todas-as-dicas" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#5A3428] underline decoration-[#D9A83E] decoration-2 underline-offset-4 hover:text-[#8A5A44]">Explorar dicas <ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
            </div>
            <div className="hidden h-44 w-44 items-center justify-center rounded-full border border-[#D9A83E]/45 bg-[#FFF9F0]/70 text-[#D9A83E] shadow-[0_15px_45px_rgba(58,36,29,.06)] lg:flex">
              <div className="flex h-32 w-32 items-center justify-center rounded-full border border-[#D9A83E]/35"><BookOpen className="h-16 w-16 stroke-[1.1]" aria-hidden="true" /></div>
            </div>
          </div>
        </section>

        <section id="todas-as-dicas" className="scroll-mt-24 bg-[#FFF9F0] px-4 py-10 md:px-6 md:py-14 lg:px-8" aria-labelledby="tips-list-title">
          <div className="mx-auto max-w-7xl">
            <div className="mb-7 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="eyebrow mb-2">Conhecimento que ajuda na prática</p>
                <h2 id="tips-list-title" className="font-display text-3xl text-[#5A3428] md:text-4xl">Aprenda com cada detalhe</h2>
                {!loading && !error && <p className="mt-2 text-sm text-[#8A5A44]">{filtered.length} {filtered.length === 1 ? "dica disponível" : "dicas disponíveis"}</p>}
              </div>
              <label className="relative block w-full md:max-w-sm">
                <span className="sr-only">Buscar dicas</span>
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8A5A44]" aria-hidden="true" />
                <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="O que você quer aprender?" className="min-h-12 w-full rounded-full border border-[#5A3428]/20 bg-white px-4 py-3 pl-12 text-sm text-[#5A3428] shadow-sm placeholder:text-[#8A5A44]/75 focus-visible:ring-[#D9A83E]" />
              </label>
            </div>

            {topics.length > 0 && <div className="mb-8">
              <p className="mb-3 text-xs font-bold uppercase tracking-[.14em] text-[#8A5A44]">Explore por assunto</p>
              <div className="flex gap-2 overflow-x-auto pb-2" aria-label="Filtrar dicas por assunto">
                <button type="button" aria-pressed={!topic} onClick={() => setTopic("")} className={`recipe-filter shrink-0 ${!topic ? "is-active" : ""}`}>Todos os assuntos</button>
                {topics.map(([slug, name]) => <button key={slug} type="button" aria-pressed={topic === slug} onClick={() => setTopic(slug)} className={`recipe-filter shrink-0 ${topic === slug ? "is-active" : ""}`}>{name}</button>)}
              </div>
            </div>}

            {loading && <div className="grid gap-5 lg:grid-cols-2" aria-label="Carregando dicas" aria-busy="true">{[0,1].map((item) => <div key={item} className="overflow-hidden rounded-2xl border border-[#D9A83E]/20 bg-[#FFF9F0]"><div className="recipe-skeleton aspect-[16/9]" /><div className="space-y-3 p-6"><div className="recipe-skeleton h-3 w-1/3 rounded" /><div className="recipe-skeleton h-6 w-4/5 rounded" /><div className="recipe-skeleton h-4 w-full rounded" /></div></div>)}</div>}
            {!loading && error && <div className="rounded-2xl border border-[#D9A83E]/30 bg-white p-9 text-center shadow-sm"><Lightbulb className="mx-auto h-10 w-10 text-[#D9A83E]" aria-hidden="true" /><h3 className="mt-3 font-display text-2xl text-[#5A3428]">Não conseguimos carregar as dicas</h3><p className="mt-2 text-sm text-[#8A5A44]">Verifique sua conexão e tente novamente.</p><button type="button" onClick={() => setRetry((value) => value + 1)} className="button-outline mt-5">Tentar novamente</button></div>}
            {!loading && !error && filtered.length === 0 && <div className="rounded-2xl border border-dashed border-[#D9A83E]/50 bg-[#F3E5D0]/35 p-10 text-center"><Lightbulb className="mx-auto h-10 w-10 text-[#D9A83E]" aria-hidden="true" /><h3 className="mt-3 font-display text-2xl text-[#5A3428]">{items.length ? "Nenhuma dica encontrada" : "Novas dicas chegam em breve"}</h3><p className="mt-2 text-sm text-[#8A5A44]">{items.length ? "Tente outro termo ou assunto para encontrar o que procura." : "Estamos preparando conteúdos práticos para compartilhar com você."}</p>{hasFilters && <button type="button" onClick={() => { setQuery(""); setTopic(""); }} className="button-outline mt-5">Limpar filtros</button>}</div>}
            {!loading && !error && filtered.length > 0 && <div className="grid gap-5 md:grid-cols-2 lg:gap-7">{filtered.map((item, index) => <div key={item.tip.id} className={index === 0 && !hasFilters ? "md:col-span-2" : ""}><TipCard item={item} featured={index === 0 && !hasFilters} /></div>)}</div>}
          </div>
        </section>
      </main>
    </RecipeSiteChrome>
  );
}
