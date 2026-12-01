import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { stat } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/database";
import { DOWNLOAD_FORMATS, DOWNLOAD_QUALITIES, DOWNLOAD_STATUSES, MAX_MANAGED_DOWNLOAD_BYTES, isManagedStoragePath, isSecureDownloadUrl, requireAdminApi, toByteString, unauthorized } from "@/lib/downloads";

function serialize(file: { id: string; movieId: string; fileName: string; fileSize: bigint; format: string; quality: string; language: string; subtitles: string | null; storagePath: string | null; status: string; accessLevel: string; maxDownloadAttempts: number; downloadCount: bigint; createdAt: Date; updatedAt: Date; movie: { title: string; posterUrl: string; type: string }; links: { id: string; label: string; url: string; isActive: boolean; isPrimary: boolean; server: { id: string; name: string; status: string } | null }[] }) {
  return { ...file, fileSize: toByteString(file.fileSize), downloadCount: toByteString(file.downloadCount) };
}

export async function GET(request: NextRequest) {
  if (!await requireAdminApi()) return unauthorized();
  const query = request.nextUrl.searchParams;
  const where: Prisma.DownloadFileWhereInput = {};
  const status = query.get("status");
  if (status === "deleted") where.deletedAt = { not: null };
  else { where.deletedAt = null; if (status && [...DOWNLOAD_STATUSES].includes(status as typeof DOWNLOAD_STATUSES[number])) where.status = status; }
  const q = query.get("q")?.trim();
  if (q) where.OR = [{ fileName: { contains: q, mode: "insensitive" } }, { movie: { title: { contains: q, mode: "insensitive" } } }];
  const quality = query.get("quality");
  if (quality && [...DOWNLOAD_QUALITIES].includes(quality as typeof DOWNLOAD_QUALITIES[number])) where.quality = quality;
  const serverId = query.get("serverId");
  if (serverId) where.links = { some: { serverId } };
  const files = await prisma.downloadFile.findMany({ where, include: { movie: { select: { title: true, posterUrl: true, type: true } }, storageServer: { select: { id: true, name: true, status: true } }, links: { include: { server: { select: { id: true, name: true, status: true } } }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }] } }, orderBy: { createdAt: "desc" }, take: 200 });
  return NextResponse.json({ downloads: files.map(serialize) });
}

