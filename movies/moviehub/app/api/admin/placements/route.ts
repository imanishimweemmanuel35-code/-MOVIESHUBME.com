import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";
import { AD_PLACEMENTS } from "@/lib/advertising";
import { ensureAdPlacements } from "@/lib/ads-public";
async function admin(){const s=await auth();return s&&(s.user as typeof s.user&{role?:string}).role==="admin"?s:null;}
export async function GET(){if(!await admin())return NextResponse.json({error:"Administrator access is required."},{status:401});await ensureAdPlacements();return NextResponse.json({placements:await prisma.adPlacement.findMany({orderBy:{label:"asc"}})});}
export async function PATCH(request:Request){const s=await admin();if(!s)return NextResponse.json({error:"Administrator access is required."},{status:401});try{const b=await request.json();if(!AD_PLACEMENTS.some(x=>x.key===b.key)||typeof b.enabled!=="boolean"||!Number.isInteger(b.maxAds)||b.maxAds<0||b.maxAds>5)return NextResponse.json({error:"Placement settings are invalid."},{status:400});const meta=AD_PLACEMENTS.find(x=>x.key===b.key)!;const item=await prisma.adPlacement.upsert({where:{key:b.key},update:{enabled:b.enabled,maxAds:b.maxAds},create:{key:b.key,label:meta.label,enabled:b.enabled,maxAds:b.maxAds}});await prisma.activityLog.create({data:{actor:s.user?.name||"Administrator",action:"Updated ad placement",entity:"AdPlacement",entityId:item.key,details:`${item.label} · ${item.enabled?"enabled":"disabled"}`}});return NextResponse.json({placement:item});}catch{return NextResponse.json({error:"Could not save this placement."},{status:500});}}
