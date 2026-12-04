import { describe, expect, it } from "vitest";
import { RECIPE_CATEGORIES, RECIPE_TAXONOMY, recipeImageUrlSchema, recipeInputSchema, recipeListQuerySchema } from "./recipes";

describe("recipe taxonomy", () => {
  it("keeps the known main categories unique", () => {
    expect(new Set(RECIPE_CATEGORIES).size).toBe(RECIPE_CATEGORIES.length);
  });

  it("only exposes subcategories belonging to their category", () => {
    for (const category of RECIPE_CATEGORIES) {
      const subcategories = RECIPE_TAXONOMY[category];
      expect(subcategories.length).toBeGreaterThan(0);
      expect(new Set(subcategories.map((item) => item.slug)).size).toBe(subcategories.length);
    }
  });

  it("accepts subcategory filters in list queries", () => {
    expect(recipeListQuerySchema.parse({
      category: "Bolos",
      subcategorySlug: "bolos-de-chocolate",
    })).toMatchObject({
      category: "Bolos",
      subcategorySlug: "bolos-de-chocolate",
    });
  });

  it("requires standard recipe fields", () => {
    expect(recipeInputSchema.safeParse({ title: "teste" }).success).toBe(false);
  });
});


describe("recipe image URL contract", () => {
  it("accepts absolute public HTTPS image URLs", () => {
    expect(recipeImageUrlSchema.safeParse("https://cdn.example.com/recipes/cake.webp").success).toBe(true);
  });

  it("rejects filename-only and relative image paths", () => {
    expect(recipeImageUrlSchema.safeParse("g97e315f-image_1280.jpg").success).toBe(false);
    expect(recipeImageUrlSchema.safeParse("/recipes/cake.webp").success).toBe(false);
  });

  it("rejects insecure HTTP image URLs", () => {
    expect(recipeImageUrlSchema.safeParse("http://cdn.example.com/cake.jpg").success).toBe(false);
  });
});
