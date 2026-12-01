import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { auth } from "@/lib/auth";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if ((session?.user as { role?: string } | undefined)?.role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const body = await request.json();
    const seasonNumber = Number(body.seasonNumber);
    if (!Number.isInteger(seasonNumber) || seasonNumber < 1 || seasonNumber > 100) return NextResponse.json({ error: "Season number must be between 1 and 100." }, { status: 400 });
    const series = await prisma.movie.findFirst({ where: { id, type: "Series", deletedAt: null } });
    if (!series) return NextResponse.json({ error: "Series not found." }, { status: 404 });
    const season = await prisma.season.create({ data: { seriesId: id, seasonNumber, title: typeof body.title === "string" ? body.title.trim().slice(0, 120) || null : null } });
    return NextResponse.json({ season }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "That season already exists or could not be saved." }, { status: 409 });
  }
}
