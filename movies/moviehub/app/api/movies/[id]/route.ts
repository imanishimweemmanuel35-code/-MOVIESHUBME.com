import { NextRequest, NextResponse } from "next/server";
import { updateMovie, deleteMovie } from "@/lib/movies";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";
import { logAdminActivity } from "@/lib/admin";
import { slugify } from "@/lib/utils";
import { isSafePublicUrl, isValidMovieMetrics } from "@/lib/validation";
import { movieRevisionSnapshot } from "@/lib/movie-revisions";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await auth();
  const user = session?.user as { role?: string } | undefined;
  if (!session || user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  try {
    const body = await req.json();
    if (body.releaseYear !== undefined || body.duration !== undefined || body.rating !== undefined) {
      if (!isValidMovieMetrics(body.releaseYear, body.duration, body.rating)) return NextResponse.json({ error: "Check year, runtime, and rating values." }, { status: 400 });
    }
    if ((body.posterUrl !== undefined && !isSafePublicUrl(body.posterUrl)) || (body.backdropUrl && !isSafePublicUrl(body.backdropUrl)) || (body.trailerUrl && !isSafePublicUrl(body.trailerUrl)) || (body.socialImageUrl && !isSafePublicUrl(body.socialImageUrl)) || (body.canonicalUrl && !isSafePublicUrl(body.canonicalUrl))) return NextResponse.json({ error: "Artwork, trailer, and SEO URLs must use HTTPS or a local public path." }, { status: 400 });
    if (body.quality && !["360p", "480p", "720p", "720p HD", "1080p", "1080p FHD", "1440p", "4K UHD"].includes(body.quality)) return NextResponse.json({ error: "Choose a supported video quality." }, { status: 400 });
    const publishingStatuses = ["draft", "pending_review", "published", "scheduled", "unlisted", "archived", "rejected"];
    if (body.status && !publishingStatuses.includes(body.status)) return NextResponse.json({ error: "Choose a valid content status." }, { status: 400 });
    if (body.status === "scheduled" && !body.publishAt) return NextResponse.json({ error: "Scheduled titles need a publication date and time." }, { status: 400 });
    if ([body.releaseDate, body.publishAt, body.unpublishAt, body.featuredFrom, body.featuredUntil].some((value) => value && Number.isNaN(new Date(value).getTime()))) return NextResponse.json({ error: "Enter valid publishing dates." }, { status: 400 });
    const current = await prisma.movie.findUnique({ where: { id }, include: { genres: { include: { genre: true } }, cast: { include: { actor: true } } } });
    if (!current || current.status === "trash") return NextResponse.json({ error: "Title not found." }, { status: 404 });
    const nextPublishAt = body.publishAt === undefined ? current.publishAt : body.publishAt ? new Date(body.publishAt) : null;
    const nextUnpublishAt = body.unpublishAt === undefined ? current.unpublishAt : body.unpublishAt ? new Date(body.unpublishAt) : null;
    if (nextPublishAt && nextUnpublishAt && nextPublishAt >= nextUnpublishAt) return NextResponse.json({ error: "The unpublish time must be after the publish time." }, { status: 400 });
    const nextFeaturedFrom = body.featuredFrom === undefined ? current.featuredFrom : body.featuredFrom ? new Date(body.featuredFrom) : null;
    const nextFeaturedUntil = body.featuredUntil === undefined ? current.featuredUntil : body.featuredUntil ? new Date(body.featuredUntil) : null;
    if (nextFeaturedFrom && nextFeaturedUntil && nextFeaturedFrom >= nextFeaturedUntil) return NextResponse.json({ error: "The featured end time must be after its start time." }, { status: 400 });
    if (typeof body.seoTitle === "string" && body.seoTitle.length > 180 || typeof body.metaDescription === "string" && body.metaDescription.length > 160 || typeof body.seoKeywords === "string" && body.seoKeywords.length > 500) return NextResponse.json({ error: "SEO title, description, or keywords exceed the allowed length." }, { status: 400 });
    const genreNames = Array.isArray(body.genres) ? body.genres.filter((name: unknown): name is string => typeof name === "string") : undefined;
    const genres = genreNames ? await prisma.genre.findMany({ where: { name: { in: genreNames } } }) : undefined;
    const movie = await updateMovie(id, {
      title: typeof body.title === "string" ? body.title.trim() : undefined,
      slug: typeof body.slug === "string" && body.slug.trim() ? (slugify(body.slug) || undefined) : undefined,
      description: typeof body.description === "string" ? body.description.trim() : undefined,
      releaseYear: Number.isFinite(Number(body.releaseYear)) ? Number(body.releaseYear) : undefined,
      duration: Number.isFinite(Number(body.duration)) ? Number(body.duration) : undefined,
      rating: Number.isFinite(Number(body.rating)) ? Number(body.rating) : undefined,
      posterUrl: typeof body.posterUrl === "string" ? body.posterUrl : undefined,
      backdropUrl: typeof body.backdropUrl === "string" ? body.backdropUrl : undefined,
      language: typeof body.language === "string" ? body.language : undefined,
      quality: typeof body.quality === "string" ? body.quality : undefined,
      type: body.type === "Series" || body.type === "Movie" ? body.type : undefined,
      featured: typeof body.featured === "boolean" ? body.featured : undefined,
      originalTitle: typeof body.originalTitle === "string" ? body.originalTitle : undefined,
      releaseDate: body.releaseDate ? new Date(body.releaseDate) : body.releaseDate === "" ? null : undefined,
      country: typeof body.country === "string" ? body.country : undefined,
      director: typeof body.director === "string" ? body.director : undefined,
      trailerUrl: typeof body.trailerUrl === "string" ? body.trailerUrl : undefined,
      castNames: typeof body.cast === "string" ? body.cast.split(",") : undefined,
      status: publishingStatuses.includes(body.status) ? body.status : undefined,
      publishAt: body.publishAt ? new Date(body.publishAt) : body.publishAt === "" ? null : undefined, unpublishAt: body.unpublishAt ? new Date(body.unpublishAt) : body.unpublishAt === "" ? null : undefined,
      featuredFrom: body.featuredFrom ? new Date(body.featuredFrom) : body.featuredFrom === "" ? null : undefined, featuredUntil: body.featuredUntil ? new Date(body.featuredUntil) : body.featuredUntil === "" ? null : undefined,
      ageRating: typeof body.ageRating === "string" ? body.ageRating : undefined, seoTitle: typeof body.seoTitle === "string" ? body.seoTitle : undefined, metaDescription: typeof body.metaDescription === "string" ? body.metaDescription : undefined, seoKeywords: typeof body.seoKeywords === "string" ? body.seoKeywords : undefined, socialImageUrl: typeof body.socialImageUrl === "string" ? body.socialImageUrl : undefined, canonicalUrl: typeof body.canonicalUrl === "string" ? body.canonicalUrl : undefined, allowIndexing: typeof body.allowIndexing === "boolean" ? body.allowIndexing : undefined,
      genreIds: genres?.map((genre) => genre.id),
    });
    await prisma.movieRevision.create({ data: { movieId: current.id, author: session.user?.name || session.user?.email || "Administrator", summary: "Before saved changes", snapshot: movieRevisionSnapshot(current) } });
    await logAdminActivity("Updated title", "Movie", movie.id, movie.title);
    return NextResponse.json(movie);
  } catch (error) {
    console.error("Admin update movie failed", error);
    return NextResponse.json({ error: "Failed to update title. Check the form values and try again." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth();
  const user = session?.user as { role?: string } | undefined;
  if (!session || user?.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  try {
    const movie = await deleteMovie(id);
    await logAdminActivity("Moved title to trash", "Movie", movie.id, movie.title);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin trash movie failed", error);
    return NextResponse.json({ error: "Failed to delete movie" }, { status: 500 });
  }
}
