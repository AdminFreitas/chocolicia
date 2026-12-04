export function isPublicHttpsImageUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function coverProvenance(generationMeta: unknown): Record<string, unknown> {
  if (!generationMeta || typeof generationMeta !== "object" || Array.isArray(generationMeta)) return {};
  const cover = (generationMeta as Record<string, unknown>).cover;
  return cover && typeof cover === "object" && !Array.isArray(cover) ? cover as Record<string, unknown> : {};
}

/** Recover a legacy filename-only cover URL from its recorded, original provenance. */
export function resolvePublicRecipeImageUrl(current: unknown, generationMeta: unknown): string {
  if (isPublicHttpsImageUrl(current)) return current;
  const cover = coverProvenance(generationMeta);
  const storage = cover.storage && typeof cover.storage === "object" && !Array.isArray(cover.storage)
    ? cover.storage as Record<string, unknown>
    : {};
  const candidates = [storage.url, cover.sourceImageUrl, cover.originalSourceImageUrl];
  return candidates.find(isPublicHttpsImageUrl) ?? (typeof current === "string" ? current : "");
}

export function normalizePublicRecipeImageVariants<T>(value: T): T {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {} as T;
  return Object.fromEntries(Object.entries(value).filter(([, url]) => isPublicHttpsImageUrl(url))) as T;
}
