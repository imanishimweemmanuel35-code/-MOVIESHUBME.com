import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const runtime = "nodejs";
const maxImageBytes = 12 * 1024 * 1024;
const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

function validImage(bytes: Buffer, mime: string) {
  if (mime === "image/jpeg") return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mime === "image/webp") return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (mime === "image/avif") return bytes.toString("ascii", 4, 12).includes("ftyp") || bytes.toString("ascii", 4, 12).includes("avif");
  return false;
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Administrator access is required." }, { status: 401 });
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size < 1 || file.size > maxImageBytes) return NextResponse.json({ error: "Choose an image up to 12 MB." }, { status: 400 });
    const extension = extensions[file.type];
    if (!extension) return NextResponse.json({ error: "Use a JPEG, PNG, WebP, or AVIF image." }, { status: 400 });
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!validImage(bytes, file.type)) return NextResponse.json({ error: "The uploaded image file is invalid." }, { status: 400 });
    const directory = path.join(process.cwd(), "public", "uploads", "movies");
    await mkdir(directory, { recursive: true });
    const name = `${randomUUID()}.${extension}`;
    await writeFile(path.join(directory, name), bytes, { flag: "wx", mode: 0o644 });
    return NextResponse.json({ url: `/uploads/movies/${name}`, size: bytes.length }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not upload this image." }, { status: 500 });
  }
}
