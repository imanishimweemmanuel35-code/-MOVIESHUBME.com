import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";
import { updateMovie } from "@/lib/movies";
import { movieRevisionSnapshot } from "@/lib/movie-revisions";
import { isSafePublicUrl, isValidMovieMetrics } from "@/lib/validation";
import { logAdminActivity } from "@/lib/admin";

const statuses = ["draft", "pending_review", "published", "scheduled", "unlisted", "archived", "rejected"];

export async function POST(_request: Request, { params }: { params: Promise<{ id: string; revisionId: string }> }) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Administrator access is required." }, { status: 401 });
  const { id, revisionId } = await params;
  try {
    const [current, revision] = await Promise.all([
      prisma.movie.findUnique({ where: { id }, include: { genres: { include: { genre: true } }, cast: { include: { actor: true } } } }),
      prisma.movieRevision.findFirst({ where: { id: revisionId, movieId: id } }),
    ]);
    if (!current || current.status === "trash" || !revision) return NextResponse.json({ error: "Title or revision not found." }, { status: 404 });
    const snapshot = revision.snapshot;
    if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) return NextResponse.json({ error: "This revision cannot be restored." }, { status: 400 });
    const saved = snapshot as Record<string, unknown>;
    if (typeof saved.title !== "string" || typeof saved.description !== "string" || !isValidMovieMetrics(saved.releaseYear, saved.duration, saved.rating)) return NextResponse.json({ error: "This revision is missing required title fields." }, { status: 400 });
    if (typeof saved.posterUrl !== "string" || !isSafePublicUrl(saved.posterUrl) || (saved.backdropUrl && !isSafePublicUrl(saved.backdropUrl)) || (saved.trailerUrl && !isSafePublicUrl(saved.trailerUrl))) return NextResponse.json({ error: "This revision contains an invalid artwork or trailer URL." }, { status: 400 });
    const slug = typeof saved.slug === "string" && saved.slug ? saved.slug : current.slug;
    const slugOwner = await prisma.movie.findFirst({ where: { slug, id: { not: id } }, select: { id: true } });
    if (slugOwner) return NextResponse.json({ error: "This revision's URL is now used by another title. Change the slug before restoring." }, { status: 409 });
    const genreNames = Array.isArray(saved.genres) ? saved.genres.filter((value): value is string => typeof value === "string") : undefined;
    const genres = genreNames ? await prisma.genre.findMany({ where: { name: { in: genreNames } } }) : undefined;
    const date = (value: unknown) => typeof value === "string" && !Number.isNaN(new Date(value).getTime()) ? new Date(value) : value === null ? null : undefined;
    await prisma.movieRevision.create({ data: { movieId: id, author: session.user?.name || session.user?.email || "Administrator", summary: `Before restoring revision ${revisionId}`, snapshot: movieRevisionSnapshot(current) } });
    const movie = await updateMovie(id, {
      title: saved.title,
      slug,
      description: saved.description,
      releaseYear: Number(saved.releaseYear),
      duration: Number(saved.duration),
      rating: Number(saved.rating),
      originalTitle: typeof saved.originalTitle === "string" ? saved.originalTitle : "",
      releaseDate: date(saved.releaseDate),
      country: typeof saved.country === "string" ? saved.country : "",
      director: typeof saved.director === "string" ? saved.director : "",
      trailerUrl: typeof saved.trailerUrl === "string" ? saved.trailerUrl : "",
      posterUrl: saved.posterUrl,
      backdropUrl: typeof saved.backdropUrl === "string" ? saved.backdropUrl : "",
      language: typeof saved.language === "string" ? saved.language : current.language,
      quality: typeof saved.quality === "string" ? saved.quality : current.quality,
      type: saved.type === "Series" ? "Series" : "Movie",
      featured: saved.featured === true,
      featuredFrom: date(saved.featuredFrom),
      featuredUntil: date(saved.featuredUntil),
      status: typeof saved.status === "string" && statuses.includes(saved.status) ? saved.status : "draft",
      publishAt: date(saved.publishAt),
      unpublishAt: date(saved.unpublishAt),
      ageRating: typeof saved.ageRating === "string" ? saved.ageRating : "",
      seoTitle: typeof saved.seoTitle === "string" ? saved.seoTitle : "",
      metaDescription: typeof saved.metaDescription === "string" ? saved.metaDescription : "",
      seoKeywords: typeof saved.seoKeywords === "string" ? saved.seoKeywords : "",
      socialImageUrl: typeof saved.socialImageUrl === "string" ? saved.socialImageUrl : "",
      canonicalUrl: typeof saved.canonicalUrl === "string" ? saved.canonicalUrl : "",
      allowIndexing: saved.allowIndexing !== false,
      genreIds: genres?.map((genre) => genre.id),
      castNames: Array.isArray(saved.cast) ? saved.cast.filter((value): value is string => typeof value === "string") : undefined,
    });
    await logAdminActivity("Restored movie revision", "Movie", id, `${movie.title} · ${revision.createdAt.toISOString()}`);
    return NextResponse.json({ success: true, movie: { id: movie.id, slug: movie.slug, title: movie.title } });
  } catch (error) {
    console.error("Movie revision restore failed", error);
    return NextResponse.json({ error: "Could not restore this revision." }, { status: 500 });
  }
}
