"use client";

import { useState } from "react";

type Episode = { id: string; episodeNumber: number; title: string };
type QueueItem = { file: File; episodeId: string };

export default function BulkEpisodeFileUpload({ seriesId, episodes }: { seriesId: string; episodes: Episode[] }) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [quality, setQuality] = useState("1080p");
  const [progress, setProgress] = useState(0);
  const [activeFile, setActiveFile] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  function choose(files: FileList | null) {
    const next = Array.from(files || []).map((file) => {
      const match = file.name.match(/s\d{1,2}e(\d{1,3})|episode[\s._-]*(\d{1,3})|e(\d{1,3})/i);
      const number = Number(match?.[1] || match?.[2] || match?.[3] || 0);
      return { file, episodeId: episodes.find((episode) => episode.episodeNumber === number)?.id || "" };
    });
    setQueue(next); setError(""); setNotice("");
  }

  async function uploadAll(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    let completed = 0;
    try {
      for (const item of queue) {
        if (!item.episodeId) throw new Error(`Choose an episode for ${item.file.name}.`);
        const extension = item.file.name.split(".").pop()?.toLowerCase();
        const format = extension === "mkv" ? "MKV" : extension === "webm" ? "WebM" : extension === "mp4" ? "MP4" : "";
        if (!format) throw new Error(`${item.file.name} is not MP4, MKV, or WebM.`);
        setActiveFile(item.file.name); setProgress(0);
        const uploadId = crypto.randomUUID();
        let storagePath = "";
        try {
          const chunkSize = 32 * 1024 * 1024;
          for (let offset = 0; offset < item.file.size; offset += chunkSize) {
            const end = Math.min(offset + chunkSize, item.file.size);
            const data = new FormData();
            data.append("chunk", item.file.slice(offset, end), item.file.name);
            data.append("uploadId", uploadId); data.append("fileName", item.file.name);
            data.append("totalSize", String(item.file.size)); data.append("offset", String(offset)); data.append("final", String(end === item.file.size));
            const response = await fetch("/api/admin/downloads/upload", { method: "POST", body: data });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Upload failed.");
            if (end === item.file.size) storagePath = result.storagePath;
            setProgress(Math.round((completed + end / item.file.size) / queue.length * 100));
          }
          const selectedEpisode = episodes.find((episode) => episode.id === item.episodeId)!;
          const response = await fetch("/api/admin/downloads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ movieId: seriesId, episodeId: item.episodeId, fileName: item.file.name, fileSize: String(item.file.size), format, quality, language: "English", status: "active", accessLevel: "registered", maxDownloadAttempts: 5, storagePath }) });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || `Could not attach file to Episode ${selectedEpisode.episodeNumber}.`);
          completed += 1;
        } catch (cause) {
          if (storagePath) await fetch("/api/admin/downloads/upload", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storagePath }) }).catch(() => undefined);
          else await fetch("/api/admin/downloads/upload", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uploadId }) }).catch(() => undefined);
          throw cause;
        }
      }
      setNotice(`${completed} episode file${completed === 1 ? "" : "s"} uploaded and attached.`); setQueue([]); setProgress(100);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The episode upload failed."); }
    finally { setBusy(false); setActiveFile(""); }
  }

  return <form onSubmit={uploadAll} style={{ marginTop: 20, padding: 16, border: "1px solid var(--line)", borderRadius: 10 }}><h3>Bulk upload episode download files</h3><p className="admin-help">Choose multiple MP4, MKV, or WebM files. We suggest episode numbers from filenames such as S01E01; check each assignment before uploading. Files use resumable 32 MB chunks and upload one at a time.</p>
    <div className="admin-field"><label>Video files</label><input type="file" multiple accept=".mp4,.mkv,.webm,video/mp4,video/webm" disabled={busy} onChange={(event) => choose(event.target.files)}/></div>
    {queue.map((item, index) => <div key={`${item.file.name}-${index}`} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, alignItems: "center", padding: "8px 0" }}><span>{item.file.name}</span><select aria-label={`Episode assignment for ${item.file.name}`} value={item.episodeId} disabled={busy} onChange={(event) => setQueue((current) => current.map((row, i) => i === index ? { ...row, episodeId: event.target.value } : row))}><option value="">Select episode…</option>{[...episodes].sort((a, b) => a.episodeNumber - b.episodeNumber).map((episode) => <option key={episode.id} value={episode.id}>Episode {episode.episodeNumber} · {episode.title}</option>)}</select></div>)}
    <div className="admin-field"><label>Download quality</label><select value={quality} disabled={busy} onChange={(event) => setQuality(event.target.value)}>{["480p", "720p", "1080p", "4K"].map((value) => <option key={value}>{value}</option>)}</select></div>
    {activeFile && <div className="admin-upload-progress" role="status"><span>{activeFile} · {progress}%</span><progress value={progress} max="100"/></div>}{error && <p className="admin-error" role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
    <button type="submit" className="admin-primary" disabled={busy || !queue.length || !episodes.length}>{busy ? "Uploading…" : `Upload ${queue.length || "selected"} files`}</button>{!episodes.length && <p className="admin-help">Add episode records above before attaching files.</p>}
  </form>;
}
