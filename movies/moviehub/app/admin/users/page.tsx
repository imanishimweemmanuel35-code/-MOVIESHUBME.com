import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import UserTable from "@/components/admin/UserTable";

export const metadata = { title: "User management" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status = "all" } = await searchParams;
  const where = status === "all" ? {} : { status };
  const users = await prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, take: 100 });
  const [total, active, suspended] = await Promise.all([prisma.user.count(), prisma.user.count({ where: { status: "active" } }), prisma.user.count({ where: { status: "suspended" } })]);
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">PEOPLE &amp; ACCESS</div><h1>User management</h1><p>{total} registered accounts · {active} active · {suspended} suspended</p></div></div><div className="admin-toolbar"><Link className={`admin-page-link${status === "all" ? " current" : ""}`} href="/admin/users">All users</Link><Link className={`admin-page-link${status === "active" ? " current" : ""}`} href="?status=active">Active</Link><Link className={`admin-page-link${status === "suspended" ? " current" : ""}`} href="?status=suspended">Suspended</Link><span className="admin-filter-note">Latest 100 accounts</span></div><UserTable users={users}/><div className="admin-callout"><b>Account protection.</b> Suspended users are blocked from future sign-ins and their sessions are denied admin access. Password resets are not implemented; no passwords are displayed here.</div></div>;
}
