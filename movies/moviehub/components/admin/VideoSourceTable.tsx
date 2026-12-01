"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CircleOff, CirclePlay } from "lucide-react";

type Source = { id: string; provider: string; resolution: string; language: string; fileSize: string | null; isActive: boolean; movie: { title: string; type: string }; subtitles: { id: string; label: string; format: string; isActive: boolean }[] };

export default function VideoSourceTable({ sources }: { sources: Source[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function toggle(source: Source) {
    setBusy(source.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/videos/${source.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !source.isActive }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update source.");
    } finally {
      setBusy("");
    }
  }
  return <><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>TITLE</th><th>PROVIDER</th><th>RESOLUTION</th><th>LANGUAGE</th><th>SUBTITLES</th><th>SIZE</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{sources.map((source) => <tr key={source.id}><td>{source.movie.title}</td><td>{source.provider}</td><td>{source.resolution}</td><td>{source.language}</td><td>{source.subtitles.filter((item) => item.isActive).map((item) => `${item.label} (${item.format})`).join(", ") || "—"}</td><td>{source.fileSize || "—"}</td><td><span className={`admin-status status-${source.isActive ? "published" : "archived"}`}>{source.isActive ? "active" : "inactive"}</span></td><td><button className="admin-icon-button" disabled={busy === source.id} title={source.isActive ? "Disable source" : "Activate source"} onClick={() => void toggle(source)}>{source.isActive ? <CircleOff size={14}/> : <CirclePlay size={14}/>}</button></td></tr>)}</tbody></table>{!sources.length && <div className="admin-not-configured">No playback sources registered.</div>}</div>{error && <p className="admin-error" role="alert">{error}</p>}</>;
}
