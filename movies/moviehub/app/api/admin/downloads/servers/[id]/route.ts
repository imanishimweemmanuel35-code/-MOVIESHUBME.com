import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { requireAdminApi, unauthorized } from "@/lib/downloads";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminApi();
  if (!session) return unauthorized();
  try {
    const { id } = await params;
    const body = await request.json();
    const data: { name?: string; type?: string; baseUrl?: string | null; status?: string; capacityBytes?: bigint | null; isBackup?: boolean } = {};
    if (body.status !== undefined) { if (!["active", "unavailable", "disabled"].includes(body.status)) return NextResponse.json({ error: "Choose a valid server status." }, { status: 400 }); data.status = body.status; }
    if (body.name !== undefined) { if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 100) return NextResponse.json({ error: "Server name must be 1–100 characters." }, { status: 400 }); data.name = body.name.trim(); }
    if (body.type !== undefined) { if (!["local", "object_storage", "remote", "external"].includes(body.type)) return NextResponse.json({ error: "Choose a supported server type." }, { status: 400 }); data.type = body.type; }
    if (body.baseUrl !== undefined) {
      const baseUrl = typeof body.baseUrl === "string" ? body.baseUrl.trim() : "";
      if (baseUrl) { try { if (new URL(baseUrl).protocol !== "https:") throw new Error(); } catch { return NextResponse.json({ error: "Server URLs must be valid HTTPS URLs." }, { status: 400 }); } }
      data.baseUrl = baseUrl || null;
    }
    if (body.capacityBytes !== undefined) {
      const capacity = body.capacityBytes === "" || body.capacityBytes === null ? null : typeof body.capacityBytes === "string" && /^\d+$/.test(body.capacityBytes) ? BigInt(body.capacityBytes) : -1n;
      if (capacity !== null && (capacity < 0n || capacity > 10_000n * 1024n ** 3n)) return NextResponse.json({ error: "Capacity must be between 0 and 10,000 GB." }, { status: 400 });
      data.capacityBytes = capacity;
    }
    if (body.isBackup !== undefined) { if (typeof body.isBackup !== "boolean") return NextResponse.json({ error: "Backup selection must be a boolean." }, { status: 400 }); data.isBackup = body.isBackup; }
    if (!Object.keys(data).length) return NextResponse.json({ error: "No supported server changes were supplied." }, { status: 400 });
    if (data.capacityBytes !== undefined && data.capacityBytes !== null) {
      const current = await prisma.downloadServer.findUnique({ where: { id }, select: { usedBytes: true } });
      if (!current) return NextResponse.json({ error: "Download server not found." }, { status: 404 });
      if (data.capacityBytes < current.usedBytes) return NextResponse.json({ error: "Capacity cannot be lower than the storage already in use." }, { status: 400 });
    }
    const server = await prisma.downloadServer.update({ where: { id }, data });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Updated download server", entity: "DownloadServer", entityId: id, details: `${server.name} · ${server.status}` } });
    return NextResponse.json({ id, name: server.name, status: server.status });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") return NextResponse.json({ error: "A server with that name already exists." }, { status: 409 });
    return NextResponse.json({ error: "Could not update this server." }, { status: 404 });
  }
}
