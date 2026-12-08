import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import ContentCard from "@/components/ContentCard";
import { fetchContent, type ContentItem } from "@/lib/content";

export default function RecentRecipesSection() {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchContent({ type: "all", limit: 3 }, controller.signal)
      .then((page) => setItems(page.items))
      .catch((reason: unknown) => {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) setError(true);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  return (
    <section id="receitas-recentes" data-reveal className="reveal bg-[#F3E5D0]/45 px-4 py-12 md:px-6 md:py-16 lg:px-8 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4 md:mb-9">
          <div>
            <p className="eyebrow mb-3">Da nossa cozinha para a sua</p>
            <h2 className="section-title">Receitas e Dicas da Chocolícia</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#8A5A44]">As publicações mais recentes, com receitas, técnicas e orientações para a confeitaria.</p>
          </div>
          <a href="/receitas" className="text-cta">Ver todas <ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
        </div>

        {loading && <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-label="Carregando publicações recentes" aria-busy="true">{[0,1,2].map((item) => <div key={item} className="overflow-hidden rounded-2xl border border-[#D9A83E]/20 bg-[#FFF9F0]"><div className="recipe-skeleton aspect-[16/10]" /><div className="space-y-3 p-5"><div className="recipe-skeleton h-3 w-1/3 rounded" /><div className="recipe-skeleton h-6 w-4/5 rounded" /><div className="recipe-skeleton h-4 w-full rounded" /></div></div>)}</div>}
        {error && <div className="rounded-xl border border-[#D9A83E]/30 bg-[#FFF9F0] p-5 text-sm text-[#8A5A44]" role="status">As publicações recentes não estão disponíveis neste momento. <a href="/receitas" className="font-semibold underline underline-offset-4">Visitar a central de conteúdos</a>.</div>}
        {!loading && !error && items.length === 0 && <div className="rounded-xl border border-dashed border-[#D9A83E]/50 bg-[#FFF9F0]/70 p-8 text-center text-sm text-[#8A5A44]">Em breve, novos conteúdos feitos com carinho.</div>}
        {!loading && !error && items.length > 0 && <div className="grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3 md:gap-6">{items.map((item) => <ContentCard key={item.type + ":" + item.id} item={item} />)}</div>}
      </div>
    </section>
  );
}
