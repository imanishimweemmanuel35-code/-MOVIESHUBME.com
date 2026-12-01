import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/database";

export async function requireAdmin() {
  const session = await auth();
  if (!session) redirect("/login?callbackUrl=%2Fadmin");
  const user = session.user as typeof session.user & { role?: string };
  if (user.role !== "admin") redirect("/");
  return session;
}

export async function logAdminActivity(action: string, entity: string, entityId?: string, details?: string) {
  const session = await auth();
  const actor = session?.user?.name || session?.user?.email || "Administrator";
  await prisma.activityLog.create({ data: { actor, action, entity, entityId, details } });
}
