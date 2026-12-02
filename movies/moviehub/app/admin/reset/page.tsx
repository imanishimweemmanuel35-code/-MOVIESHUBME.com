import Link from "next/link";
import { Activity, Archive, ArrowUpRight, BadgeCheck, Database, Film, HardDrive, Layers3, RotateCcw, ScanSearch, Server, ShieldAlert, Users, Wrench } from "lucide-react";
import { prisma } from "@/lib/database";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Reset & recovery | Admin" };

const modules = [
  { title: "Quick reset", description: "Cache, sessions, and website settings.", icon: RotateCcw, status: "Needs setup", detail: "No cache or settings store is connected yet." },
  { title: "Database", description: "Inspect content records and database health.", icon: Database, status: "Connected", detail: "Read-only inventory is available below." },
  { title: "Movies & series", description: "Review catalogue records and publishing tools.", icon: Film, status: "Available", detail: "Use existing catalogue tools to make changes safely.", href: "/admin/movies" },
  { title: "Backup & restore", description: "Create verified recovery points and restore data.", icon: Archive, status: "Needs setup", detail: "No backup provider or restore workflow is configured." },
  { title: "File management", description: "Inspect uploaded media and temporary storage.", icon: HardDrive, status: "Needs setup", detail: "Storage provider and disk usage are not exposed to the app." },
  { title: "System repair", description: "Scan content references and review reported issues.", icon: Wrench, status: "Needs setup", detail: "Automated repair is unavailable until diagnostics are connected." },
];

export default async function ResetPage() {
  await requireAdmin();
  const [movies, series, episodes, users, admins, genres, sources, ads, campaigns, activity] = await Promise.all([
    prisma.movie.count({ where: { type: "Movie", deletedAt: null } }),
    prisma.movie.count({ where: { type: "Series", deletedAt: null } }),
    prisma.episode.count(),
    prisma.user.count(),
    prisma.user.count({ where: { role: "admin" } }),
    prisma.genre.count(),
    prisma.videoSource.count(),
    prisma.advertisement.count(),
    prisma.adCampaign.count(),
    prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  const recordTotal = movies + series + episodes + users + genres + sources + ads + campaigns;
  const inventory = [
    ["Movies", movies], ["Series", series], ["Episodes", episodes], ["Users", users],
    ["Administrators", admins], ["Genres", genres], ["Video sources", sources], ["Advertisements", ads], ["Campaigns", campaigns],
  ] as const;
  return <div className="reset-page">
    <div className="admin-page-head"><div><div className="admin-eyebrow">SYSTEM · MAINTENANCE</div><h1>Reset &amp; recovery</h1><p>Review your system inventory and maintenance capabilities before making changes.</p></div><Link href="/admin/activity" className="admin-secondary"><Activity size={14}/> View activity log</Link></div>

    <section className="reset-hero"><div className="reset-hero-icon"><RotateCcw size={22}/></div><div className="reset-hero-copy"><span className="reset-kicker"><BadgeCheck size={13}/> PROTECTED ADMIN AREA</span><h2>Website Reset &amp; Recovery Center</h2><p>Start with a clear view of your catalogue and connected services. Destructive resets and restores should only be enabled after verified backups and authorization checks are in place.</p></div><div className="reset-health"><i/>Database connected<strong>{recordTotal.toLocaleString()}</strong><small>tracked records</small></div></section>

    <div className="reset-stat-grid">
      <article className="admin-stat"><div className="admin-stat-top"><span>Database records</span><Database size={15}/></div><strong>{recordTotal.toLocaleString()}<small>Across tracked content models</small></strong></article>
      <article className="admin-stat"><div className="admin-stat-top"><span>Movies &amp; series</span><Film size={15}/></div><strong>{(movies + series).toLocaleString()}<small>{episodes.toLocaleString()} episodes</small></strong></article>
      <article className="admin-stat"><div className="admin-stat-top"><span>User accounts</span><Users size={15}/></div><strong>{users.toLocaleString()}<small>{admins} administrator{admins === 1 ? "" : "s"}</small></strong></article>
      <article className="admin-stat"><div className="admin-stat-top"><span>Recovery points</span><Archive size={15}/></div><strong>—<small>Backup storage not configured</small></strong></article>
    </div>

    <div className="reset-section-title"><div><h2>Maintenance modules</h2><p>Current capability status for this installation</p></div><span><Layers3 size={14}/> 6 modules</span></div>
    <section className="reset-module-grid">{modules.map(({ title, description, icon: Icon, status, detail, href }) => <article className="admin-panel reset-module" key={title}><div className="reset-module-top"><span className="reset-module-icon"><Icon size={17}/></span><span className={`reset-status${status === "Connected" || status === "Available" ? " ready" : " pending"}`}>{status}</span></div><h3>{title}</h3><p>{description}</p><small>{detail}</small>{href && <Link href={href} className="reset-module-link">Open management <ArrowUpRight size={13}/></Link>}</article>)}</section>

    <div className="reset-lower-grid"><section className="admin-panel"><div className="admin-panel-head"><h2>Database inventory</h2><span><Server size={13}/> Connected · read only</span></div><div className="reset-inventory">{inventory.map(([name, count]) => <div key={name}><span>{name}</span><b>{count.toLocaleString()}</b></div>)}</div><div className="reset-safe-note"><ShieldAlert size={15}/><p>This inventory is read only. Table reset, export, optimization, and repair actions are not connected to this project.</p></div></section>
      <section className="admin-panel"><div className="admin-panel-head"><h2>Recent system activity</h2><Link href="/admin/activity" className="admin-panel-link">Full audit log</Link></div>{activity.length ? <div className="reset-activity">{activity.map((entry) => <div key={entry.id}><span className="reset-activity-dot"/><div><b>{entry.action} · {entry.entity}</b><p>{entry.details || entry.actor}</p><time>{entry.createdAt.toLocaleString()}</time></div></div>)}</div> : <p className="admin-empty">No administrative activity has been recorded yet.</p>}</section></div>

    <div className="admin-callout reset-callout"><b><ScanSearch size={14}/> Safe maintenance status.</b> No destructive reset buttons are enabled here because this installation has no backup and restore service. Existing media, accounts, advertisements, and catalogue records remain untouched.</div>
  </div>;
}
