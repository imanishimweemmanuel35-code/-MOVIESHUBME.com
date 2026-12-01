"use client";

/* eslint-disable @next/next/no-img-element -- Preview accepts arbitrary HTTPS creative hosts configured by the administrator. */

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Option = { id: string; name: string };
type MovieOption = { id: string; title: string };
type Initial = { id: string; title: string; description: string; type: string; status: string; placement: string; advertiserId: string; campaignId: string; sponsoredMovieId: string; targetAudience: string; category: string; deviceTarget: string; creativeUrl: string; mobileCreativeUrl: string; thumbnailUrl: string; destinationUrl: string; headline: string; body: string; buttonText: string; backgroundColor: string; textColor: string; autoPlay: boolean; muted: boolean; startsAt: string; endsAt: string };
const blank: Initial = { id: "", title: "", description: "", type: "image", status: "draft", placement: "homepage_top", advertiserId: "", campaignId: "", sponsoredMovieId: "", targetAudience: "", category: "", deviceTarget: "all", creativeUrl: "", mobileCreativeUrl: "", thumbnailUrl: "", destinationUrl: "", headline: "", body: "", buttonText: "Learn more", backgroundColor: "#18243a", textColor: "#ffffff", autoPlay: false, muted: true, startsAt: "", endsAt: "" };
const placements = [["homepage_top", "Homepage top"], ["homepage_middle", "Homepage middle"], ["movie_details", "Movie details"], ["watch_page", "Watch page"], ["download_page", "Download page"], ["search_results", "Search results"], ["sidebar", "Sidebar"], ["footer", "Footer"]];
const types = ["image", "video", "document", "text", "url", "banner", "popup"];

