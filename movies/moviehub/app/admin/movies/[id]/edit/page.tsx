import { notFound } from "next/navigation";
import MovieEditorForm from "@/components/admin/MovieEditorForm";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import { getAllGenres } from "@/lib/movies";
import MovieRevisionHistory from "@/components/admin/MovieRevisionHistory";
import MoviePublishingTools from "@/components/admin/MoviePublishingTools";
import SeriesStructureManager from "@/components/admin/SeriesStructureManager";

export const metadata = { title: "Edit title" };

export default async function EditMoviePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [movie, genres, sources, subtitles, downloads, revisions, seasons] = await Promise.all([
    prisma.movie.findUnique({ where: { id }, include: { genres: { include: { genre: true } }, cast: { include: { actor: true } } } }),
    getAllGenres(),
    prisma.videoSource.count({ where: { movieId: id, isActive: true } }),
    prisma.subtitle.count({ where: { movieId: id, isActive: true } }),
    prisma.downloadFile.count({ where: { movieId: id, status: "active", deletedAt: null } }),
    prisma.movieRevision.findMany({ where: { movieId: id }, select: { id: true, author: true, summary: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.season.findMany({ where: { seriesId: id }, include: { episodes: { orderBy: { episodeNumber: "asc" } } }, orderBy: { seasonNumber: "asc" } }),
  ]);
  if (!movie || movie.status === "trash") notFound();
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">CONTENT MANAGEMENT · {movie.status.toUpperCase()}</div><h1>Edit {movie.title}</h1><p>Update the title information, artwork, categories, and publishing status.</p></div></div><MovieEditorForm movie={JSON.parse(JSON.stringify(movie))} genres={genres}/><MoviePublishingTools movieId={movie.id} slug={movie.slug} status={movie.status} sources={sources} downloads={downloads} subtitles={subtitles}/>{movie.type === "Series" && <SeriesStructureManager seriesId={movie.id} seasons={JSON.parse(JSON.stringify(seasons))}/>}<MovieRevisionHistory movieId={movie.id} revisions={revisions}/></div>;
}
