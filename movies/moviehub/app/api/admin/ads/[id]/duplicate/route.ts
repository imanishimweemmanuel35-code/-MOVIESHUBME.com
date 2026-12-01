import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Administrator access is required." }, { status: 401 });
  const { id } = await params;
  const source = await prisma.advertisement.findUnique({ where: { id } });
  if (!source) return NextResponse.json({ error: "Advertisement not found." }, { status: 404 });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...data } = source;
  const ad = await prisma.advertisement.create({ data: { ...data, title: `${source.title} (copy)`, status: "draft", startsAt: null, endsAt: null } });
  await prisma.adRevision.create({ data: { advertisementId: ad.id, editor: session.user?.email || "Administrator", snapshot: JSON.parse(JSON.stringify(ad)) } });
  return NextResponse.json({ ad }, { status: 201 });
}
