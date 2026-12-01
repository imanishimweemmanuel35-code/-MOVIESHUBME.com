import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";

export const metadata = { title: "Activity log" };

export default async function ActivityPage() {
  await requireAdmin();
  const entries = await prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">AUDIT TRAIL</div><h1>Activity log</h1><p>Recent content and account changes made from the control panel.</p></div></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ADMINISTRATOR</th><th>ACTION</th><th>OBJECT</th><th>DETAILS</th><th>DATE &amp; TIME</th></tr></thead><tbody>{entries.map((entry) => <tr key={entry.id}><td>{entry.actor}</td><td>{entry.action}</td><td>{entry.entity}</td><td>{entry.details || entry.entityId || "—"}</td><td>{entry.createdAt.toLocaleString()}</td></tr>)}</tbody></table>{!entries.length && <div className="admin-not-configured">No admin changes recorded yet.</div>}</div><p className="admin-list-footer">Showing the latest {entries.length} events. Audit records are retained in the application database.</p></div>;
}
