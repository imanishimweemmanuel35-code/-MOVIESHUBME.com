CREATE TABLE "MovieRequest" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "year" INTEGER,
    "type" TEXT NOT NULL DEFAULT 'movie',
    "externalId" TEXT,
    "audio" TEXT NOT NULL,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MovieRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MovieRequest_status_createdAt_idx" ON "MovieRequest"("status", "createdAt");
CREATE INDEX "MovieRequest_externalId_idx" ON "MovieRequest"("externalId");
