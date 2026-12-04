import { describe, expect, it } from "vitest";
import { normalizePublicRecipeImageVariants, resolvePublicRecipeImageUrl } from "./recipeImageUrl";

describe("public recipe image URL recovery", () => {
  it("restores a filename-only cover from its original Pixabay provenance", () => {
    const original = "https://pixabay.com/get/example_1280.jpg";
    expect(resolvePublicRecipeImageUrl("example_1280.jpg", { cover: { sourceImageUrl: original } })).toBe(original);
  });

  it("prefers a persisted public Blob URL when the current value is relative", () => {
    const blob = "https://abc.public.blob.vercel-storage.com/recipes/cake.webp";
    expect(resolvePublicRecipeImageUrl("cake.webp", { cover: { storage: { url: blob }, sourceImageUrl: "https://pixabay.com/get/original.jpg" } })).toBe(blob);
  });

  it("preserves an already valid HTTPS cover URL", () => {
    const current = "https://pixabay.com/get/original.jpg";
    expect(resolvePublicRecipeImageUrl(current, { cover: { sourceImageUrl: "https://cdn.pixabay.com/other.jpg" } })).toBe(current);
  });

  it("drops relative variants so they cannot override the recovered cover", () => {
    expect(normalizePublicRecipeImageVariants({ w480: "cake-480.webp", w800: "https://cdn.example.com/cake-800.webp" })).toEqual({ w800: "https://cdn.example.com/cake-800.webp" });
  });
});
