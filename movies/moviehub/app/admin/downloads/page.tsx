import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { prisma } from "@/lib/database";
import { requireAdmin } from "@/lib/admin";
import DownloadTable from "@/components/admin/DownloadTable";

export const metadata = { title: "Download management" };

export default async function DownloadsPage() {
  await requireAdmin();
  const [downloads, servers] = await Promise.all([prisma.downloadFile.findMany({ where: { deletedAt: null }, include: { movie: { select: { title: true, posterUrl: true, type: true } }, storageServer: { select: { id: true, name: true, status: true } }, links: { include: { server: { select: { id: true, name: true, status: true } } }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }] } }, orderBy: { createdAt: "desc" }, take: 200 }), prisma.downloadServer.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } })]);
  const rows = downloads.map((download) => ({ ...download, fileSize: download.fileSize.toString(), downloadCount: download.downloadCount.toString() }));
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">AUTHORIZED DELIVERY</div><h1>Download management</h1><p>{rows.length} managed download records · file delivery is protected and auditable.</p></div><Link className="admin-primary" href="/admin/downloads/new"><Plus size={15}/> Add download</Link></div><DownloadTable downloads={rows} servers={servers}/><div className="admin-callout"><Download size={14}/><b>Safe deletion.</b> Archiving a record disables its links and removes it from delivery; it does not remove the uploaded file from storage. Review and clean up physical files through your storage retention process.</div></div>;
}
