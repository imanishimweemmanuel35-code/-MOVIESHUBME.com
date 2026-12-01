import { randomUUID } from "crypto";
import { mkdir, open, rename, rm, stat } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { requireAdminApi, unauthorized } from "@/lib/downloads";

export const runtime = "nodejs";

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024 * 1024;
const MAX_CHUNK_BYTES = 32 * 1024 * 1024;
const MAX_CHUNK_REQUEST_BYTES = MAX_CHUNK_BYTES + 256 * 1024;
const ACCEPTED = new Map([[".mp4", "MP4"], [".webm", "WebM"], [".mkv", "MKV"]]);

function safeOriginalName(name: string) {
  return path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120);
}

export async function POST(request: Request) {
  if (!await requireAdminApi()) return unauthorized();
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_CHUNK_REQUEST_BYTES) {
    return NextResponse.json({ error: "Upload each file chunk at 32 MB or smaller." }, { status: 413 });
  }
  let handle: Awaited<ReturnType<typeof open>> | undefined;
  try {
    const form = await request.formData();
    const file = form.get("chunk");
    const uploadId = form.get("uploadId");
    const originalName = form.get("fileName");
    const total = Number(form.get("totalSize"));
    const offset = Number(form.get("offset"));
    const finalChunk = form.get("final") === "true";
    if (!(file instanceof File) || typeof uploadId !== "string" || !/^[0-9a-f-]{36}$/i.test(uploadId) || typeof originalName !== "string") {
      return NextResponse.json({ error: "Invalid upload chunk." }, { status: 400 });
    }
    const ext = path.extname(originalName).toLowerCase();
    const format = ACCEPTED.get(ext);
    if (!format || file.type && !["video/mp4", "video/webm", "video/x-matroska", "video/mkv", "application/octet-stream"].includes(file.type)) {
      return NextResponse.json({ error: "Only MP4, MKV, and WebM video files are accepted." }, { status: 400 });
    }
    if (!Number.isSafeInteger(total) || total <= 0 || total > MAX_UPLOAD_BYTES || !Number.isSafeInteger(offset) || offset < 0 || file.size <= 0 || file.size > MAX_CHUNK_BYTES || offset + file.size > total) {
      return NextResponse.json({ error: "Upload size or chunk position is invalid. Files may be up to 20 GB." }, { status: 400 });
    }

    const storageRoot = path.join(process.cwd(), "storage");
    const temporaryRoot = path.join(storageRoot, ".uploads");
    const stagingPath = path.join(temporaryRoot, `${uploadId}.part`);
    await mkdir(temporaryRoot, { recursive: true, mode: 0o700 });
    const current = await stat(stagingPath).catch(() => null);
    if ((current?.size ?? 0) !== offset) return NextResponse.json({ error: "Upload chunks must arrive in order. Restart the upload and try again." }, { status: 409 });

    handle = await open(stagingPath, offset === 0 ? "w" : "r+");
    const bytes = Buffer.from(await file.arrayBuffer());
    if (offset === 0) {
      const signatureValid = format === "MP4"
        ? bytes.length >= 8 && bytes.toString("ascii", 4, 8) === "ftyp"
        : bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
      if (!signatureValid) return NextResponse.json({ error: "The file contents do not match the selected video format." }, { status: 400 });
    }
    let written = 0;
    while (written < bytes.length) {
      const result = await handle.write(bytes, written, bytes.length - written, offset + written);
      if (result.bytesWritten < 1) throw new Error("Could not write upload chunk to storage.");
      written += result.bytesWritten;
    }
    const nextOffset = offset + bytes.length;
    if (finalChunk) {
      if (nextOffset !== total) return NextResponse.json({ error: "The final upload chunk did not complete the file." }, { status: 409 });
      // Sync once when complete. Syncing every chunk adds large latency for
      // multi-gigabyte transfers without improving the completed-file guarantee.
      await handle.sync();
    }
    await handle.close();
    handle = undefined;

    if (!finalChunk) return NextResponse.json({ nextOffset });

    const storageName = `${randomUUID()}-${safeOriginalName(originalName)}`;
    const downloadsDirectory = path.join(storageRoot, "downloads");
    await mkdir(downloadsDirectory, { recursive: true, mode: 0o700 });
    await rename(stagingPath, path.join(downloadsDirectory, storageName));
    return NextResponse.json({ storagePath: `downloads/${storageName}`, fileName: safeOriginalName(originalName), fileSize: String(total), format }, { status: 201 });
  } catch (error) {
    console.error("Authorized download upload failed", error);
    return NextResponse.json({ error: "Could not store this upload. Check available disk space and writable private storage." }, { status: 500 });
  } finally {
    await handle?.close().catch(() => undefined);
  }
}

export async function DELETE(request: Request) {
  if (!await requireAdminApi()) return unauthorized();
  try {
    const { uploadId, storagePath } = await request.json() as { uploadId?: unknown; storagePath?: unknown };
    if (typeof uploadId === "string" && /^[0-9a-f-]{36}$/i.test(uploadId)) {
      await rm(path.join(process.cwd(), "storage", ".uploads", `${uploadId}.part`), { force: true });
    } else if (typeof storagePath === "string" && /^downloads\/[a-f0-9-]{36}-[a-zA-Z0-9._-]+$/.test(storagePath)) {
      await rm(path.join(process.cwd(), "storage", storagePath), { force: true });
    } else return NextResponse.json({ error: "Invalid upload identifier." }, { status: 400 });
    return NextResponse.json({ removed: true });
  } catch {
    return NextResponse.json({ error: "Could not clean up the incomplete upload." }, { status: 500 });
  }
}
