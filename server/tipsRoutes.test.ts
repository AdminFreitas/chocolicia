import { describe, expect, it } from "vitest";
import { hasAutomatedPublicationValidation, hasValidEditorialCover } from "./tipsRoutes";

describe("hasAutomatedPublicationValidation", () => {
  it("accepts automatic publication after deterministic validation", () => {
    expect(hasAutomatedPublicationValidation({
      validators_version: "culinary-content-2.0.0",
      editorial: {
        automated_validation: "passed",
        publication_mode: "automatic",
      },
    })).toBe(true);
  });

  it("does not require or read an editorial review object", () => {
    expect(hasAutomatedPublicationValidation({
      editorial: {
        automated_validation: "passed",
        publication_mode: "automatic",
      },
    })).toBe(true);
    expect(hasAutomatedPublicationValidation({
      editorial: {
        automated_validation: "passed",
        publication_mode: "automatic",
        review: { approved: false },
      },
    })).toBe(true);
  });

  it("rejects missing or incomplete automatic validation metadata", () => {
    expect(hasAutomatedPublicationValidation(null)).toBe(false);
    expect(hasAutomatedPublicationValidation({ editorial: { automated_validation: "pending" } })).toBe(false);
    expect(hasAutomatedPublicationValidation({
      editorial: { automated_validation: "passed", publication_mode: "manual" },
    })).toBe(false);
    expect(hasAutomatedPublicationValidation({
      editorial: { review: { approved: true } },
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


import { hasValidAgentHistoryToken } from "./tipsRoutes";

describe("hasValidAgentHistoryToken", () => {
  it("accepts only the configured bearer token", () => {
    expect(hasValidAgentHistoryToken("agent-secret", "agent-secret")).toBe(true);
    expect(hasValidAgentHistoryToken("wrong-secret", "agent-secret")).toBe(false);
    expect(hasValidAgentHistoryToken("agent-secret", "")).toBe(false);
    expect(hasValidAgentHistoryToken("", "agent-secret")).toBe(false);
  });
});
