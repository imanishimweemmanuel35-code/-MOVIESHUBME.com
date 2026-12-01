"use client";

import Link from "next/link";
import { LogOut, PanelLeftClose, Search } from "lucide-react";
import { signOut } from "next-auth/react";

export default function AdminTopbar({ name, onToggle }: { name: string; onToggle: () => void }) {
  return <header className="admin-topbar"><button className="sidebar-toggle" onClick={onToggle} aria-label="Toggle admin navigation"><PanelLeftClose size={18}/></button><div className="admin-crumb"><span>MovieHub</span><b>/</b> Admin workspace</div><form className="admin-command" action="/admin/movies" method="get"><Search size={15}/><input name="q" placeholder="Search content..." aria-label="Search admin content"/><kbd>⌘ K</kbd></form><Link href="/" className="view-site-link">View site ↗</Link><div className="admin-user"><span>{name.slice(0,1).toUpperCase()}</span><b>{name}</b></div><button className="admin-signout" onClick={() => signOut({ callbackUrl: "/login" })} aria-label="Sign out"><LogOut size={16}/></button></header>;
}
