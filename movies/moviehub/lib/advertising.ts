export const AD_TYPES = ["image", "video", "document", "text", "url", "banner", "popup"] as const;
export const AD_STATUSES = ["draft", "active", "paused", "archived"] as const;
export const AD_PLACEMENTS = [
  { key: "homepage_top", label: "Homepage top" },
  { key: "homepage_middle", label: "Homepage middle" },
  { key: "movie_details", label: "Movie details" },
  { key: "watch_page", label: "Watch page" },
  { key: "download_page", label: "Download page" },
  { key: "search_results", label: "Search results" },
  { key: "sidebar", label: "Sidebar" },
  { key: "footer", label: "Footer" },
] as const;

export function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  try { return new URL(value.trim()).protocol === "https:"; } catch { return false; }
}

export function isAdAssetUrl(value: unknown): value is string {
  return isHttpsUrl(value) || typeof value === "string" && /^\/api\/ads\/media\/[a-z0-9]+$/i.test(value);
}

export function isSafeColor(value: unknown): value is string {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
}

export function validDate(value: unknown): Date | null | undefined {
  if (value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try { return new URL(origin).host === host; } catch { return false; }
}