export default function AdvertisementForm({ advertisers, campaigns, movies, initial }: { advertisers: Option[]; campaigns: Option[]; movies: MovieOption[]; initial?: Initial }) {
  const router = useRouter();
  const [form, setForm] = useState<Initial>(initial || blank);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(true);
  const [upload, setUpload] = useState<File | null>(null);
  const isEdit = Boolean(form.id);
  const update = (key: keyof Initial, value: string | boolean) => setForm((old) => ({ ...old, [key]: value }));
  const previewImage = useMemo(() => form.creativeUrl && ["image", "banner", "popup"].includes(form.type), [form.creativeUrl, form.type]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      if (upload) {
        const extension = upload.name.split(".").pop()?.toLowerCase() || "";
        const kind = ["jpg", "jpeg", "png", "webp", "gif"].includes(extension) ? "image" : ["mp4", "webm", "mov"].includes(extension) ? "video" : ["pdf", "docx", "pptx"].includes(extension) ? "document" : "unsupported";
        if (kind === "unsupported" || (kind === "image" && !["image", "banner", "popup"].includes(form.type)) || (kind !== "image" && kind !== form.type)) throw new Error(`This file does not match the ${form.type} advertisement type.`);
      }
      const payload = { ...form, status: upload && !isEdit ? "draft" : form.status, startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null, endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null };
      const response = await fetch(isEdit ? `/api/admin/ads/${form.id}` : "/api/admin/ads", { method: isEdit ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this advertisement.");
      const adId = result.ad.id as string;
      if (upload) {
        const media = new FormData(); media.append("file", upload);
        const uploaded = await fetch(`/api/admin/ads/${adId}/media`, { method: "POST", body: media });
        const mediaResult = await uploaded.json();
        if (!uploaded.ok) throw new Error(mediaResult.error || "Advertisement media upload failed.");
        const linked = await fetch(`/api/admin/ads/${adId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ creativeUrl: mediaResult.media.url, status: form.status }) });
        const linkedResult = await linked.json();
        if (!linked.ok) throw new Error(linkedResult.error || "Media uploaded but could not be linked to the advertisement.");
      }
      router.push(upload ? `/admin/advertisements/${adId}/edit` : "/admin/advertisements/all"); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this advertisement."); }
    finally { setSaving(false); }
  }

  return <form onSubmit={submit} className="ad-editor-layout">
    <div className="ad-editor-main">
      <section className="admin-form-card"><h2>Advertisement information</h2><div className="admin-form-grid">
        <div className="admin-field"><label htmlFor="ad-title">Advertisement title *</label><input id="ad-title" value={form.title} onChange={(e) => update("title", e.target.value)} required maxLength={180}/></div>
        <div className="admin-field"><label htmlFor="ad-type">Type *</label><select id="ad-type" value={form.type} onChange={(e) => update("type", e.target.value)}>{types.map((v) => <option key={v} value={v}>{v[0].toUpperCase()+v.slice(1)}</option>)}</select></div>
        <div className="admin-field"><label htmlFor="ad-placement">Placement *</label><select id="ad-placement" value={form.placement} onChange={(e) => update("placement", e.target.value)}>{placements.map(([v,l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div className="admin-field"><label htmlFor="ad-status">Status</label><select id="ad-status" value={form.status} onChange={(e) => update("status", e.target.value)}><option value="draft">Draft · needs approval</option><option value="active">Active · approved for publishing</option><option value="paused">Paused</option></select></div>
        <div className="admin-field"><label htmlFor="ad-advertiser">Advertiser</label><select id="ad-advertiser" value={form.advertiserId} onChange={(e) => { update("advertiserId", e.target.value); update("campaignId", ""); }}><option value="">MovieHub managed</option>{advertisers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
        <div className="admin-field"><label htmlFor="ad-campaign">Campaign</label><select id="ad-campaign" value={form.campaignId} onChange={(e) => update("campaignId", e.target.value)}><option value="">No campaign</option>{campaigns.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
        <div className="admin-field"><label htmlFor="ad-category">Category</label><input id="ad-category" value={form.category} onChange={(e) => update("category", e.target.value)} maxLength={100} placeholder="Entertainment, retail…"/></div>
        <div className="admin-field"><label htmlFor="ad-audience">Target audience</label><input id="ad-audience" value={form.targetAudience} onChange={(e) => update("targetAudience", e.target.value)} maxLength={160} placeholder="General audience"/></div>
        <div className="admin-field admin-field-wide"><label htmlFor="ad-description">Internal description</label><textarea id="ad-description" value={form.description} onChange={(e) => update("description", e.target.value)} rows={3} maxLength={1200}/></div>
      </div></section>
      <section className="admin-form-card"><h2>Creative and destination</h2><div className="admin-form-grid">
        <div className="admin-field admin-field-wide"><label htmlFor="ad-creative">Creative HTTPS URL</label><input id="ad-creative" type="text" inputMode="url" value={form.creativeUrl} onChange={(e) => update("creativeUrl", e.target.value)} placeholder="https://… or uploaded media"/><small>Provide an HTTPS asset, or upload an approved file below.</small></div>
        <div className="admin-field admin-field-wide"><label htmlFor="ad-file">Upload image, video, or document</label><input id="ad-file" type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.mov,.pdf,.docx,.pptx" onChange={(e) => setUpload(e.target.files?.[0] || null)}/><small>Up to 50 MB. Supported: JPG, PNG, WebP, GIF, MP4, WebM, MOV, PDF, DOCX, PPTX. Files are stored privately.</small></div>
        <div className="admin-field"><label htmlFor="ad-mobile">Mobile creative URL</label><input id="ad-mobile" type="url" value={form.mobileCreativeUrl} onChange={(e) => update("mobileCreativeUrl", e.target.value)} placeholder="https://…"/></div>
        <div className="admin-field"><label htmlFor="ad-thumbnail">Video thumbnail URL</label><input id="ad-thumbnail" type="url" value={form.thumbnailUrl} onChange={(e) => update("thumbnailUrl", e.target.value)} placeholder="https://…"/></div>
        <div className="admin-field admin-field-wide"><label htmlFor="ad-destination">Click destination URL</label><input id="ad-destination" type="url" value={form.destinationUrl} onChange={(e) => update("destinationUrl", e.target.value)} placeholder="https://advertiser.example/offer"/></div>
        <div className="admin-field"><label htmlFor="ad-headline">Headline</label><input id="ad-headline" value={form.headline} onChange={(e) => update("headline", e.target.value)} maxLength={180}/></div>
        <div className="admin-field"><label htmlFor="ad-button">Button text</label><input id="ad-button" value={form.buttonText} onChange={(e) => update("buttonText", e.target.value)} maxLength={50}/></div>
        <div className="admin-field admin-field-wide"><label htmlFor="ad-body">Text advertisement copy</label><textarea id="ad-body" value={form.body} onChange={(e) => update("body", e.target.value)} rows={4} maxLength={1200}/></div>
        <div className="admin-field"><label htmlFor="ad-bg">Background color</label><input id="ad-bg" type="color" value={form.backgroundColor} onChange={(e) => update("backgroundColor", e.target.value)}/></div>
        <div className="admin-field"><label htmlFor="ad-fg">Text color</label><input id="ad-fg" type="color" value={form.textColor} onChange={(e) => update("textColor", e.target.value)}/></div>
        {form.type === "video" && <><label className="admin-checkbox-row"><input type="checkbox" checked={form.autoPlay} onChange={(e) => update("autoPlay", e.target.checked)}/> Autoplay</label><label className="admin-checkbox-row"><input type="checkbox" checked={form.muted} onChange={(e) => update("muted", e.target.checked)}/> Muted autoplay</label></>}
      </div></section>
      <section className="admin-form-card"><h2>Schedule and targeting</h2><div className="admin-form-grid">
        <div className="admin-field"><label htmlFor="ad-start">Start date</label><input id="ad-start" type="datetime-local" value={form.startsAt} onChange={(e) => update("startsAt", e.target.value)}/></div>
        <div className="admin-field"><label htmlFor="ad-end">End date</label><input id="ad-end" type="datetime-local" value={form.endsAt} onChange={(e) => update("endsAt", e.target.value)}/></div>
        <div className="admin-field"><label htmlFor="ad-devices">Devices</label><select id="ad-devices" value={form.deviceTarget} onChange={(e) => update("deviceTarget", e.target.value)}><option value="all">All devices</option><option value="desktop">Desktop/tablet</option><option value="mobile">Mobile</option></select></div>
        <div className="admin-field"><label htmlFor="ad-sponsored-movie">Sponsored movie promotion</label><select id="ad-sponsored-movie" value={form.sponsoredMovieId} onChange={(e) => update("sponsoredMovieId", e.target.value)}><option value="">No movie</option>{movies.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></div>
      </div></section>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="admin-form-actions"><Link href="/admin/advertisements/all" className="admin-secondary">Cancel</Link><button className="admin-primary" disabled={saving}>{saving ? "Saving…" : isEdit ? "Save advertisement" : "Create advertisement"}</button></div>
    </div>
    <aside className="admin-form-card ad-live-preview"><div className="admin-panel-head"><h2>Live preview</h2><button type="button" className="admin-panel-link" onClick={() => setPreview((x) => !x)}>{preview ? "Hide" : "Show"}</button></div>{preview && <div className="public-ad" style={{ background: form.backgroundColor, color: form.textColor }}><span className="public-ad-label">ADVERTISEMENT</span>{previewImage && form.creativeUrl && <img src={form.creativeUrl} alt=""/>}<div className="public-ad-copy">{form.headline && <b>{form.headline}</b>}{form.body && <p>{form.body}</p>}{form.buttonText && <span className="ad-preview-button">{form.buttonText}</span>}</div></div>}<small>Ads are clearly labelled and follow the selected schedule and placement when active.</small></aside>
  </form>;
}
