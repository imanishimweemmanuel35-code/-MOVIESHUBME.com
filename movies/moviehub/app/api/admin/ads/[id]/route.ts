import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { auth } from "@/lib/auth";
import { AD_PLACEMENTS, AD_STATUSES, AD_TYPES, isAdAssetUrl, isHttpsUrl, isSafeColor, validDate } from "@/lib/advertising";

async function requireAdmin() {
  const session = await auth();
  return session && (session.user as typeof session.user & { role?: string }).role === "admin" ? session : null;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Administrator access is required." }, { status: 401 });
  const { id } = await params;
  const ad = await prisma.advertisement.findUnique({ where: { id }, include: { advertiser: true, campaign: true, sponsoredMovie: true, revisions: { orderBy: { createdAt: "desc" }, take: 20 } } });
  return ad ? NextResponse.json({ ad }) : NextResponse.json({ error: "Advertisement not found." }, { status: 404 });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Administrator access is required." }, { status: 401 });
  const { id } = await params;
  try {
    const body = await request.json();
    const current = await prisma.advertisement.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Advertisement not found." }, { status: 404 });
    const title = typeof body.title === "string" ? body.title.trim() : current.title;
    const type = body.type ?? current.type;
    const placement = body.placement ?? current.placement;
    const status = body.status ?? current.status;
    const startsAt = body.startsAt === undefined ? current.startsAt : validDate(body.startsAt);
    const endsAt = body.endsAt === undefined ? current.endsAt : validDate(body.endsAt);
    if (!title || title.length > 180 || !AD_TYPES.includes(type) || !AD_PLACEMENTS.some((item) => item.key === placement) || !AD_STATUSES.includes(status)) return NextResponse.json({ error: "Provide a title, supported ad type, placement, and status." }, { status: 400 });
    if (startsAt === undefined || endsAt === undefined || startsAt && endsAt && startsAt >= endsAt) return NextResponse.json({ error: "Enter a valid schedule where the end is after the start." }, { status: 400 });
    for (const field of ["creativeUrl", "mobileCreativeUrl", "thumbnailUrl"]) { const value = body[field] === undefined ? current[field as keyof typeof current] : body[field]; if (value && !isAdAssetUrl(value)) return NextResponse.json({ error: `${field} must be an HTTPS URL or a MovieHub ad-media asset.` }, { status: 400 }); }
    const destination = body.destinationUrl === undefined ? current.destinationUrl : body.destinationUrl;
    if (destination && !isHttpsUrl(destination)) return NextResponse.json({ error: "The destination must be a valid HTTPS URL." }, { status: 400 });
    const data = {
      title, type, placement, status, startsAt, endsAt,
      description: body.description === undefined ? current.description : typeof body.description === "string" ? body.description.trim().slice(0, 1200) || null : null,
      advertiserId: body.advertiserId === undefined ? current.advertiserId : body.advertiserId || null,
      campaignId: body.campaignId === undefined ? current.campaignId : body.campaignId || null,
      sponsoredMovieId: body.sponsoredMovieId === undefined ? current.sponsoredMovieId : body.sponsoredMovieId || null,
      targetAudience: body.targetAudience === undefined ? current.targetAudience : String(body.targetAudience).trim().slice(0, 160) || null,
      category: body.category === undefined ? current.category : String(body.category).trim().slice(0, 100) || null,
      deviceTarget: body.deviceTarget ?? current.deviceTarget,
      creativeUrl: body.creativeUrl === undefined ? current.creativeUrl : body.creativeUrl || null,
      mobileCreativeUrl: body.mobileCreativeUrl === undefined ? current.mobileCreativeUrl : body.mobileCreativeUrl || null,
      thumbnailUrl: body.thumbnailUrl === undefined ? current.thumbnailUrl : body.thumbnailUrl || null,
      destinationUrl: body.destinationUrl === undefined ? current.destinationUrl : body.destinationUrl || null,
      headline: body.headline === undefined ? current.headline : String(body.headline).trim().slice(0, 180) || null,
      body: body.body === undefined ? current.body : String(body.body).trim().slice(0, 1200) || null,
      buttonText: body.buttonText === undefined ? current.buttonText : String(body.buttonText).trim().slice(0, 50) || null,
      backgroundColor: body.backgroundColor ?? current.backgroundColor,
      textColor: body.textColor ?? current.textColor,
      autoPlay: body.autoPlay ?? current.autoPlay,
      muted: body.muted ?? current.muted,
    };
    if (!isSafeColor(data.backgroundColor) || !isSafeColor(data.textColor) || !["all", "desktop", "mobile"].includes(data.deviceTarget)) return NextResponse.json({ error: "Choose valid colors and device targeting." }, { status: 400 });
    if (status === "active" && ["image", "video", "document", "banner", "popup"].includes(type) && !data.creativeUrl) return NextResponse.json({ error: "Add an uploaded creative or HTTPS creative URL before approving this ad." }, { status: 400 });
    if (status === "active" && type === "text" && !data.headline && !data.body) return NextResponse.json({ error: "Add text content before approving this ad." }, { status: 400 });
    if (status === "active" && type === "url" && !data.destinationUrl) return NextResponse.json({ error: "Add an HTTPS destination before approving this ad." }, { status: 400 });
    const placementSetting = await prisma.adPlacement.findUnique({ where: { key: placement } });
    if (status === "active" && placementSetting && !placementSetting.enabled) return NextResponse.json({ error: "Enable this placement before activating advertisements there." }, { status: 400 });
    if (data.advertiserId) { const advertiser = await prisma.advertiser.findUnique({ where: { id: data.advertiserId } }); if (!advertiser || advertiser.status !== "approved") return NextResponse.json({ error: "Choose an approved advertiser." }, { status: 400 }); }
    if (data.campaignId) { const campaign = await prisma.adCampaign.findUnique({ where: { id: data.campaignId } }); if (!campaign || campaign.status === "archived" || campaign.advertiserId && campaign.advertiserId !== data.advertiserId || status === "active" && campaign.status !== "active") return NextResponse.json({ error: "Choose an active campaign associated with this advertiser." }, { status: 400 }); }
    if (data.sponsoredMovieId && !await prisma.movie.findFirst({ where: { id: data.sponsoredMovieId, status: "published", deletedAt: null } })) return NextResponse.json({ error: "Choose a published sponsored title." }, { status: 400 });
    const ad = await prisma.advertisement.update({ where: { id }, data });
    await prisma.adRevision.create({ data: { advertisementId: id, editor: session.user?.email || "Administrator", snapshot: JSON.parse(JSON.stringify(ad)) } });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Updated advertisement", entity: "Advertisement", entityId: id, details: `${ad.title} · ${ad.status}` } });
    return NextResponse.json({ ad });
  } catch (error) {
    console.error("Advertisement update failed", error);
    return NextResponse.json({ error: "Could not update this advertisement." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Administrator access is required." }, { status: 401 });
  const { id } = await params;
  try {
    const ad = await prisma.advertisement.update({ where: { id }, data: { status: "archived" } });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Archived advertisement", entity: "Advertisement", entityId: id, details: ad.title } });
    return NextResponse.json({ archived: true });
  } catch { return NextResponse.json({ error: "Advertisement not found." }, { status: 404 }); }
}
