import { ArrowUpRight } from "lucide-react";
import { contentHref, formatContentDate, type ContentItem } from "@/lib/content";

type Props = { item: ContentItem; featured?: boolean; compact?: boolean };

export default function ContentCard({ item, featured = false, compact = false }: Props) {
  const date = formatContentDate(item.publishedAt);
  const isTip = item.type === "dica";

  if (featured || compact) {
    const webpSrcSet = [
      item.coverImageVariants?.w480 && item.coverImageVariants.w480 + " 480w",
      item.coverImageVariants?.w800 && item.coverImageVariants.w800 + " 800w",
      item.coverImageVariants?.w1280 && item.coverImageVariants.w1280 + " 1280w",
    ].filter(Boolean).join(", ");
    const avifSrcSet = [
      item.coverImageVariants?.avif480 && item.coverImageVariants.avif480 + " 480w",
      item.coverImageVariants?.avif800 && item.coverImageVariants.avif800 + " 800w",
      item.coverImageVariants?.avif1280 && item.coverImageVariants.avif1280 + " 1280w",
    ].filter(Boolean).join(", ");
    const imageSizes = featured
      ? "(min-width: 768px) 66vw, 100vw"
      : "(min-width: 768px) 34vw, 50vw";
    const fallbackImage = featured
      ? item.coverImageVariants?.w1280 || item.coverImageVariants?.w800 || item.coverImageUrl
      : item.coverImageVariants?.w480 || item.coverImageVariants?.w800 || item.coverImageUrl;

    return (
      <a
        href={contentHref(item)}
        className={"recipe-card group relative block overflow-hidden rounded-2xl border border-[#D9A83E]/25 bg-[#FFF9F0] shadow-[0_16px_45px_rgba(58,36,29,.07)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D9A83E] " + (featured ? "recipe-card-featured" : "recipe-card-compact")}
        aria-label={(isTip ? "Ler dica: " : "Ver receita: ") + item.title}
      >
        <div className={"relative overflow-hidden bg-[#F3E5D0] " + (featured ? "aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[32rem]" : "aspect-[16/10]")}>
          {item.coverImageUrl ? (
            <picture className="absolute inset-0 block h-full w-full">
              {avifSrcSet && <source type="image/avif" srcSet={avifSrcSet} sizes={imageSizes} />}
              <img
                src={fallbackImage}
                srcSet={webpSrcSet || undefined}
                sizes={imageSizes}
                width={featured ? 1280 : 800}
                height={featured ? 960 : 500}
                alt={item.coverImageAlt || item.title}
                loading={featured ? "eager" : "lazy"}
                fetchPriority={featured ? "high" : "auto"}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
            </picture>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[#8A5A44]">Imagem indisponível</div>
          )}
        </div>
        <span className="recipe-category-chip absolute left-4 top-4 rounded-full border border-[#F3CD73]/60 px-3 py-1 text-[.65rem] font-semibold uppercase tracking-[.14em] text-[#F3CD73]">
          {isTip ? "Dica" : "Receita"}
        </span>
        <div className={"absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#3A241D]/90 via-[#3A241D]/25 to-transparent text-[#FFF9F0] " + (featured ? "p-4 md:p-5" : "p-4")}>
          {date && <time dateTime={item.publishedAt} className="text-[.65rem] text-[#FFF9F0]/75">{date}</time>}
          <h3 className={"mt-1 line-clamp-2 font-display font-medium leading-tight " + (featured ? "text-3xl md:text-5xl" : "text-lg md:text-xl")}>
            {item.title}
          </h3>
          <p className={featured
            ? "mt-2 line-clamp-2 max-w-3xl text-sm leading-6 text-[#FFF9F0]/80"
            : "mt-1 line-clamp-2 text-xs leading-4 text-[#FFF9F0]/80"
          }>
            {item.excerpt}
          </p>
        </div>
      </a>
    );
  }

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
      <div className="flex flex-col p-5 md:p-6">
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
