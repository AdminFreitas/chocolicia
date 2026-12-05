import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";

const MAX_BASE64_CHARS = 3_600_000;
const MAX_INPUT_BYTES = 2_700_000;
const MAX_STORED_BYTES = 2_000_000;
const MAX_PIXELS = 40_000_000;
const CACHE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export type PersistedRecipeCover = {
  url: string;
  pathname: string;
  contentType: "image/webp";
  width: number;
  height: number;
  bytes: number;
  sha256: string;
};

function decodeBase64Image(encoded: string): Buffer {
  if (typeof encoded !== "string" || encoded.length < 100 || encoded.length > MAX_BASE64_CHARS) {
    throw new Error("cover_image_payload_invalid");
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) {
    throw new Error("cover_image_base64_invalid");
  }
  const bytes = Buffer.from(encoded, "base64");
  if (!bytes.length || bytes.length > MAX_INPUT_BYTES || bytes.toString("base64") !== encoded) {
    throw new Error("cover_image_bytes_invalid");
  }
  return bytes;
}

export async function persistRecipeCoverBase64(
  encoded: string,
  slug: string,
  collection: "recipes" | "tips" = "recipes",
): Promise<PersistedRecipeCover> {
  const token = process.env.BLOB_READ_WRITE_TOKEN ?? "";
  if (!token) {
    throw new Error("recipe_image_storage_unconfigured");
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("recipe_image_slug_invalid");
  }

  const input = decodeBase64Image(encoded);
  const inputMeta = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
  if (!["jpeg", "png", "webp"].includes(inputMeta.format ?? "")) {
    throw new Error("recipe_image_format_invalid");
  }
  if (!Number.isInteger(inputMeta.width) || !Number.isInteger(inputMeta.height)
      || (inputMeta.width ?? 0) < 1280 || (inputMeta.height ?? 0) < 1
      || (inputMeta.width ?? 0) < (inputMeta.height ?? 0)) {
    throw new Error("recipe_image_dimensions_invalid");
  }

  // Quando o agente já validou um WebP, preserve os bytes aprovados.
  // Reencodar aqui alteraria o SHA-256 depois da validação visual.
  let output: Buffer | undefined;
  if (inputMeta.format === "webp") {
    if (input.byteLength > MAX_STORED_BYTES) {
      throw new Error("approved_webp_exceeds_storage_limit");
    }
    output = input;
  } else {
    for (const quality of [84, 78, 72, 66]) {
      output = await sharp(input, { limitInputPixels: MAX_PIXELS })
        .rotate()
        .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
        .webp({ quality, effort: 5 })
        .toBuffer();
      if (output.byteLength <= MAX_STORED_BYTES) break;
    }
  }
  if (!output || output.byteLength > MAX_STORED_BYTES) {
    throw new Error("recipe_image_too_large_after_optimization");
  }

  const outputMeta = await sharp(output).metadata();
  const width = outputMeta.width ?? 0;
  const height = outputMeta.height ?? 0;
  if (width < 1280 || height < 1 || width < height || outputMeta.format !== "webp") {
    throw new Error("recipe_image_optimized_validation_failed");
  }

  const sha256 = createHash("sha256").update(output).digest("hex");
  const pathname = collection + "/" + slug + "/" + sha256 + ".webp";
  const storeId = token.split("_")[3];
  if (!storeId) {
    throw new Error("recipe_image_storage_token_invalid");
  }
  const params = new URLSearchParams({ pathname });
  const response = await fetch("https://vercel.com/api/blob/?" + params.toString(), {
    method: "PUT",
    headers: {
      authorization: "Bearer " + token,
      "x-vercel-blob-store-id": storeId,
      "x-api-blob-request-id": randomUUID(),
      "x-api-blob-request-attempt": "0",
      "x-api-version": "13",
      "x-content-type": "image/webp",
      "x-vercel-blob-access": "public",
      "x-add-random-suffix": "0",
      "x-allow-overwrite": "1",
      "x-cache-control-max-age": String(CACHE_MAX_AGE_SECONDS),
    },
    body: new Uint8Array(output),
  });
  if (!response.ok) {
    throw new Error("recipe_image_storage_http_" + response.status);
  }
  const blob = await response.json() as { url?: unknown };
  if (typeof blob.url !== "string" || !blob.url.startsWith("https://")) {
    throw new Error("recipe_image_storage_response_invalid");
  }

  return {
    url: blob.url,
    pathname,
    contentType: "image/webp",
    width,
    height,
    bytes: output.byteLength,
    sha256,
  };
}

/** Stores a tip cover in the same public, content-addressed Vercel Blob store. */
export async function persistTipCoverBase64(
  encoded: string,
  slug: string,
): Promise<PersistedRecipeCover> {
  return persistRecipeCoverBase64(encoded, slug, "tips");
}
