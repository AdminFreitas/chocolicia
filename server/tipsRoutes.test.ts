import { describe, expect, it } from "vitest";
import { hasIndependentEditorialApproval, hasValidEditorialCover } from "./tipsRoutes";

describe("hasIndependentEditorialApproval", () => {
  it("accepts a positive review from a different model family", () => {
    expect(hasIndependentEditorialApproval({
      editorial: {
        automated_validation: "approved",
        review: {
          approved: true,
          family: "openai-gpt-oss",
          generatorFamily: "google-gemini",
          reviewVersion: "chocolicia-tip-review-1.0.0",
        },
      },
    })).toBe(true);
  });

  it("rejects missing review evidence", () => {
    expect(hasIndependentEditorialApproval({ editorial: { automated_validation: "approved" } })).toBe(false);
    expect(hasIndependentEditorialApproval(null)).toBe(false);
  });

  it("rejects approval from the same model family", () => {
    expect(hasIndependentEditorialApproval({
      editorial: {
        review: {
          approved: true,
          family: "google-gemini",
          generatorFamily: "google-gemini",
          reviewVersion: "chocolicia-tip-review-1.0.0",
        },
      },
    })).toBe(false);
  });

  it("rejects a negative or malformed review", () => {
    expect(hasIndependentEditorialApproval({
      editorial: {
        review: {
          approved: false,
          family: "openai-gpt-oss",
          generatorFamily: "google-gemini",
          reviewVersion: "chocolicia-tip-review-1.0.0",
        },
      },
    })).toBe(false);
  });
});


describe("hasValidEditorialCover", () => {
  const pexelsMeta = {
    cover: {
      provider: "pexels",
      sourcePageUrl: "https://www.pexels.com/photo/person-checking-the-temperature-of-a-chocolate-icing-6035326/",
      author: "Anna Tarazevich",
      license: "Pexels License",
      licenseUrl: "https://www.pexels.com/license/",
      attributionText: "Foto: Anna Tarazevich / Pexels",
      verifiedFile: {
        width: 1600,
        height: 1200,
        mime: "image/jpeg",
        sha256: "a".repeat(64),
      },
    },
  };

  it("accepts a real validated Pexels cover with attribution", () => {
    expect(hasValidEditorialCover(
      "https://images.pexels.com/photos/6035326/pexels-photo-6035326.jpeg",
      "Pessoa mede a temperatura do chocolate com termômetro digital.",
      pexelsMeta,
    )).toBe(true);
  });

  it("accepts a real validated Pixabay cover with attribution", () => {
    expect(hasValidEditorialCover(
      "https://cdn.pixabay.com/photo/2026/01/01/chocolate.jpg",
      "Chocolate em preparo sobre uma bancada de confeitaria.",
      {
        cover: {
          ...pexelsMeta.cover,
          provider: "pixabay",
          sourcePageUrl: "https://pixabay.com/photos/chocolate-dessert-12345/",
          license: "Pixabay Content License",
          licenseUrl: "https://pixabay.com/service/terms/",
        },
      },
    )).toBe(true);
  });

  it("rejects missing image, alt text or provenance", () => {
    expect(hasValidEditorialCover(null, "Texto alternativo suficiente.", pexelsMeta)).toBe(false);
    expect(hasValidEditorialCover("https://images.pexels.com/photo.jpg", "", pexelsMeta)).toBe(false);
    expect(hasValidEditorialCover(
      "https://images.pexels.com/photo.jpg",
      "Texto alternativo suficiente.",
      { cover: { provider: "pexels" } },
    )).toBe(false);
  });

  it("rejects insecure and cross-provider image URLs", () => {
    expect(hasValidEditorialCover(
      "http://images.pexels.com/photo.jpg",
      "Texto alternativo suficiente.",
      pexelsMeta,
    )).toBe(false);
    expect(hasValidEditorialCover(
      "https://evil.example/photo.jpg",
      "Texto alternativo suficiente.",
      pexelsMeta,
    )).toBe(false);
  });

  it("rejects a cover without an image file verification receipt", () => {
    const { verifiedFile: _verifiedFile, ...unverified } = pexelsMeta.cover;
    expect(hasValidEditorialCover(
      "https://images.pexels.com/photo.jpg",
      "Texto alternativo suficiente.",
      { cover: unverified },
    )).toBe(false);
  });
});
