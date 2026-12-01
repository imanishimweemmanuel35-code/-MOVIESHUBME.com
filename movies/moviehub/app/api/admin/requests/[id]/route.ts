import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";

const validStatuses = ["pending", "in_review", "fulfilled", "declined"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    const { status } = await request.json();
    if (!validStatuses.includes(status)) return NextResponse.json({ error: "Choose a valid request status." }, { status: 400 });
    const item = await prisma.movieRequest.update({ where: { id }, data: { status } });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Updated movie request", entity: "MovieRequest", entityId: item.id, details: `${item.title} · ${status}` } });
    return NextResponse.json({ id, status: item.status });
  } catch (error) {
    console.error("Request status update failed", error);
    return NextResponse.json({ error: "Could not update this request." }, { status: 500 });
  }
}
