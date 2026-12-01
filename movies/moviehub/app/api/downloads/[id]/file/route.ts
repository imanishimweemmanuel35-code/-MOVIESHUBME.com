import { createReadStream } from "fs";
import { access, stat } from "fs/promises";
import path from "path";
import { Readable } from "stream";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";
import { isManagedStoragePath } from "@/lib/downloads";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (session && user?.role === "suspended") return NextResponse.json({ error: "This account is suspended and cannot download files." }, { status: 403 });
  const { id } = await params;
  const file = await prisma.downloadFile.findFirst({ where: { id, status: "active", deletedAt: null, OR: [{ storageServerId: null }, { storageServer: { is: { status: "active" } } }] } });
  if (!file || !file.storagePath || !isManagedStoragePath(file.storagePath)) return NextResponse.json({ error: "File is unavailable." }, { status: 404 });
  if (file.accessLevel === "admin" && user?.role !== "admin" || file.accessLevel === "registered" && !user?.id) return NextResponse.json({ error: "You do not have access to this file." }, { status: 403 });
  const expectedLog = request.nextUrl.searchParams.get("log");
  const log = expectedLog ? await prisma.downloadLog.findFirst({ where: { id: expectedLog, downloadFileId: file.id, userId: user?.id ?? null, status: "started" } }) : null;
  if (!log) return NextResponse.json({ error: "Start the authorized download before requesting the file." }, { status: 403 });
  const physicalPath = path.join(process.cwd(), "storage", file.storagePath);
  try {
    await access(physicalPath);
    const metadata = await stat(physicalPath);
    const nodeStream = createReadStream(physicalPath);
    let transferred = 0;
    let finished = false;
    nodeStream.on("data", (chunk: Buffer | string) => { transferred += Buffer.byteLength(chunk); });
    nodeStream.on("end", () => {
      finished = true;
      void Promise.all([
        prisma.downloadLog.update({ where: { id: log.id }, data: { status: "completed", bytesDelivered: BigInt(transferred), completedAt: new Date() } }),
        file.storageServerId ? prisma.downloadServer.update({ where: { id: file.storageServerId }, data: { bandwidthBytes: { increment: BigInt(transferred) } } }) : Promise.resolve(),
      ]).catch((error) => console.error("Could not finalize completed download", error));
    });
    nodeStream.on("error", () => {
      void prisma.downloadLog.update({ where: { id: log.id }, data: { status: "failed", bytesDelivered: BigInt(transferred), failureReason: "Managed file stream failed" } }).catch((error) => console.error("Could not record failed download", error));
    });
    nodeStream.on("close", () => {
      if (!finished) void prisma.downloadLog.update({ where: { id: log.id }, data: { status: "failed", bytesDelivered: BigInt(transferred), failureReason: "Download connection closed before completion" } }).catch((error) => console.error("Could not record interrupted download", error));
    });
    return new NextResponse(Readable.toWeb(nodeStream) as ReadableStream, { headers: { "Content-Type": file.format === "MP4" ? "video/mp4" : file.format === "WebM" ? "video/webm" : "video/x-matroska", "Content-Length": String(metadata.size), "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.fileName)}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch {
    await prisma.downloadLog.update({ where: { id: log.id }, data: { status: "failed", failureReason: "Managed file missing from storage" } });
    return NextResponse.json({ error: "The managed file is unavailable." }, { status: 404 });
  }
}
