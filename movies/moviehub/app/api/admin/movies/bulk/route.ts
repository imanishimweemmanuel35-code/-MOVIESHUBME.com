import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";
import { logAdminActivity } from "@/lib/admin";
import { movieRevisionSnapshot } from "@/lib/movie-revisions";

const allowed = new Set(["published", "draft", "pending_review", "scheduled", "unlisted", "archived", "rejected", "trash"]);

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { ids, status, genreId } = await request.json();
    if (!Array.isArray(ids) || !ids.length || ids.length > 100 || ids.some((id: unknown) => typeof id !== "string")) return NextResponse.json({ error: "Choose between one and 100 titles." }, { status: 400 });
    if (status && allowed.has(status)) {
      if (status === "scheduled") return NextResponse.json({ error: "Set a publication date on each title before scheduling it." }, { status: 400 });
      const updated = await prisma.$transaction(async (tx) => {
        const current = await tx.movie.findMany({ where: { id: { in: ids } }, include: { genres: { include: { genre: true } }, cast: { include: { actor: true } } } });
        await tx.movieRevision.createMany({ data: current.map((movie) => ({ movieId: movie.id, author: session.user?.name || session.user?.email || "Administrator", summary: `Before bulk status changed to ${status}`, snapshot: movieRevisionSnapshot(movie) })) });
        return tx.movie.updateMany({ where: { id: { in: ids } }, data: { status, deletedAt: status === "trash" ? new Date() : null, featured: status === "published" ? undefined : false } });
      });
      await logAdminActivity(`Bulk set status to ${status}`, "Movie", undefined, `${updated.count} titles updated`);
      return NextResponse.json({ updated: updated.count });
    }
    if (typeof genreId === "string") {
      const genre = await prisma.genre.findUnique({ where: { id: genreId } });
      if (!genre) return NextResponse.json({ error: "Choose a valid genre." }, { status: 400 });
      await prisma.$transaction(ids.map((movieId: string) => prisma.movieGenre.createMany({ data: [{ movieId, genreId }], skipDuplicates: true })));
      await logAdminActivity("Bulk assigned genre", "Genre", genreId, `${genre.name} · ${ids.length} titles`);
      return NextResponse.json({ updated: ids.length });
    }
    return NextResponse.json({ error: "Choose a valid bulk action." }, { status: 400 });
  } catch (error) {
    console.error("Bulk movie action failed", error);
    return NextResponse.json({ error: "Bulk update failed." }, { status: 500 });
  }
}
