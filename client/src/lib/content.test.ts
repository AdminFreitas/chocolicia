import { describe, expect, it } from "vitest";
import { contentHref } from "./content";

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
