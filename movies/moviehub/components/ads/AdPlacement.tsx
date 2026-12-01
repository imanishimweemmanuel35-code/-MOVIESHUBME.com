import { getAdsForPlacement } from "@/lib/ads-public";
import AdSlot from "./AdSlot";

export default async function AdPlacement({ placement }: { placement: string }) {
  const ads = await getAdsForPlacement(placement);
  if (!ads.length) return null;
  return <div className={`public-ad-placement public-ad-placement-${placement}`} aria-label="Sponsored advertisements">{ads.map((ad) => <AdSlot key={ad.id} ad={ad}/>)}</div>;
}
