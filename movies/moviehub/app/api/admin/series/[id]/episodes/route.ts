import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { auth } from "@/lib/auth";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if ((session?.user as { role?: string } | undefined)?.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const body = await request.json();
    const seasonId = String(body.seasonId || "");
    const rows: Record<string, unknown>[] = Array.isArray(body.episodes) ? body.episodes : [body];
    if (!seasonId || rows.length < 1 || rows.length > 100) return NextResponse.json({ error: "Choose a season and add up to 100 episodes." }, { status: 400 });
    const season = await prisma.season.findFirst({ where: { id: seasonId, seriesId: id } });
    if (!season) return NextResponse.json({ error: "Season does not belong to this series." }, { status: 404 });
    const data = rows.map((episode: Record<string, unknown>) => ({
      seriesId: id, seasonId,
      episodeNumber: Number(episode.episodeNumber),
      title: typeof episode.title === "string" ? episode.title.trim().slice(0, 180) : "",
      description: typeof episode.description === "string" ? episode.description.trim().slice(0, 3000) || null : null,
      duration: Number.isInteger(Number(episode.duration)) && Number(episode.duration) > 0 ? Number(episode.duration) : null,
      status: episode.status === "published" ? "published" : "draft",
    }));
    if (data.some((episode) => !Number.isInteger(episode.episodeNumber) || episode.episodeNumber < 1 || episode.episodeNumber > 1000 || !episode.title)) return NextResponse.json({ error: "Each episode needs a title and a number from 1 to 1000." }, { status: 400 });
    const unique = new Set(data.map((episode) => episode.episodeNumber));
    if (unique.size !== data.length) return NextResponse.json({ error: "Episode numbers must be unique within the upload batch." }, { status: 400 });
    const created = await prisma.$transaction(data.map((episode) => prisma.episode.create({ data: episode })));
    return NextResponse.json({ episodes: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "One or more episode numbers already exist in this season." }, { status: 409 });
  }
}
