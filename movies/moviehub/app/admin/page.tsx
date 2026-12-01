import Link from "next/link";
import { Activity, Clapperboard, Film, FolderKanban, Play, Plus, Users } from "lucide-react";
import { prisma } from "@/lib/database";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Admin dashboard" };

function startOfDay(date: Date) { const copy = new Date(date); copy.setHours(0, 0, 0, 0); return copy; }

export default async function AdminPage() {
  const session = await requireAdmin();
  const now = new Date();
  const since = startOfDay(new Date(now.getTime() - 6 * 86400000));
  const [movieCount, seriesCount, published, drafts, userCount, activeUsers, genreCount, sourceCount, movieEvents, userEvents, genres, activity] = await Promise.all([
    prisma.movie.count({ where: { type: "Movie", deletedAt: null } }),
    prisma.movie.count({ where: { type: "Series", deletedAt: null } }),
    prisma.movie.count({ where: { status: "published", deletedAt: null } }),
    prisma.movie.count({ where: { status: "draft", deletedAt: null } }),
    prisma.user.count(),
    prisma.user.count({ where: { status: "active" } }),
    prisma.genre.count(),
    prisma.videoSource.count({ where: { isActive: true, playbackUrl: { not: "#" } } }),
    prisma.movie.findMany({ where: { createdAt: { gte: since }, deletedAt: null }, select: { createdAt: true } }),
    prisma.user.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.genre.findMany({ include: { _count: { select: { movies: true } } } }),
    prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 7 }),
  ]);
  const dates = Array.from({ length: 7 }, (_, index) => startOfDay(new Date(now.getTime() - (6 - index) * 86400000)));
  const daily = dates.map((date) => {
    const key = date.toDateString();
    return { label: date.toLocaleDateString("en", { weekday: "short" }), movies: movieEvents.filter((event) => startOfDay(event.createdAt).toDateString() === key).length, users: userEvents.filter((event) => startOfDay(event.createdAt).toDateString() === key).length };
  });
  const maxDaily = Math.max(1, ...daily.map((item) => item.movies + item.users));
  const topGenres = genres.sort((a, b) => b._count.movies - a._count.movies).slice(0, 5);
  const name = session.user?.name ?? "Administrator";
  const stats = [
    { label: "Total movies", value: movieCount, icon: Film, hint: "Active catalogue" },
    { label: "TV series", value: seriesCount, icon: Clapperboard, hint: "Series records" },
    { label: "Published titles", value: published, icon: Play, hint: "Visible to visitors" },
    { label: "Drafts", value: drafts, icon: FolderKanban, hint: "Not public" },
    { label: "Registered users", value: userCount, icon: Users, hint: `${activeUsers} active` },
    { label: "Genres", value: genreCount, icon: FolderKanban, hint: "Catalogue categories" },
    { label: "Video sources", value: sourceCount, icon: Play, hint: "Marked active" },
  ];

  return <div>
    <div className="admin-page-head"><div><div className="admin-eyebrow">WORKSPACE OVERVIEW</div><h1>Good to see you, {name.split(" ")[0]}.</h1><p>Here’s what’s happening across your MovieHub catalogue.</p></div><Link href="/admin/movies/new" className="admin-primary"><Plus size={15}/> Add new title</Link></div>
    <section className="admin-stats-grid">{stats.map(({ label, value, icon: Icon, hint }) => <article className="admin-stat" key={label}><div className="admin-stat-top"><span>{label}</span><span className="admin-stat-icon"><Icon size={14}/></span></div><strong>{value}<small>{hint}</small></strong></article>)}</section>

    <div className="admin-dashboard-grid">
      <section className="admin-panel"><div className="admin-panel-head"><h2>Publishing activity</h2><span>New titles and accounts · last 7 days</span></div><div className="admin-chart"><div className="admin-chart-bars">{daily.map((item) => <div className="admin-chart-day" key={item.label}><div className="admin-chart-bar" title={`${item.movies} titles, ${item.users} accounts`} style={{ height: `${Math.max(3, (item.movies + item.users) / maxDaily * 84)}px` }}/><span>{item.label}</span></div>)}</div><div className="admin-legend"><i/>New movies/series <span>·</span> {movieEvents.length} total <span>·</span> {userEvents.length} new accounts</div></div></section>
      <section className="admin-panel"><div className="admin-panel-head"><h2>Most used genres</h2><Link href="/admin/genres" className="admin-panel-link">Manage</Link></div><div className="admin-side-list">{topGenres.length ? topGenres.map((genre) => <div className="admin-side-item" key={genre.id}><span>{genre.name}</span><b>{genre._count.movies}</b></div>) : <p className="admin-empty">Add genres to categorize your catalogue.</p>}</div></section>
    </div>

    <div className="admin-dashboard-grid">
      <section className="admin-panel"><div className="admin-panel-head"><h2>Recent activity</h2><Link href="/admin/activity" className="admin-panel-link">View log</Link></div><div className="admin-activity">{activity.length ? activity.map((entry) => <div className="admin-activity-row" key={entry.id}><span className="admin-activity-icon"><Activity size={13}/></span><div><b>{entry.actor} · {entry.action}</b><p>{entry.details || `${entry.entity}${entry.entityId ? ` · ${entry.entityId}` : ""}`}</p></div><time>{entry.createdAt.toLocaleString()}</time></div>) : <p className="admin-empty">Your content changes will appear here as an audit trail.</p>}</div></section>
      <section className="admin-panel"><div className="admin-panel-head"><h2>Platform telemetry</h2><span>Integration status</span></div><div className="admin-side-list"><div className="admin-side-item"><span>View tracking</span><b className="telemetry-off">Not configured</b></div><div className="admin-side-item"><span>Playback success</span><b className="telemetry-off">Not tracked</b></div><div className="admin-side-item"><span>Media storage</span><b className="telemetry-off">Not connected</b></div><div className="admin-side-item"><span>Database</span><b className="telemetry-on">Connected</b></div></div></section>
    </div>

    <div className="admin-callout"><b>Analytics note.</b> Traffic, viewing history, playback success, and storage totals are not collected by this project yet. The dashboard only charts database records that are actually available.</div>
  </div>;
}
