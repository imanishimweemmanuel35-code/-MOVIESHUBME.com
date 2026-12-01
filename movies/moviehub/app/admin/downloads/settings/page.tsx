import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import DownloadSettingsForm from "@/components/admin/DownloadSettingsForm";

export const metadata = { title: "Download settings" };

export default async function DownloadSettingsPage() {
  await requireAdmin();
  const settings = await prisma.downloadSetting.upsert({ where: { id: "default" }, update: {}, create: { id: "default" } });
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">DELIVERY POLICY</div><h1>Download settings</h1><p>Control access requirements, service availability, and API-level download limits.</p></div></div><DownloadSettingsForm initial={settings}/></div>;
}
