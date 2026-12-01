import GenreManager from "@/components/admin/GenreManager";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";

export const metadata = { title: "Genre manager" };

export default async function GenresPage() {
  await requireAdmin();
  const genres = await prisma.genre.findMany({ include: { _count: { select: { movies: true } } }, orderBy: { name: "asc" } });
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">CONTENT TAXONOMY</div><h1>Genres</h1><p>Create and maintain the categories used across the catalogue.</p></div></div><GenreManager genres={genres}/></div>;
}
