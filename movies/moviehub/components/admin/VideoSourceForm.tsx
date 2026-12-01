"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";

type TitleChoice = { id: string; title: string; type: string };

export default function VideoSourceForm({ titles, initialMovieId, initialEpisodeId }: { titles: TitleChoice[]; initialMovieId?: string; initialEpisodeId?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ movieId: titles.some((title) => title.id === initialMovieId) ? initialMovieId! : titles[0]?.id ?? "", episodeId: initialEpisodeId || "", provider: "", playbackUrl: "", resolution: "1080p", language: "English", fileSize: "", subtitleUrl: "", subtitleLanguage: "English", subtitleFormat: "VTT", subtitleLabel: "English" });
  function set(key: keyof typeof form, value: string) { setForm((state) => ({ ...state, [key]: value })); }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setLoading(true); setError("");
    try { const response = await fetch("/api/admin/videos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); router.push(initialMovieId ? `/admin/movies/${form.movieId}/edit?sourceAdded=1` : "/admin/videos?saved=1"); router.refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not register the source."); }
    finally { setLoading(false); }
  }
  return <form onSubmit={submit}><div className="admin-form-grid">
    <section className="admin-form-card"><h2>Authorized playback source</h2><div className="admin-field"><label>Title *</label><select value={form.movieId} onChange={(e) => set("movieId", e.target.value)} required>{titles.map((title) => <option key={title.id} value={title.id}>{title.title} · {title.type}</option>)}</select></div>
      <div className="admin-field"><label>Provider *</label><input value={form.provider} onChange={(e) => set("provider", e.target.value)} required maxLength={100} placeholder="Licensed provider name"/></div>
      <div className="admin-field"><label>Secure playback URL *</label><input type="url" value={form.playbackUrl} onChange={(e) => set("playbackUrl", e.target.value)} required placeholder="https://provider.example/master.m3u8 or video.mp4"/><small>HTTPS MP4/WebM plays directly. HLS .m3u8 master playlists support automatic and manual quality selection.</small></div>
      <p className="admin-help">Use an authorized provider or CDN that allows playback from this site. Downloads are managed separately so MovieHub can apply access rules and record download activity.</p>
      <div className="admin-form-grid"><div className="admin-field"><label>Resolution</label><select value={form.resolution} onChange={(e) => set("resolution", e.target.value)}>{["360p", "480p", "720p", "1080p", "1440p", "2160p"].map((value) => <option key={value}>{value}</option>)}</select></div><div className="admin-field"><label>Language</label><input value={form.language} onChange={(e) => set("language", e.target.value)} required/></div></div>
      <div className="admin-field"><label>File size · optional</label><input value={form.fileSize} onChange={(e) => set("fileSize", e.target.value)} placeholder="e.g. 2.1 GB"/></div>
    </section>
    <section className="admin-form-card"><h2>Subtitle track · optional</h2><div className="admin-field"><label>Subtitle URL</label><input type="url" value={form.subtitleUrl} onChange={(e) => set("subtitleUrl", e.target.value)} placeholder="https://..."/></div><div className="admin-form-grid"><div className="admin-field"><label>Language</label><input value={form.subtitleLanguage} onChange={(e) => set("subtitleLanguage", e.target.value)}/></div><div className="admin-field"><label>Format</label><select value={form.subtitleFormat} onChange={(e) => set("subtitleFormat", e.target.value)}><option>VTT</option><option>SRT</option></select></div></div><div className="admin-field"><label>Track label</label><input value={form.subtitleLabel} onChange={(e) => set("subtitleLabel", e.target.value)}/></div><div className="admin-callout"><b>Rights and delivery.</b> MovieHub records HTTPS source metadata only. Use a licensed provider URL with its own authorization and playback controls; do not use direct links to unlicensed copies.</div></section>
  </div>{error && <p className="admin-error" role="alert">{error}</p>}<div className="admin-form-actions"><Link className="admin-secondary" href="/admin/videos">Cancel</Link><button className="admin-primary" disabled={!titles.length || loading}>{loading ? "Saving…" : "Register source"}</button></div>{!titles.length && <p className="admin-error">Add a movie or series before registering a source.</p>}</form>;
}
