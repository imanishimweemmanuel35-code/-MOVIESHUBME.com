"use client";

/* eslint-disable @next/next/no-img-element -- Administrator-provided preview URLs can use any HTTPS host. */

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Genre } from "@/types";

type MovieRecord = {
  id: string; title: string; slug: string; description: string; releaseYear: number; duration: number; rating: number;
  originalTitle?: string | null; releaseDate?: Date | string | null; country?: string | null; director?: string | null; trailerUrl?: string | null;
  posterUrl: string; backdropUrl?: string | null; language: string; quality: string; type: string; status: string; featured: boolean;
  publishAt?: Date | string | null; unpublishAt?: Date | string | null; featuredFrom?: Date | string | null; featuredUntil?: Date | string | null; ageRating?: string | null; seoTitle?: string | null; metaDescription?: string | null; seoKeywords?: string | null; socialImageUrl?: string | null; canonicalUrl?: string | null; allowIndexing?: boolean;
  genres: { genre: { name: string } }[];
  cast?: { actor: { name: string } }[];
};
type FormState = Omit<MovieRecord, "id" | "genres" | "releaseDate" | "publishAt" | "unpublishAt" | "featuredFrom" | "featuredUntil" | "cast"> & { releaseDate: string; publishAt: string; unpublishAt: string; featuredFrom: string; featuredUntil: string; genres: string[]; cast: string };

const empty: FormState = { title: "", slug: "", description: "", releaseYear: new Date().getFullYear(), duration: 120, rating: 7.5, originalTitle: "", releaseDate: "", country: "", director: "", trailerUrl: "", posterUrl: "", backdropUrl: "", language: "English", quality: "1080p", type: "Movie", status: "draft", featured: false, publishAt: "", unpublishAt: "", featuredFrom: "", featuredUntil: "", ageRating: "", seoTitle: "", metaDescription: "", seoKeywords: "", socialImageUrl: "", canonicalUrl: "", allowIndexing: true, genres: [], cast: "" };

