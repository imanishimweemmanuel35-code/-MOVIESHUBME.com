// npx prisma db seed
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword || adminPassword.length < 8) {
    throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters before seeding.");
  }
  // Genres
  const genres = await Promise.all(
    [
      { name: "Action", slug: "action" },
      { name: "Drama", slug: "drama" },
      { name: "Sci-Fi", slug: "sci-fi" },
      { name: "Comedy", slug: "comedy" },
      { name: "Thriller", slug: "thriller" },
      { name: "Animation", slug: "animation" },
      { name: "Adventure", slug: "adventure" },
      { name: "Biography", slug: "biography" },
      { name: "Romance", slug: "romance" },
      { name: "Horror", slug: "horror" },
      { name: "Documentary", slug: "documentary" },
      { name: "Crime", slug: "crime" },
      { name: "Fantasy", slug: "fantasy" },
      { name: "Mystery", slug: "mystery" },
    ].map((g) => prisma.genre.upsert({ where: { slug: g.slug }, update: {}, create: g }))
  );

  const genreMap = Object.fromEntries(genres.map((g) => [g.slug, g.id]));

  // Movies
  const moviesData: { title: string; slug: string; description: string; releaseYear: number; duration: number; rating: number; posterUrl: string; backdropUrl: string; language: string; quality: string; featured: boolean; genres: string[]; type?: string }[] = [
    {
      title: "The Last Horizon",
      slug: "the-last-horizon",
      description: "On the edge of a changing world, one crew sets out to discover what lies beyond the horizon.",
      releaseYear: 2025,
      duration: 128,
      rating: 8.4,
      posterUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=700&q=80",
      backdropUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1600&q=85",
      language: "English",
      quality: "4K UHD",
      featured: true,
      genres: ["sci-fi", "adventure"],
    },
    {
      title: "Midnight Run",
      slug: "midnight-run",
      description: "One long night. A city full of secrets. A race against time that changes everything.",
      releaseYear: 2024,
      duration: 112,
      rating: 7.9,
      posterUrl: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=700&q=80",
      backdropUrl: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1600&q=85",
      language: "English",
      quality: "1080p",
      featured: false,
      genres: ["action", "thriller"],
    },
    {
      title: "A Quiet Season",
      slug: "a-quiet-season",
      description: "A homecoming gives a family the chance to reconnect and see their familiar lives in a new light.",
      releaseYear: 2024,
      duration: 104,
      rating: 8.2,
      posterUrl: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=700&q=80",
      backdropUrl: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1600&q=85",
      language: "English",
      quality: "1080p",
      featured: false,
      genres: ["drama"],
    },
    {
      title: "Parallel Lines",
      slug: "parallel-lines",
      description: "A brilliant scientist discovers a signal that may link two versions of the same world.",
      releaseYear: 2025,
      duration: 136,
      rating: 8.1,
      posterUrl: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=700&q=80",
      backdropUrl: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1600&q=85",
      language: "English",
      quality: "4K UHD",
      featured: false,
      genres: ["sci-fi"],
    },
    {
      title: "The Good Company",
      slug: "the-good-company",
      description: "Old friends, a questionable plan, and one very memorable weekend away.",
      releaseYear: 2023,
      duration: 95,
      rating: 7.7,
      posterUrl: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=700&q=80",
      backdropUrl: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1600&q=85",
      language: "English",
      quality: "1080p",
      featured: false,
      genres: ["comedy"],
    },
    {
      title: "Deep Blue",
      slug: "deep-blue",
      description: "A research team at sea makes a discovery that raises more questions than answers.",
      releaseYear: 2024,
      duration: 118,
      rating: 7.8,
      posterUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=700&q=80",
      backdropUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1600&q=85",
      language: "English",
      quality: "1080p",
      featured: false,
      genres: ["thriller", "drama"],
    },
    {
      title: "Wildflower Road",
      slug: "wildflower-road",
      description: "A cross-country trip brings two strangers closer to the people they left behind.",
      releaseYear: 2023,
      duration: 108,
      rating: 8.0,
      posterUrl: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=700&q=80",
      backdropUrl: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1600&q=85",
      language: "English",
      quality: "720p",
      featured: false,
      genres: ["drama", "adventure"],
    },
    {
      title: "After the Bell",
      slug: "after-the-bell",
      description: "A rookie detective has one evening to unravel a case that keeps changing shape.",
      releaseYear: 2025,
      duration: 102,
      rating: 7.6,
      posterUrl: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=700&q=80",
      backdropUrl: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1600&q=85",
      language: "English",
      quality: "1080p",
      featured: false,
      genres: ["action", "thriller"],
    },
    {
      title: "Wild Frontier", slug: "wild-frontier", description: "Two unlikely allies cross a vast wilderness to deliver a message that could change the future of their home.", releaseYear: 2025, duration: 136, rating: 8.1,
      posterUrl: "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "1080p FHD", featured: false, genres: ["adventure"],
    },
    {
      title: "Velvet Nights", slug: "velvet-nights", description: "A jazz pianist returns to the city she left behind and discovers that some unfinished songs are worth playing again.", releaseYear: 2024, duration: 114, rating: 7.9,
      posterUrl: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "1080p FHD", featured: false, genres: ["drama", "romance"],
    },
    {
      title: "The Quiet Hour", slug: "the-quiet-hour", description: "A late-night radio host receives a call that turns an ordinary broadcast into a race against time.", releaseYear: 2024, duration: 108, rating: 7.6,
      posterUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "720p HD", featured: false, genres: ["thriller", "crime"],
    },
    {
      title: "Paper Moons", slug: "paper-moons", description: "A chance meeting in a seaside town brings two strangers together for a summer neither expected.", releaseYear: 2023, duration: 119, rating: 8.7,
      posterUrl: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "1080p FHD", featured: false, genres: ["romance", "drama"],
    },
    {
      title: "Neon Runner", slug: "neon-runner", description: "A courier races through a city of tomorrow to protect a secret worth more than a life.", releaseYear: 2025, duration: 122, rating: 7.8,
      posterUrl: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "4K UHD", featured: false, genres: ["action", "sci-fi"],
    },
    {
      title: "Little Giants", slug: "little-giants", description: "A curious young inventor and a tiny robot set off to find the source of a mysterious light in the forest.", releaseYear: 2024, duration: 102, rating: 8.2,
      posterUrl: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "1080p FHD", featured: false, genres: ["animation", "adventure"],
    },
    {
      title: "Blue Planet", slug: "blue-planet", description: "A journey from deep ocean trenches to the highest peaks, celebrating the life that connects us all.", releaseYear: 2024, duration: 96, rating: 8.9,
      posterUrl: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "4K UHD", featured: false, genres: ["documentary"],
    },
    {
      title: "The Alchemist's Map", slug: "the-alchemists-map", description: "A forgotten map sends a young archivist on a quest to uncover the truth behind an old legend.", releaseYear: 2022, duration: 125, rating: 7.7,
      posterUrl: "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "720p HD", featured: false, genres: ["adventure", "fantasy"],
    },
    {
      title: "Small Town Summer", slug: "small-town-summer", description: "When the town festival is nearly cancelled, a mismatched group of neighbours pulls together.", releaseYear: 2023, duration: 103, rating: 7.8,
      posterUrl: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "1080p FHD", featured: false, genres: ["comedy", "drama"],
    },
    {
      title: "The Long Way Home", slug: "the-long-way-home", description: "An unexpected inheritance sends a family on a road trip through the places that shaped them.", releaseYear: 2025, duration: 111, rating: 7.9,
      posterUrl: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1600&q=85", language: "Hindi - English [Dual Audio]", quality: "1080p FHD", featured: false, genres: ["drama", "adventure"],
    },
    {
      title: "Night Signal", slug: "night-signal", description: "A remote observatory picks up a transmission that should not exist, and the team races to decode it.", releaseYear: 2025, duration: 117, rating: 8.3,
      posterUrl: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "4K UHD", featured: false, genres: ["sci-fi", "thriller"],
    },
    {
      title: "City of Echoes", slug: "city-of-echoes", description: "A detective returns to the neighbourhood where she grew up to solve a case that hits close to home.", releaseYear: 2024, duration: 109, rating: 8.0,
      posterUrl: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "1080p FHD", featured: false, genres: ["crime", "thriller"],
    },
    {
      title: "The Wildwood Files", slug: "the-wildwood-files", description: "A small-town archivist uncovers a new mystery in every box of the county's forgotten records.", releaseYear: 2025, duration: 46, rating: 8.1, type: "Series",
      posterUrl: "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "1080p FHD", featured: false, genres: ["mystery", "drama"],
    },
    {
      title: "Orbit Station", slug: "orbit-station", description: "A crew of specialists keeps a research station running at the far edge of the solar system.", releaseYear: 2024, duration: 48, rating: 8.0, type: "Series",
      posterUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "4K UHD", featured: false, genres: ["sci-fi", "adventure"],
    },
    {
      title: "Harbour Lights", slug: "harbour-lights", description: "The lives and loves of a close-knit coastal community unfold over one remarkable year.", releaseYear: 2023, duration: 44, rating: 7.7, type: "Series",
      posterUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=700&q=80", backdropUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1600&q=85", language: "English", quality: "720p HD", featured: false, genres: ["romance", "drama"],
    },
  ];

  for (const m of moviesData) {
    const movie = await prisma.movie.upsert({
      where: { slug: m.slug },
      update: {},
      create: {
        title: m.title,
        slug: m.slug,
        description: m.description,
        releaseYear: m.releaseYear,
        duration: m.duration,
        rating: m.rating,
        type: m.type ?? "Movie",
        posterUrl: m.posterUrl,
        backdropUrl: m.backdropUrl,
        language: m.language,
        quality: m.quality,
        featured: m.featured,
      },
    });

    for (const genreSlug of m.genres) {
      await prisma.movieGenre.upsert({
        where: { movieId_genreId: { movieId: movie.id, genreId: genreMap[genreSlug] } },
        update: {},
        create: { movieId: movie.id, genreId: genreMap[genreSlug] },
      });
    }

    // Add sample video sources
    await prisma.videoSource.upsert({
      where: { id: `${movie.id}-1080p` },
      update: {},
      create: {
        id: `${movie.id}-1080p`,
        movieId: movie.id,
        provider: "Internal",
        playbackUrl: "#",
        resolution: "1080p",
        fileSize: "2.1 GB",
      },
    });
  }

  // Admin user
  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: "Admin", passwordHash, role: "admin", status: "active" },
    create: { name: "Admin", email: adminEmail, passwordHash, role: "admin", status: "active" },
  });

  console.log("✅ Database seeded");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
