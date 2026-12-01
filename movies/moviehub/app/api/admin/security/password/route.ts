import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/database";

export async function POST(request: Request) {
  const session = await auth();
  const user = session?.user as ({ role?: string; email?: string | null }) | undefined;
  if (!session || user?.role !== "admin" || !session.user?.email) {
    return NextResponse.json({ error: "Sign in as an administrator to change this password." }, { status: 401 });
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    if (new URL(origin).host !== host) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  } catch {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  let body: { currentPassword?: unknown; newPassword?: unknown; confirmPassword?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Submit a valid password change form." }, { status: 400 });
  }

  const { currentPassword, newPassword, confirmPassword } = body;
  if (typeof currentPassword !== "string" || typeof newPassword !== "string" || typeof confirmPassword !== "string") {
    return NextResponse.json({ error: "Complete all password fields." }, { status: 400 });
  }
  if (newPassword.length < 12 || newPassword.length > 128) {
    return NextResponse.json({ error: "Choose a new password between 12 and 128 characters." }, { status: 400 });
  }
  if (newPassword !== confirmPassword) return NextResponse.json({ error: "The new passwords do not match." }, { status: 400 });
  if (currentPassword === newPassword) return NextResponse.json({ error: "Choose a password different from your current one." }, { status: 400 });

  const account = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!account || account.status !== "active" || account.role !== "admin") {
    return NextResponse.json({ error: "This administrator account is not active." }, { status: 403 });
  }
  if (!(await bcrypt.compare(currentPassword, account.passwordHash))) {
    return NextResponse.json({ error: "The current password is incorrect." }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.$transaction([
    prisma.user.update({ where: { id: account.id }, data: { passwordHash } }),
    prisma.activityLog.create({
      data: {
        actor: account.name,
        action: "Changed password",
        entity: "User",
        entityId: account.id,
        details: "Administrator changed their password.",
      },
    }),
  ]);

  return NextResponse.json({ message: "Password changed successfully. Sign out and back in with your new password." });
}
