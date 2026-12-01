import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WatchExperience from "@/components/WatchExperience";
import { prisma } from "@/lib/database";

export default async function EpisodeWatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const episode = await prisma.episode.findUnique({ where: { id }, include: { series: { select: { title: true, slug: true, posterUrl: true, status: true } }, season: { select: { seasonNumber: true } }, videoSources: { where: { isActive: true } }, subtitles: { where: { isActive: true }, orderBy: { isDefault: "desc" } }, downloadFiles: { where: { status: "active", deletedAt: null, accessLevel: { in: ["public", "registered"] } }, include: { links: { where: { isActive: true }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }], select: { id: true, label: true } } } } } });
  if (!episode || episode.status !== "published" || episode.series.status !== "published") notFound();
  const [previous, next] = await Promise.all([
    prisma.episode.findFirst({ where: { seriesId: episode.seriesId, status: "published", OR: [{ season: { seasonNumber: { lt: episode.season.seasonNumber } } }, { seasonId: episode.seasonId, episodeNumber: { lt: episode.episodeNumber } }] }, orderBy: [{ season: { seasonNumber: "desc" } }, { episodeNumber: "desc" }], select: { id: true, title: true } }),
    prisma.episode.findFirst({ where: { seriesId: episode.seriesId, status: "published", OR: [{ season: { seasonNumber: { gt: episode.season.seasonNumber } } }, { seasonId: episode.seasonId, episodeNumber: { gt: episode.episodeNumber } }] }, orderBy: [{ season: { seasonNumber: "asc" } }, { episodeNumber: "asc" }], select: { id: true, title: true } }),
  ]);
  const qualityRank: Record<string, number> = { "2160p": 6, "1440p": 5, "1080p": 4, "720p": 3, "480p": 2, "360p": 1 };
  const sources = episode.videoSources.filter((source) => { try { return new URL(source.playbackUrl).protocol === "https:"; } catch { return false; } }).sort((a, b) => (qualityRank[b.resolution] || 0) - (qualityRank[a.resolution] || 0));
  const downloads = [...episode.downloadFiles].sort((a, b) => (qualityRank[b.quality] || 0) - (qualityRank[a.quality] || 0) || a.createdAt.getTime() - b.createdAt.getTime());
  return <><Header/><main style={{ maxWidth: 1120, margin: "0 auto", padding: "42px 24px 72px" }}><Link href={`/series/${episode.series.slug}`} style={{ color: "var(--muted)" }}>← {episode.series.title}</Link><h1 style={{ marginTop: 18 }}>{episode.series.title} · Season {episode.season.seasonNumber}, Episode {episode.episodeNumber}: {episode.title}</h1><WatchExperience title={episode.title} posterUrl={episode.posterUrl || episode.series.posterUrl} sources={sources.map((source) => ({ ...source, fileSize: source.fileSize }))} subtitles={episode.subtitles} downloads={downloads.map((file) => ({ ...file, fileSize: file.fileSize.toString(), links: file.links }))}/><nav style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>{previous ? <Link href={`/episode/${previous.id}`}>← Previous: {previous.title}</Link> : <span/>}{next && <Link href={`/episode/${next.id}`}>Next: {next.title} →</Link>}</nav></main><Footer/></>;
}
