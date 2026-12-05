import { describe, expect, it } from "vitest";
import { hasMatchingRecipeRequestHash, hasRecipeIdempotencyKey } from "./recipeIdempotency";
import { createHash } from "node:crypto";
import { buildRecipeRequestHash, hasValidRecipeCoverMetadata } from "./recipesRoutes";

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


describe("hasValidRecipeCoverMetadata", () => {
  const validCover = {
    provider: "openverse",
    sourceImageUrl: "https://cdn.example.org/pastry-workbench.webp",
    sourcePageUrl: "https://source.example.org/photos/pastry-workbench",
    author: "Contribuidor",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    attributionText: "Foto de Contribuidor sob CC BY 4.0",
    verifiedFile: { width: 1600, height: 1200, mime: "image/webp", sha256: "a".repeat(64) },
    visualValidation: {
      match: true,
      confidence: 0.94,
      composition_ok: true,
      contains_people: false,
      contains_text_or_logo: false,
      provider: "gemini",
    },
  };

  it("accepts only a source-matched, licensed, visually approved WebP cover", () => {
    const bytes = Buffer.alloc(160, 23);
    const imageDataBase64 = bytes.toString("base64");
    const cover = {
      ...validCover,
      verifiedFile: {
        ...validCover.verifiedFile,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      },
    };
    expect(hasValidRecipeCoverMetadata(cover.sourceImageUrl, { cover }, imageDataBase64)).toBe(true);
    expect(hasValidRecipeCoverMetadata(cover.sourceImageUrl, { cover }, Buffer.alloc(160, 24).toString("base64"))).toBe(false);
  });

  it("rejects a different URL, missing receipt, or unavailable visual validation", () => {
    expect(hasValidRecipeCoverMetadata("https://other.example/image.webp", { cover: validCover })).toBe(false);
    const { verifiedFile: _verified, ...withoutReceipt } = validCover;
    expect(hasValidRecipeCoverMetadata(validCover.sourceImageUrl, { cover: withoutReceipt })).toBe(false);
    expect(hasValidRecipeCoverMetadata(validCover.sourceImageUrl, {
      cover: { ...validCover, visualValidation: { ...validCover.visualValidation, match: false } },
    })).toBe(false);
  });
});
