import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { isSameOrigin } from "@/lib/advertising";
import { readJsonBody } from "@/lib/request-guards";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  try {
    const movie = await prisma.movie.findFirst({ where: { id, status: "published", deletedAt: null }, select: { id: true } });
    if (!movie) return NextResponse.json({ error: "Movie not found." }, { status: 404 });
    const comments = await prisma.movieComment.findMany({ where: { movieId: id }, orderBy: { createdAt: "desc" }, take: 100 });
    return NextResponse.json({ comments: comments.reverse() });
  } catch {
    return NextResponse.json({ error: "Could not load the discussion." }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: Params) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const { id } = await params;
  try {
    const parsed = await readJsonBody(request, 8 * 1024);
    if (!parsed.ok) return NextResponse.json({ error: parsed.status === 413 ? "Comment request is too large." : "Submit a valid comment." }, { status: parsed.status });
    if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return NextResponse.json({ error: "Submit a valid comment." }, { status: 400 });
    const body = parsed.value as Record<string, unknown>;
    if (typeof body.website === "string" && body.website.trim()) return NextResponse.json({ ok: true }, { status: 201 });
    const author = typeof body.author === "string" ? body.author.trim().replace(/\s+/g, " ") : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (author.length < 2 || author.length > 40) return NextResponse.json({ error: "Your name must be 2 to 40 characters." }, { status: 400 });
    if (message.length < 1 || message.length > 500) return NextResponse.json({ error: "Comments can be up to 500 characters." }, { status: 400 });

    const movie = await prisma.movie.findFirst({ where: { id, status: "published", deletedAt: null }, select: { id: true } });
    if (!movie) return NextResponse.json({ error: "Movie not found." }, { status: 404 });
    const recent = await prisma.movieComment.findFirst({ where: { movieId: id, author, createdAt: { gte: new Date(Date.now() - 15_000) } }, select: { id: true } });
    if (recent) return NextResponse.json({ error: "Please wait a few seconds before posting again." }, { status: 429 });

    const comment = await prisma.movieComment.create({ data: { movieId: id, author, message } });
    return NextResponse.json({ comment }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not post your comment. Please try again." }, { status: 500 });
  }
}
