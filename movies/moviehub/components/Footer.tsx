import Link from "next/link";
import Image from "next/image";
import AdPlacement from "@/components/ads/AdPlacement";

const FOOTER_LINKS = [
  { label: "Home", href: "/" },
  { label: "4K Movies", href: "/movies?quality=4K" },
  { label: "1080p Movies", href: "/movies?quality=1080p" },
  { label: "Dual Audio", href: "/movies?language=Dual%20Audio" },
  { label: "Web Series", href: "/series" },
  { label: "Request Movie", href: "/request" },
  { label: "Admin", href: "/admin" },
];

export default async function Footer() {
  return (
    <>
    <AdPlacement placement="footer" />
    <footer className="site-footer">
      <div className="site-footer-top">
        <Link href="/" className="site-footer-brand">
          <Image src="/moviehub-logo.webp" alt="Movies Hub ME — Watch, Download, Enjoy" width={190} height={127} className="site-footer-logo-art" />
        </Link>
        <nav aria-label="Footer navigation" className="site-footer-nav">
          {FOOTER_LINKS.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
        </nav>
      </div>
      <div className="site-footer-divider" />
      <p className="site-footer-disclaimer">Playback and download links are provided by their respective sources. Use only content you are authorized to access.</p>
      <p className="site-footer-copyright">© {new Date().getFullYear()} MovieHub. All rights reserved.</p>
    </footer>
    </>
  );
}
