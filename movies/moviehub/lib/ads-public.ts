import { prisma } from "@/lib/database";
import { AD_PLACEMENTS } from "@/lib/advertising";

let placementsReady: Promise<void> | undefined;
export async function ensureAdPlacements() {
  placementsReady ??= Promise.all(AD_PLACEMENTS.map((item) => prisma.adPlacement.upsert({ where: { key: item.key }, update: { label: item.label }, create: { key: item.key, label: item.label } }))).then(() => undefined).catch((error) => { placementsReady = undefined; throw error; });
  await placementsReady;
}

export async function getAdsForPlacement(placement: string) {
  await ensureAdPlacements();
  const setting = await prisma.adPlacement.findUnique({ where: { key: placement } });
  if (!setting?.enabled || setting.maxAds <= 0) return [];
  const now = new Date();
  const ads = await prisma.advertisement.findMany({
    where: {
      placement,
      status: "active",
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
        { OR: [{ advertiserId: null }, { advertiser: { is: { status: "approved" } } }] },
        { OR: [{ campaignId: null }, { campaign: { is: { status: "active", AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }] } } }] },
      ],
    },
    select: { id: true, title: true, type: true, placement: true, creativeUrl: true, mobileCreativeUrl: true, thumbnailUrl: true, destinationUrl: true, headline: true, body: true, buttonText: true, backgroundColor: true, textColor: true, autoPlay: true, muted: true, deviceTarget: true, sponsoredMovie: { select: { title: true, slug: true, posterUrl: true } } },
    take: setting.maxAds,
  });
  return ads;
}
