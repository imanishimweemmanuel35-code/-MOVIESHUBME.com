import Link from "next/link";
import { Activity, CheckCircle2, Database, Gauge, Image as ImageIcon, Radio, Server, ShieldCheck, Video, Wifi } from "lucide-react";
import { prisma } from "@/lib/database";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Performance & speed | Admin" };

const capabilities = [
  { title: "Image delivery", icon: ImageIcon, state: "Improved", detail: "Catalogue posters and the hero image use Next.js image resizing for Unsplash assets. Other sources remain compatible and load directly." },
  { title: "Catalogue queries", icon: Database, state: "Paginated", detail: "Public catalogue and search results use bounded pages; detail pages request only their related records." },
  { title: "Video playback", icon: Video, state: "Configured", detail: "HLS playback support is present. Video delivery still depends on the configured source provider." },
  { title: "CDN & object storage", icon: Radio, state: "Not connected", detail: "No CDN, object storage provider, or media processing worker is configured." },
  { title: "Redis & shared cache", icon: Wifi, state: "Not connected", detail: "No shared cache is configured. Personalized or admin data is not cached by this panel." },
  { title: "Server & traffic metrics", icon: Server, state: "Not measured", detail: "CPU, memory, bandwidth, active visitors, and Core Web Vitals are not collected by this app." },
];

export default async function PerformancePage() {
  await requireAdmin();
  const [movies, users, genres] = await Promise.all([
    prisma.movie.count({ where: { status: "published", deletedAt: null } }),
    prisma.user.count(),
    prisma.genre.count(),
  ]);

  return <div className="performance-page">
    <div className="admin-page-head"><div><div className="admin-eyebrow">SYSTEM · OBSERVABILITY</div><h1>Performance &amp; speed</h1><p>Review current optimizations and see which infrastructure is connected.</p></div><Link href="/admin/activity" className="admin-secondary"><Activity size={14}/> Activity log</Link></div>
    <section className="performance-hero"><span><Gauge size={22}/></span><div><div className="admin-eyebrow">INSTALLATION PROFILE</div><h2>Performance overview</h2><p>Current page and catalogue optimizations based on this project’s actual configuration.</p></div><div className="performance-sample"><small>Database connection</small><strong className="performance-online">Online</strong><span>Live database queries succeeded</span></div></section>
    <div className="performance-metric-grid"><article className="admin-stat"><div className="admin-stat-top"><span>Published titles</span><CheckCircle2 size={15}/></div><strong>{movies.toLocaleString()}<small>Available in catalogue</small></strong></article><article className="admin-stat"><div className="admin-stat-top"><span>Registered accounts</span><ShieldCheck size={15}/></div><strong>{users.toLocaleString()}<small>Database count</small></strong></article><article className="admin-stat"><div className="admin-stat-top"><span>Genres</span><Database size={15}/></div><strong>{genres.toLocaleString()}<small>Catalogue filters</small></strong></article><article className="admin-stat"><div className="admin-stat-top"><span>Shared cache</span><Wifi size={15}/></div><strong className="performance-word">Not connected<small>Redis is not configured</small></strong></article></div>
    <div className="reset-section-title"><div><h2>Optimization status</h2><p>Connected capabilities and infrastructure still to configure</p></div></div>
    <section className="performance-capability-grid">{capabilities.map(({ title, icon: Icon, state, detail }) => <article className="admin-panel performance-capability" key={title}><div><span className="reset-module-icon"><Icon size={17}/></span><span className={`reset-status${["Improved", "Paginated", "Configured"].includes(state) ? " ready" : " pending"}`}>{state}</span></div><h3>{title}</h3><p>{detail}</p></article>)}</section>
    <div className="performance-foot-grid"><section className="admin-panel"><div className="admin-panel-head"><h2>Next improvements</h2><span>Requires infrastructure</span></div><ul className="performance-next"><li><b>Connect image storage or CDN</b><span>Serve user uploaded and third-party artwork closer to visitors.</span></li><li><b>Add Redis or another shared cache</b><span>Cache public catalogue data and invalidate it when administrators update titles.</span></li><li><b>Collect real visitor metrics</b><span>Use Web Vitals and server monitoring to measure real page experience.</span></li></ul></section><section className="admin-panel"><div className="admin-panel-head"><h2>Performance safeguards</h2><span>Active by design</span></div><div className="performance-safeguards"><p><CheckCircle2 size={14}/> Search and catalogue results are limited to pages.</p><p><CheckCircle2 size={14}/> Admin pages require administrator authentication.</p><p><CheckCircle2 size={14}/> Advertisement videos avoid preloading media by default.</p><p><CheckCircle2 size={14}/> No illustrative visitor, CPU, or cache metrics are shown as live data.</p></div></section></div>
    <div className="admin-callout"><b><Database size={14}/> Measurement note.</b> This dashboard reports connected capabilities and live record counts. It does not claim to measure visitor page speed, server load, or real-user Core Web Vitals.</div>
  </div>;
}
