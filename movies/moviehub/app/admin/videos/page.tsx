import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import VideoSourceTable from "@/components/admin/VideoSourceTable";

export const metadata = { title: "Video sources" };

export default async function VideoSourcesPage() {
  await requireAdmin();
  const sources = await prisma.videoSource.findMany({ include: { movie: { select: { title: true, type: true } } }, orderBy: { movie: { title: "asc" } }, take: 100 });
  const subtitles = await prisma.subtitle.findMany({ where: { movieId: { in: [...new Set(sources.map((source) => source.movieId))] } }, select: { id: true, movieId: true, label: true, format: true, isActive: true } });
  const sourceRows = sources.map((source) => ({ ...source, subtitles: subtitles.filter((subtitle) => subtitle.movieId === source.movieId) }));
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">AUTHORIZED PLAYBACK</div><h1>Video sources</h1><p>{sources.length} source records · use only streams you are licensed to distribute.</p></div><Link className="admin-primary" href="/admin/videos/new"><Plus size={15}/> Register source</Link></div><VideoSourceTable sources={sourceRows}/><div className="admin-callout"><b>Delivery model.</b> MovieHub stores provider metadata and secure HTTPS URLs. It does not upload, transcode, sign, or host video streams.</div></div>;
}
