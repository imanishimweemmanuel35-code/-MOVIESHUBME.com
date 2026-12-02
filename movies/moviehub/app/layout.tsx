import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./admin/admin.css";
import MobileNav from "@/components/MobileNav";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "MovieHub — Movies, series & more", template: "%s | MovieHub" },
  description: "Browse new movie and series releases, filter by genre or quality, and find your next favourite story.",
  openGraph: {
    title: "MovieHub — Movies, series & more",
    description: "Browse movies and series on MovieHub.",
    images: [{ url: "/moviehub-logo.webp", width: 1536, height: 1024, alt: "Movies Hub ME — Watch, Download, Enjoy" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#090b10",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}<MobileNav /></body>
    </html>
  );
}
