import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useLocation } from "wouter";
import {
  getScrollProgress,
  isPromotionActive,
  promotionCampaign,
  PROMOTION_POPUP_SESSION_KEY,
} from "@/lib/promotionCampaign";
import { usePromotionCountdown } from "@/lib/promotionCountdown";

const SCROLL_THRESHOLD = 0.35;

function hasBeenShownThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(PROMOTION_POPUP_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function markShownThisSession(): void {
  try {
    window.sessionStorage.setItem(PROMOTION_POPUP_SESSION_KEY, "1");
  } catch {
    // The in-memory ref still prevents repeated display during this app session.
  }
}

export default function PromotionPopup() {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const shownInMemory = useRef(false);
  const remaining = usePromotionCountdown();
  const isPromotionPage = ["/promocao", "/promocoes"].includes(location.split("?")[0]);
  const campaignActive = !remaining.ended && isPromotionActive();

  useEffect(() => {
    setOpen(false);
    if (isPromotionPage || !campaignActive || shownInMemory.current || hasBeenShownThisSession()) {
      return;
    }

    const checkScroll = () => {
      if (shownInMemory.current || hasBeenShownThisSession()) return;
      const progress = getScrollProgress(
        window.scrollY,
        window.innerHeight,
        document.documentElement.scrollHeight,
      );
      if (progress >= SCROLL_THRESHOLD) {
        shownInMemory.current = true;
        markShownThisSession();
        setOpen(true);
      }
    };

    window.addEventListener("scroll", checkScroll, { passive: true });
    return () => window.removeEventListener("scroll", checkScroll);
  }, [location, isPromotionPage, campaignActive]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  useEffect(() => {
    if (!campaignActive) setOpen(false);
  }, [campaignActive]);

  if (!open || isPromotionPage || !campaignActive) return null;

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="promotion-popup-title"
      aria-describedby="promotion-popup-description"
      className="fixed bottom-40 right-4 z-[39] flex h-56 w-[min(30rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#D9A83E]/45 bg-[#FFF9F0] text-[#5A3428] shadow-[0_18px_55px_rgba(58,36,29,0.28)] sm:h-60 md:bottom-6 md:right-24"
    >
      <div className="relative h-full w-[55%] shrink-0 basis-[55%] overflow-hidden bg-[#F3E5D0]">
        <img
          src={promotionCampaign.image}
          alt={promotionCampaign.imageAlt}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="flex h-full min-w-0 w-[45%] basis-[45%] flex-col justify-center gap-1.5 overflow-hidden px-2.5 py-3 sm:gap-2 sm:px-4">
        <p className="line-clamp-2 text-[0.58rem] font-semibold uppercase leading-tight tracking-[0.1em] text-[#9A6B28] sm:text-[0.65rem]">
          {promotionCampaign.name}
        </p>
        <h2 id="promotion-popup-title" className="font-display text-xl font-semibold leading-none sm:text-2xl">
          {promotionCampaign.discountValue} {promotionCampaign.discountLabel}
        </h2>
        <p id="promotion-popup-description" className="line-clamp-2 text-[0.66rem] leading-snug text-[#765344] sm:text-xs">
          {promotionCampaign.description}
        </p>
        <p className="line-clamp-2 text-[0.6rem] font-medium leading-tight text-[#8A5A44] sm:text-[0.68rem]">
          {promotionCampaign.deadlineDescription}
        </p>
        <a
          href="https://www.chocolicia.site/promocao"
          className="mt-1 inline-flex min-h-9 w-full items-center justify-center rounded-full bg-[#D9A83E] px-1.5 py-2 text-[0.58rem] font-bold tracking-[0.04em] text-[#3A241D] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#E4B957] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5A3428] sm:text-[0.68rem] sm:tracking-[0.08em]"
        >
          {promotionCampaign.ctaLabel}
        </a>
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Fechar promoção"
        className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-[#FFF9F0]/90 text-[#765344] shadow-sm transition hover:bg-[#F3E5D0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5A3428]"
      >
        <X size={17} aria-hidden="true" />
      </button>
    </aside>
  );
}
