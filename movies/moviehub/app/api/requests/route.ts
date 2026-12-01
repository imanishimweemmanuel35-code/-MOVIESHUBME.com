import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { isSameOrigin } from "@/lib/advertising";
import { readJsonBody } from "@/lib/request-guards";

const audioOptions = [
  "Dual Audio (Hindi + English)",
  "Hindi Dubbed",
  "Hindi (Original Audio)",
  "English (Original)",
  "South Hindi Dubbed (Tamil/Telugu in Hindi)",
  "Multi-Audio (Hindi + English + Regional)",
  "Any Audio Available",
];

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const parsed = await readJsonBody(request, 24 * 1024);
    if (!parsed.ok) return NextResponse.json({ error: parsed.status === 413 ? "Request is too large." : "Submit a valid request." }, { status: parsed.status });
    if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return NextResponse.json({ error: "Submit a valid request." }, { status: 400 });
    const body = parsed.value as Record<string, unknown>;
    if (typeof body.website === "string" && body.website.trim()) return NextResponse.json({ ok: true });

    const title = typeof body.title === "string" ? body.title.trim().replace(/\s+/g, " ") : "";
    const audio = typeof body.audio === "string" ? body.audio : "";
    const type = body.type === "series" ? "series" : body.type === "movie" ? "movie" : "";
    const year = body.year === "" || body.year === null || body.year === undefined ? null : Number(body.year);
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    const externalId = typeof body.externalId === "string" && /^\d{1,20}$/.test(body.externalId) ? body.externalId : null;

    if (title.length < 2 || title.length > 160) return NextResponse.json({ error: "Enter a title between 2 and 160 characters." }, { status: 400 });
    if (!audioOptions.includes(audio)) return NextResponse.json({ error: "Choose one of the listed audio preferences." }, { status: 400 });
    if (!type) return NextResponse.json({ error: "Choose whether this request is for a movie or series." }, { status: 400 });
    if (year !== null && (!Number.isInteger(year) || year < 1888 || year > new Date().getFullYear() + 10)) return NextResponse.json({ error: "Enter a valid release year." }, { status: 400 });
    if (notes.length > 1200) return NextResponse.json({ error: "Additional notes must be 1,200 characters or fewer." }, { status: 400 });

    const duplicate = await prisma.movieRequest.findFirst({
      where: { title: { equals: title, mode: "insensitive" }, type, audio, year, status: { in: ["pending", "in_review", "fulfilled"] } },
      select: { id: true, status: true },
    });
    if (duplicate) return NextResponse.json({ error: duplicate.status === "fulfilled" ? "This title has already been added to the catalogue." : "A matching request is already in the queue." }, { status: 409 });

    const saved = await prisma.movieRequest.create({ data: { title, year, type, externalId, audio, notes: notes || null } });
    return NextResponse.json({ ok: true, id: saved.id, message: "Your request has been received." }, { status: 201 });
  } catch (error) {
    console.error("Movie request submission failed", error);
    return NextResponse.json({ error: "Could not submit your request right now. Please try again." }, { status: 500 });
  }
}
