import { NextRequest, NextResponse } from "next/server";
import { getAllMovies, createMovie } from "@/lib/movies";
import { auth } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { prisma } from "@/lib/database";
import { logAdminActivity } from "@/lib/admin";
import { isSafePublicUrl, isValidMovieMetrics } from "@/lib/validation";
import { movieRevisionSnapshot } from "@/lib/movie-revisions";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const genre = searchParams.get("genre") ?? undefined;
  const search = searchParams.get("search") ?? undefined;
  const page = Number(searchParams.get("page") ?? 1);
  const limit = Number(searchParams.get("limit") ?? 20);
  const type = searchParams.get("type") ?? undefined;
  const quality = searchParams.get("quality") ?? undefined;
  const language = searchParams.get("language") ?? undefined;

  try {
    const result = await getAllMovies({ genre, search, page, limit, type, quality, language });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Failed to fetch movies" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  const user = session?.user as { role?: string } | undefined;
  if (!session || user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    if (typeof body.title !== "string" || !body.title.trim() || typeof body.description !== "string" || !body.description.trim()) {
      return NextResponse.json({ error: "Title and synopsis are required." }, { status: 400 });
    }
    if (body.title.trim().length > 250 || body.description.trim().length > 5000 || !isValidMovieMetrics(body.releaseYear, body.duration, body.rating)) return NextResponse.json({ error: "Check the title, year, runtime, rating, and synopsis lengths." }, { status: 400 });
    if (!isSafePublicUrl(body.posterUrl) || (body.backdropUrl && !isSafePublicUrl(body.backdropUrl)) || (body.trailerUrl && !isSafePublicUrl(body.trailerUrl)) || (body.socialImageUrl && !isSafePublicUrl(body.socialImageUrl)) || (body.canonicalUrl && !isSafePublicUrl(body.canonicalUrl))) return NextResponse.json({ error: "Artwork, trailer, and SEO URLs must use HTTPS or a local public path." }, { status: 400 });
    if (!["360p", "480p", "720p", "720p HD", "1080p", "1080p FHD", "1440p", "4K UHD"].includes(body.quality) || (body.type && !["Movie", "Series"].includes(body.type))) return NextResponse.json({ error: "Choose a supported quality and content type." }, { status: 400 });
    if ([body.releaseDate, body.publishAt, body.unpublishAt, body.featuredFrom, body.featuredUntil].some((value) => value && Number.isNaN(new Date(value).getTime()))) return NextResponse.json({ error: "Enter valid publishing dates." }, { status: 400 });
    if (body.publishAt && body.unpublishAt && new Date(body.publishAt) >= new Date(body.unpublishAt)) return NextResponse.json({ error: "The unpublish time must be after the publish time." }, { status: 400 });
    if (body.featuredFrom && body.featuredUntil && new Date(body.featuredFrom) >= new Date(body.featuredUntil)) return NextResponse.json({ error: "The featured end time must be after its start time." }, { status: 400 });
    if (typeof body.seoTitle === "string" && body.seoTitle.length > 180 || typeof body.metaDescription === "string" && body.metaDescription.length > 160 || typeof body.seoKeywords === "string" && body.seoKeywords.length > 500) return NextResponse.json({ error: "SEO title, description, or keywords exceed the allowed length." }, { status: 400 });
    const publishingStatuses = ["draft", "pending_review", "published", "scheduled", "unlisted", "archived", "rejected"];
    if (body.status && !publishingStatuses.includes(body.status)) return NextResponse.json({ error: "Choose a valid publishing status." }, { status: 400 });
    if (body.status === "scheduled" && !body.publishAt) return NextResponse.json({ error: "Scheduled titles need a publication date and time." }, { status: 400 });
    const genreNames = Array.isArray(body.genres) ? body.genres.filter((name: unknown): name is string => typeof name === "string") : [];
    const genres = await prisma.genre.findMany({ where: { name: { in: genreNames } } });
    const baseSlug = slugify(body.slug || body.title) || `title-${Date.now().toString(36)}`;
    let slug = baseSlug;
    let suffix = 2;
    while (await prisma.movie.findUnique({ where: { slug } })) slug = `${baseSlug}-${suffix++}`;
    const movie = await createMovie({
      title: body.title.trim(), slug, description: body.description.trim(),
      releaseYear: Number(body.releaseYear), duration: Number(body.duration), rating: Number(body.rating),
      posterUrl: String(body.posterUrl ?? ""), backdropUrl: body.backdropUrl ? String(body.backdropUrl) : undefined,
      language: String(body.language ?? "English"), quality: String(body.quality ?? "1080p"),
      type: body.type === "Series" ? "Series" : "Movie", featured: body.featured === true,
      genreIds: genres.map((genre) => genre.id), originalTitle: body.originalTitle || undefined,
      releaseDate: body.releaseDate ? new Date(body.releaseDate) : undefined,
      country: body.country || undefined, director: body.director || undefined, trailerUrl: body.trailerUrl || undefined,
      castNames: typeof body.cast === "string" ? body.cast.split(",") : [],
      status: publishingStatuses.includes(body.status) ? body.status : "published",
      publishAt: body.publishAt ? new Date(body.publishAt) : undefined, unpublishAt: body.unpublishAt ? new Date(body.unpublishAt) : undefined,
      featuredFrom: body.featuredFrom ? new Date(body.featuredFrom) : undefined, featuredUntil: body.featuredUntil ? new Date(body.featuredUntil) : undefined,
      ageRating: body.ageRating || undefined, seoTitle: body.seoTitle || undefined, metaDescription: body.metaDescription || undefined, seoKeywords: body.seoKeywords || undefined, socialImageUrl: body.socialImageUrl || undefined, canonicalUrl: body.canonicalUrl || undefined, allowIndexing: body.allowIndexing !== false,
    });
    await prisma.movieRevision.create({ data: { movieId: movie.id, author: session.user?.name || session.user?.email || "Administrator", summary: "Initial version", snapshot: movieRevisionSnapshot(movie) } });
    await logAdminActivity("Added title", "Movie", movie.id, movie.title);
    return NextResponse.json(movie, { status: 201 });
  } catch (error) {
    console.error("Admin create movie failed", error);
    return NextResponse.json({ error: "Failed to create title. Check the form values and try again." }, { status: 500 });
  }
}
