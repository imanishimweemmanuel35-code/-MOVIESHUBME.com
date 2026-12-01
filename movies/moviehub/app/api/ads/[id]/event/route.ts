import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { isSameOrigin } from "@/lib/advertising";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  let body: { eventType?: unknown; placement?: unknown; device?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid event." }, { status: 400 }); }
  if (!(["impression", "click"] as unknown[]).includes(body.eventType) || typeof body.placement !== "string" || !/^[a-z_]{2,40}$/.test(body.placement)) return NextResponse.json({ error: "Invalid event details." }, { status: 400 });
  const { id } = await params;
  const now = new Date();
  const ad = await prisma.advertisement.findFirst({ where: { id, placement: body.placement, status: "active", AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }, { OR: [{ advertiserId: null }, { advertiser: { is: { status: "approved" } } }] }, { OR: [{ campaignId: null }, { campaign: { is: { status: "active", AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }] } } }] }] }, select: { id: true } });
  const placement = await prisma.adPlacement.findUnique({ where: { key: body.placement }, select: { enabled: true } });
  if (!ad || !placement?.enabled) return NextResponse.json({ error: "Advertisement is no longer active." }, { status: 404 });
  await prisma.adEvent.create({ data: { advertisementId: id, eventType: body.eventType as string, placement: body.placement, device: typeof body.device === "string" && ["mobile", "desktop"].includes(body.device) ? body.device : null } });
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
