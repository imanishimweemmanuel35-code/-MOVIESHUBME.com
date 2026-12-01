import { NextResponse } from "next/server";
import { prisma } from "@/lib/database";
import { requireAdminApi, unauthorized } from "@/lib/downloads";

export async function GET() {
  if (!await requireAdminApi()) return unauthorized();
  const settings = await prisma.downloadSetting.upsert({ where: { id: "default" }, update: {}, create: { id: "default" } });
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const session = await requireAdminApi();
  if (!session) return unauthorized();
  try {
    const body = await request.json();
    const attempts = Number(body.rateLimitAttempts);
    const window = Number(body.rateLimitWindowMinutes);
    const defaultAttempts = Number(body.defaultMaxDownloadAttempts);
    if (![attempts, window, defaultAttempts].every(Number.isInteger) || attempts < 1 || attempts > 100 || window < 1 || window > 1440 || defaultAttempts < 1 || defaultAttempts > 100) return NextResponse.json({ error: "Enter whole-number limits within the supported ranges." }, { status: 400 });
    const settings = await prisma.downloadSetting.upsert({ where: { id: "default" }, update: { requireRegisteredUsers: Boolean(body.requireRegisteredUsers), maintenanceMode: Boolean(body.maintenanceMode), rateLimitAttempts: attempts, rateLimitWindowMinutes: window, defaultMaxDownloadAttempts: defaultAttempts }, create: { id: "default", requireRegisteredUsers: Boolean(body.requireRegisteredUsers), maintenanceMode: Boolean(body.maintenanceMode), rateLimitAttempts: attempts, rateLimitWindowMinutes: window, defaultMaxDownloadAttempts: defaultAttempts } });
    await prisma.activityLog.create({ data: { actor: session.user?.name || "Administrator", action: "Updated download settings", entity: "DownloadSetting", entityId: settings.id, details: `Rate limit: ${settings.rateLimitAttempts}/${settings.rateLimitWindowMinutes}m` } });
    return NextResponse.json({ settings });
  } catch { return NextResponse.json({ error: "Could not update download settings." }, { status: 500 }); }
}
