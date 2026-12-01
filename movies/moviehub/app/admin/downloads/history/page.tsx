import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import { formatBytes } from "@/lib/downloads";

export const metadata = { title: "Download history" };

export default async function DownloadHistoryPage() {
  await requireAdmin();
  const logs = await prisma.downloadLog.findMany({ include: { movie: { select: { title: true } }, downloadFile: { select: { fileName: true, quality: true } }, user: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 300 });
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">DELIVERY AUDIT</div><h1>Download history</h1><p>{logs.length} latest download events, including active starts and completed file delivery.</p></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>DATE</th><th>USER</th><th>MOVIE</th><th>FILE</th><th>STATUS</th><th>TRANSFERRED</th><th>COUNTRY</th></tr></thead><tbody>{logs.length ? logs.map((log) => <tr key={log.id}><td>{log.createdAt.toLocaleString()}</td><td>{log.user ? <><b>{log.user.name}</b><small className="admin-table-detail">{log.user.email}</small></> : "Anonymous / legacy"}</td><td>{log.movie?.title || "Removed title"}</td><td>{log.downloadFile ? `${log.downloadFile.fileName} · ${log.downloadFile.quality}` : "Removed file"}</td><td><span className={`admin-status status-${log.status}`}>{log.status}</span>{log.failureReason && <small className="admin-table-detail">{log.failureReason}</small>}</td><td>{formatBytes(log.bytesDelivered)}</td><td>{log.country || "—"}</td></tr>) : <tr><td colSpan={7}><p className="admin-empty">No download activity has been logged yet.</p></td></tr>}</tbody></table></div></div>;
}
