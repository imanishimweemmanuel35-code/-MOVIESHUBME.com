ALTER TABLE "Movie"
  ADD COLUMN "publishAt" TIMESTAMP(3),
  ADD COLUMN "unpublishAt" TIMESTAMP(3),
  ADD COLUMN "featuredFrom" TIMESTAMP(3),
  ADD COLUMN "featuredUntil" TIMESTAMP(3),
  ADD COLUMN "ageRating" TEXT,
  ADD COLUMN "seoTitle" TEXT,
  ADD COLUMN "metaDescription" TEXT,
  ADD COLUMN "seoKeywords" TEXT,
  ADD COLUMN "socialImageUrl" TEXT,
  ADD COLUMN "canonicalUrl" TEXT,
  ADD COLUMN "allowIndexing" BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE "MovieRevision" (
  "id" TEXT NOT NULL,
  "movieId" TEXT NOT NULL,
  "author" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "snapshot" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MovieRevision_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "MovieRevision_movieId_createdAt_idx" ON "MovieRevision"("movieId", "createdAt");
ALTER TABLE "MovieRevision" ADD CONSTRAINT "MovieRevision_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE ON UPDATE CASCADE;
