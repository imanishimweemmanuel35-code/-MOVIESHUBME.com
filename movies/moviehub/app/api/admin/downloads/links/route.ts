import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { requireAdminApi, unauthorized } from "@/lib/downloads";

export async function GET(request: NextRequest) {
  if (!await requireAdminApi()) return unauthorized();
  const onlyInactive = request.nextUrl.searchParams.get("status") === "inactive";
  const links = await prisma.downloadLink.findMany({ where: onlyInactive ? { isActive: false } : undefined, include: { downloadFile: { include: { movie: { select: { title: true } } } }, server: { select: { id: true, name: true, status: true } } }, orderBy: { createdAt: "desc" }, take: 250 });
  return NextResponse.json({ links: links.map((link) => ({ ...link, downloadFile: { ...link.downloadFile, fileSize: link.downloadFile.fileSize.toString(), downloadCount: link.downloadFile.downloadCount.toString() } })) });
}
