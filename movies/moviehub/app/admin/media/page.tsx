import Image from "next/image";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import ModuleNotice from "@/components/admin/ModuleNotice";

export const metadata = { title: "Media library" };

export default async function MediaPage() {
  await requireAdmin();
  const movies = await prisma.movie.findMany({ where: { deletedAt: null }, select: { id: true, title: true, posterUrl: true, backdropUrl: true }, orderBy: { updatedAt: "desc" }, take: 24 });
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">ARTWORK &amp; FILES</div><h1>Media library</h1><p>Artwork references currently used by your titles. Images remain at their configured source URLs.</p></div></div><div className="admin-media-grid">{movies.flatMap((movie) => [{ key: `${movie.id}-poster`, label: "Poster", url: movie.posterUrl, title: movie.title }, ...(movie.backdropUrl ? [{ key: `${movie.id}-backdrop`, label: "Backdrop", url: movie.backdropUrl, title: movie.title }] : [])]).map((asset) => <article className="admin-media-card" key={asset.key}><Image src={asset.url} alt={`${asset.title} ${asset.label.toLowerCase()}`} width={320} height={450} unoptimized loading="lazy"/><div><b>{asset.title}</b><span>{asset.label} · external URL</span><a href={asset.url} target="_blank" rel="noreferrer">Open asset ↗</a></div></article>)}</div><ModuleNotice title="Media storage" eyebrow="ASSET MANAGEMENT" description="The current catalogue references remote image URLs. Uploads are not written to application storage." current={["Poster and backdrop references are visible per title", "Images can be replaced in the title editor"]} pending={["Drag-and-drop upload and file validation", "Cloudinary or S3 storage integration", "Asset search, dimensions, and storage totals"]}/></div>;
}
