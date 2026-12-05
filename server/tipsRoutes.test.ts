import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hasAutomatedPublicationValidation, hasValidEditorialCover, hasPersistentEditorialCover } from "./tipsRoutes";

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
      sourceImageUrl: "https://images.pexels.com/photos/6035326/pexels-photo-6035326.jpeg",
      sourcePageUrl: "https://www.pexels.com/photo/person-checking-the-temperature-of-a-chocolate-icing-6035326/",
      author: "Anna Tarazevich",
      license: "Pexels License",
      licenseUrl: "https://www.pexels.com/license/",
      attributionText: "Foto: Anna Tarazevich / Pexels",
      verifiedFile: {
        width: 1600,
        height: 1200,
        mime: "image/webp",
        sha256: "a".repeat(64),
      },
      visualValidation: {
        match: true,
        confidence: 0.95,
        composition_ok: true,
        contains_people: false,
        contains_text_or_logo: false,
        provider: "gemini",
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

  it("requires the exact validated image bytes when a replacement upload is supplied", () => {
    const approvedBytes = Buffer.from("approved-webp-image-bytes-".repeat(12));
    const encoded = approvedBytes.toString("base64");
    const metadata = {
      cover: {
        ...pexelsMeta.cover,
        verifiedFile: {
          ...pexelsMeta.cover.verifiedFile,
          sha256: createHash("sha256").update(approvedBytes).digest("hex"),
        },
      },
    };
    expect(hasValidEditorialCover(
      pexelsMeta.cover.sourceImageUrl,
      "Pessoa mede a temperatura do chocolate com termômetro digital.",
      metadata,
      encoded,
    )).toBe(true);

    const alteredBytes = Buffer.from("altered-webp-image-bytes-".repeat(12));
    expect(hasValidEditorialCover(
      pexelsMeta.cover.sourceImageUrl,
      "Pessoa mede a temperatura do chocolate com termômetro digital.",
      metadata,
      alteredBytes.toString("base64"),
    )).toBe(false);
  });

  it("accepts a real validated Pixabay cover with attribution", () => {
    expect(hasValidEditorialCover(
      "https://cdn.pixabay.com/photo/2026/01/01/chocolate.jpg",
      "Chocolate em preparo sobre uma bancada de confeitaria.",
      {
        cover: {
          ...pexelsMeta.cover,
          sourceImageUrl: "https://cdn.pixabay.com/photo/2026/01/01/chocolate.jpg",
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


import { hasValidAgentHistoryToken, buildTipRequestHash, resolveTipsAgentToken } from "./tipsRoutes";

describe("hasValidAgentHistoryToken", () => {
  it("accepts only the configured bearer token", () => {
    expect(hasValidAgentHistoryToken("agent-secret", "agent-secret")).toBe(true);
    expect(hasValidAgentHistoryToken("wrong-secret", "agent-secret")).toBe(false);
    expect(hasValidAgentHistoryToken("agent-secret", "")).toBe(false);
    expect(hasValidAgentHistoryToken("", "agent-secret")).toBe(false);
  });
});

describe("hasPersistentEditorialCover", () => {
  it("requires validated Openverse provenance and a permanent Vercel Blob receipt", () => {
    const generationMeta = {
      cover: {
        provider: "openverse",
        sourceImageUrl: "https://images.example-cdn.org/pastry-workbench.webp",
        sourcePageUrl: "https://example.org/photo/123",
        author: "Contribuidor",
        license: "CC BY 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        attributionText: "Imagem de Contribuidor sob CC BY 4.0",
        verifiedFile: { width: 1600, height: 1200, mime: "image/webp", sha256: "a".repeat(64) },
        visualValidation: {
          match: true, confidence: 0.95, composition_ok: true,
          contains_people: false, contains_text_or_logo: false, provider: "gemini",
        },
        storage: {
          provider: "vercel_blob",
          url: "https://chocolicia.public.blob.vercel-storage.com/tips/dica.webp",
          pathname: "tips/dica/hash.webp",
          contentType: "image/webp",
          width: 1600,
          height: 1200,
          sha256: "b".repeat(64),
          bytes: 12345,
        },
      },
    };
    expect(hasPersistentEditorialCover(
      "https://chocolicia.public.blob.vercel-storage.com/tips/dica.webp",
      "Bancada organizada com utensílios de confeitaria.",
      generationMeta,
    )).toBe(true);
    expect(hasPersistentEditorialCover(
      "https://images.example-cdn.org/pastry-workbench.webp",
      "Bancada organizada com utensílios de confeitaria.",
      generationMeta,
    )).toBe(false);
  });
});


describe("buildTipRequestHash", () => {
  it("ignores server timestamps so an idempotent retry keeps the same hash", () => {
    const base = {
      title: "Como organizar a bancada",
      content: "Separe os utensílios e ingredientes antes de iniciar a produção.",
      agentIdempotencyKey: "tip-run-12345678",
    };
    expect(buildTipRequestHash({ ...base, publishedAt: "2026-12-05T11:00:00.000Z" }))
      .toBe(buildTipRequestHash({ ...base, publishedAt: "2026-12-05T11:05:00.000Z" }));
  });

  it("still detects a different editorial payload", () => {
    expect(buildTipRequestHash({ title: "Dica A", content: "Conteúdo A" }))
      .not.toBe(buildTipRequestHash({ title: "Dica B", content: "Conteúdo B" }));
  });
});


describe("resolveTipsAgentToken", () => {
  it("uses RECIPES_AGENT_TOKEN when TIPS_AGENT_TOKEN is missing or blank", () => {
    expect(resolveTipsAgentToken(undefined, " recipes-token ")).toBe("recipes-token");
    expect(resolveTipsAgentToken("   ", " recipes-token ")).toBe("recipes-token");
  });

  it("prefers a non-empty TIPS_AGENT_TOKEN", () => {
    expect(resolveTipsAgentToken(" tips-token ", "recipes-token")).toBe("tips-token");
  });

  it("returns empty when neither variable is configured", () => {
    expect(resolveTipsAgentToken(undefined, "  ")).toBe("");
  });
});
