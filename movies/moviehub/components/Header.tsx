"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useState } from "react";

const NAV = [
  { label: "Home", href: "/" },
  { label: "Movies", href: "/movies" },
  { label: "Web Series", href: "/series" },
  { label: "4K UHD", href: "/movies?quality=4K" },
  { label: "Dual Audio", href: "/movies?language=Dual%20Audio" },
  { label: "Action", href: "/movies?genre=action" },
  { label: "Adventure", href: "/movies?genre=adventure" },
  { label: "Biography", href: "/movies?genre=biography" },
  { label: "Request", href: "/request" },
];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <header className="site-header" style={{
      height: 76, display: "flex", alignItems: "center",
      padding: "0 3.2%", gap: 23, borderBottom: "1px solid rgba(255,255,255,.07)",
      position: "sticky", top: 0, zIndex: 50, background: "rgba(9,11,16,.97)", backdropFilter: "blur(16px)",
    }}>
      {/* Brand */}
      <Link href="/" aria-label="Movie Hub home" style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "var(--font-manrope)", fontWeight: 800, fontSize: 20, letterSpacing: "-1px", whiteSpace: "nowrap" }}>
        <Image src="/icon.svg" alt="" width={38} height={38} priority />
        Movie<span style={{ fontWeight: 500, color: "#b3b8c2" }}> Hub</span>
      </Link>

      {/* Nav */}
      <nav className="desktop-nav" style={{ height: "100%", display: "flex", gap: 15, alignItems: "center" }}>
        {NAV.map((n) => {
          const active = pathname === "/movies" ? n.href === "/movies" : pathname === n.href;
          return (
          <Link key={n.href} href={n.href} style={{
            height: "100%", display: "grid", placeItems: "center",
            color: active ? "#fff" : "#9298a3",
            fontSize: 11, position: "relative", whiteSpace: "nowrap",
          }}>
            {n.label}
            {active && (
              <span style={{ position: "absolute", bottom: 0, width: 20, height: 2, background: "var(--lime)", borderRadius: 2 }} />
            )}
          </Link>
          );
        })}
      </nav>

      {/* Search */}
      <form onSubmit={handleSearch} style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 16 }}>
        <label className="header-search" style={{ height: 34, width: 180, border: "1px solid var(--line)", borderRadius: 6, display: "flex", alignItems: "center", gap: 9, padding: "0 10px", color: "#858b95" }}>
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            placeholder="Search movies..."
            style={{ minWidth: 0, width: "100%", border: 0, outline: 0, background: "transparent", color: "white", fontSize: 12 }}
          />
        </label>
        <a href="https://whatsapp.com/channel/0029Vb9Wbkm5fM5W4yPhjB2r" aria-label="Join our WhatsApp channel" title="Join our WhatsApp channel" target="_blank" rel="noopener noreferrer" style={{ width: 40, height: 40, flex: "0 0 40px", background: "#10231c", color: "#25d366", border: "1px solid rgba(37,211,102,.48)", borderRadius: "50%", display: "grid", placeItems: "center", cursor: "pointer" }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.4-4.7a8.5 8.5 0 1 1 16.1-4.1Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
            <path d="M8.7 7.8c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.7c.1.2.1.4-.1.6l-.5.6c-.2.2-.2.4 0 .6.5.8 1.1 1.4 1.9 1.9.2.1.4.1.6-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5 0 .3-.2 1.1-.7 1.5-.4.4-1.1.7-1.9.6-.8-.1-1.9-.5-3.2-1.6-1.1-1-1.9-2.3-2.1-3.1-.3-.9-.1-1.7.4-2.2Z" fill="currentColor"/>
          </svg>
        </a>
      </form>
    </header>
  );
}
