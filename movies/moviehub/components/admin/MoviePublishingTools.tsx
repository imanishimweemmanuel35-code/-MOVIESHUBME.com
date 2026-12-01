import Link from "next/link";
import { Download, Play, Subtitles } from "lucide-react";

export default function MoviePublishingTools({ movieId, slug, status, sources, downloads, subtitles }: { movieId: string; slug: string; status: string; sources: number; downloads: number; subtitles: number }) {
  return <section className="movie-publishing-tools">
    <article className="admin-form-card"><div className="movie-tool-icon"><Play size={16}/></div><div><h2>Watch sources</h2><p>{sources} authorized playback source{sources === 1 ? "" : "s"} · {subtitles} subtitle track{subtitles === 1 ? "" : "s"}</p></div><Link className="admin-secondary" href={`/admin/videos/new?movieId=${encodeURIComponent(movieId)}`}>Add watch URL</Link><Link className="admin-secondary" href="/admin/videos">Manage sources</Link></article>
    <article className="admin-form-card"><div className="movie-tool-icon"><Download size={16}/></div><div><h2>Download options</h2><p>{downloads} active authorized download{downloads === 1 ? "" : "s"} · delivery access is enforced</p></div><Link className="admin-secondary" href={`/admin/downloads/new?movieId=${encodeURIComponent(movieId)}`}>Add download</Link><Link className="admin-secondary" href="/admin/downloads">Manage downloads</Link></article>
    <article className="admin-form-card"><div className="movie-tool-icon"><Subtitles size={16}/></div><div><h2>Public preview</h2><p>Status: <b>{status.replaceAll("_", " ")}</b> · /movie/{slug}</p></div>{["published", "unlisted"].includes(status) ? <Link className="admin-secondary" href={`/movie/${slug}`} target="_blank">Open title</Link> : <span className="admin-filter-note">Save and publish to preview publicly.</span>}</article>
  </section>;
}
