import { NextResponse } from "next/server";
import { getAllGenres } from "@/lib/movies";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";
import { slugify } from "@/lib/utils";

export async function GET() {
  try {
    const genres = await getAllGenres();
    return NextResponse.json(genres);
  } catch {
    return NextResponse.json({ error: "Failed to fetch genres" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { name } = await request.json();
    if (typeof name !== "string" || !name.trim()) return NextResponse.json({ error: "Genre name is required." }, { status: 400 });
    const genre = await prisma.genre.create({ data: { name: name.trim(), slug: slugify(name) } });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Created genre", entity: "Genre", entityId: genre.id, details: genre.name } });
    return NextResponse.json(genre, { status: 201 });
  } catch {
    return NextResponse.json({ error: "That genre already exists or could not be saved." }, { status: 409 });
  }
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id, name } = await request.json();
    if (typeof id !== "string" || typeof name !== "string" || !name.trim()) return NextResponse.json({ error: "A genre and name are required." }, { status: 400 });
    const genre = await prisma.genre.update({ where: { id }, data: { name: name.trim(), slug: slugify(name) } });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Updated genre", entity: "Genre", entityId: genre.id, details: genre.name } });
    return NextResponse.json(genre);
  } catch {
    return NextResponse.json({ error: "Could not update genre. Check for duplicate names." }, { status: 409 });
  }
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await request.json();
    const genre = await prisma.genre.findUnique({ where: { id }, include: { _count: { select: { movies: true } } } });
    if (!genre) return NextResponse.json({ error: "Genre not found." }, { status: 404 });
    if (genre._count.movies) return NextResponse.json({ error: `This genre is assigned to ${genre._count.movies} titles. Remove it from those titles first.` }, { status: 409 });
    await prisma.genre.delete({ where: { id } });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Deleted genre", entity: "Genre", details: genre.name } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not delete this genre." }, { status: 500 });
  }
}
