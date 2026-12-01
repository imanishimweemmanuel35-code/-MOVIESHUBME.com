import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { formatBytes, requireAdminApi, toByteString, unauthorized } from "@/lib/downloads";

export async function GET() {
  if (!await requireAdminApi()) return unauthorized();
  const now = new Date();
  const since = new Date(now.getTime() - 13 * 86400000);
  const activeSince = new Date(now.getTime() - 30 * 60_000);
  const [files, activeFiles, activeTransfers, grouped, bytes, recent, topFiles, logs] = await Promise.all([
    prisma.downloadFile.count({ where: { deletedAt: null } }),
    prisma.downloadFile.count({ where: { deletedAt: null, status: "active" } }),
    prisma.downloadLog.count({ where: { status: "started", createdAt: { gte: activeSince } } }),
    prisma.downloadLog.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.downloadLog.aggregate({ _sum: { bytesDelivered: true } }),
    prisma.downloadLog.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, status: true, bytesDelivered: true, downloadFile: { select: { quality: true } } } }),
    prisma.downloadLog.groupBy({ by: ["downloadFileId"], where: { status: { in: ["started", "completed"] }, downloadFileId: { not: null } }, _count: { _all: true }, orderBy: { _count: { downloadFileId: "desc" } }, take: 5 }),
    prisma.downloadLog.findMany({ where: { status: "completed" }, select: { country: true }, take: 1000 }),
  ]);
  const ids = topFiles.map((item) => item.downloadFileId).filter((id): id is string => Boolean(id));
  const titles = await prisma.downloadFile.findMany({ where: { id: { in: ids } }, select: { id: true, fileName: true, movie: { select: { title: true } } } });
  const status = Object.fromEntries(grouped.map((item) => [item.status, item._count._all]));
  const days = Array.from({ length: 14 }, (_, index) => { const date = new Date(now.getTime() - (13 - index) * 86400000); date.setHours(0, 0, 0, 0); const next = new Date(date.getTime() + 86400000); return { label: date.toLocaleDateString("en", { month: "short", day: "numeric" }), downloads: recent.filter((item) => item.createdAt >= date && item.createdAt < next && item.status !== "failed").length, failures: recent.filter((item) => item.createdAt >= date && item.createdAt < next && item.status === "failed").length }; });
  const byQuality = recent.reduce<Record<string, number>>((result, item) => { if (item.status !== "failed" && item.downloadFile?.quality) result[item.downloadFile.quality] = (result[item.downloadFile.quality] || 0) + 1; return result; }, {});
  const byCountry = logs.reduce<Record<string, number>>((result, item) => { if (item.country) result[item.country] = (result[item.country] || 0) + 1; return result; }, {});
  return NextResponse.json({ totals: { files, activeFiles, downloads: (status.started || 0) + (status.completed || 0), active: activeTransfers, completed: status.completed || 0, failed: status.failed || 0, bandwidthBytes: toByteString(bytes._sum.bytesDelivered), bandwidth: formatBytes(bytes._sum.bytesDelivered) }, days, byQuality, byCountry, popular: topFiles.map((item) => { const file = titles.find((title) => title.id === item.downloadFileId); return { id: item.downloadFileId, movie: file?.movie.title || "Removed title", fileName: file?.fileName || "Unavailable file", downloads: item._count._all }; }) });
}
