import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { isSecureDownloadUrl, requireAdminApi, unauthorized } from "@/lib/downloads";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminApi();
  if (!session) return unauthorized();
  try {
    const { id } = await params;
    const body = await request.json();
    const data: { isActive?: boolean; url?: string; label?: string } = {};
    if (typeof body.isActive === "boolean") data.isActive = body.isActive;
    if (typeof body.url === "string") { const url = body.url.trim(); if (!isSecureDownloadUrl(url)) return NextResponse.json({ error: "Download links must use HTTPS." }, { status: 400 }); data.url = url; }
    if (typeof body.label === "string" && body.label.trim()) data.label = body.label.trim().slice(0, 100);
    if (!Object.keys(data).length) return NextResponse.json({ error: "No valid link changes were supplied." }, { status: 400 });
    const link = await prisma.downloadLink.update({ where: { id }, data, include: { downloadFile: { include: { movie: { select: { title: true } } } } } });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: link.isActive ? "Enabled download link" : "Disabled download link", entity: "DownloadLink", entityId: id, details: link.downloadFile.movie.title } });
    return NextResponse.json({ id, ...data });
  } catch { return NextResponse.json({ error: "Could not update this download link." }, { status: 404 }); }
}
