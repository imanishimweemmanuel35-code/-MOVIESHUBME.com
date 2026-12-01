import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") {
    return NextResponse.json({ error: "Administrator access is required." }, { status: 401 });
  }

  const { id } = await params;
  try {
    const body = await request.json();
    const current = await prisma.adCampaign.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });

    const data: {
      status?: string;
      name?: string;
      description?: string | null;
      startsAt?: Date | null;
      endsAt?: Date | null;
      budget?: number | null;
      advertiserId?: string | null;
    } = {};
    if (body.status !== undefined) {
      if (!["active", "paused", "draft", "archived"].includes(body.status)) return NextResponse.json({ error: "Invalid campaign status." }, { status: 400 });
      data.status = body.status;
    }
    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 160) return NextResponse.json({ error: "Campaign name is required and must be under 160 characters." }, { status: 400 });
      data.name = body.name.trim();
    }
    if (body.description !== undefined) data.description = typeof body.description === "string" ? body.description.slice(0, 1200) : null;
    const parseDate = (value: unknown): Date | null => {
      if (value === null || value === "") return null;
      const date = new Date(String(value));
      return Number.isNaN(date.getTime()) ? new Date(Number.NaN) : date;
    };
    if (body.startsAt !== undefined) data.startsAt = parseDate(body.startsAt);
    if (body.endsAt !== undefined) data.endsAt = parseDate(body.endsAt);
    const startsAt = data.startsAt === undefined ? current.startsAt : data.startsAt;
    const endsAt = data.endsAt === undefined ? current.endsAt : data.endsAt;
    if ((startsAt && Number.isNaN(startsAt.getTime())) || (endsAt && Number.isNaN(endsAt.getTime())) || (startsAt && endsAt && startsAt >= endsAt)) {
      return NextResponse.json({ error: "Campaign dates must be valid, with the end after the start." }, { status: 400 });
    }
    if (body.budget !== undefined) {
      const value = body.budget === "" || body.budget === null ? null : Number(body.budget);
      if (value !== null && (!Number.isFinite(value) || value < 0)) return NextResponse.json({ error: "Budget must be zero or greater." }, { status: 400 });
      data.budget = value;
    }
    if (body.advertiserId !== undefined) {
      if (body.advertiserId && !await prisma.advertiser.findFirst({ where: { id: body.advertiserId, status: "approved" } })) {
        return NextResponse.json({ error: "Choose an approved advertiser." }, { status: 400 });
      }
      data.advertiserId = body.advertiserId || null;
    }

    const campaign = await prisma.adCampaign.update({ where: { id }, data });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Updated ad campaign", entity: "AdCampaign", entityId: id, details: campaign.name } });
    return NextResponse.json({ campaign });
  } catch {
    return NextResponse.json({ error: "Could not update campaign." }, { status: 500 });
  }
}