export async function POST(request: Request) {
  const session = await requireAdminApi();
  if (!session) return unauthorized();
  try {
    const body = await request.json();
    const fileSize = typeof body.fileSize === "string" && /^\d+$/.test(body.fileSize) ? BigInt(body.fileSize) : 0n;
    const format = typeof body.format === "string" ? body.format : "";
    const quality = typeof body.quality === "string" ? body.quality : "";
    const primaryUrl = typeof body.primaryUrl === "string" ? body.primaryUrl.trim() : "";
    const alternativeUrl = typeof body.alternativeUrl === "string" ? body.alternativeUrl.trim() : "";
    const storagePath = typeof body.storagePath === "string" ? body.storagePath : null;
    const replaceId = typeof body.replaceId === "string" && body.replaceId ? body.replaceId : null;
    if (typeof body.movieId !== "string" || typeof body.fileName !== "string" || !body.fileName.trim() || fileSize <= 0n || fileSize > MAX_MANAGED_DOWNLOAD_BYTES) return NextResponse.json({ error: "Choose a title and provide a file name and a valid file size up to 100 GB." }, { status: 400 });
    if (!DOWNLOAD_FORMATS.includes(format as typeof DOWNLOAD_FORMATS[number]) || !DOWNLOAD_QUALITIES.includes(quality as typeof DOWNLOAD_QUALITIES[number])) return NextResponse.json({ error: "Choose a supported video format and quality." }, { status: 400 });
    if (primaryUrl && !isSecureDownloadUrl(primaryUrl) || alternativeUrl && !isSecureDownloadUrl(alternativeUrl)) return NextResponse.json({ error: "External download links must use HTTPS." }, { status: 400 });
    if (storagePath && !isManagedStoragePath(storagePath)) return NextResponse.json({ error: "The uploaded file reference is invalid." }, { status: 400 });
    if (!storagePath && !primaryUrl) return NextResponse.json({ error: "Upload an authorized file or provide an authorized HTTPS download URL." }, { status: 400 });
    if (storagePath) {
      try {
        const storedFile = await stat(path.join(process.cwd(), "storage", storagePath));
        if (!storedFile.isFile() || BigInt(storedFile.size) !== fileSize) return NextResponse.json({ error: "The stored file size does not match the registered file size." }, { status: 400 });
      } catch {
        return NextResponse.json({ error: "The uploaded file could not be found in private storage." }, { status: 400 });
      }
    }
    const maxDownloadAttempts = Number(body.maxDownloadAttempts);
    if (!Number.isInteger(maxDownloadAttempts) || maxDownloadAttempts < 1 || maxDownloadAttempts > 100) return NextResponse.json({ error: "Maximum download attempts must be between 1 and 100." }, { status: 400 });
    const accessLevel = ["public", "registered", "admin"].includes(body.accessLevel) ? body.accessLevel : "registered";
    const movie = await prisma.movie.findFirst({ where: { id: body.movieId, deletedAt: null } });
    if (!movie) return NextResponse.json({ error: "The selected title is unavailable." }, { status: 404 });
    const episodeId = typeof body.episodeId === "string" && body.episodeId ? body.episodeId : null;
    if (episodeId && !await prisma.episode.findFirst({ where: { id: episodeId, seriesId: movie.id } })) return NextResponse.json({ error: "Episode does not belong to this series." }, { status: 400 });
    if (replaceId && !await prisma.downloadFile.findFirst({ where: { id: replaceId, movieId: movie.id, deletedAt: null } })) return NextResponse.json({ error: "The download being replaced is unavailable for this title." }, { status: 404 });
    const serverId = typeof body.serverId === "string" && body.serverId ? body.serverId : null;
    const selectedServer = serverId ? await prisma.downloadServer.findUnique({ where: { id: serverId } }) : null;
    if (serverId && (!selectedServer || selectedServer.status !== "active")) return NextResponse.json({ error: "Choose an active download server." }, { status: 400 });
    if (storagePath && selectedServer?.capacityBytes !== null && selectedServer?.capacityBytes !== undefined && selectedServer.usedBytes + fileSize > selectedServer.capacityBytes) return NextResponse.json({ error: "This file would exceed the selected server's configured capacity." }, { status: 400 });
    const download = await prisma.$transaction(async (tx) => {
      const created = await tx.downloadFile.create({ data: { movieId: movie.id, episodeId, storageServerId: serverId, fileName: body.fileName.trim().slice(0, 255), fileSize, format, quality, language: String(body.language || "English").trim().slice(0, 80) || "English", subtitles: typeof body.subtitles === "string" && body.subtitles.trim() ? body.subtitles.trim().slice(0, 240) : null, storagePath, status: body.status === "processing" ? "processing" : body.status === "disabled" ? "disabled" : "active", accessLevel, maxDownloadAttempts }, include: { movie: { select: { title: true, posterUrl: true, type: true } }, storageServer: true, links: true } });
      if (primaryUrl) await tx.downloadLink.create({ data: { downloadFileId: created.id, serverId, label: String(body.primaryLabel || "Primary link").trim().slice(0, 100) || "Primary link", url: primaryUrl, isPrimary: true } });
      if (alternativeUrl) await tx.downloadLink.create({ data: { downloadFileId: created.id, serverId, label: String(body.alternativeLabel || "Alternative link").trim().slice(0, 100) || "Alternative link", url: alternativeUrl } });
      if (replaceId) {
        await tx.downloadFile.update({ where: { id: replaceId, deletedAt: null }, data: { status: "deleted", deletedAt: new Date() } });
        await tx.downloadLink.updateMany({ where: { downloadFileId: replaceId }, data: { isActive: false } });
      }
      if (storagePath && serverId) await tx.downloadServer.update({ where: { id: serverId }, data: { usedBytes: { increment: fileSize } } });
      return tx.downloadFile.findUniqueOrThrow({ where: { id: created.id }, include: { movie: { select: { title: true, posterUrl: true, type: true } }, storageServer: { select: { id: true, name: true, status: true } }, links: { include: { server: { select: { id: true, name: true, status: true } } } } } });
    });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: replaceId ? "Replaced download" : "Added download", entity: "DownloadFile", entityId: download.id, details: `${movie.title} · ${quality} ${format}${replaceId ? ` · archived ${replaceId}` : ""}` } });
    return NextResponse.json({ download: serialize(download) }, { status: 201 });
  } catch (error) {
    console.error("Download creation failed", error);
    return NextResponse.json({ error: "Could not create this download record." }, { status: 500 });
  }
}
