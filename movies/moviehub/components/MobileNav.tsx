"use client";

import Link from "next/link";
import { Home, Clapperboard, Search, Tv } from "lucide-react";
import { usePathname } from "next/navigation";

const items = [
  { label: "Home", href: "/", Icon: Home },
  { label: "Movies", href: "/movies", Icon: Clapperboard },
  { label: "Search", href: "/search", Icon: Search },
  { label: "Series", href: "/series", Icon: Tv },
];

export default function MobileNav() {
  const path = usePathname();
  if (path.startsWith("/admin") || path.startsWith("/login")) return null;
  return <nav className="mobile-nav" aria-label="Mobile navigation">{items.map(({ label, href, Icon }) => <Link key={label} href={href} className={path === href ? "selected" : ""}><Icon size={18} strokeWidth={1.8}/><span>{label}</span></Link>)}</nav>;
}
