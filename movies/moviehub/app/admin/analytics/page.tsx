import ModuleNotice from "@/components/admin/ModuleNotice";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  await requireAdmin();
  const now = new Date();
  const [movies, users, views] = await Promise.all([prisma.movie.count({ where: { deletedAt: null } }), prisma.user.count(), prisma.movie.findMany({ where: { deletedAt: null }, select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 100 })]);
  const last30 = views.filter((item) => item.createdAt >= new Date(now.getTime() - 30 * 86400000)).length;
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">REPORTS &amp; INSIGHTS</div><h1>Analytics</h1><p>See what is recorded today and what requires an analytics integration.</p></div></div><section className="admin-stats-grid"><article className="admin-stat"><div className="admin-stat-top">Catalogue titles</div><strong>{movies}</strong></article><article className="admin-stat"><div className="admin-stat-top">Registered accounts</div><strong>{users}</strong></article><article className="admin-stat"><div className="admin-stat-top">Titles added · 30 days</div><strong>{last30}</strong></article><article className="admin-stat"><div className="admin-stat-top">Film views</div><strong>—<small>Not tracked</small></strong></article></section><ModuleNotice title="Analytics integrations" eyebrow="DATA COLLECTION" description="MovieHub does not currently install visitor tracking or watch-history analytics. No visit or viewing totals are fabricated here." current={["Database title and account totals", "Recent content publication activity"]} pending={["Aggregated visitor and device analytics", "Movie views and watch duration", "Playback failures and success rate", "CSV reports for configured metrics"]}/></div>;
}
