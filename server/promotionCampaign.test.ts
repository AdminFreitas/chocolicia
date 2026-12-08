import { describe, expect, it } from "vitest";
import {
  getScrollProgress,
  isPromotionActive,
  promotionCampaign,
} from "../client/src/lib/promotionCampaign";

describe("promotion campaign popup data", () => {
  it("uses the active campaign deadline and promotion details", () => {
    expect(promotionCampaign.name).toBe("Promoção de Natal");
    expect(promotionCampaign.discountValue).toBe("25%");
    expect(promotionCampaign.image).toBe("/images/promocao/hero.webp");
    expect(isPromotionActive(new Date("2026-12-08T12:00:00-03:00").getTime())).toBe(true);
  });

  it("does not advertise an expired campaign", () => {
    expect(isPromotionActive(new Date("2026-12-23T00:00:00-03:00").getTime())).toBe(false);
  });
});

describe("promotion popup scroll threshold", () => {
  it("calculates progress against the scrollable page height", () => {
    expect(getScrollProgress(350, 500, 1500)).toBe(0.35);
    expect(getScrollProgress(349, 500, 1500)).toBeCloseTo(0.349);
  });

  it("clamps progress and handles pages without scroll", () => {
    expect(getScrollProgress(-10, 500, 1500)).toBe(0);
    expect(getScrollProgress(2000, 500, 1500)).toBe(1);
    expect(getScrollProgress(0, 500, 500)).toBe(0);
  });
});
