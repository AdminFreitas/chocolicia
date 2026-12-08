export const promotionCampaign = {
  id: "natal-2026",
  name: "Promoção de Natal",
  heroTitle: "Um Natal mais doce na sua mesa",
  description:
    "Aproveite 25% de desconto na promoção de Natal da Chocolícia. Consulte pelo WhatsApp os produtos participantes e as condições.",
  announcement:
    "Promoção de Natal Chocolícia. Encomendas até 22/12/2026 ou enquanto durarem os estoques.",
  discountValue: "25%",
  discountLabel: "OFF",
  expiredBadge: "Natal",
  expiredHeading: "Um Natal feito com afeto",
  expiredDescription:
    "A campanha de Natal 2026 foi encerrada. Fale com a equipe para conhecer os produtos e as próximas novidades.",
  deadline: "2026-12-22T23:59:59-03:00",
  deadlineLabel: "22/12/2026",
  deadlineShortLabel: "Até 22 de dezembro",
  deadlineDescription:
    "Válida até 22/12/2026 ou enquanto durarem os estoques.",
  expiredDeadlineDescription: "Consulte a equipe sobre as opções atuais.",
  image: "/images/promocao/hero.webp",
  imageAlt: "Chocotone artesanal de chocolate em uma mesa natalina",
  whatsappMessage:
    "Olá, Chocolícia! Quero saber sobre a promoção de Natal de 2026 e os produtos participantes.",
  ctaLabel: "VER PROMOÇÃO",
} as const;

export function isPromotionActive(now: number = Date.now()): boolean {
  return new Date(promotionCampaign.deadline).getTime() > now;
}

export function getScrollProgress(
  scrollY: number,
  viewportHeight: number,
  documentHeight: number,
): number {
  const scrollableHeight = Math.max(0, documentHeight - viewportHeight);
  if (scrollableHeight === 0) return 0;
  return Math.min(1, Math.max(0, scrollY / scrollableHeight));
}

export const PROMOTION_POPUP_SESSION_KEY = "chocolicia:promotion-popup:shown";
