"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Archive, Copy, ExternalLink, Pencil, RotateCcw, Send, Trash2 } from "lucide-react";
import type { Movie, Genre } from "@/types";

type RowMovie = Movie & { status: string };

export default function MovieTable({ movies, exportHref, genres = [] }: { movies: RowMovie[]; exportHref: string; genres?: Genre[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const ids = movies.map((movie) => movie.id);
  const allSelected = ids.length > 0 && ids.every((id) => selected.includes(id));
  async function bulk(status: string) {
    if (!selected.length) return;
    setBusy(true); setMessage("");
    try { const res = await fetch("/api/admin/movies/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: selected, status }) }); const data = await res.json(); if (!res.ok) throw new Error(data.error); setSelected([]); setMessage(`${data.updated} titles updated.`); router.refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Bulk action failed."); }
    finally { setBusy(false); }
  }
  async function assignGenre(genreId: string) {
    if (!selected.length || !genreId) return;
    setBusy(true); setMessage("");
    try { const response = await fetch("/api/admin/movies/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: selected, genreId }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setSelected([]); setMessage(`Genre added to ${data.updated} titles.`); router.refresh(); }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : "Could not assign genre."); }
    finally { setBusy(false); }
  }
  async function setStatus(id: string, status: string) {
    setBusy(true); setMessage("");
    try { const res = await fetch(`/api/admin/movies/${id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); const data = await res.json(); if (!res.ok) throw new Error(data.error); router.refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Status update failed."); }
    finally { setBusy(false); }
  }
  async function duplicate(id: string) {
    setBusy(true); setMessage("");
    try { const res = await fetch(`/api/admin/movies/${id}/duplicate`, { method: "POST" }); const data = await res.json(); if (!res.ok) throw new Error(data.error); router.push(`/admin/movies/${data.id}/edit`); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Duplicate failed."); setBusy(false); }
  }
  return <>
    <div className="admin-toolbar"><label className="admin-checkbox-row"><input type="checkbox" checked={allSelected} onChange={() => setSelected(allSelected ? [] : ids)}/> Select page</label><span className="admin-filter-note">{selected.length} selected</span><select className="admin-select" defaultValue="" onChange={(event) => { if (event.target.value) void bulk(event.target.value); event.target.value = ""; }} disabled={!selected.length || busy}><option value="">Bulk status…</option><option value="published">Publish</option><option value="draft">Move to drafts</option><option value="archived">Archive</option><option value="trash">Move to trash</option></select><select className="admin-select" defaultValue="" onChange={(event) => { if (event.target.value) void assignGenre(event.target.value); event.target.value = ""; }} disabled={!selected.length || busy}><option value="">Assign genre…</option>{genres.map((genre) => <option key={genre.id} value={genre.id}>{genre.name}</option>)}</select><a className="admin-secondary" href={exportHref} style={{ height: 32 }}>Export CSV</a></div>
    {message && <p className="admin-inline-message" role="status">{message}</p>}
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th><span className="sr-only">Select</span></th><th>TITLE</th><th>TYPE</th><th>YEAR</th><th>RATING</th><th>QUALITY</th><th>GENRES</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>{movies.map((movie) => <tr key={movie.id}>
      <td><input aria-label={`Select ${movie.title}`} type="checkbox" checked={selected.includes(movie.id)} onChange={() => setSelected((items) => items.includes(movie.id) ? items.filter((id) => id !== movie.id) : [...items, movie.id])}/></td>
      <td><div className="admin-title-cell">{movie.posterUrl && <Image src={movie.posterUrl} alt="" width={31} height={44} unoptimized/>}<span><b>{movie.title}</b><small>{movie.originalTitle || movie.language}</small></span></div></td>
      <td>{movie.type}</td><td>{movie.releaseYear}</td><td>★ {movie.rating.toFixed(1)}</td><td>{movie.quality}</td><td>{movie.genres?.map((genre) => genre.genre.name).join(", ") || "—"}</td><td><span className={`admin-status status-${movie.status}`}>{movie.status}</span></td>
      <td><div className="admin-row-actions">{movie.status === "published" && <Link className="admin-icon-button" title="View live title" href={`${movie.type === "Series" ? "/series" : "/movie"}/${movie.slug}`}><ExternalLink size={13}/></Link>}{movie.status !== "trash" && <Link className="admin-icon-button" title="Edit title" href={`/admin/movies/${movie.id}/edit`}><Pencil size={13}/></Link>}{movie.status === "draft" || movie.status === "archived" ? <button disabled={busy} className="admin-icon-button" title="Publish" onClick={() => void setStatus(movie.id, "published")}><Send size={13}/></button> : movie.status === "published" ? <button disabled={busy} className="admin-icon-button" title="Archive" onClick={() => void setStatus(movie.id, "archived")}><Archive size={13}/></button> : <button disabled={busy} className="admin-icon-button" title="Restore as draft" onClick={() => void setStatus(movie.id, "draft")}><RotateCcw size={13}/></button>}{movie.status !== "trash" && <button disabled={busy} className="admin-icon-button" title="Duplicate as draft" onClick={() => void duplicate(movie.id)}><Copy size={13}/></button>}{movie.status !== "trash" && <button disabled={busy} className="admin-icon-button danger" title="Move to trash" onClick={() => void setStatus(movie.id, "trash")}><Trash2 size={13}/></button>}</div></td>
    </tr>)}</tbody></table>{!movies.length && <div className="admin-not-configured">No titles match these filters.</div>}</div>
  </>;
}
