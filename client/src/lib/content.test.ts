import { describe, expect, it } from "vitest";
import { contentHref, parseContentFilters } from "./content";

describe("contentHref", () => {
  it("preserves recipe detail URLs", () => {
    expect(contentHref({ type: "receita", slug: "bolo-de-chocolate" }))
      .toBe("/receitas/bolo-de-chocolate");
  });

  it("preserves tip detail URLs", () => {
    expect(contentHref({ type: "dica", slug: "termometro-culinario" }))
      .toBe("/dicas/termometro-culinario");
  });
});

describe("parseContentFilters", () => {
  it("reads the Dicas tab from the central page URL", () => {
    expect(parseContentFilters("?tipo=dicas&assunto=equipamentos-uso")).toEqual({
      type: "dicas",
      category: "",
      subcategory: "",
      subcategorySlug: "",
      topicSlug: "equipamentos-uso",
    });
  });

  it("continues to recognize legacy recipe category URLs", () => {
    expect(parseContentFilters("?category=Bolos&subcategory=Bolos%20recheados&subcategorySlug=bolos-recheados")).toEqual({
      type: "receitas",
      category: "Bolos",
      subcategory: "Bolos recheados",
      subcategorySlug: "bolos-recheados",
      topicSlug: "",
    });
  });

  it("defaults to the combined feed when no filter is supplied", () => {
    expect(parseContentFilters("")).toEqual({
      type: "all",
      category: "",
      subcategory: "",
      subcategorySlug: "",
      topicSlug: "",
    });
  });
});
