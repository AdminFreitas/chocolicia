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

  it("sorts mixed content by publication date and stable tie-breakers", () => {
    const items = [
      { cursorAt: "2026-12-04 10:00:00+00", type: "receita" as const, id: recipeId },
      { cursorAt: "2026-12-05 10:00:00+00", type: "receita" as const, id: recipeId },
      { cursorAt: "2026-12-05 10:00:00+00", type: "dica" as const, id: tipId },
    ];
    expect(sortUnifiedContentItems(items)).toEqual([items[2], items[1], items[0]]);
  });
});
