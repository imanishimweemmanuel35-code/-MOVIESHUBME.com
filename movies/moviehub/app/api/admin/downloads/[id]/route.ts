import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { DOWNLOAD_STATUSES, MAX_MANAGED_DOWNLOAD_BYTES, requireAdminApi, unauthorized } from "@/lib/downloads";
import { DOWNLOAD_FORMATS, DOWNLOAD_QUALITIES } from "@/lib/downloads";

async function update(request: Request, params: Promise<{ id: string }>) {
  const session = await requireAdminApi();
  if (!session) return unauthorized();
  try {
    const { id } = await params;
    const body = await request.json();
    const updateData: { status?: string; maxDownloadAttempts?: number; accessLevel?: string; fileName?: string; fileSize?: bigint; format?: string; quality?: string; language?: string; subtitles?: string | null } = {};
    if (typeof body.status === "string") {
      if (!DOWNLOAD_STATUSES.includes(body.status as typeof DOWNLOAD_STATUSES[number])) return NextResponse.json({ error: "Invalid download status." }, { status: 400 });
      updateData.status = body.status;
    }
    if (body.maxDownloadAttempts !== undefined) { const attempts = Number(body.maxDownloadAttempts); if (!Number.isInteger(attempts) || attempts < 1 || attempts > 100) return NextResponse.json({ error: "Maximum download attempts must be between 1 and 100." }, { status: 400 }); updateData.maxDownloadAttempts = attempts; }
    if (body.accessLevel !== undefined) { if (!["public", "registered", "admin"].includes(body.accessLevel)) return NextResponse.json({ error: "Invalid access level." }, { status: 400 }); updateData.accessLevel = body.accessLevel; }
    if (body.fileName !== undefined) { if (typeof body.fileName !== "string" || !body.fileName.trim() || body.fileName.trim().length > 255) return NextResponse.json({ error: "File name is required and must be at most 255 characters." }, { status: 400 }); updateData.fileName = body.fileName.trim(); }
    if (body.fileSize !== undefined) { if (typeof body.fileSize !== "string" || !/^\d+$/.test(body.fileSize) || BigInt(body.fileSize) <= 0n || BigInt(body.fileSize) > MAX_MANAGED_DOWNLOAD_BYTES) return NextResponse.json({ error: "File size must be between 1 byte and 100 GB." }, { status: 400 }); updateData.fileSize = BigInt(body.fileSize); }
    if (body.format !== undefined) { if (!DOWNLOAD_FORMATS.includes(body.format)) return NextResponse.json({ error: "Choose a supported video format." }, { status: 400 }); updateData.format = body.format; }
    if (body.quality !== undefined) { if (!DOWNLOAD_QUALITIES.includes(body.quality)) return NextResponse.json({ error: "Choose a supported video quality." }, { status: 400 }); updateData.quality = body.quality; }
    if (body.language !== undefined) { if (typeof body.language !== "string" || !body.language.trim() || body.language.trim().length > 80) return NextResponse.json({ error: "Enter a language up to 80 characters." }, { status: 400 }); updateData.language = body.language.trim(); }
    if (body.subtitles !== undefined) { if (body.subtitles !== null && (typeof body.subtitles !== "string" || body.subtitles.length > 240)) return NextResponse.json({ error: "Subtitle details must be at most 240 characters." }, { status: 400 }); updateData.subtitles = typeof body.subtitles === "string" && body.subtitles.trim() ? body.subtitles.trim() : null; }
    if (!Object.keys(updateData).length) return NextResponse.json({ error: "No supported changes were supplied." }, { status: 400 });
    const current = await prisma.downloadFile.findFirst({ where: { id, deletedAt: null }, include: { movie: { select: { title: true } }, storageServer: true } });
    if (!current) return NextResponse.json({ error: "Could not update this download." }, { status: 404 });
    if (updateData.fileSize !== undefined && current.storagePath && current.storageServer?.capacityBytes !== null && current.storageServer?.capacityBytes !== undefined && current.storageServer.usedBytes - current.fileSize + updateData.fileSize > current.storageServer.capacityBytes) return NextResponse.json({ error: "The updated file size would exceed the storage server's configured capacity." }, { status: 400 });
    const download = await prisma.$transaction(async (tx) => {
      const updated = await tx.downloadFile.update({ where: { id, deletedAt: null }, data: updateData, include: { movie: { select: { title: true } } } });
      if (updateData.fileSize !== undefined && current.storagePath && current.storageServerId) await tx.downloadServer.update({ where: { id: current.storageServerId }, data: { usedBytes: { increment: updateData.fileSize - current.fileSize } } });
      return updated;
    });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Updated download", entity: "DownloadFile", entityId: id, details: `${download.movie.title} · ${download.status}` } });
    return NextResponse.json({ id, updated: true });
  } catch { return NextResponse.json({ error: "Could not update this download." }, { status: 404 }); }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) { return update(request, params); }
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) { return update(request, params); }

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminApi();
  if (!session) return unauthorized();
  try {
    const { id } = await params;
    const download = await prisma.$transaction(async (tx) => {
      const file = await tx.downloadFile.update({ where: { id, deletedAt: null }, data: { status: "deleted", deletedAt: new Date() }, include: { movie: { select: { title: true } } } });
      await tx.downloadLink.updateMany({ where: { downloadFileId: id }, data: { isActive: false } });
      return file;
    });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Soft-deleted download", entity: "DownloadFile", entityId: id, details: `${download.movie.title} · physical file retained` } });
    return NextResponse.json({ id, deleted: true });
  } catch { return NextResponse.json({ error: "Could not delete this download." }, { status: 404 }); }
}
