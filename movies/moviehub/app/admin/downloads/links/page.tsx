import { Link2 } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import DownloadLinksTable from "@/components/admin/DownloadLinksTable";

export const metadata = { title: "Download links" };

export default async function DownloadLinksPage({ searchParams }: { searchParams: Promise<{ file?: string }> }) {
  await requireAdmin();
  const { file } = await searchParams;
  const links = await prisma.downloadLink.findMany({ where: file ? { downloadFileId: file } : undefined, include: { downloadFile: { include: { movie: { select: { title: true } } } }, server: { select: { name: true, status: true } } }, orderBy: { createdAt: "desc" }, take: 250 });
  const rows = links.map((link) => ({ ...link, downloadFile: { ...link.downloadFile, fileSize: link.downloadFile.fileSize.toString(), downloadCount: link.downloadFile.downloadCount.toString() } }));
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">AUTHORIZED DELIVERY</div><h1>Download links</h1><p>Enable, disable, and audit registered HTTPS delivery links without exposing provider credentials.</p></div></div>{file && <div className="admin-callout"><Link2 size={14}/><b>Filtered file.</b> Showing links for the selected file.</div>}<DownloadLinksTable links={rows} fileId={file}/></div>;
}
