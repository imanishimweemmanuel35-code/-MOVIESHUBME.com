import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (query.length < 2) return NextResponse.json({ results: [] });

  const apiKey = process.env.TMDB_API_KEY?.trim();
  if (!apiKey) return NextResponse.json({ results: [], configured: false });

  try {
    const url = new URL("https://api.themoviedb.org/3/search/multi");
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("query", query);
    url.searchParams.set("include_adult", "false");
    url.searchParams.set("language", "en-US");
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) return NextResponse.json({ results: [], configured: true, error: "Title search is temporarily unavailable." }, { status: 502 });

    const data = await response.json() as { results?: Array<{ id: number; media_type?: string; title?: string; name?: string; release_date?: string; first_air_date?: string; poster_path?: string | null }> };
    const results = (data.results ?? []).filter((item) => item.media_type === "movie" || item.media_type === "tv").slice(0, 8).map((item) => {
      const date = item.release_date || item.first_air_date || "";
      return {
        id: String(item.id),
        title: item.title || item.name || "Untitled",
        year: date ? Number(date.slice(0, 4)) || null : null,
        type: item.media_type === "tv" ? "series" : "movie",
        posterUrl: item.poster_path ? `https://image.tmdb.org/t/p/w92${item.poster_path}` : null,
      };
    });
    return NextResponse.json({ results, configured: true });
  } catch {
    return NextResponse.json({ results: [], configured: true, error: "Title search is temporarily unavailable." }, { status: 502 });
  }
}
