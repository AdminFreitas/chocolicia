import { ArrowUpRight } from "lucide-react";
import { contentHref, formatContentDate, type ContentItem } from "@/lib/content";

type Props = { item: ContentItem };

export default function ContentCard({ item }: Props) {
  const date = formatContentDate(item.publishedAt);
  const isTip = item.type === "dica";

  return (
    <a
      href={contentHref(item)}
      className="group block h-full overflow-hidden rounded-2xl border border-[#D9A83E]/25 bg-[#FFF9F0] shadow-[0_12px_36px_rgba(58,36,29,.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_44px_rgba(58,36,29,.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9A83E]"
      aria-label={(isTip ? "Ler dica: " : "Ver receita: ") + item.title}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[#F3E5D0]">
        {item.coverImageUrl ? (
          <picture className="absolute inset-0 block h-full w-full">
            {item.coverImageVariants?.avif800 && <source type="image/avif" srcSet={item.coverImageVariants.avif800} />}
            <img
              src={item.coverImageVariants?.w800 || item.coverImageUrl}
              alt={item.coverImageAlt || item.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          </picture>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#8A5A44]">Imagem indisponível</div>
        )}
        <span className="absolute left-4 top-4 rounded-full border border-[#F3CD73]/60 bg-[#3A241D]/85 px-3 py-1.5 text-[.65rem] font-bold uppercase tracking-[.12em] text-[#F3CD73]">
          {isTip ? "Dica" : "Receita"}
        </span>
      </div>
      <div className="flex h-[calc(100%-auto)] flex-col p-5 md:p-6">
        {date && <time dateTime={item.publishedAt} className="text-xs text-[#8A5A44]">{date}</time>}
        <h3 className="mt-2 line-clamp-2 font-display text-2xl font-medium leading-tight text-[#5A3428]">{item.title}</h3>
        <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#8A5A44]">{item.excerpt}</p>
        <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#5A3428] underline decoration-[#D9A83E]/80 underline-offset-4">
          {isTip ? "Ler dica" : "Ver receita"} <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </a>
  );
}
