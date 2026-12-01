import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { requireAdminApi, toByteString, unauthorized } from "@/lib/downloads";

export async function GET(request: NextRequest) {
  if (!await requireAdminApi()) return unauthorized();
  const status = request.nextUrl.searchParams.get("status");
  const where = status && ["started", "completed", "failed"].includes(status) ? { status } : undefined;
  const logs = await prisma.downloadLog.findMany({ where, include: { movie: { select: { title: true } }, downloadFile: { select: { fileName: true, quality: true } }, user: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 300 });
  return NextResponse.json({ logs: logs.map((log) => ({ ...log, bytesDelivered: toByteString(log.bytesDelivered) })) });
}
