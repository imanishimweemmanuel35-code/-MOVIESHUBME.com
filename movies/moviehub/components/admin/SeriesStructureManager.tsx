"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import BulkEpisodeFileUpload from "@/components/admin/BulkEpisodeFileUpload";

type Episode = { id: string; episodeNumber: number; title: string; status: string; duration: number | null };
type Season = { id: string; seasonNumber: number; title: string | null; episodes: Episode[] };

export default function SeriesStructureManager({ seriesId, seasons }: { seriesId: string; seasons: Season[] }) {
  const router = useRouter();
  const [seasonNumber, setSeasonNumber] = useState(String(Math.max(0, ...seasons.map((s) => s.seasonNumber)) + 1));
  const [seasonId, setSeasonId] = useState(seasons[0]?.id || "");
  const [episodeText, setEpisodeText] = useState("");
  const [episodeStatus, setEpisodeStatus] = useState("draft");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selectedSeason = seasons.find((season) => season.id === seasonId);
  async function createSeason(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { const res = await fetch(`/api/admin/series/${seriesId}/seasons`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seasonNumber }) }); const body = await res.json(); if (!res.ok) throw new Error(body.error); setSeasonId(body.season.id); router.refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not add season."); } finally { setBusy(false); }
  }
  async function createEpisodes(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const rows = episodeText.split("\n").map((line) => line.trim()).filter(Boolean).map((line, index) => {
        const match = line.match(/(?:s\d{1,2}e(\d{1,3})|episode\s*(\d{1,3})|e(\d{1,3}))[\s._-]*(.*)/i);
        return { episodeNumber: Number(match?.[1] || match?.[2] || match?.[3] || index + 1), title: (match?.[4] || line).replace(/\.[^.]+$/, "").trim() || `Episode ${index + 1}`, status: episodeStatus };
      });
      if (!seasonId) throw new Error("Create or choose a season first.");
      const res = await fetch(`/api/admin/series/${seriesId}/episodes`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seasonId, episodes: rows }) }); const body = await res.json(); if (!res.ok) throw new Error(body.error); setEpisodeText(""); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not add episodes."); } finally { setBusy(false); }
  }
  return <section className="admin-form-card" style={{ marginTop: 24 }}><h2>Seasons &amp; episodes</h2><p className="admin-help">Episodes are stored with numeric season and episode numbers, so their display order is independent of upload order. Paste one episode title or filename per line for a batch.</p>
    <form onSubmit={createSeason} style={{ display: "flex", gap: 10, margin: "18px 0" }}><input aria-label="Season number" type="number" min="1" max="100" value={seasonNumber} onChange={(e) => setSeasonNumber(e.target.value)} required/><button className="admin-secondary" disabled={busy}>Add season</button></form>
    {seasons.length > 0 && <><div className="admin-field"><label>Season for new episodes</label><select value={seasonId} onChange={(e) => setSeasonId(e.target.value)}>{seasons.map((s) => <option key={s.id} value={s.id}>Season {s.seasonNumber}{s.title ? ` · ${s.title}` : ""}</option>)}</select></div>
    <form onSubmit={createEpisodes}><div className="admin-field"><label>Episode titles or filenames · one per line</label><textarea rows={5} value={episodeText} onChange={(e) => setEpisodeText(e.target.value)} placeholder={"S01E01 - First episode.mp4\nS01E02 - Second episode.mp4"}/></div><div className="admin-field"><label>Initial publishing status</label><select value={episodeStatus} onChange={(e) => setEpisodeStatus(e.target.value)}><option value="draft">Save as draft</option><option value="published">Publish immediately</option></select></div><button className="admin-primary" disabled={busy || !episodeText.trim()}>Add episodes in batch</button></form><BulkEpisodeFileUpload key={seasonId} seriesId={seriesId} episodes={selectedSeason?.episodes || []}/></>}
    {error && <p className="admin-error" role="alert">{error}</p>}
    <div style={{ marginTop: 20, display: "grid", gap: 16 }}>{seasons.map((season) => <div key={season.id} style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}><h3>Season {season.seasonNumber}{season.title ? ` · ${season.title}` : ""}</h3>{season.episodes.map((episode) => <div key={episode.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "8px 0", borderTop: "1px solid var(--line)" }}><span>Episode {episode.episodeNumber} · {episode.title} <small>{episode.status}</small></span><span style={{ display: "flex", gap: 12 }}><Link href={`/admin/videos/new?movieId=${seriesId}&episodeId=${episode.id}`}>Watch source</Link><Link href={`/admin/downloads/new?movieId=${seriesId}&episodeId=${episode.id}`}>Download</Link></span></div>)}</div>)}</div>
  </section>;
}
