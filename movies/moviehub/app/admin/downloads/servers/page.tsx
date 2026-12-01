import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import DownloadServerManager from "@/components/admin/DownloadServerManager";

export const metadata = { title: "Download servers" };

export default async function DownloadServersPage() {
  await requireAdmin();
  const servers = await prisma.downloadServer.findMany({ include: { _count: { select: { downloadLinks: true, downloadFiles: true } } }, orderBy: { createdAt: "desc" } });
  const rows = servers.map((server) => ({ ...server, capacityBytes: server.capacityBytes?.toString() ?? null, usedBytes: server.usedBytes.toString(), bandwidthBytes: server.bandwidthBytes.toString() }));
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">AUTHORIZED DELIVERY</div><h1>Download servers</h1><p>Manage approved storage and delivery locations. Secrets are kept outside the dashboard.</p></div></div><DownloadServerManager servers={rows}/></div>;
}
