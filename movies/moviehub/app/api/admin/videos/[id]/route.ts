import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";

const isHttps = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
};

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    const body = await request.json();
    if (typeof body.isActive === "boolean") {
      const source = await prisma.videoSource.update({ where: { id }, data: { isActive: body.isActive }, include: { movie: true } });
      await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: body.isActive ? "Activated video source" : "Disabled video source", entity: "Movie", entityId: source.movieId, details: `${source.movie.title} · ${source.resolution}` } });
      return NextResponse.json({ id, isActive: body.isActive });
    }
    if (typeof body.downloadUrl !== "string") return NextResponse.json({ error: "Provide a secure download URL or choose active/inactive." }, { status: 400 });
    const downloadUrl = body.downloadUrl.trim();
    if (downloadUrl && !isHttps(downloadUrl)) return NextResponse.json({ error: "Download links must use HTTPS." }, { status: 400 });
    const source = await prisma.videoSource.update({ where: { id }, data: { downloadUrl: downloadUrl || null }, include: { movie: true } });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: downloadUrl ? "Updated video download link" : "Removed video download link", entity: "Movie", entityId: source.movieId, details: `${source.movie.title} · ${source.resolution}` } });
    return NextResponse.json({ id, downloadUrl: source.downloadUrl });
  } catch {
    return NextResponse.json({ error: "Could not update this source." }, { status: 500 });
  }
}
