import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";

export const metadata = { title: "Failed downloads" };

export default async function FailedDownloadsPage() {
  await requireAdmin();
  const logs = await prisma.downloadLog.findMany({ where: { status: "failed" }, include: { movie: { select: { title: true } }, downloadFile: { select: { fileName: true, quality: true } }, user: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 300 });
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">DELIVERY HEALTH</div><h1>Failed downloads</h1><p>Review failures to restore an unavailable managed file or disable a broken provider link.</p></div><Link className="admin-secondary" href="/admin/downloads/links">Review links</Link></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>DATE</th><th>MOVIE</th><th>FILE</th><th>USER</th><th>FAILURE</th></tr></thead><tbody>{logs.length ? logs.map((log) => <tr key={log.id}><td>{log.createdAt.toLocaleString()}</td><td>{log.movie?.title || "Removed title"}</td><td>{log.downloadFile ? `${log.downloadFile.fileName} · ${log.downloadFile.quality}` : "Removed file"}</td><td>{log.user?.email || "Unknown"}</td><td><span className="admin-failure"><AlertTriangle size={12}/>{log.failureReason || "Provider did not complete delivery"}</span></td></tr>) : <tr><td colSpan={5}><p className="admin-empty">No failed downloads have been recorded.</p></td></tr>}</tbody></table></div></div>;
}
