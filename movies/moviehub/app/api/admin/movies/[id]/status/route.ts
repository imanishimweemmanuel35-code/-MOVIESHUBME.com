import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";
import { logAdminActivity } from "@/lib/admin";
import { movieRevisionSnapshot } from "@/lib/movie-revisions";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    const { status } = await request.json();
    if (!["published", "draft", "pending_review", "scheduled", "unlisted", "archived", "rejected", "trash"].includes(status)) return NextResponse.json({ error: "Invalid content status." }, { status: 400 });
    const current = await prisma.movie.findUnique({ where: { id }, include: { genres: { include: { genre: true } }, cast: { include: { actor: true } } } });
    if (!current) return NextResponse.json({ error: "Title not found." }, { status: 404 });
    if (status === "scheduled" && (!current.publishAt || current.publishAt <= new Date())) return NextResponse.json({ error: "Set a future publish date before scheduling this title." }, { status: 400 });
    if (status === "scheduled" && current.unpublishAt && current.unpublishAt <= current.publishAt!) return NextResponse.json({ error: "The unpublish time must be after the scheduled publish time." }, { status: 400 });
    const movie = await prisma.$transaction(async (tx) => {
      await tx.movieRevision.create({ data: { movieId: id, author: session.user?.name || session.user?.email || "Administrator", summary: `Before status changed to ${status}`, snapshot: movieRevisionSnapshot(current) } });
      return tx.movie.update({ where: { id }, data: { status, deletedAt: status === "trash" ? new Date() : null, featured: status === "published" ? undefined : false } });
    });
    await logAdminActivity(`Changed title status to ${status}`, "Movie", id, movie.title);
    return NextResponse.json({ id, status: movie.status });
  } catch (error) {
    console.error("Movie status update failed", error);
    return NextResponse.json({ error: "Could not update title status." }, { status: 500 });
  }
}
