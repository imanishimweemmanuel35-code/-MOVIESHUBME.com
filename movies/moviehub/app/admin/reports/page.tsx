import ModuleNotice from "@/components/admin/ModuleNotice";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";

export const metadata = { title: "Reports" };

export default async function ReportsPage() {
  await requireAdmin();
  const [titles, users, logs] = await Promise.all([prisma.movie.count({ where: { deletedAt: null } }), prisma.user.count(), prisma.activityLog.count()]);
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">EXPORTS &amp; REPORTING</div><h1>Reports</h1><p>Available data comes directly from the MovieHub database.</p></div></div><div className="admin-stats-grid"><article className="admin-stat"><div className="admin-stat-top">Active catalogue records</div><strong>{titles}</strong></article><article className="admin-stat"><div className="admin-stat-top">User accounts</div><strong>{users}</strong></article><article className="admin-stat"><div className="admin-stat-top">Audit events</div><strong>{logs}</strong></article></div><ModuleNotice title="Report exports" eyebrow="REPORTING DATA" description="A title CSV export is available from the content manager. Traffic and viewing reports are not available because those events are not tracked." current={["Movie and series catalogue CSV", "Database-backed counts and audit events"]} pending={["PDF and spreadsheet report exports", "Visitor, watch-history, and playback reports", "Scheduled report delivery"]}/></div>;
}
