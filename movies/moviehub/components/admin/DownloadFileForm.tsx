"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Title = { id: string; title: string; type: string };
type Server = { id: string; name: string; status: string };
type Replacement = { id: string; movieId: string; fileName: string; fileSize: string; format: string; quality: string; language: string; subtitles: string; status: string; maxDownloadAttempts: number; accessLevel: string; primaryUrl: string; primaryLabel: string; alternativeUrl: string; alternativeLabel: string; serverId: string };

export default function DownloadFileForm({ titles, servers, replacement, initialMovieId, initialEpisodeId }: { titles: Title[]; servers: Server[]; replacement?: Replacement | null; initialMovieId?: string; initialEpisodeId?: string }) {
  const router = useRouter();
  const [upload, setUpload] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [uploadEta, setUploadEta] = useState<number | null>(null);
  const [form, setForm] = useState({ movieId: replacement?.movieId || (titles.some((title) => title.id === initialMovieId) ? initialMovieId! : titles[0]?.id || ""), episodeId: initialEpisodeId || "", fileName: replacement?.fileName || "", fileSize: replacement?.fileSize || "", format: replacement?.format || "MP4", quality: replacement?.quality || "1080p", language: replacement?.language || "English", subtitles: replacement?.subtitles || "", serverId: replacement?.serverId || "", primaryUrl: replacement?.primaryUrl || "", primaryLabel: replacement?.primaryLabel || "Primary link", alternativeUrl: replacement?.alternativeUrl || "", alternativeLabel: replacement?.alternativeLabel || "Alternative link", status: replacement?.status || "active", maxDownloadAttempts: String(replacement?.maxDownloadAttempts || 5), accessLevel: replacement?.accessLevel || "registered" });
  function set(key: keyof typeof form, value: string) { setForm((state) => ({ ...state, [key]: value })); }
  function chooseFile(file: File | null) { setUpload(file); if (!file) return; const extension = file.name.split(".").pop()?.toLowerCase(); setForm((state) => ({ ...state, fileName: file.name, fileSize: String(file.size), format: extension === "mkv" ? "MKV" : extension === "webm" ? "WebM" : "MP4" })); }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      let storagePath = "";
      if (upload) {
        const uploadId = crypto.randomUUID();
        const chunkSize = 32 * 1024 * 1024;
        const uploadStartedAt = performance.now();
        try {
          for (let offset = 0; offset < upload.size; offset += chunkSize) {
            const end = Math.min(offset + chunkSize, upload.size);
            const payload = new FormData();
            payload.append("chunk", upload.slice(offset, end), upload.name);
            payload.append("uploadId", uploadId);
            payload.append("fileName", upload.name);
            payload.append("totalSize", String(upload.size));
            payload.append("offset", String(offset));
            payload.append("final", String(end === upload.size));
            const response = await fetch("/api/admin/downloads/upload", { method: "POST", body: payload });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "The file upload failed.");
            setUploadProgress(Math.round(end / upload.size * 100));
            const bytesPerSecond = end / Math.max((performance.now() - uploadStartedAt) / 1000, 0.1);
            setUploadSpeed(bytesPerSecond);
            setUploadEta((upload.size - end) / bytesPerSecond);
            if (end === upload.size) storagePath = data.storagePath;
          }
        } catch (cause) {
          await fetch("/api/admin/downloads/upload", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uploadId }) }).catch(() => undefined);
          throw cause;
        }
      }
      const response = await fetch("/api/admin/downloads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, storagePath, replaceId: replacement?.id }) }); const data = await response.json(); if (!response.ok) { if (storagePath) await fetch("/api/admin/downloads/upload", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storagePath }) }).catch(() => undefined); throw new Error(data.error); } router.push(initialMovieId ? `/admin/movies/${form.movieId}/edit?downloadAdded=1` : "/admin/downloads?created=1"); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not register this download."); }
    finally { setLoading(false); setUploadProgress(0); setUploadEta(null); }
  }
  const formatUploadRate = (value: number) => value >= 1024 ** 2 ? `${(value / 1024 ** 2).toFixed(1)} MB/s` : `${(value / 1024).toFixed(0)} KB/s`;
  const formatEta = (seconds: number) => seconds < 60 ? `${Math.ceil(seconds)} sec` : `${Math.floor(seconds / 60)} min ${Math.ceil(seconds % 60)} sec`;
  return <form onSubmit={submit}>{replacement && <div className="admin-callout"><b>Replacing {replacement.fileName}.</b> Saving the new record will archive its metadata and disable its links. The old physical upload remains in storage.</div>}<div className="admin-form-grid"><section className="admin-form-card"><h2>Movie and file</h2><div className="admin-field"><label>Movie *</label><select value={form.movieId} onChange={(event) => set("movieId", event.target.value)} required disabled={Boolean(replacement)}>{titles.map((title) => <option key={title.id} value={title.id}>{title.title} · {title.type}</option>)}</select></div><div className="admin-field"><label>Authorized video file</label><input type="file" accept="video/mp4,video/webm,video/x-matroska,.mkv" onChange={(event) => chooseFile(event.target.files?.[0] || null)}/><small>MP4, MKV, or WebM · up to 100 GB. Uploads use 32 MB chunks and require available server storage.</small></div><div className="admin-form-grid"><div className="admin-field"><label>File name *</label><input value={form.fileName} onChange={(event) => set("fileName", event.target.value)} required maxLength={255} placeholder="movie-1080p.mp4"/></div><div className="admin-field"><label>File size in bytes *</label><input value={form.fileSize} onChange={(event) => set("fileSize", event.target.value.replace(/\D/g, ""))} required inputMode="numeric" placeholder="e.g. 2147483648"/></div></div><div className="admin-form-grid"><div className="admin-field"><label>Format *</label><select value={form.format} onChange={(event) => set("format", event.target.value)}><option>MP4</option><option>MKV</option><option>WebM</option></select></div><div className="admin-field"><label>Quality *</label><select value={form.quality} onChange={(event) => set("quality", event.target.value)}><option>480p</option><option>720p</option><option>1080p</option><option>4K</option></select></div></div><div className="admin-form-grid"><div className="admin-field"><label>Language</label><input value={form.language} onChange={(event) => set("language", event.target.value)} maxLength={80}/></div><div className="admin-field"><label>Subtitles</label><input value={form.subtitles} onChange={(event) => set("subtitles", event.target.value)} maxLength={240} placeholder="English SRT, French VTT"/></div></div></section><section className="admin-form-card"><h2>Delivery and access</h2><div className="admin-field"><label>Download server</label><select value={form.serverId} onChange={(event) => set("serverId", event.target.value)}><option value="">Managed storage / no server</option>{servers.filter((server) => server.status === "active").map((server) => <option key={server.id} value={server.id}>{server.name}</option>)}</select></div><div className="admin-field"><label>Primary authorized HTTPS URL</label><input type="url" value={form.primaryUrl} onChange={(event) => set("primaryUrl", event.target.value)} placeholder="https://licensed-provider.example/file"/><small>Required when no file is uploaded. Provider credentials are never stored in MovieHub.</small></div><div className="admin-field"><label>Primary link label</label><input value={form.primaryLabel} onChange={(event) => set("primaryLabel", event.target.value)} maxLength={100}/></div><div className="admin-field"><label>Alternative authorized HTTPS URL</label><input type="url" value={form.alternativeUrl} onChange={(event) => set("alternativeUrl", event.target.value)} placeholder="https://backup-provider.example/file"/></div><div className="admin-field"><label>Alternative link label</label><input value={form.alternativeLabel} onChange={(event) => set("alternativeLabel", event.target.value)} maxLength={100}/></div><div className="admin-form-grid"><div className="admin-field"><label>Availability</label><select value={form.status} onChange={(event) => set("status", event.target.value)}><option value="active">Active</option><option value="processing">Processing</option><option value="disabled">Disabled</option></select></div><div className="admin-field"><label>Max attempts</label><input type="number" min="1" max="100" value={form.maxDownloadAttempts} onChange={(event) => set("maxDownloadAttempts", event.target.value)} required/></div></div><div className="admin-field"><label>Access permission</label><select value={form.accessLevel} onChange={(event) => set("accessLevel", event.target.value)}><option value="public">Public access</option><option value="registered">Registered users</option><option value="admin">Administrators only</option></select></div><div className="admin-callout"><b>Rights confirmation.</b> Register only files and URLs you own or are licensed to distribute. Removing this record will disable delivery but will not delete a physical upload.</div></section></div>{loading && upload && <div className="admin-upload-progress" role="status"><span>Uploading authorized file… {uploadProgress}%{uploadSpeed > 0 ? ` · ${formatUploadRate(uploadSpeed)}` : ""}{uploadEta !== null ? ` · about ${formatEta(uploadEta)} remaining` : ""}</span><progress max="100" value={uploadProgress}/></div>}{error && <p className="admin-error" role="alert">{error}</p>}<div className="admin-form-actions"><Link href="/admin/downloads" className="admin-secondary">Cancel</Link><button disabled={loading || !titles.length} className="admin-primary">{loading ? "Saving…" : replacement ? "Replace download" : "Register download"}</button></div>{!titles.length && <p className="admin-error">Add a movie or series before registering a download.</p>}</form>;
}
