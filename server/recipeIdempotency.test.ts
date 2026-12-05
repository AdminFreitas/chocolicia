import { describe, expect, it } from "vitest";
import { hasMatchingRecipeRequestHash, hasRecipeIdempotencyKey } from "./recipeIdempotency";
import { buildRecipeRequestHash } from "./recipesRoutes";

describe("recipe request idempotency contract", () => {
  it("requires a stable request key", () => {
    expect(hasRecipeIdempotencyKey(undefined)).toBe(false);
    expect(hasRecipeIdempotencyKey("short")).toBe(false);
    expect(hasRecipeIdempotencyKey("request-key-001")).toBe(true);
  });

  it("accepts replay only when a stored hash exactly matches", () => {
    expect(hasMatchingRecipeRequestHash("abc123", "abc123")).toBe(true);
    expect(hasMatchingRecipeRequestHash("different", "abc123")).toBe(false);
    expect(hasMatchingRecipeRequestHash(null, "abc123")).toBe(false);
    expect(hasMatchingRecipeRequestHash(undefined, "abc123")).toBe(false);
    expect(hasMatchingRecipeRequestHash("", "abc123")).toBe(false);
  });
});


describe("buildRecipeRequestHash", () => {
  it("ignores server timestamps so an idempotent retry retains the same hash", () => {
    const base = { title: "Bolo de chocolate", content: "Receita completa", agentIdempotencyKey: "recipe-run-12345678" };
    expect(buildRecipeRequestHash({ ...base, publishedAt: "2026-12-05T11:00:00.000Z" }))
      .toBe(buildRecipeRequestHash({ ...base, publishedAt: "2026-12-05T11:10:00.000Z" }));
  });

  it("detects changed recipe content", () => {
    expect(buildRecipeRequestHash({ title: "Bolo A", content: "Conteúdo A" }))
      .not.toBe(buildRecipeRequestHash({ title: "Bolo B", content: "Conteúdo B" }));
  });
});
