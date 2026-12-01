export function isSafePublicUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  const url = value.trim();
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  try { return new URL(url).protocol === "https:"; } catch { return false; }
}

export function isValidMovieMetrics(year: unknown, duration: unknown, rating: unknown) {
  return Number.isInteger(Number(year)) && Number(year) >= 1888 && Number(year) <= 2100
    && Number.isInteger(Number(duration)) && Number(duration) >= 1 && Number(duration) <= 1000
    && Number.isFinite(Number(rating)) && Number(rating) >= 0 && Number(rating) <= 10;
}
