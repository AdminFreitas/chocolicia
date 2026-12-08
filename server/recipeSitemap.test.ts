import { beforeEach, describe, expect, it, vi } from "vitest";

const { getPublishedRecipeSlugs, getPublishedTipSlugs } = vi.hoisted(() => ({
  getPublishedRecipeSlugs: vi.fn(),
  getPublishedTipSlugs: vi.fn(),
}));

vi.mock("./recipeDb", () => ({ getPublishedRecipeSlugs }));
vi.mock("./tipsDb", () => ({ getPublishedTipSlugs }));

import { generateRecipesSitemap } from "./recipeSitemap";

describe("unified content sitemap", () => {
  beforeEach(() => {
    getPublishedRecipeSlugs.mockResolvedValue([
      { slug: "bolo-de-chocolate", updatedAt: new Date("2026-12-08T10:00:00.000Z") },
    ]);
    getPublishedTipSlugs.mockResolvedValue([
      { slug: "termometro-culinario", updatedAt: new Date("2026-12-07T10:00:00.000Z") },
    ]);
  });

  it("removes the retired Dicas index but preserves individual recipe and tip URLs", async () => {
    const sitemap = await generateRecipesSitemap();

    expect(sitemap).toContain("https://www.chocolicia.site/receitas</loc>");
    expect(sitemap).not.toContain("<loc>https://www.chocolicia.site/dicas</loc>");
    expect(sitemap).toContain("https://www.chocolicia.site/receitas/bolo-de-chocolate</loc>");
    expect(sitemap).toContain("https://www.chocolicia.site/dicas/termometro-culinario</loc>");
  });
});
