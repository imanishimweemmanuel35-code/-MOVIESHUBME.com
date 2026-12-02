"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, ExternalLink, Play, ShieldCheck } from "lucide-react";
import Link from "next/link";

type Source = {
  id: string;
  provider: string;
  playbackUrl: string;
  resolution: string;
  language: string;
  fileSize: string | null;
};

type Subtitle = { id: string; label: string; language: string; format: string; url: string; isDefault: boolean };
type DownloadOption = { id: string; fileName: string; fileSize: string; format: string; quality: string; language: string; links: { id: string; label: string }[] };

function formatFileSize(value: string) {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes <= 0) return "Size unavailable";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** unit).toFixed(unit ? 1 : 0)} ${units[unit]}`;
}

function formatPlaybackTime(value: number) {
  const seconds = Math.max(0, Math.floor(value));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function playerUrl(source: Source): { kind: "video" | "embed" | "external"; url: string } {
  try {
    const url = new URL(source.playbackUrl);
    if (url.protocol !== "https:") return { kind: "external", url: source.playbackUrl };
    const host = url.hostname.toLowerCase();

    if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"].includes(host)) {
      const id = url.pathname === "/watch" ? url.searchParams.get("v") : url.pathname.split("/").filter(Boolean).at(-1);
      if (id && /^[\w-]{11}$/.test(id)) return { kind: "embed", url: `https://www.youtube-nocookie.com/embed/${id}` };
    }
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      if (id && /^[\w-]{11}$/.test(id)) return { kind: "embed", url: `https://www.youtube-nocookie.com/embed/${id}` };
    }
    if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
      const id = url.pathname.split("/").filter(Boolean).find((part) => /^\d+$/.test(part));
      if (id) return { kind: "embed", url: `https://player.vimeo.com/video/${id}` };
    }
    if (/\.(mp4|webm|ogv|m3u8)$/i.test(url.pathname)) return { kind: "video", url: source.playbackUrl };
  } catch {
    return { kind: "external", url: source.playbackUrl };
  }
  return { kind: "external", url: source.playbackUrl };
}

