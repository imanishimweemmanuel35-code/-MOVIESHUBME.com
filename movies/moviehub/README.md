# MovieHub 🎬

A full-stack movie catalogue built with Next.js 15, TypeScript, PostgreSQL and Prisma. The homepage is designed around a featured-release slider, format and genre shortcuts, an indexed catalogue, movie detail pages, and mobile navigation.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS + inline styles |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | Auth.js (Next-Auth v5) |
| Fonts | DM Sans + Manrope (Google Fonts) |

---

## Project structure

```
moviehub/
├── app/
│   ├── page.tsx                     # Homepage (hero + trending + latest)
│   ├── movies/page.tsx              # Movie catalogue with genre filter + pagination
│   ├── movie/[slug]/page.tsx        # Individual movie detail page
│   ├── series/page.tsx              # Web series catalogue
│   ├── search/page.tsx              # Search results
│   ├── admin/
│   │   ├── layout.tsx               # Server-guarded admin workspace
│   │   ├── page.tsx                 # Database-backed dashboard and activity
│   │   ├── movies/                  # Search, filters, bulk actions, CSV, CRUD
│   │   ├── series/                  # Series catalogue and season roadmap
│   │   ├── genres/                  # Genre CRUD
│   │   ├── users/                   # Account status management
│   │   ├── videos/                  # Authorized source and subtitle metadata
│   │   ├── media/                   # Current artwork references
│   │   ├── analytics/               # Tracked data and integration status
│   │   ├── activity/                # Admin audit trail
│   │   ├── security/                # Login and security status
│   │   └── settings/                # Configuration roadmap
│   └── api/
│       ├── movies/route.ts          # GET all, POST create
│       ├── movies/[id]/route.ts     # PATCH update, DELETE
│       ├── genres/route.ts          # GET all genres
│       └── auth/route.ts            # Auth.js handlers
├── components/
│   ├── admin/                       # Admin shell, forms, tables and controls
│   ├── Header.tsx                   # Sticky nav + search
│   ├── Footer.tsx
│   ├── MovieCard.tsx                # Poster card with hover effect
│   ├── MovieGrid.tsx                # Responsive 5-column grid
│   ├── GenreFilter.tsx              # URL-driven genre pills
│   └── Pagination.tsx              # Page navigation
├── lib/
│   ├── database.ts                  # Prisma client singleton
│   ├── movies.ts                    # All movie queries + CRUD
│   ├── auth.ts                      # Auth.js config
│   ├── utils.ts                     # Helpers (cn, formatDuration, slugify)
│   ├── admin.ts                     # Server-side admin guard and audit helper
│   └── validation.ts                # URL and movie-field validation
├── prisma/
│   ├── schema.prisma                # Database schema
│   └── seed.ts                      # Sample data + admin user
├── types/index.ts                   # Shared TypeScript types
└── .env                             # Environment variables
```

---

## How to run

### Step 1 — Install dependencies

```bash
cd moviehub
npm install
```

### Step 2 — Set up PostgreSQL

Install PostgreSQL if you don't have it:

```bash
sudo apt install postgresql postgresql-contrib   # Ubuntu/Debian
```

Create the database:

```bash
sudo -u postgres psql
CREATE DATABASE moviehub;
CREATE USER moviehub_user WITH PASSWORD 'yourpassword';
GRANT ALL PRIVILEGES ON DATABASE moviehub TO moviehub_user;
\q
```

### Step 3 — Configure environment

Edit `.env` with your database credentials:

```env
DATABASE_URL="postgresql://moviehub_user:yourpassword@localhost:5432/moviehub"
AUTH_SECRET="run: openssl rand -base64 32 and paste here"
ADMIN_EMAIL="you@example.com"
ADMIN_PASSWORD="choose-a-unique-password-at-least-8-characters"
```

### Step 4 — Run database migrations

```bash
npm run db:generate     # Generate Prisma client
npm run db:migrate      # Create all tables
```

The Admin V2 migration adds publication status, soft-delete fields, extended movie metadata, account status and login time, subtitles, and the audit log. Run migrations against an existing database before starting the updated app.

### Step 5 — Seed the database

```bash
npm run db:seed
```

This creates 23 sample titles (including sample series), genres, and the administrator account configured with `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`. The seed updates the configured administrator credentials and refuses passwords shorter than eight characters.

### Step 6 — Start the development server

```bash
npm run dev
```

Open **http://localhost:3000**

---

## Pages

| URL | Description |
|---|---|
| `/` | Featured release slider, format and genre filters, catalogue and mobile navigation |
| `/movies` | Full catalogue with genre, quality, language filters and pagination |
| `/movie/[slug]` | Movie detail: poster, cast, quality, related |
| `/series` | Web series catalogue |
| `/search?q=...` | Search results |
| `/login` | Administrator sign-in |
| `/admin` | Database-backed stats, publishing activity, genre usage, and recent audit events |
| `/admin/movies` | Search/filter, bulk publish/archive/trash, CSV export, duplicate and restore titles |
| `/admin/movies/new` | Add a movie or series as a draft or publish it |
| `/admin/movies/[id]/edit` | Edit metadata, cast, artwork, trailer, genres and status |
| `/admin/series` | Manage series metadata; seasons and episodes are not modeled yet |
| `/admin/genres` | Create, rename and safely remove unused genres |
| `/admin/users` | Review users, sign-in times, and suspend/restore accounts |
| `/admin/videos` | Register and disable HTTPS playback sources and subtitle tracks |
| `/admin/activity` | Administrator change log |

All admin pages and write APIs require an active administrator session. Title deletion is a reversible move to trash; permanent deletion is not exposed. Views, visitor analytics, uploads, backups, two-factor authentication, seasons/episodes, and editable site-wide settings still need their respective integrations.

Movie detail pages show the available metadata and related titles. Video links appear only when an authorized playback URL has been configured; the sample records do not include playable films.

---

## Administrator access

After seeding, sign in at `/login` with the private `ADMIN_EMAIL` and `ADMIN_PASSWORD` values configured in `.env`. Do not commit `.env` or reuse a development password in production.

---

## Adding TMDB integration (optional)

Get a free API key at https://www.themoviedb.org/settings/api and add it to `.env`:

```env
TMDB_API_KEY="your_key_here"
```

You can then fetch real movie metadata instead of entering it manually.

---

## Useful commands

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run db:studio    # Open Prisma Studio (visual DB editor)
npm run db:reset     # Reset database and re-seed
```
