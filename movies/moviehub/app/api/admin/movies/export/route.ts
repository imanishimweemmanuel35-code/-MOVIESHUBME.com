import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";
import type { Prisma } from "@prisma/client";

const csv = (value: unknown) => {
  const text = String(value ?? "").replace(/^[=+\-@]/, "'$&");
  return `"${text.replaceAll('"', '""')}"`;
};

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const params = request.nextUrl.searchParams;
  const where: Prisma.MovieWhereInput = {};
  const status = params.get("status");
  if (status === "trash") { where.status = "trash"; where.deletedAt = { not: null }; }
  else { where.deletedAt = null; if (status && status !== "all") where.status = status; }
  const type = params.get("type"); if (type && type !== "all") where.type = type;
  if (params.get("featured") === "true") where.featured = true;
  const q = params.get("q")?.trim();
  if (q) where.OR = [{ title: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }];
  try {
    const movies = await prisma.movie.findMany({ where, include: { genres: { include: { genre: true } } }, orderBy: { createdAt: "desc" }, take: 10000 });
    const rows = [["Title", "Original title", "Type", "Slug", "Year", "Release date", "Runtime minutes", "Rating", "Language", "Country", "Director", "Quality", "Genres", "Status", "Featured"], ...movies.map((movie) => [movie.title, movie.originalTitle, movie.type, movie.slug, movie.releaseYear, movie.releaseDate?.toISOString().slice(0, 10), movie.duration, movie.rating, movie.language, movie.country, movie.director, movie.quality, movie.genres.map((item) => item.genre.name).join("; "), movie.status, movie.featured ? "Yes" : "No"])];
    const body = `\uFEFF${rows.map((row) => row.map(csv).join(",")).join("\r\n")}`;
    return new NextResponse(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=moviehub-titles.csv", "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Movie export failed", error);
    return NextResponse.json({ error: "Could not export the catalogue." }, { status: 500 });
  }
}