export default function WatchExperience({ title, posterUrl, sources, subtitles, downloads }: { title: string; posterUrl: string; sources: Source[]; subtitles: Subtitle[]; downloads: DownloadOption[] }) {
  const [selectedId, setSelectedId] = useState(sources[0]?.id ?? "");
  const [downloading, setDownloading] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [playbackError, setPlaybackError] = useState("");
  const [resumePoint, setResumePoint] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [hlsLevels, setHlsLevels] = useState<{ index: number; label: string }[]>([]);
  const [selectedHlsLevel, setSelectedHlsLevel] = useState("auto");
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<import("hls.js").default | null>(null);
  const lastProgressWrite = useRef(0);
  const selected = sources.find((source) => source.id === selectedId) ?? sources[0];
  const player = useMemo(() => selected ? playerUrl(selected) : null, [selected]);
  const adaptiveHls = player?.kind === "video" && /\.m3u8(?:$|\?)/i.test(player.url);
  const captions = subtitles.filter((subtitle) => subtitle.format.toUpperCase() === "VTT");

  useEffect(() => {
    const video = videoRef.current;
    if (!selected || player?.kind !== "video" || !/\.m3u8(?:$|\?)/i.test(player.url) || !video) return;
    let cancelled = false;
    let hls: import("hls.js").default | null = null;
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = player.url;
      return () => { video.removeAttribute("src"); video.load(); };
    }

    void import("hls.js").then(({ default: Hls }) => {
      if (cancelled) return;
      if (!Hls.isSupported()) {
        setPlaybackError("This browser cannot play this HLS stream. Try opening it with the provider.");
        return;
      }
      hls = new Hls({ enableWorker: true, startLevel: -1, capLevelToPlayerSize: true, backBufferLength: 90 });
      hlsRef.current = hls;
      let networkRecoveryUsed = false;
      let mediaRecoveryUsed = false;
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        const byHeight = new Map<number, number>();
        hls?.levels.forEach((level, index) => { if (level.height) byHeight.set(level.height, index); });
        setHlsLevels([...byHeight.entries()].sort((a, b) => b[0] - a[0]).map(([height, index]) => ({ index, label: `${height}p` })));
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR && !networkRecoveryUsed) {
          networkRecoveryUsed = true;
          hls?.startLoad();
          return;
        }
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !mediaRecoveryUsed) {
          mediaRecoveryUsed = true;
          hls?.recoverMediaError();
          return;
        }
        setPlaybackError("The HLS stream stopped unexpectedly. Try another source or open it with the provider.");
      });
      hls.loadSource(player.url);
      hls.attachMedia(video);
    }).catch(() => {
      if (!cancelled) setPlaybackError("The adaptive player could not load. Try opening this source with the provider.");
    });
    return () => {
      cancelled = true;
      hls?.destroy();
      if (hlsRef.current === hls) hlsRef.current = null;
      video.removeAttribute("src");
      video.load();
    };
  }, [selected, player]);

  function selectSource(id: string) {
    setSelectedId(id);
    setResumePoint(0);
    setPlaybackError("");
    setPlaybackRate(1);
    setHlsLevels([]);
    setSelectedHlsLevel("auto");
    lastProgressWrite.current = 0;
  }

  function restoreProgress() {
    if (!selected || !videoRef.current) return;
    try {
      const stored = Number(window.localStorage.getItem(`moviehub:watch-progress:${selected.id}`));
      const duration = videoRef.current.duration;
      if (Number.isFinite(stored) && stored > 30 && (!Number.isFinite(duration) || stored < duration - 30)) setResumePoint(stored);
      else setResumePoint(0);
    } catch { setResumePoint(0); }
  }

  function saveProgress() {
    const video = videoRef.current;
    if (!selected || !video || !Number.isFinite(video.currentTime)) return;
    if (video.currentTime >= 30 && (!Number.isFinite(video.duration) || video.currentTime < video.duration - 30)) {
      const now = Date.now();
      if (now - lastProgressWrite.current < 5000) return;
      lastProgressWrite.current = now;
      try { window.localStorage.setItem(`moviehub:watch-progress:${selected.id}`, String(Math.floor(video.currentTime))); } catch { /* Storage can be disabled by the browser. */ }
    }
  }

  function clearProgress() {
    if (!selected) return;
    try { window.localStorage.removeItem(`moviehub:watch-progress:${selected.id}`); } catch { /* Storage can be disabled by the browser. */ }
    setResumePoint(0);
  }

  function resumePlayback() {
    if (videoRef.current) {
      videoRef.current.currentTime = resumePoint;
      void videoRef.current.play().catch(() => undefined);
    }
    setResumePoint(0);
  }

  async function startDownload(file: DownloadOption, linkId?: string) {
    const operationId = `${file.id}:${linkId || "managed"}`;
    setDownloading(operationId);
    setDownloadError("");
    try {
      const query = linkId ? `?link=${encodeURIComponent(linkId)}` : "";
      const response = await fetch(`/api/downloads/${file.id}/start${query}`, { method: "POST" });
      const result = await response.json().catch(() => ({})) as { url?: unknown; error?: string };
      if (!response.ok || typeof result.url !== "string") throw new Error(result.error || "This download is unavailable.");
      window.location.assign(result.url);
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : "Could not start this download.");
      setDownloading("");
    }
  }

  return (
    <section className="watch-download" id="watch-and-download" aria-label={`${title} watch and download options`}>
      <div className="watch-section-heading">
        <div><span className="watch-eyebrow">WATCH &amp; DOWNLOAD</span><h2>Choose how to watch</h2><p>Select an available provider, quality, and language.</p></div>
        {sources.length > 0 && <span className="watch-source-count">{sources.length} {sources.length === 1 ? "source" : "sources"}</span>}
      </div>

      <div className="watch-layout">
        <div className="watch-main-column">
          <div className="watch-player-card" id="watch-player">
            <div className="watch-player-head"><span><Play size={14} fill="currentColor"/> {selected && player?.kind === "external" ? "WATCH SOURCE" : "VIDEO PLAYER"}</span>{selected && <span>{selected.provider} · {adaptiveHls ? "Adaptive HLS" : selected.resolution}</span>}</div>
            <div className="watch-screen">
              {selected && player?.kind === "video" && <video ref={videoRef} key={selected.id} controls playsInline preload="metadata" poster={posterUrl} aria-label={`${title} video player`} onLoadedMetadata={restoreProgress} onTimeUpdate={saveProgress} onEnded={clearProgress} onError={() => setPlaybackError("This source could not be played here. Try another source or open it with the provider.")}>
                {!/\.m3u8(?:$|\?)/i.test(player.url) && <source src={player.url}/>}
                {captions.map((caption) => <track key={caption.id} kind="captions" src={caption.url} srcLang={caption.language} label={caption.label} default={caption.isDefault}/>)}
              </video>}
              {selected && player?.kind === "embed" && <iframe key={selected.id} src={player.url} title={`${title} on ${selected.provider}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>}
              {selected && player?.kind === "external" && <div className="watch-external-state"><span><Play size={24} fill="currentColor"/></span><b>{selected.provider} hosts this video</b><p>Open the secure provider page to continue playback.</p><a href={selected.playbackUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Open video source <ExternalLink size={14}/></a></div>}
              {!selected && <div className="watch-empty-state"><span><Play size={25}/></span><b>Ready when you are</b><p>There isn’t a watch source for this movie yet. Check back soon or request an update.</p><Link href="/request">Request an update</Link></div>}
              {selected && player?.kind === "video" && resumePoint > 0 && <div className="watch-resume-card"><b>Continue watching?</b><span>Pick up at {formatPlaybackTime(resumePoint)}</span><div><button type="button" onClick={resumePlayback}>Resume</button><button type="button" className="watch-start-over" onClick={clearProgress}>Start over</button></div></div>}
              {playbackError && <div className="watch-playback-error" role="alert"><span>{playbackError}</span>{selected && <a href={selected.playbackUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Open provider source <ExternalLink size={12}/></a>}</div>}
            </div>
            {selected && player?.kind === "video" && <div className="watch-player-controls">{hlsLevels.length > 1 && <><span>Quality</span><select value={selectedHlsLevel} onChange={(event) => { const value = event.target.value; setSelectedHlsLevel(value); if (hlsRef.current) hlsRef.current.currentLevel = value === "auto" ? -1 : Number(value); }} aria-label="Streaming quality"><option value="auto">Auto</option>{hlsLevels.map((level) => <option value={level.index} key={level.index}>{level.label}</option>)}</select></>}<span>Speed</span><select value={playbackRate} onChange={(event) => { const rate = Number(event.target.value); setPlaybackRate(rate); if (videoRef.current) videoRef.current.playbackRate = rate; }} aria-label="Playback speed">{[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((rate) => <option value={rate} key={rate}>{rate === 1 ? "Normal" : `${rate}×`}</option>)}</select><span className="watch-player-controls-hint">Progress saves on this device</span></div>}
            {selected && <div className="watch-player-foot"><span>{title}</span><span>{selected.language} audio · {adaptiveHls ? selectedHlsLevel === "auto" ? "Auto quality" : hlsLevels.find((level) => String(level.index) === selectedHlsLevel)?.label || "Adaptive HLS" : selected.resolution}</span></div>}
          </div>

          <div className="watch-source-panel">
            <div className="watch-panel-title"><h3>Available streams</h3><span>Choose a source</span></div>
            {sources.length ? <div className="watch-source-list">{sources.map((source) => <button type="button" key={source.id} onClick={() => selectSource(source.id)} className={`watch-source-option${selected?.id === source.id ? " selected" : ""}`} aria-pressed={selected?.id === source.id}>
              <span className="watch-resolution">{source.resolution}</span><span className="watch-source-detail"><b>{source.provider}</b><small>{source.language}{source.fileSize ? ` · ${source.fileSize}` : ""}</small></span><Play size={15}/>
            </button>)}</div> : <p className="watch-no-sources">No authorized playback sources have been added for this title.</p>}
          </div>
        </div>

        <aside className="download-panel" id="download-options">
          <div className="download-panel-title"><span><Download size={17}/></span><div><h3>Download options</h3><p>Available qualities and file sizes</p></div></div>
          {downloads.length > 0 && <div className="download-list">{downloads.map((file) => <div className="download-option" key={file.id}>
            <div className="download-option-info"><b>{file.quality} · {file.format}</b><span>{file.language} · {file.fileName}</span></div>
            <span className="download-size">{formatFileSize(file.fileSize)}</span>
            {file.links.length ? file.links.map((link) => <button type="button" key={link.id} onClick={() => void startDownload(file, link.id)} disabled={downloading === `${file.id}:${link.id}`}><Download size={14}/>{downloading === `${file.id}:${link.id}` ? "Starting…" : link.label}</button>) : <button type="button" onClick={() => void startDownload(file)} disabled={downloading === `${file.id}:managed`}><Download size={14}/>{downloading === `${file.id}:managed` ? "Starting…" : "Download"}</button>}
          </div>)}</div>}
          {!downloads.length && <div className="download-empty"><p>No downloads are available for this movie yet. Only authorized files appear here.</p><Link href="/request">Request an update</Link></div>}
          {downloadError && <p className="download-feedback" role="alert">{downloadError}</p>}
          <div className="download-rights"><ShieldCheck size={15}/><p>Only use links you own or are licensed to share. Downloads are delivered by the configured provider.</p></div>
        </aside>
      </div>
    </section>
  );
}
