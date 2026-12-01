import Link from "next/link";
import { Plus, Search } from "lucide-react";
import MovieTable from "@/components/admin/MovieTable";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import type { Prisma } from "@prisma/client";

export const metadata = { title: "Content manager" };
const pageSize = 20;

export default async function AdminMoviesPage({ searchParams }: { searchParams: Promise<{ page?: string; q?: string; status?: string; type?: string; featured?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page || 1) || 1);
  const status = params.status || "all";
  const type = params.type || "all";
  const q = (params.q || "").trim();
  const featured = params.featured === "true";
  const where: Prisma.MovieWhereInput = {};
  if (status === "trash") { where.status = "trash"; where.deletedAt = { not: null }; }
  else if (status !== "all") { where.status = status; where.deletedAt = null; }
  else where.deletedAt = null;
  if (type !== "all") where.type = type;
  if (featured) where.featured = true;
  if (q) where.OR = [{ title: { contains: q, mode: "insensitive" } }, { originalTitle: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }];
  const [movies, total, genres] = await Promise.all([
    prisma.movie.findMany({ where, include: { genres: { include: { genre: true } } }, orderBy: { updatedAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.movie.count({ where }),
    prisma.genre.findMany({ orderBy: { name: "asc" } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const query = new URLSearchParams(); if (status !== "all") query.set("status", status); if (type !== "all") query.set("type", type); if (q) query.set("q", q); if (featured) query.set("featured", "true");
  const exportHref = `/api/admin/movies/export${query.size ? `?${query.toString()}` : ""}`;
  return <div>
    <div className="admin-page-head"><div><div className="admin-eyebrow">CONTENT MANAGEMENT</div><h1>{featured ? "Featured titles" : status === "trash" ? "Trash" : status === "draft" ? "Draft titles" : status === "published" ? "Published titles" : "Movies & series"}</h1><p>{total} title{total === 1 ? "" : "s"} {status === "all" ? "in your active library" : `with status ${status}`}.</p></div><Link href="/admin/movies/new" className="admin-primary"><Plus size={15}/> Add title</Link></div>
    <form className="admin-filter-bar" action="/admin/movies" method="get">{featured && <input type="hidden" name="featured" value="true"/>}<label className="admin-search-field"><Search size={15}/><input className="admin-input" name="q" defaultValue={q} placeholder="Search title, original title, or slug"/></label><select className="admin-select" name="status" defaultValue={status}><option value="all">All active statuses</option><option value="published">Published</option><option value="draft">Drafts</option><option value="pending_review">Pending review</option><option value="scheduled">Scheduled</option><option value="unlisted">Unlisted</option><option value="archived">Archived</option><option value="rejected">Rejected</option><option value="trash">Trash</option></select><select className="admin-select" name="type" defaultValue={type}><option value="all">Movies &amp; series</option><option value="Movie">Movies only</option><option value="Series">Series only</option></select><button className="admin-secondary">Apply filters</button></form>
    <MovieTable movies={movies as Parameters<typeof MovieTable>[0]["movies"]} genres={genres} exportHref={exportHref}/>
    <div className="admin-list-footer"><span>Showing {total ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, total)} of {total}</span><div className="admin-pagination">{page > 1 && <Link className="admin-page-link" href={`/admin/movies?${new URLSearchParams({ ...Object.fromEntries(query), page: String(page - 1) })}`}>‹ Prev</Link>}<span className="admin-page-link current">{page} / {pages}</span>{page < pages && <Link className="admin-page-link" href={`/admin/movies?${new URLSearchParams({ ...Object.fromEntries(query), page: String(page + 1) })}`}>Next ›</Link>}</div></div>
  </div>;
}