function toLocalDateTime(value?: Date | string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function MovieEditorForm({ movie, genres }: { movie?: MovieRecord; genres: Genre[] }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(movie ? {
    ...movie, originalTitle: movie.originalTitle ?? "", releaseDate: movie.releaseDate ? new Date(movie.releaseDate).toISOString().slice(0, 10) : "",
    country: movie.country ?? "", director: movie.director ?? "", trailerUrl: movie.trailerUrl ?? "", backdropUrl: movie.backdropUrl ?? "", publishAt: toLocalDateTime(movie.publishAt), unpublishAt: toLocalDateTime(movie.unpublishAt), featuredFrom: toLocalDateTime(movie.featuredFrom), featuredUntil: toLocalDateTime(movie.featuredUntil), ageRating: movie.ageRating ?? "", seoTitle: movie.seoTitle ?? "", metaDescription: movie.metaDescription ?? "", seoKeywords: movie.seoKeywords ?? "", socialImageUrl: movie.socialImageUrl ?? "", canonicalUrl: movie.canonicalUrl ?? "", allowIndexing: movie.allowIndexing ?? true,
    genres: movie.genres.map((item) => item.genre.name), cast: movie.cast?.map((item) => item.actor.name).join(", ") ?? "",
  } : empty);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [posterPreview, setPosterPreview] = useState(form.posterUrl);
  const [showPreview, setShowPreview] = useState(false);
  const [uploadingImage, setUploadingImage] = useState("");
  function set<K extends keyof FormState>(key: K, value: FormState[K]) { setForm((current) => ({ ...current, [key]: value })); if (key === "posterUrl") setPosterPreview(String(value)); }
  function toggleGenre(name: string) { set("genres", form.genres.includes(name) ? form.genres.filter((item) => item !== name) : [...form.genres, name]); }

  async function uploadImage(key: "posterUrl" | "backdropUrl" | "socialImageUrl", file?: File) {
    if (!file) return;
    setUploadingImage(key);
    setError("");
    try {
      const payload = new FormData();
      payload.append("file", file);
      const response = await fetch("/api/admin/movies/media", { method: "POST", body: payload });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Image upload failed.");
      set(key, result.url);
      if (key === "posterUrl") setPosterPreview(result.url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Image upload failed.");
    } finally {
      setUploadingImage("");
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const iso = (value: string) => value ? new Date(value).toISOString() : null;
      const payload = { ...form, publishAt: iso(form.publishAt), unpublishAt: iso(form.unpublishAt), featuredFrom: iso(form.featuredFrom), featuredUntil: iso(form.featuredUntil) };
      const response = await fetch(movie ? `/api/movies/${movie.id}` : "/api/movies", { method: movie ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to save this title.");
      router.push(movie ? `/admin/movies?status=${form.status}&saved=1` : `/admin/movies/${result.id}/edit?created=1`); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save this title."); }
    finally { setLoading(false); }
  }

  const field = (label: string, key: keyof FormState, type = "text", options?: { required?: boolean; min?: number; max?: number; placeholder?: string }) => (
    <div className="admin-field"><label htmlFor={`field-${key}`}>{label}</label><input id={`field-${key}`} type={type} value={String(form[key] ?? "")} onChange={(event) => set(key, (type === "number" ? Number(event.target.value) : event.target.value) as FormState[typeof key])} required={options?.required} min={options?.min} max={options?.max} placeholder={options?.placeholder}/></div>
  );

  return <form onSubmit={submit}>
    <nav className="movie-editor-tabs" aria-label="Movie editor sections"><a href="#basics">Basic information</a><a href="#artwork">Images &amp; trailer</a><a href="#release">Cast &amp; release</a><a href="#publishing">Publishing</a><a href="#seo">SEO</a><a href="#revision-history">Revisions</a></nav>
    {showPreview && <section className="movie-unsaved-preview" aria-label="Current movie preview"><div>{posterPreview ? <img src={posterPreview} alt=""/> : <div className="movie-preview-placeholder">MOVIE</div>}</div><article><span className="admin-eyebrow">UNSAVED PREVIEW · {form.status.replaceAll("_", " ")}</span><h2>{form.title || "Movie title"}</h2><p>{form.releaseYear} · {form.duration} min · {form.language} · {form.quality}</p><p>{form.description || "Your synopsis will appear here."}</p><div>{form.genres.join(" · ") || "No genres selected"}</div></article></section>}
    <div className="admin-form-grid">
      <section className="admin-form-card" id="basics"><h2>Title information</h2>{field("Movie or series title *", "title", "text", { required: true })}{field("SEO slug", "slug", "text", { placeholder: "Generated from title if left empty" })}{field("Original title", "originalTitle")}
        <div className="admin-field"><label htmlFor="field-description">Synopsis *</label><textarea id="field-description" value={form.description} onChange={(e) => set("description", e.target.value)} required maxLength={3000} placeholder="Write a short, factual description..."/></div>
        <div className="admin-field"><label>Genres</label><div className="admin-genre-options">{genres.map((genre) => <button type="button" className={`admin-genre-option${form.genres.includes(genre.name) ? " selected" : ""}`} key={genre.id} onClick={() => toggleGenre(genre.name)} aria-pressed={form.genres.includes(genre.name)}>{genre.name}</button>)}</div>{!genres.length && <small>No genres yet. Add some under Genres.</small>}</div>
      </section>
      <section className="admin-form-card" id="release"><h2>Release details</h2><div className="admin-form-grid">{field("Release year *", "releaseYear", "number", { required: true, min: 1888, max: 2100 })}{field("Runtime · minutes", "duration", "number", { required: true, min: 1, max: 1000 })}{field("IMDb rating", "rating", "number", { required: true, min: 0, max: 10 })}{field("Release date", "releaseDate", "date")}{field("Language", "language", "text", { required: true })}{field("Country", "country")}{field("Director", "director")}
          <div className="admin-field"><label htmlFor="field-quality">Available quality</label><select id="field-quality" value={form.quality} onChange={(e) => set("quality", e.target.value)}>{["360p", "480p", "720p HD", "1080p FHD", "1440p", "4K UHD"].map((quality) => <option key={quality}>{quality}</option>)}</select></div>
          <div className="admin-field"><label htmlFor="field-type">Content type</label><select id="field-type" value={form.type} onChange={(e) => set("type", e.target.value)}><option>Movie</option><option>Series</option></select></div>
        </div>
      </section>
      <section className="admin-form-card"><h2>Cast</h2><div className="admin-field"><label htmlFor="field-cast">Cast members</label><textarea id="field-cast" value={form.cast} onChange={(e) => set("cast", e.target.value)} placeholder="Separate names with commas"/></div><p className="admin-help">Names are linked to this title. Character credits can be added in a later cast editor.</p></section>
      <section className="admin-form-card" id="artwork"><h2>Artwork &amp; trailer</h2><div className="admin-field"><label htmlFor="field-posterUrl">Poster image URL *</label><input id="field-posterUrl" type="url" value={form.posterUrl} onChange={(event) => set("posterUrl", event.target.value)} required placeholder="https://... or upload below"/><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => void uploadImage("posterUrl", event.target.files?.[0])}/><small>{uploadingImage === "posterUrl" ? "Uploading poster…" : "JPEG, PNG, WebP, or AVIF · up to 12 MB."}</small></div><div className="admin-field"><label htmlFor="field-backdropUrl">Backdrop image URL</label><input id="field-backdropUrl" type="url" value={form.backdropUrl ?? ""} onChange={(event) => set("backdropUrl", event.target.value)} placeholder="https://... or upload below"/><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => void uploadImage("backdropUrl", event.target.files?.[0])}/><small>{uploadingImage === "backdropUrl" ? "Uploading backdrop…" : "Optional landscape artwork · up to 12 MB."}</small></div>{field("Official trailer URL", "trailerUrl", "url", { placeholder: "https://..." })}
        {posterPreview && <div className="admin-image-preview"><img src={posterPreview} alt="Poster preview" onError={() => setPosterPreview("")}/></div>}
      </section>
      <section className="admin-form-card" id="publishing"><h2>Publishing</h2><div className="admin-field"><label htmlFor="field-status">Status</label><select id="field-status" value={form.status} onChange={(e) => set("status", e.target.value)}><option value="draft">Draft</option><option value="pending_review">Pending review</option><option value="published">Published</option><option value="scheduled">Scheduled</option><option value="unlisted">Unlisted · direct URL only</option><option value="archived">Archived</option><option value="rejected">Rejected</option></select></div><div className="admin-form-grid">{field("Publish at", "publishAt", "datetime-local")}{field("Unpublish at", "unpublishAt", "datetime-local")}{field("Featured from", "featuredFrom", "datetime-local")}{field("Featured until", "featuredUntil", "datetime-local")}{field("Age rating", "ageRating", "text", { placeholder: "PG, PG-13, R" })}</div><p className="admin-help">Times use your browser’s local time zone ({Intl.DateTimeFormat().resolvedOptions().timeZone}) and are stored consistently.</p><label className="admin-checkbox-row"><input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)}/> Feature this title on the homepage</label><div className="admin-callout"><b>Content rights:</b> only add artwork, trailers, and playback URLs you have permission to use. This form does not upload files or host video.</div></section>
      <section className="admin-form-card" id="seo"><h2>SEO &amp; discovery</h2>{field("SEO title", "seoTitle", "text", { placeholder: "Uses the movie title when empty" })}<div className="admin-field"><label>Meta description</label><textarea value={form.metaDescription ?? ""} onChange={(e) => set("metaDescription", e.target.value)} maxLength={160} placeholder="Short search result description"/></div>{field("Keywords", "seoKeywords", "text", { placeholder: "action, adventure, 2026" })}<div className="admin-field"><label htmlFor="field-socialImageUrl">Social sharing image</label><input id="field-socialImageUrl" type="url" value={form.socialImageUrl ?? ""} onChange={(event) => set("socialImageUrl", event.target.value)} placeholder="https://... or upload below"/><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => void uploadImage("socialImageUrl", event.target.files?.[0])}/><small>{uploadingImage === "socialImageUrl" ? "Uploading social image…" : "Optional social preview artwork · up to 12 MB."}</small></div>{field("Canonical URL", "canonicalUrl", "url", { placeholder: "https://moviehub.example/movie/title" })}<label className="admin-checkbox-row"><input type="checkbox" checked={form.allowIndexing} onChange={(e) => set("allowIndexing", e.target.checked)}/> Allow search engines to index this title</label></section>
    </div>
    {error && <p className="admin-error" role="alert">{error}</p>}
    <div className="admin-form-actions"><Link className="admin-secondary" href="/admin/movies">Cancel</Link><button type="button" className="admin-secondary" onClick={() => setShowPreview((value) => !value)}>{showPreview ? "Hide preview" : "Preview changes"}</button><button className="admin-primary" disabled={loading || Boolean(uploadingImage)}>{loading ? "Saving…" : movie ? "Save changes" : form.status === "draft" ? "Save draft" : "Publish title"}</button></div>
  </form>;
}
