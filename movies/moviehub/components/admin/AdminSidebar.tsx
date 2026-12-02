"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { Activity, BarChart3, CircleAlert, Clapperboard, Download, Film, FolderKanban, History, Images, LayoutDashboard, Link2, Server, Settings, ShieldCheck, Users, Video, Megaphone, Target, Building2, RotateCcw, Gauge } from "lucide-react";

const nav = [
  { label: "Overview", href: "/admin", Icon: LayoutDashboard, group: "WORKSPACE" },
  { label: "All titles", href: "/admin/movies", Icon: Clapperboard, group: "CONTENT" },
  { label: "Featured", href: "/admin/movies?featured=true", Icon: Clapperboard, group: "CONTENT" },
  { label: "Trash", href: "/admin/movies?status=trash", Icon: Clapperboard, group: "CONTENT" },
  { label: "Series library", href: "/admin/series", Icon: Clapperboard, group: "CONTENT" },
  { label: "Add a title", href: "/admin/movies/new", Icon: Film, group: "CONTENT" },
  { label: "Genres", href: "/admin/genres", Icon: FolderKanban, group: "CONTENT" },
  { label: "Video sources", href: "/admin/videos", Icon: Video, group: "CONTENT" },
  { label: "Media library", href: "/admin/media", Icon: Images, group: "CONTENT" },
  { label: "Movie requests", href: "/admin/requests", Icon: Clapperboard, group: "CONTENT" },
  { label: "Drafts", href: "/admin/movies?status=draft", Icon: Clapperboard, group: "PUBLISHING" },
  { label: "Pending review", href: "/admin/movies?status=pending_review", Icon: Clapperboard, group: "PUBLISHING" },
  { label: "Published", href: "/admin/movies?status=published", Icon: Clapperboard, group: "PUBLISHING" },
  { label: "Scheduled", href: "/admin/movies?status=scheduled", Icon: Clapperboard, group: "PUBLISHING" },
  { label: "Unlisted", href: "/admin/movies?status=unlisted", Icon: Clapperboard, group: "PUBLISHING" },
  { label: "Archived", href: "/admin/movies?status=archived", Icon: Clapperboard, group: "PUBLISHING" },
  { label: "Rejected", href: "/admin/movies?status=rejected", Icon: Clapperboard, group: "PUBLISHING" },
  { label: "All downloads", href: "/admin/downloads", Icon: Download, group: "DOWNLOAD MANAGEMENT" },
  { label: "Add download", href: "/admin/downloads/new", Icon: Download, group: "DOWNLOAD MANAGEMENT" },
  { label: "Download links", href: "/admin/downloads/links", Icon: Link2, group: "DOWNLOAD MANAGEMENT" },
  { label: "Download servers", href: "/admin/downloads/servers", Icon: Server, group: "DOWNLOAD MANAGEMENT" },
  { label: "Download history", href: "/admin/downloads/history", Icon: History, group: "DOWNLOAD MANAGEMENT" },
  { label: "Failed downloads", href: "/admin/downloads/failed", Icon: CircleAlert, group: "DOWNLOAD MANAGEMENT" },
  { label: "Download statistics", href: "/admin/downloads/statistics", Icon: BarChart3, group: "DOWNLOAD MANAGEMENT" },
  { label: "Download settings", href: "/admin/downloads/settings", Icon: Settings, group: "DOWNLOAD MANAGEMENT" },
  { label: "Users", href: "/admin/users", Icon: Users, group: "PEOPLE & INSIGHTS" },
  { label: "Analytics", href: "/admin/analytics", Icon: BarChart3, group: "PEOPLE & INSIGHTS" },
  { label: "Reports", href: "/admin/reports", Icon: BarChart3, group: "PEOPLE & INSIGHTS" },
  { label: "Ads dashboard", href: "/admin/advertisements", Icon: Megaphone, group: "ADVERTISING MANAGEMENT" },
  { label: "All advertisements", href: "/admin/advertisements/all", Icon: Images, group: "ADVERTISING MANAGEMENT" },
  { label: "Create advertisement", href: "/admin/advertisements/new", Icon: Film, group: "ADVERTISING MANAGEMENT" },
  { label: "Campaigns", href: "/admin/advertisements/campaigns", Icon: Target, group: "ADVERTISING MANAGEMENT" },
  { label: "Advertisers", href: "/admin/advertisements/advertisers", Icon: Building2, group: "ADVERTISING MANAGEMENT" },
  { label: "Placements", href: "/admin/advertisements/placements", Icon: LayoutDashboard, group: "ADVERTISING MANAGEMENT" },
  { label: "Ad analytics", href: "/admin/advertisements/analytics", Icon: BarChart3, group: "ADVERTISING MANAGEMENT" },
  { label: "Activity log", href: "/admin/activity", Icon: Activity, group: "SYSTEM" },
  { label: "Settings", href: "/admin/settings", Icon: Settings, group: "SYSTEM" },
  { label: "Security", href: "/admin/security", Icon: ShieldCheck, group: "SYSTEM" },
  { label: "Reset & recovery", href: "/admin/reset", Icon: RotateCcw, group: "SYSTEM" },
  { label: "Performance & speed", href: "/admin/performance", Icon: Gauge, group: "SYSTEM" },
];

export default function AdminSidebar({ collapsed = false }: { collapsed?: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const groups = [...new Set(nav.map((item) => item.group))];
  return <aside className={`admin-sidebar${collapsed ? " collapsed" : ""}`}>
    <Link className="admin-brand" href="/admin"><Image src="/icon.svg" alt="" width={30} height={30} className="admin-brand-mark-image"/><span>MovieHub <small>STUDIO</small></span></Link>
    <div className="admin-nav-wrap">{groups.map((group) => <section className="admin-nav-group" key={group}><div className="admin-nav-heading">{group}</div>{nav.filter((item) => item.group === group).map(({ label, href, Icon }) => {
      const target = new URL(href, "http://moviehub.local");
      const pathActive = pathname === target.pathname || pathname.startsWith(`${target.pathname}/`);
      const queryActive = [...target.searchParams].every(([key, value]) => searchParams.get(key) === value);
      const isUnfilteredTitles = target.pathname === "/admin/movies" && !target.search && (!searchParams.get("status") || searchParams.get("status") === "all") && !searchParams.get("featured") && !searchParams.get("type");
      const active = target.pathname === "/admin" || target.pathname === "/admin/advertisements" ? pathname === target.pathname : pathActive && (target.search ? queryActive : target.pathname === "/admin/movies" ? isUnfilteredTitles : true);
      return <Link title={label} className={`admin-nav-link${active ? " active" : ""}`} href={href} key={href}><Icon size={16} strokeWidth={1.8}/><span>{label}</span></Link>;
    })}</section>)}</div>
    <div className="admin-sidebar-foot"><span className="admin-status-dot"/> All systems operational</div>
  </aside>;
}
