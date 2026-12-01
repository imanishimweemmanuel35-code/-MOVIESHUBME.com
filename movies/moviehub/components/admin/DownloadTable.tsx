"use client";

import Image from "next/image";
import Link from "next/link";
import { Eye, FilePenLine, Power, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type DownloadRow = { id: string; movieId: string; fileName: string; fileSize: string; format: string; quality: string; language: string; subtitles: string | null; status: string; accessLevel: string; maxDownloadAttempts: number; downloadCount: string; createdAt: string | Date; movie: { title: string; posterUrl: string; type: string }; storageServer: { id: string; name: string; status: string } | null; links: { id: string; label: string; isActive: boolean; isPrimary: boolean; server: { id: string; name: string; status: string } | null }[] };

function bytes(value: string) { const n = Number(value); if (!Number.isFinite(n) || !n) return "0 B"; const units = ["B", "KB", "MB", "GB", "TB"]; const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), 4); return `${(n / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`; }

export default function DownloadTable({ downloads, servers }: { downloads: DownloadRow[]; servers: { id: string; name: string }[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [server, setServer] = useState("all");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<DownloadRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({ fileName: "", fileSize: "", format: "MP4", quality: "1080p", language: "English", subtitles: "", maxDownloadAttempts: "5", accessLevel: "registered" });
  const rows = useMemo(() => downloads.filter((item) => (status === "all" || item.status === status) && (server === "all" || item.storageServer?.id === server || item.links.some((link) => link.server?.id === server)) && `${item.fileName} ${item.movie.title}`.toLowerCase().includes(query.toLowerCase())), [downloads, query, server, status]);
  async function update(id: string, payload: object, confirmation?: string) {
    if (confirmation && !window.confirm(confirmation)) return;
    setBusy(id); setMessage("");
    try { const response = await fetch(`/api/admin/downloads/${id}`, { method: typeof (payload as { deleted?: boolean }).deleted === "boolean" ? "DELETE" : "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setMessage(data.deleted ? "Download record archived. Its physical file was retained." : "Download updated."); router.refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not update this download."); }
    finally { setBusy(""); }
  }
  function beginEdit(item: DownloadRow) {
    setEditing(item);
    setEditForm({ fileName: item.fileName, fileSize: item.fileSize, format: item.format, quality: item.quality, language: item.language, subtitles: item.subtitles || "", maxDownloadAttempts: String(item.maxDownloadAttempts), accessLevel: item.accessLevel });
    setMessage("");
  }
  async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/downloads/${editing.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...editForm, maxDownloadAttempts: Number(editForm.maxDownloadAttempts), subtitles: editForm.subtitles || null }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save download details.");
      setEditing(null); setMessage("Download details updated."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save download details."); }
    finally { setSaving(false); }
  }
  return <>
    <div className="admin-filter-bar"><label className="admin-search-field"><span className="sr-only">Search downloads</span><input className="admin-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search movie or file…"/></label><select className="admin-select" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="processing">Processing</option><option value="disabled">Disabled</option></select><select className="admin-select" value={server} onChange={(event) => setServer(event.target.value)}><option value="all">All servers</option>{servers.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select><Link href="/api/admin/downloads/export" className="admin-secondary" style={{ height: 34 }}>Export report</Link><span className="admin-filter-note">{rows.length} shown</span></div>
    {message && <p className="admin-inline-message" role="status">{message}</p>}
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ID</th><th>MOVIE</th><th>FILE</th><th>QUALITY</th><th>SERVER</th><th>DOWNLOADS</th><th>STATUS</th><th>ADDED</th><th>ACTIONS</th></tr></thead><tbody>{rows.length ? rows.map((item) => <tr key={item.id}><td><code className="admin-id">{item.id.slice(-7)}</code></td><td><div className="admin-title-cell"><Image src={item.movie.posterUrl} alt="" width={31} height={44} unoptimized/><span><b>{item.movie.title}</b><small>{item.movie.type}</small></span></div></td><td><b>{item.fileName}</b><small className="admin-table-detail">{bytes(item.fileSize)} · {item.format} · {item.language}</small></td><td>{item.quality}</td><td>{item.storageServer?.name || item.links.find((link) => link.isPrimary)?.server?.name || (item.links.length ? "Authorized external" : "Managed storage")}</td><td>{Number(item.downloadCount).toLocaleString()}</td><td><span className={`admin-status status-${item.status}`}>{item.status}</span></td><td>{new Date(item.createdAt).toLocaleDateString()}</td><td><div className="admin-row-actions"><Link className="admin-icon-button" href={`/admin/downloads/links?file=${item.id}`} title="View links"><Eye size={13}/></Link><button className="admin-icon-button" onClick={() => beginEdit(item)} title="Edit download details"><FilePenLine size={13}/></button><Link className="admin-icon-button" href={`/admin/downloads/new?replace=${item.id}`} title="Upload a replacement file"><span aria-hidden="true">↻</span></Link><button className="admin-icon-button" disabled={busy === item.id} onClick={() => void update(item.id, { status: item.status === "active" ? "disabled" : "active" })} title={item.status === "active" ? "Disable download" : "Enable download"}><Power size={13}/></button><button className="admin-icon-button danger" disabled={busy === item.id} onClick={() => void update(item.id, { deleted: true }, "Archive this download record? The physical file will be retained and all links will be disabled.")} title="Archive download"><Trash2 size={13}/></button></div></td></tr>) : <tr><td colSpan={9}><p className="admin-empty">No download records match those filters.</p></td></tr>}</tbody></table></div>
    {editing && <div className="download-edit-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setEditing(null); }}><section className="download-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="download-edit-title"><div className="download-edit-head"><div><div className="admin-eyebrow">{editing.movie.title}</div><h2 id="download-edit-title">Edit download details</h2></div><button type="button" className="admin-icon-button" aria-label="Close edit dialog" disabled={saving} onClick={() => setEditing(null)}><X size={15}/></button></div><form onSubmit={saveEdit}><div className="admin-form-grid"><div className="admin-field"><label htmlFor="edit-download-name">File name</label><input id="edit-download-name" value={editForm.fileName} onChange={(event) => setEditForm((form) => ({ ...form, fileName: event.target.value }))} required maxLength={255}/></div><div className="admin-field"><label htmlFor="edit-download-size">File size in bytes</label><input id="edit-download-size" value={editForm.fileSize} onChange={(event) => setEditForm((form) => ({ ...form, fileSize: event.target.value.replace(/\D/g, "") }))} required inputMode="numeric"/></div><div className="admin-field"><label htmlFor="edit-download-format">Format</label><select id="edit-download-format" value={editForm.format} onChange={(event) => setEditForm((form) => ({ ...form, format: event.target.value }))}><option>MP4</option><option>MKV</option><option>WebM</option></select></div><div className="admin-field"><label htmlFor="edit-download-quality">Quality</label><select id="edit-download-quality" value={editForm.quality} onChange={(event) => setEditForm((form) => ({ ...form, quality: event.target.value }))}><option>480p</option><option>720p</option><option>1080p</option><option>4K</option></select></div><div className="admin-field"><label htmlFor="edit-download-language">Language</label><input id="edit-download-language" value={editForm.language} onChange={(event) => setEditForm((form) => ({ ...form, language: event.target.value }))} maxLength={80} required/></div><div className="admin-field"><label htmlFor="edit-download-subtitles">Subtitles</label><input id="edit-download-subtitles" value={editForm.subtitles} onChange={(event) => setEditForm((form) => ({ ...form, subtitles: event.target.value }))} maxLength={240}/></div><div className="admin-field"><label htmlFor="edit-download-attempts">Maximum attempts</label><input id="edit-download-attempts" type="number" min="1" max="100" value={editForm.maxDownloadAttempts} onChange={(event) => setEditForm((form) => ({ ...form, maxDownloadAttempts: event.target.value }))} required/></div><div className="admin-field"><label htmlFor="edit-download-access">Access</label><select id="edit-download-access" value={editForm.accessLevel} onChange={(event) => setEditForm((form) => ({ ...form, accessLevel: event.target.value }))}><option value="registered">Registered users</option><option value="admin">Administrators only</option></select></div></div><div className="admin-form-actions"><button type="button" className="admin-secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</button><button className="admin-primary" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div></form></section></div>}
  </>;
}
