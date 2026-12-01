import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { requireAdminApi, unauthorized } from "@/lib/downloads";

function csv(value: unknown) { const text = String(value ?? ""); return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text; }
export async function GET() {
  if (!await requireAdminApi()) return unauthorized();
  const downloads = await prisma.downloadFile.findMany({ where: { deletedAt: null }, include: { movie: { select: { title: true } }, links: { include: { server: { select: { name: true } } } } }, orderBy: { createdAt: "desc" } });
  const rows = [["ID", "Movie", "File name", "File size bytes", "Format", "Quality", "Language", "Server", "Download count", "Status", "Access", "Date added"], ...downloads.map((file) => [file.id, file.movie.title, file.fileName, file.fileSize.toString(), file.format, file.quality, file.language, file.links.find((link) => link.isPrimary)?.server?.name || (file.links.length ? "Authorized external" : "Managed storage"), file.downloadCount.toString(), file.status, file.accessLevel, file.createdAt.toISOString()])];
  return new NextResponse(`\uFEFF${rows.map((row) => row.map(csv).join(",")).join("\r\n")}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=moviehub-downloads.csv", "Cache-Control": "no-store" } });
}
