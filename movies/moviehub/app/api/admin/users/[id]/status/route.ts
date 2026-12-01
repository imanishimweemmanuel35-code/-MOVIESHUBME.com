import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || (session.user as typeof session.user & { role?: string }).role !== "admin") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    const { status } = await request.json();
    if (status !== "active" && status !== "suspended") return NextResponse.json({ error: "Invalid account status." }, { status: 400 });
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return NextResponse.json({ error: "Account not found." }, { status: 404 });
    if (target.email === session.user?.email && status === "suspended") return NextResponse.json({ error: "You cannot suspend your own account." }, { status: 409 });
    if (target.role === "admin" && target.status === "active" && status === "suspended") {
      const remaining = await prisma.user.count({ where: { role: "admin", status: "active", id: { not: id } } });
      if (remaining === 0) return NextResponse.json({ error: "The last active administrator cannot be suspended." }, { status: 409 });
    }
    const user = await prisma.user.update({ where: { id }, data: { status } });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: status === "suspended" ? "Suspended user" : "Restored user", entity: "User", entityId: id, details: target.email } });
    return NextResponse.json({ id, status: user.status });
  } catch (error) {
    console.error("User status update failed", error);
    return NextResponse.json({ error: "Could not update account status." }, { status: 500 });
  }
}
