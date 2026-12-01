import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (session && user?.role === "suspended") return NextResponse.json({ error: "This account is suspended and cannot download files." }, { status: 403 });
  const { id } = await params;
  const settings = await prisma.downloadSetting.upsert({ where: { id: "default" }, update: {}, create: { id: "default" } });
  if (settings.maintenanceMode) return NextResponse.json({ error: "Downloads are temporarily unavailable." }, { status: 503 });
  const file = await prisma.downloadFile.findFirst({ where: { id, status: "active", deletedAt: null, OR: [{ storageServerId: null }, { storageServer: { is: { status: "active" } } }] }, include: { links: { where: { isActive: true, OR: [{ serverId: null }, { server: { is: { status: "active" } } }] }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }] } } });
  if (!file) return NextResponse.json({ error: "This download is unavailable." }, { status: 404 });
  if (file.accessLevel === "registered" && settings.requireRegisteredUsers && !user?.id) return NextResponse.json({ error: "Sign in to download this authorized file." }, { status: 401 });
  if (file.accessLevel === "admin" && user?.role !== "admin") return NextResponse.json({ error: "You do not have access to this download." }, { status: 403 });
  const requestedLinkId = new URL(request.url).searchParams.get("link");
  const external = requestedLinkId ? file.links.find((link) => link.id === requestedLinkId) : file.links[0];
  if (requestedLinkId && !external) return NextResponse.json({ error: "This download link is unavailable." }, { status: 404 });
  if (!external && !file.storagePath) return NextResponse.json({ error: "No delivery location is configured for this file." }, { status: 503 });
  const since = new Date(Date.now() - settings.rateLimitWindowMinutes * 60_000);
  const attempts = user?.id ? await prisma.downloadLog.count({ where: { userId: user.id, downloadFileId: file.id, createdAt: { gte: since } } }) : 0;
  if (attempts >= Math.min(settings.rateLimitAttempts, settings.defaultMaxDownloadAttempts, file.maxDownloadAttempts)) return NextResponse.json({ error: "Download attempt limit reached. Please try again later." }, { status: 429 });
  const log = await prisma.$transaction(async (tx) => {
    const entry = await tx.downloadLog.create({ data: { movieId: file.movieId, downloadFileId: file.id, userId: user?.id, status: "started" } });
    await tx.downloadFile.update({ where: { id: file.id }, data: { downloadCount: { increment: 1 } } });
    return entry;
  });
  if (external) return NextResponse.json({ logId: log.id, status: "started", url: external.url, external: true });
  if (file.storagePath) return NextResponse.json({ logId: log.id, status: "started", url: `/api/downloads/${file.id}/file?log=${log.id}`, external: false });
  return NextResponse.json({ error: "No delivery location is configured for this file." }, { status: 503 });
}
