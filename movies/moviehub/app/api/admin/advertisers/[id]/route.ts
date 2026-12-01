import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){const s=await auth();if(!s||(s.user as typeof s.user&{role?:string}).role!=="admin")return NextResponse.json({error:"Administrator access is required."},{status:401});const{id}=await params;try{const b=await request.json();if(!["approved","pending","paused"].includes(b.status))return NextResponse.json({error:"Invalid advertiser status."},{status:400});const advertiser=await prisma.advertiser.update({where:{id},data:{status:b.status}});return NextResponse.json({advertiser});}catch{return NextResponse.json({error:"Could not update advertiser."},{status:404});}}
