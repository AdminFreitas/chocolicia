import { describe, expect, it } from "vitest";
import {
  decodeUnifiedContentCursor,
  encodeUnifiedContentCursor,
  sortUnifiedContentItems,
} from "./contentFeed";

const recipeId = "11111111-1111-4111-8111-111111111111";
const tipId = "22222222-2222-4222-8222-222222222222";

describe("unified content feed", () => {
  it("round-trips a keyset cursor without changing its source or timestamp", () => {
    const cursor = { at: "2026-12-05 17:50:13.123456+00", type: "dica" as const, id: tipId };
    expect(decodeUnifiedContentCursor(encodeUnifiedContentCursor(cursor))).toEqual(cursor);
  });

  it("rejects malformed cursors", () => {
    expect(() => decodeUnifiedContentCursor("not-a-cursor")).toThrow("Cursor inválido");
    expect(() => decodeUnifiedContentCursor("")).toThrow("Cursor inválido");
  });

  it("sorts mixed content by date, then source, then descending UUID", () => {
    const olderRecipe = { cursorAt: "2026-12-04T10:00:00.000000Z", type: "receita" as const, id: recipeId };
    const newerRecipe = { cursorAt: "2026-12-05T10:00:00.000000Z", type: "receita" as const, id: recipeId };
    const sameTimeHigherId = { cursorAt: "2026-12-05T10:00:00.000000Z", type: "receita" as const, id: "ffffffff-ffff-4fff-8fff-ffffffffffff" };
    const sameTimeTip = { cursorAt: "2026-12-05T10:00:00.000000Z", type: "dica" as const, id: tipId };
    const items = [olderRecipe, newerRecipe, sameTimeTip, sameTimeHigherId];

    expect(sortUnifiedContentItems(items)).toEqual([
      sameTimeTip,
      sameTimeHigherId,
      newerRecipe,
      olderRecipe,
    ]);
  });

  it("rejects timestamps that are not in the server cursor format", () => {
    const malformed = Buffer.from(JSON.stringify({
      at: "next week",
      type: "dica",
      id: tipId,
    })).toString("base64url");
    expect(() => decodeUnifiedContentCursor(malformed)).toThrow("Cursor inválido");
  });
});
