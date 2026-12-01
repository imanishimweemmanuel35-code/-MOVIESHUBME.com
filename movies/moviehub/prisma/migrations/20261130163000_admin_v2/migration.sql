ALTER TABLE "Movie"
  ADD COLUMN "originalTitle" TEXT,
  ADD COLUMN "releaseDate" TIMESTAMP(3),
  ADD COLUMN "country" TEXT,
  ADD COLUMN "director" TEXT,
  ADD COLUMN "trailerUrl" TEXT,
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'published',
  ADD COLUMN "deletedAt" TIMESTAMP(3);

CREATE INDEX "Movie_type_status_createdAt_idx" ON "Movie"("type", "status", "createdAt");
CREATE INDEX "Movie_status_deletedAt_idx" ON "Movie"("status", "deletedAt");

ALTER TABLE "User"
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN "lastLoginAt" TIMESTAMP(3);

CREATE TABLE "ActivityLog" (
  "id" TEXT NOT NULL,
  "actor" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "entity" TEXT NOT NULL,
  "entityId" TEXT,
  "details" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");
CREATE INDEX "ActivityLog_entity_entityId_idx" ON "ActivityLog"("entity", "entityId");

CREATE TABLE "Subtitle" (
  "id" TEXT NOT NULL,
  "movieId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "language" TEXT NOT NULL,
  "format" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Subtitle_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Subtitle_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "Subtitle_movieId_isActive_idx" ON "Subtitle"("movieId", "isActive");
