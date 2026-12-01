import VideoSourceForm from "@/components/admin/VideoSourceForm";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";

export const metadata = { title: "Add video source" };

export default async function NewVideoSourcePage({ searchParams }: { searchParams: Promise<{ movieId?: string; episodeId?: string }> }) {
  await requireAdmin();
  const { movieId, episodeId } = await searchParams;
  const titles = await prisma.movie.findMany({ where: { status: { not: "trash" }, deletedAt: null }, select: { id: true, title: true, type: true }, orderBy: { title: "asc" } });
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">AUTHORIZED PLAYBACK</div><h1>Register a source</h1><p>Associate a secure provider URL and optional subtitle with a title or episode.</p></div></div><VideoSourceForm titles={titles} initialMovieId={movieId} initialEpisodeId={episodeId}/></div>;
}
