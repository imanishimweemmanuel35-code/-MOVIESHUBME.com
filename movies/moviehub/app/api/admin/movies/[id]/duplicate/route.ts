import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";
import { logAdminActivity } from "@/lib/admin";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    const source = await prisma.movie.findUnique({ where: { id }, include: { genres: true, cast: true } });
    if (!source) return NextResponse.json({ error: "Title not found." }, { status: 404 });
    const copy = await prisma.movie.create({ data: {
      title: `${source.title} (Copy)`, slug: `${source.slug}-copy-${Date.now().toString(36)}`, description: source.description,
      releaseYear: source.releaseYear, duration: source.duration, rating: source.rating, originalTitle: source.originalTitle,
      releaseDate: source.releaseDate, country: source.country, director: source.director, trailerUrl: source.trailerUrl,
      posterUrl: source.posterUrl, backdropUrl: source.backdropUrl, language: source.language, quality: source.quality,
      type: source.type, featured: false, status: "draft", genres: { create: source.genres.map((item) => ({ genreId: item.genreId })) },
      cast: { create: source.cast.map((item) => ({ actorId: item.actorId, characterName: item.characterName })) },
    } });
    await logAdminActivity("Duplicated title", "Movie", copy.id, `Copied from ${source.title}; saved as draft`);
    return NextResponse.json({ id: copy.id }, { status: 201 });
  } catch (error) {
    console.error("Movie duplicate failed", error);
    return NextResponse.json({ error: "Could not duplicate this title." }, { status: 500 });
  }
}
