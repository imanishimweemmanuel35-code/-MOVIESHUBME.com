"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";

type GenreRow = { id: string; name: string; slug: string; _count: { movies: number } };

export default function GenreManager({ genres }: { genres: GenreRow[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function request(method: "POST" | "PATCH" | "DELETE", body: object) {
    setBusy(true); setError("");
    try { const response = await fetch("/api/genres", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const result = await response.json(); if (!response.ok) throw new Error(result.error); router.refresh(); return true; }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Request failed."); return false; }
    finally { setBusy(false); }
  }
  async function add(event: React.FormEvent) { event.preventDefault(); if (await request("POST", { name })) setName(""); }
  async function save(id: string) { if (await request("PATCH", { id, name: editName })) setEditing(null); }
  return <div className="genre-manager">
    <form className="admin-toolbar" onSubmit={add}><input className="admin-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="New genre name" required/><button className="admin-primary" disabled={busy}><Plus size={14}/> Add genre</button><span className="admin-filter-note">{genres.length} categories</span></form>
    {error && <p className="admin-error" role="alert">{error}</p>}
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>GENRE</th><th>URL SLUG</th><th>TITLES</th><th>ACTIONS</th></tr></thead><tbody>{genres.map((genre) => <tr key={genre.id}><td>{editing === genre.id ? <input className="admin-input" value={editName} onChange={(event) => setEditName(event.target.value)}/> : <b>{genre.name}</b>}</td><td>{genre.slug}</td><td>{genre._count.movies}</td><td><div className="admin-row-actions">{editing === genre.id ? <><button className="admin-icon-button" disabled={busy} title="Save" onClick={() => void save(genre.id)}><Check size={14}/></button><button className="admin-icon-button" title="Cancel" onClick={() => setEditing(null)}><X size={14}/></button></> : <><button className="admin-icon-button" title="Rename" onClick={() => { setEditing(genre.id); setEditName(genre.name); }}><Pencil size={13}/></button><button className="admin-icon-button danger" disabled={busy || genre._count.movies > 0} title={genre._count.movies ? "Remove this genre from titles before deleting" : "Delete empty genre"} onClick={() => void request("DELETE", { id: genre.id })}><Trash2 size={13}/></button></>}</div></td></tr>)}</tbody></table></div>
  </div>;
}
