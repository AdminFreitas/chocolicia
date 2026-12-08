import { describe, expect, it } from "vitest";
import { parseStoredCookieConsent } from "./cookieConsent";

const now = Date.parse("2026-12-08T12:00:00.000Z");

function storedConsent(analytics: boolean, expiresAt = "2027-06-06T12:00:00.000Z") {
  return JSON.stringify({
    version: 1,
    analytics,
    updatedAt: "2026-12-08T12:00:00.000Z",
    expiresAt,
  });
}

describe("cookie consent storage", () => {
  it("reads a valid analytics opt-in", () => {
    expect(parseStoredCookieConsent(storedConsent(true), now)?.analytics).toBe(true);
  });

  it("preserves an explicit rejection", () => {
    expect(parseStoredCookieConsent(storedConsent(false), now)?.analytics).toBe(false);
  });

  it("rejects an expired preference so the visitor can choose again", () => {
    expect(parseStoredCookieConsent(storedConsent(true, "2026-12-07T12:00:00.000Z"), now)).toBeNull();
  });

  it("rejects malformed JSON and unsupported consent versions", () => {
    expect(parseStoredCookieConsent("{", now)).toBeNull();
    expect(parseStoredCookieConsent(JSON.stringify({
      version: 2,
      analytics: true,
      updatedAt: "2026-12-08T12:00:00.000Z",
      expiresAt: "2027-06-06T12:00:00.000Z",
    }), now)).toBeNull();
  });

  it("rejects records with missing or invalid fields", () => {
    expect(parseStoredCookieConsent(JSON.stringify({
      version: 1,
      analytics: "yes",
      updatedAt: "2026-12-08T12:00:00.000Z",
      expiresAt: "2027-06-06T12:00:00.000Z",
    }), now)).toBeNull();
  });
});
