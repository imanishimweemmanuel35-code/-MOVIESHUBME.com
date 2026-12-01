import ModuleNotice from "@/components/admin/ModuleNotice";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import ChangePasswordForm from "@/components/admin/ChangePasswordForm";

export const metadata = { title: "Security" };

export default async function SecurityPage() {
  await requireAdmin();
  const [activeAdmins, users] = await Promise.all([prisma.user.count({ where: { role: "admin", status: "active" } }), prisma.user.findMany({ where: { lastLoginAt: { not: null } }, select: { name: true, email: true, lastLoginAt: true }, orderBy: { lastLoginAt: "desc" }, take: 8 })]);
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">ACCESS CONTROL</div><h1>Security center</h1><p>Manage administrator credentials and review recent access.</p></div></div><div className="admin-stats-grid"><article className="admin-stat"><div className="admin-stat-top">Active administrators</div><strong>{activeAdmins}</strong></article><article className="admin-stat"><div className="admin-stat-top">Authentication</div><strong style={{ fontSize: 16 }}>Credentials + JWT</strong></article><article className="admin-stat"><div className="admin-stat-top">Session lifetime</div><strong style={{ fontSize: 16 }}>8 hours</strong></article></div><ChangePasswordForm/><section className="admin-panel"><div className="admin-panel-head"><h2>Recent sign-ins</h2><span>Last successful login per account</span></div><div className="admin-activity">{users.map((user) => <div className="admin-activity-row" key={user.email}><span className="admin-activity-icon">{user.name.slice(0, 1)}</span><div><b>{user.name}</b><p>{user.email}</p></div><time>{user.lastLoginAt?.toLocaleString()}</time></div>)}</div></section><ModuleNotice title="Security controls" eyebrow="SECURITY ROADMAP" description="These protections require additional infrastructure and are not represented as active controls yet." current={["Administrator routes check the signed-in role on the server", "Suspended users are rejected by session checks", "Admin sessions expire after eight hours", "Account changes are added to the activity log"]} pending={["Two-factor authentication and recovery", "Login attempt rate limits and failed-login history", "Content security policy review", "Automated database backups and restore workflow"]}/></div>;
}
