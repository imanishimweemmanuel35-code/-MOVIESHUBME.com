import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import UserTable from "@/components/admin/UserTable";
import type { Prisma } from "@prisma/client";

export const metadata = { title: "User management" };

const pageSize = 25;

function countryName(code: string) {
  return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
}

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; country?: string; page?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const status = ["active", "suspended"].includes(params.status ?? "") ? params.status! : "all";
  const query = (params.q ?? "").trim().slice(0, 120);
  const country = /^[A-Z]{2}$/.test(params.country ?? "") ? params.country! : "";
  const requestedPage = Number(params.page ?? 1);
  const requestedPageNumber = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const where: Prisma.UserWhereInput = {
    ...(status === "all" ? {} : { status }),
    ...(country ? { lastLoginCountry: country } : {}),
    ...(query ? { OR: [{ name: { contains: query, mode: "insensitive" } }, { email: { contains: query, mode: "insensitive" } }] } : {}),
  };
  const [filteredTotal, total, active, suspended, countryRows] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.count(),
    prisma.user.count({ where: { status: "active" } }),
    prisma.user.count({ where: { status: "suspended" } }),
    prisma.user.findMany({ where: { lastLoginCountry: { not: null } }, distinct: ["lastLoginCountry"], select: { lastLoginCountry: true }, orderBy: { lastLoginCountry: "asc" } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(filteredTotal / pageSize));
  const page = Math.min(requestedPageNumber, totalPages);
  const users = await prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, select: { id: true, name: true, email: true, role: true, status: true, createdAt: true, lastLoginAt: true, lastLoginCountry: true } });
  const pageHref = (target: number) => {
    const queryParams = new URLSearchParams();
    if (status !== "all") queryParams.set("status", status);
    if (query) queryParams.set("q", query);
    if (country) queryParams.set("country", country);
    queryParams.set("page", String(target));
    return `/admin/users?${queryParams.toString()}`;
  };
  return <div className="users-page"><div className="admin-page-head"><div><div className="admin-eyebrow">PEOPLE &amp; ACCESS</div><h1>User management</h1><p>{total} accounts · {active} active · {suspended} suspended</p></div></div>
    <section className="users-summary"><article><span>Total accounts</span><b>{total.toLocaleString()}</b></article><article><span>Active</span><b>{active.toLocaleString()}</b></article><article><span>Suspended</span><b>{suspended.toLocaleString()}</b></article><article><span>Countries seen</span><b>{countryRows.length.toLocaleString()}</b></article></section>
    <form className="admin-filter-bar users-filter" action="/admin/users" method="get"><label className="users-search"><span className="sr-only">Search name or email</span><input className="admin-input" type="search" name="q" placeholder="Search name or email" defaultValue={query}/></label><select className="admin-input" name="status" defaultValue={status} aria-label="Filter account status"><option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select><select className="admin-input" name="country" defaultValue={country} aria-label="Filter by last sign-in country"><option value="">All countries</option>{countryRows.flatMap((row) => row.lastLoginCountry ? [<option key={row.lastLoginCountry} value={row.lastLoginCountry}>{countryName(row.lastLoginCountry)}</option>] : [])}</select><button className="admin-primary" type="submit">Filter accounts</button><span className="admin-filter-note">{filteredTotal.toLocaleString()} matching · page {Math.min(page, totalPages)} of {totalPages}</span></form>
    <UserTable users={users}/>
    <nav className="users-pagination" aria-label="User list pages"><span>Showing {filteredTotal ? ((Math.min(page, totalPages) - 1) * pageSize + 1).toLocaleString() : 0}–{Math.min(page, totalPages) * pageSize > filteredTotal ? filteredTotal.toLocaleString() : (Math.min(page, totalPages) * pageSize).toLocaleString()} of {filteredTotal.toLocaleString()}</span><div>{page > 1 && <Link className="admin-secondary" href={pageHref(page - 1)}>Previous</Link>}{page < totalPages && <Link className="admin-secondary" href={pageHref(page + 1)}>Next</Link>}</div></nav>
    <div className="admin-callout"><b>Location privacy.</b> Country is the last sign-in country supplied by your hosting proxy. No IP address is stored. Country may be unavailable unless the site is behind a trusted Cloudflare or Vercel proxy. Suspended users are blocked from future sign-ins.</div></div>;
}
