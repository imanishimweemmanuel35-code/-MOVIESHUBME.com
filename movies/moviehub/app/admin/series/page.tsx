import Link from "next/link";
import { Plus } from "lucide-react";
import MovieTable from "@/components/admin/MovieTable";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";

export const metadata = { title: "Series library" };

export default async function SeriesAdminPage() {
  await requireAdmin();
  const [series, genres] = await Promise.all([prisma.movie.findMany({ where: { type: "Series", deletedAt: null }, include: { genres: { include: { genre: true } } }, orderBy: { updatedAt: "desc" }, take: 100 }), prisma.genre.findMany({ orderBy: { name: "asc" } })]);
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">SERIES MANAGEMENT</div><h1>Series library</h1><p>Manage series metadata and publication status. {series.length} series in the active library.</p></div><Link className="admin-primary" href="/admin/movies/new"><Plus size={15}/> Add series</Link></div><p className="admin-help">Edit a series to manage numeric seasons and episodes, batch-register episode titles, add authorized watch sources, and upload episode download files.</p><MovieTable movies={series as Parameters<typeof MovieTable>[0]["movies"]} genres={genres} exportHref="/api/admin/movies/export?type=Series"/></div>;
}
