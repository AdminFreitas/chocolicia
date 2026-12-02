import { describe, expect, it } from "vitest";
import { hasIndependentEditorialApproval } from "./tipsRoutes";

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
