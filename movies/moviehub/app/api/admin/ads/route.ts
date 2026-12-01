import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { auth } from "@/lib/auth";
import { AD_PLACEMENTS, AD_STATUSES, AD_TYPES, isAdAssetUrl, isHttpsUrl, isSafeColor, validDate } from "@/lib/advertising";

async function adminSession() {
  const session = await auth();
  return session && (session.user as typeof session.user & { role?: string }).role === "admin" ? session : null;
}

export async function GET(request: NextRequest) {
  if (!await adminSession()) return NextResponse.json({ error: "Administrator access is required." }, { status: 401 });
  const status = request.nextUrl.searchParams.get("status");
  const type = request.nextUrl.searchParams.get("type");
  const placement = request.nextUrl.searchParams.get("placement");
  const ads = await prisma.advertisement.findMany({
    where: { ...(status && AD_STATUSES.includes(status as typeof AD_STATUSES[number]) ? { status } : {}), ...(type && AD_TYPES.includes(type as typeof AD_TYPES[number]) ? { type } : {}), ...(placement ? { placement } : {}) },
    include: { advertiser: { select: { id: true, name: true, status: true } }, campaign: { select: { id: true, name: true, status: true } }, sponsoredMovie: { select: { id: true, title: true } }, _count: { select: { events: true } } },
    orderBy: { updatedAt: "desc" }, take: 300,
  });
  return NextResponse.json({ ads });
}

export async function POST(request: Request) {
  const session = await adminSession();
  if (!session) return NextResponse.json({ error: "Administrator access is required." }, { status: 401 });
  try {
    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const type = body.type;
    const placement = body.placement;
    const status = body.status;
    const startsAt = validDate(body.startsAt);
    const endsAt = validDate(body.endsAt);
    if (!title || title.length > 180 || !AD_TYPES.includes(type) || !AD_PLACEMENTS.some((item) => item.key === placement) || !AD_STATUSES.includes(status)) return NextResponse.json({ error: "Provide a title, supported ad type, placement, and status." }, { status: 400 });
    if (startsAt === undefined || endsAt === undefined || startsAt && endsAt && startsAt >= endsAt) return NextResponse.json({ error: "Enter a valid schedule where the end is after the start." }, { status: 400 });
    for (const field of ["creativeUrl", "mobileCreativeUrl", "thumbnailUrl"]) if (body[field] && !isAdAssetUrl(body[field])) return NextResponse.json({ error: `${field} must be an HTTPS URL or a MovieHub ad-media asset.` }, { status: 400 });
    if (body.destinationUrl && !isHttpsUrl(body.destinationUrl)) return NextResponse.json({ error: "The destination must be a valid HTTPS URL." }, { status: 400 });
    if (body.backgroundColor && !isSafeColor(body.backgroundColor) || body.textColor && !isSafeColor(body.textColor)) return NextResponse.json({ error: "Text and background colors must be 6-digit hex colors." }, { status: 400 });
    if (body.deviceTarget && !["all", "desktop", "mobile"].includes(body.deviceTarget)) return NextResponse.json({ error: "Choose a supported device target." }, { status: 400 });
    if (status === "active" && ["image", "video", "document", "banner", "popup"].includes(type) && !body.creativeUrl) return NextResponse.json({ error: "Add an uploaded creative or HTTPS creative URL before approving this ad." }, { status: 400 });
    if (status === "active" && type === "text" && !body.headline && !body.body) return NextResponse.json({ error: "Add text content before approving this ad." }, { status: 400 });
    if (status === "active" && type === "url" && !body.destinationUrl) return NextResponse.json({ error: "Add an HTTPS destination before approving this ad." }, { status: 400 });
    const placementSetting = await prisma.adPlacement.findUnique({ where: { key: placement } });
    if (status === "active" && placementSetting && !placementSetting.enabled) return NextResponse.json({ error: "Enable this placement before activating advertisements there." }, { status: 400 });
    if (body.advertiserId) {
      const advertiser = await prisma.advertiser.findUnique({ where: { id: body.advertiserId } });
      if (!advertiser || advertiser.status !== "approved") return NextResponse.json({ error: "Choose an approved advertiser." }, { status: 400 });
    }
    if (body.campaignId) {
      const campaign = await prisma.adCampaign.findUnique({ where: { id: body.campaignId } });
      if (!campaign || campaign.status === "archived" || campaign.advertiserId && campaign.advertiserId !== body.advertiserId) return NextResponse.json({ error: "Choose a valid campaign associated with the selected advertiser." }, { status: 400 });
      if (status === "active" && campaign.status !== "active") return NextResponse.json({ error: "Activate the campaign before activating its advertisement." }, { status: 400 });
    }
    if (body.sponsoredMovieId) {
      const movie = await prisma.movie.findFirst({ where: { id: body.sponsoredMovieId, status: "published", deletedAt: null } });
      if (!movie) return NextResponse.json({ error: "Choose a published movie for the sponsored promotion." }, { status: 400 });
    }
    const data = {
      title, description: typeof body.description === "string" ? body.description.trim().slice(0, 1200) || null : null,
      type, status, placement, advertiserId: typeof body.advertiserId === "string" && body.advertiserId ? body.advertiserId : null,
      campaignId: typeof body.campaignId === "string" && body.campaignId ? body.campaignId : null,
      sponsoredMovieId: typeof body.sponsoredMovieId === "string" && body.sponsoredMovieId ? body.sponsoredMovieId : null,
      targetAudience: typeof body.targetAudience === "string" ? body.targetAudience.trim().slice(0, 160) || null : null,
      category: typeof body.category === "string" ? body.category.trim().slice(0, 100) || null : null,
      deviceTarget: body.deviceTarget || "all",
      creativeUrl: body.creativeUrl || null, mobileCreativeUrl: body.mobileCreativeUrl || null, thumbnailUrl: body.thumbnailUrl || null, destinationUrl: body.destinationUrl || null,
      headline: typeof body.headline === "string" ? body.headline.trim().slice(0, 180) || null : null,
      body: typeof body.body === "string" ? body.body.trim().slice(0, 1200) || null : null,
      buttonText: typeof body.buttonText === "string" ? body.buttonText.trim().slice(0, 50) || null : null,
      backgroundColor: body.backgroundColor || "#18243a", textColor: body.textColor || "#ffffff",
      autoPlay: body.autoPlay === true, muted: body.muted !== false, startsAt, endsAt,
    };
    const ad = await prisma.advertisement.create({ data, include: { advertiser: true, campaign: true } });
    await prisma.adRevision.create({ data: { advertisementId: ad.id, editor: session.user?.email || "Administrator", snapshot: JSON.parse(JSON.stringify(ad)) } });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Created advertisement", entity: "Advertisement", entityId: ad.id, details: `${ad.title} · ${ad.placement}` } });
    return NextResponse.json({ ad }, { status: 201 });
  } catch (error) {
    console.error("Advertisement creation failed", error);
    return NextResponse.json({ error: "Could not create this advertisement." }, { status: 500 });
  }
}
