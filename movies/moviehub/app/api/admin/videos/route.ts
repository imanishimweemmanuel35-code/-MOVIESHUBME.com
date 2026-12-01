import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";

const isHttps = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
};

export async function POST(request: Request) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json();
    if (typeof body.movieId !== "string" || !isHttps(body.playbackUrl) || typeof body.provider !== "string" || !body.provider.trim()) return NextResponse.json({ error: "Choose a title, provider, and secure HTTPS playback URL." }, { status: 400 });
    if (body.downloadUrl && !isHttps(body.downloadUrl)) return NextResponse.json({ error: "Download links must use HTTPS." }, { status: 400 });
    const resolution = ["360p", "480p", "720p", "1080p", "1440p", "2160p"].includes(body.resolution) ? body.resolution : null;
    if (!resolution) return NextResponse.json({ error: "Choose a supported resolution." }, { status: 400 });
    if (body.subtitleUrl && (!isHttps(body.subtitleUrl) || !["VTT", "SRT"].includes(body.subtitleFormat))) return NextResponse.json({ error: "Subtitle links must use HTTPS and a VTT or SRT format." }, { status: 400 });
    const movie = await prisma.movie.findUnique({ where: { id: body.movieId } });
    if (!movie || movie.status === "trash") return NextResponse.json({ error: "Title not found." }, { status: 404 });
    const episodeId = typeof body.episodeId === "string" && body.episodeId ? body.episodeId : null;
    if (episodeId && !await prisma.episode.findFirst({ where: { id: episodeId, seriesId: movie.id } })) return NextResponse.json({ error: "Episode does not belong to this series." }, { status: 400 });
    const { source, subtitle } = await prisma.$transaction(async (tx) => {
      const source = await tx.videoSource.create({ data: { movieId: movie.id, episodeId, provider: body.provider.trim().slice(0, 100), playbackUrl: body.playbackUrl, downloadUrl: typeof body.downloadUrl === "string" && body.downloadUrl.trim() ? body.downloadUrl.trim() : null, resolution, language: String(body.language || "English").slice(0, 80), fileSize: typeof body.fileSize === "string" ? body.fileSize.slice(0, 40) : null } });
      const subtitle = body.subtitleUrl ? await tx.subtitle.create({ data: { movieId: movie.id, episodeId, url: body.subtitleUrl, language: String(body.subtitleLanguage || "English").slice(0, 80), label: String(body.subtitleLabel || body.subtitleLanguage || "English").slice(0, 80), format: body.subtitleFormat } }) : null;
      return { source, subtitle };
    });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Added video source", entity: "Movie", entityId: movie.id, details: `${movie.title} · ${resolution}${subtitle ? " · subtitle added" : ""}` } });
    return NextResponse.json({ source, subtitle }, { status: 201 });
  } catch (error) {
    console.error("Video source creation failed", error);
    return NextResponse.json({ error: "Could not register this video source." }, { status: 500 });
  }
}
