import { NextRequest, NextResponse } from "next/server";
import { getAdsForPlacement } from "@/lib/ads-public";
import { AD_PLACEMENTS } from "@/lib/advertising";

export async function GET(request: NextRequest) {
  const placement = request.nextUrl.searchParams.get("placement") || "";
  if (!AD_PLACEMENTS.some((item) => item.key === placement)) return NextResponse.json({ ads: [] });
  const ads = await getAdsForPlacement(placement);
  return NextResponse.json({ ads }, { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=60" } });
}
