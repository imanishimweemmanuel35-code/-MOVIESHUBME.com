import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { prisma } from "@/lib/database";
import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const series = await prisma.movie.findFirst({ where: { slug, type: "Series", status: "published", deletedAt: null }, select: { title: true, description: true } });
  return series ? { title: series.title, description: series.description } : { title: "Series not found" };
}

export default async function SeriesDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const series = await prisma.movie.findFirst({ where: { slug, type: "Series", status: "published", deletedAt: null }, include: { seasons: { where: { status: "published" }, orderBy: { seasonNumber: "asc" }, include: { episodes: { where: { status: "published" }, orderBy: { episodeNumber: "asc" }, select: { id: true, episodeNumber: true, title: true, description: true, duration: true, posterUrl: true } } } } } });
  if (!series) notFound();
  return <><Header/><main style={{ maxWidth: 1120, margin: "0 auto", padding: "56px 24px 80px" }}><Link href="/series" style={{ color: "var(--muted)" }}>← Series</Link><div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 32, margin: "28px 0 42px" }}><Image src={series.posterUrl} alt={`${series.title} poster`} width={400} height={600} unoptimized style={{ width: "100%", height: "auto", borderRadius: 12 }}/><div><p style={{ color: "var(--lime)", textTransform: "uppercase", letterSpacing: 2 }}>TV SERIES · {series.releaseYear}</p><h1 style={{ fontSize: 42, margin: "12px 0" }}>{series.title}</h1><p style={{ color: "var(--muted)", lineHeight: 1.75 }}>{series.description}</p></div></div>{series.seasons.map((season) => <section key={season.id} style={{ marginTop: 32 }}><h2>Season {season.seasonNumber}{season.title ? ` · ${season.title}` : ""}</h2><div style={{ display: "grid", gap: 12 }}>{season.episodes.map((episode) => <Link key={episode.id} href={`/episode/${episode.id}`} style={{ display: "grid", gridTemplateColumns: "100px 1fr auto", gap: 16, alignItems: "center", padding: 14, border: "1px solid var(--line)", borderRadius: 10, color: "inherit", textDecoration: "none" }}><Image src={episode.posterUrl || series.posterUrl} alt="" width={320} height={180} unoptimized style={{ width: 100, height: 56, objectFit: "cover", borderRadius: 6 }}/><span><b>Episode {episode.episodeNumber} · {episode.title}</b><br/><small style={{ color: "var(--muted)" }}>{episode.description || "Watch episode"}</small></span><span>Watch →</span></Link>)}</div></section>)}</main><Footer/></>;
}
