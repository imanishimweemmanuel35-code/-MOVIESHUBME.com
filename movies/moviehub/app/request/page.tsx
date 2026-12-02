import type { Metadata } from "next";
import Link from "next/link";
import { Lightbulb, Search } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import RequestForm from "@/components/RequestForm";
import AdPlacement from "@/components/ads/AdPlacement";
import { getAllMovies } from "@/lib/movies";

export const metadata: Metadata = {
  title: "Request a Movie or Series",
  description: "Request a movie or web series and choose your preferred audio language.",
};

export const dynamic = "force-dynamic";

export default async function RequestPage() {
  const { movies: recentlyAdded } = await getAllMovies({ limit: 5 });

  return <>
    <Header />
    <main className="request-page-shell">
      <nav className="request-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span aria-current="page">Request Movie / Series</span></nav>
      <section className="request-hero-card">
        <span className="request-hero-icon"><Search size={27}/></span>
        <h1>Request a Movie or Web Series</h1>
        <p>Search for a title, choose your preferred audio language, and send it to our request queue.</p>
      </section>

      <div className="request-layout">
        <section className="request-form-card" aria-label="Submit a movie request"><RequestForm/></section>
        <aside className="request-sidebar">
          <AdPlacement placement="sidebar" />
          <section className="request-sidebar-card">
            <h2><Lightbulb size={18}/> Quick Tips</h2>
            <ul>
              <li>Type at least two letters to see title suggestions when live search is configured.</li>
              <li>Select a suggestion to attach its year and movie or series type.</li>
              <li>You can submit a title manually if it does not appear in search.</li>
              <li>Requests for unreleased titles may take longer to fulfill.</li>
            </ul>
          </section>
          <section className="request-sidebar-card">
            <h2 className="recently-added-heading"><span>✓</span> Recently Added</h2>
            {recentlyAdded.length ? <div className="request-recent-list">{recentlyAdded.map((movie) => <Link className="request-recent-item" href={`/movie/${movie.slug}`} key={movie.id}>
              <span className="request-recent-poster" style={{ backgroundImage: `url('${movie.posterUrl}')` }}/>
              <span className="request-recent-info"><b>{movie.title}</b><small>{movie.type} · {movie.releaseYear}</small></span>
              <span className="request-added-badge">Added</span>
            </Link>)}</div> : <p className="request-empty-recent">No titles have been added yet.</p>}
          </section>
        </aside>
      </div>
    </main>
    <Footer />
  </>;
}
