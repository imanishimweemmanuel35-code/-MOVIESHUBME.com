"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Revision = { id: string; author: string; summary: string; createdAt: string | Date };

export default function MovieRevisionHistory({ movieId, revisions }: { movieId: string; revisions: Revision[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  async function restore(revision: Revision) {
    if (!window.confirm(`Restore the saved version from ${new Date(revision.createdAt).toLocaleString()}? The current metadata will be saved as a new revision first.`)) return;
    setBusy(revision.id);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/movies/${movieId}/revisions/${revision.id}/restore`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not restore this version.");
      setMessage("Version restored. Watch and download source records were kept intact.");
      router.refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Could not restore this version.");
    } finally {
      setBusy("");
    }
  }
  return <section className="admin-form-card movie-revisions" id="revision-history">
    <h2>Revision history</h2>
    {message && <p className="admin-inline-message" role="status">{message}</p>}
    {revisions.length ? <div className="admin-revision-list">{revisions.map((revision) => <article className="admin-revision-row" key={revision.id}><div><b>{revision.summary}</b><small>{revision.author} · {new Date(revision.createdAt).toLocaleString()}</small></div><button type="button" className="admin-secondary" disabled={Boolean(busy)} onClick={() => void restore(revision)}>{busy === revision.id ? "Restoring…" : "Restore"}</button></article>)}</div> : <p className="admin-empty">Saved versions will appear here after the first edit.</p>}
  </section>;
}
