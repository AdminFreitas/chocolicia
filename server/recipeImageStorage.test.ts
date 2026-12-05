import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";

import { persistRecipeCoverBase64 } from "./recipeImageStorage";

const fetchMock = vi.fn();
const blobUrl = "https://chocolicia.public.blob.vercel-storage.com/recipes/test.webp";

async function imageBase64(width = 1280, height = 720) {
  const bytes = await sharp({
    create: { width, height, channels: 3, background: { r: 180, g: 110, b: 70 } },
  }).jpeg().toBuffer();
  return bytes.toString("base64");
}

describe("persistRecipeCoverBase64", () => {
  beforeEach(() => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_storeid_testtoken");
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ url: blobUrl }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("normalizes and uploads a public WebP image with content-addressed path", async () => {
    const result = await persistRecipeCoverBase64(await imageBase64(), "bolo-de-chocolate");

    expect(result.url).toBe(blobUrl);
    expect(result.pathname.startsWith("recipes/bolo-de-chocolate/")).toBe(true);
    expect(result.pathname.endsWith(".webp")).toBe(true);
    expect(result.contentType).toBe("image/webp");
    expect(result.width).toBe(1280);
    expect(result.height).toBe(720);
    expect(result.bytes).toBeLessThanOrEqual(2_000_000);
    expect(result.sha256).toHaveLength(64);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("https://vercel.com/api/blob/?pathname=");
    expect(init).toMatchObject({
      method: "PUT",
      headers: expect.objectContaining({
        "x-vercel-blob-access": "public",
        "x-add-random-suffix": "0",
        "x-allow-overwrite": "1",
        "x-content-type": "image/webp",
        "x-api-version": "13",
      }),
    });
  });

  it("preserves the exact WebP bytes that were already approved", async () => {
    const approvedBytes = await sharp({
      create: { width: 1280, height: 720, channels: 3, background: { r: 120, g: 80, b: 40 } },
    }).webp({ quality: 82 }).toBuffer();

    const result = await persistRecipeCoverBase64(
      approvedBytes.toString("base64"),
      "dica-termometro-temperagem",
      "tips",
    );

    const [, init] = fetchMock.mock.calls[0];
    expect(Buffer.from(init.body).equals(approvedBytes)).toBe(true);
    expect(result.sha256).toBe(createHash("sha256").update(approvedBytes).digest("hex"));
    expect(result.bytes).toBe(approvedBytes.byteLength);
  });

  it("stores tip covers in a separate content-addressed Blob prefix", async () => {
    const result = await persistRecipeCoverBase64(await imageBase64(), "dica-organizacao-da-bancada", "tips");
    expect(result.pathname.startsWith("tips/dica-organizacao-da-bancada/")).toBe(true);
    expect(result.pathname.endsWith(".webp")).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(String(fetchMock.mock.calls[0][0])).toContain("pathname=tips%2Fdica-organizacao-da-bancada");
  });

  it("stores tip covers under a separate content-addressed prefix", async () => {
    const result = await persistRecipeCoverBase64(await imageBase64(), "dica-organizacao-da-bancada", "tips");
    expect(result.pathname.startsWith("tips/dica-organizacao-da-bancada/")).toBe(true);
    expect(result.pathname.endsWith(".webp")).toBe(true);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(String(fetchMock.mock.calls[0][0])).toContain("pathname=tips%2Fdica-organizacao-da-bancada");
  });

  it("rejects a non-image payload before upload", async () => {
    await expect(persistRecipeCoverBase64(Buffer.from("not-an-image").toString("base64"), "bolo"))
      .rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects portrait images before upload", async () => {
    await expect(persistRecipeCoverBase64(await imageBase64(720, 1280), "bolo"))
      .rejects.toThrow("recipe_image_dimensions_invalid");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fails closed when the Blob token is missing", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
    await expect(persistRecipeCoverBase64(await imageBase64(), "bolo"))
      .rejects.toThrow("recipe_image_storage_unconfigured");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
