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
      className="fixed bottom-40 right-4 z-[39] flex w-[min(26rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#D9A83E]/45 bg-[#FFF9F0] text-[#5A3428] shadow-[0_18px_55px_rgba(58,36,29,0.28)] md:bottom-6 md:right-24"
    >
      <img
        src={promotionCampaign.image}
        alt={promotionCampaign.imageAlt}
        className="w-[6.5rem] shrink-0 self-stretch object-cover sm:w-32"
        loading="lazy"
        decoding="async"
      />
      <div className="min-w-0 flex-1 p-3 pr-9 sm:p-4 sm:pr-10">
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#9A6B28]">
          Chocolícia · {promotionCampaign.name}
        </p>
        <h2 id="promotion-popup-title" className="mt-1 font-display text-lg leading-tight sm:text-xl">
          {promotionCampaign.discountValue} {promotionCampaign.discountLabel}
        </h2>
        <p id="promotion-popup-description" className="mt-1 text-xs leading-relaxed text-[#765344] sm:text-sm">
          {promotionCampaign.description}
        </p>
        <p className="mt-1 text-[0.68rem] font-medium text-[#8A5A44]">
          {promotionCampaign.deadlineDescription}
        </p>
        <a
          href="https://www.chocolicia.site/promocao"
          className="mt-3 inline-flex min-h-10 items-center justify-center rounded-full bg-[#D9A83E] px-4 py-2 text-xs font-bold tracking-[0.08em] text-[#3A241D] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#E4B957] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5A3428]"
        >
          {promotionCampaign.ctaLabel}
        </a>
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Fechar promoção"
        className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full text-[#765344] transition hover:bg-[#F3E5D0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5A3428]"
      >
        <X size={17} aria-hidden="true" />
      </button>
    </aside>
  );
}
