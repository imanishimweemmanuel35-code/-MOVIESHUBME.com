"use client";

import { FormEvent, useEffect, useState } from "react";
import { LoaderCircle, Search, Send, X } from "lucide-react";
import Image from "next/image";

type SearchResult = { id: string; title: string; year: number | null; type: "movie" | "series"; posterUrl: string | null };

const audioOptions = [
  "Dual Audio (Hindi + English)",
  "Hindi Dubbed",
  "Hindi (Original Audio)",
  "English (Original)",
  "South Hindi Dubbed (Tamil/Telugu in Hindi)",
  "Multi-Audio (Hindi + English + Regional)",
  "Any Audio Available",
];

export default function RequestForm() {
  const [title, setTitle] = useState("");
  const [selected, setSelected] = useState<SearchResult | null>(null);
  const [audio, setAudio] = useState(audioOptions[0]);
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const query = title.trim();
    if (query.length < 2 || selected?.title === query) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchMessage("");
      try {
        const response = await fetch(`/api/requests/search?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Title search is unavailable.");
        const matches = Array.isArray(data.results) ? data.results as SearchResult[] : [];
        setResults(matches);
        setSearchOpen(true);
        setSearchMessage(data.configured === false ? "Live title search is not configured. You can still submit this title manually." : matches.length ? "" : "No matches found. You can still submit this title manually.");
      } catch (cause) {
        if (controller.signal.aborted) return;
        setResults([]);
        setSearchOpen(true);
        setSearchMessage(cause instanceof Error ? cause.message : "Title search is temporarily unavailable. You can still submit manually.");
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 300);

    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [title, selected]);

  function choose(result: SearchResult) {
    setSelected(result);
    setTitle(result.title);
    setResults([]);
    setSearchOpen(false);
    setSearchMessage("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, year: selected?.year ?? "", type: selected?.type ?? "movie", externalId: selected?.id ?? "", audio, notes, website }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not submit this request.");
      setMessage(data.message || "Your request has been received.");
      setTitle(""); setSelected(null); setNotes(""); setWebsite(""); setResults([]); setSearchOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not submit this request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="request-form" onSubmit={submit} autoComplete="off">
      <div className="request-honeypot" aria-hidden="true"><label htmlFor="request-website">Leave this field blank</label><input id="request-website" tabIndex={-1} value={website} onChange={(event) => setWebsite(event.target.value)} /></div>

      <div className="request-field request-title-field">
        <label htmlFor="request-title">Movie or Web Series Name <b>*</b></label>
        <div className="request-input-wrap">
          <Search size={17} aria-hidden="true"/>
          <input id="request-title" role="combobox" aria-controls="request-title-suggestions" value={title} onChange={(event) => { const value = event.target.value; setTitle(value); setSelected(null); setError(""); setMessage(""); if (value.trim().length < 2) { setResults([]); setSearchOpen(false); setSearching(false); setSearchMessage(""); } }} onFocus={() => { if (results.length || searchMessage) setSearchOpen(true); }} minLength={2} maxLength={160} required placeholder="Type to search, e.g. Avatar, Mirzapur, Inception…" aria-autocomplete="list" aria-expanded={searchOpen}/>
          {searching && <LoaderCircle className="request-spinner" size={17} aria-label="Searching"/>}
        </div>
        {searchOpen && (results.length > 0 || searchMessage) && <div id="request-title-suggestions" className="request-suggestions" role="listbox" aria-label="Title suggestions">
          {results.map((result) => <button type="button" role="option" aria-selected={selected?.id === result.id} className="request-suggestion" key={`${result.type}-${result.id}`} onClick={() => choose(result)}>
            {result.posterUrl ? <Image src={result.posterUrl} alt="" width={48} height={68} unoptimized/> : <span className="request-suggestion-placeholder">🎬</span>}
            <span className="request-suggestion-copy"><b>{result.title}</b><small>{result.type === "series" ? "Web Series" : "Movie"}{result.year ? ` · ${result.year}` : ""}</small></span>
          </button>)}
          {searchMessage && <p className="request-search-message">{searchMessage}</p>}
        </div>}
        {selected && <div className="request-selected"><span>{selected.type === "series" ? "WEB SERIES" : "MOVIE"}{selected.year ? ` · ${selected.year}` : ""} selected</span><button type="button" aria-label="Clear selected title" onClick={() => { setSelected(null); setTitle(""); }}><X size={15}/></button></div>}
        <small className="request-field-hint">Choose a suggestion to attach its title and year, or enter the title manually.</small>
      </div>

      <div className="request-field">
        <label htmlFor="request-audio">Preferred Audio / Language <b>*</b></label>
        <select id="request-audio" value={audio} onChange={(event) => setAudio(event.target.value)} required>{audioOptions.map((option) => <option key={option}>{option}</option>)}</select>
      </div>

      <div className="request-field">
        <label htmlFor="request-notes">Additional Notes <span>(Optional)</span></label>
        <textarea id="request-notes" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1200} rows={4} placeholder="Specific season or episode, subtitles, or other details…"/>
        <small className="request-field-hint request-character-count">{notes.length}/1,200</small>
      </div>

      {error && <p className="request-feedback error" role="alert">{error}</p>}
      {message && <p className="request-feedback success" role="status">{message}</p>}
      <button className="request-submit" type="submit" disabled={busy}>{busy ? <LoaderCircle className="request-spinner" size={18}/> : <Send size={18}/>} {busy ? "Submitting…" : "Submit Request"}</button>
    </form>
  );
}
