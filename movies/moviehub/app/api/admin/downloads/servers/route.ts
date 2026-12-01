import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { isSecureDownloadUrl, requireAdminApi, toByteString, unauthorized } from "@/lib/downloads";

function serialize(server: { id: string; name: string; type: string; baseUrl: string | null; status: string; capacityBytes: bigint | null; usedBytes: bigint; bandwidthBytes: bigint; isBackup: boolean; createdAt: Date; updatedAt: Date; _count?: { downloadLinks: number } }) {
  return { ...server, capacityBytes: server.capacityBytes?.toString() ?? null, usedBytes: toByteString(server.usedBytes), bandwidthBytes: toByteString(server.bandwidthBytes) };
}

export async function GET() {
  if (!await requireAdminApi()) return unauthorized();
  const servers = await prisma.downloadServer.findMany({ include: { _count: { select: { downloadLinks: true } } }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ servers: servers.map(serialize) });
}

export async function POST(request: Request) {
  const session = await requireAdminApi();
  if (!session) return unauthorized();
  try {
    const body = await request.json();
    const type = typeof body.type === "string" ? body.type : "";
    const baseUrl = typeof body.baseUrl === "string" ? body.baseUrl.trim() : "";
    const capacityBytes = typeof body.capacityBytes === "string" && /^\d+$/.test(body.capacityBytes) ? BigInt(body.capacityBytes) : null;
    if (typeof body.name !== "string" || !body.name.trim() || !["local", "object_storage", "remote", "external"].includes(type)) return NextResponse.json({ error: "Provide a server name and supported server type." }, { status: 400 });
    if (baseUrl && !isSecureDownloadUrl(baseUrl)) return NextResponse.json({ error: "Server URLs must use HTTPS." }, { status: 400 });
    if (capacityBytes !== null && capacityBytes > 10_000n * 1024n * 1024n * 1024n) return NextResponse.json({ error: "Server capacity is outside the supported range." }, { status: 400 });
    const server = await prisma.downloadServer.create({ data: { name: body.name.trim().slice(0, 100), type, baseUrl: baseUrl || null, capacityBytes, isBackup: Boolean(body.isBackup), status: body.status === "disabled" ? "disabled" : "active" }, include: { _count: { select: { downloadLinks: true } } } });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Added download server", entity: "DownloadServer", entityId: server.id, details: server.name } });
    return NextResponse.json({ server: serialize(server) }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") return NextResponse.json({ error: "A server with that name already exists." }, { status: 409 });
    return NextResponse.json({ error: "Could not add this download server." }, { status: 500 });
  }
}
