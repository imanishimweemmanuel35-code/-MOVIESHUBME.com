"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";

type Ad = { id: string; title: string; type: string; placement: string; creativeUrl: string | null; mobileCreativeUrl: string | null; thumbnailUrl: string | null; destinationUrl: string | null; headline: string | null; body: string | null; buttonText: string | null; backgroundColor: string; textColor: string; autoPlay: boolean; muted: boolean; deviceTarget: string; sponsoredMovie: { title: string; slug: string; posterUrl: string } | null };

function track(ad: Ad, eventType: "impression" | "click") {
  const device = window.matchMedia("(max-width: 760px)").matches ? "mobile" : "desktop";
  void fetch(`/api/ads/${ad.id}/event`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventType, placement: ad.placement, device }), keepalive: true }).catch(() => undefined);
}

export default function AdSlot({ ad }: { ad: Ad }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (ad.deviceTarget !== "all" && (ad.deviceTarget === "mobile") !== window.matchMedia("(max-width: 760px)").matches) return;
    const key = `moviehub-ad-seen-${ad.id}`;
    try { if (sessionStorage.getItem(key)) return; } catch { /* Storage may be blocked; still count this visible event. */ }
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        try { sessionStorage.setItem(key, "1"); } catch { /* Session storage is optional for rendering. */ }
        track(ad, "impression");
        observer.disconnect();
      }
    }, { threshold: 0.35 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ad]);

  const media = ad.creativeUrl;
  const click = () => track(ad, "click");
  return <aside ref={ref} className={`public-ad public-ad-${ad.type}${ad.deviceTarget === "all" ? "" : ` public-ad-target-${ad.deviceTarget}`}`} aria-label={`Advertisement: ${ad.title}`}>
    <span className="public-ad-label">ADVERTISEMENT</span>
    {ad.sponsoredMovie ? <Link href={`/movie/${ad.sponsoredMovie.slug}`} className="public-ad-sponsor" onClick={click}>
      <Image src={ad.sponsoredMovie.posterUrl} alt="" width={72} height={100} unoptimized/><span><small>SPONSORED TITLE</small><b>{ad.sponsoredMovie.title}</b><span>Explore this title</span></span>
    </Link> : <div className="public-ad-content" style={{ backgroundColor: ad.backgroundColor, color: ad.textColor }}>
      {ad.type === "video" && media ? <video poster={ad.thumbnailUrl || undefined} controls={!ad.autoPlay} autoPlay={ad.autoPlay} muted={ad.muted} playsInline preload="none"><source src={ad.mobileCreativeUrl || undefined} media="(max-width: 760px)"/><source src={media}/></video> : ["image", "banner", "popup"].includes(ad.type) && media ? <picture>{ad.mobileCreativeUrl && <source media="(max-width: 760px)" srcSet={ad.mobileCreativeUrl}/>}<img src={media} alt={ad.headline || ad.title}/></picture> : null}
      <div className="public-ad-copy">{ad.headline && <b>{ad.headline}</b>}{ad.body && <p>{ad.body}</p>}{ad.type === "document" && media && <a href={media} download onClick={click}>{ad.buttonText || "View document"}</a>}{ad.destinationUrl && <a href={ad.destinationUrl} target="_blank" rel="noopener noreferrer sponsored" onClick={click}>{ad.buttonText || "Learn more"}</a>}</div>
    </div>}
  </aside>;
}
