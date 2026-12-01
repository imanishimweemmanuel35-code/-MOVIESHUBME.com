CREATE TABLE "Advertiser" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "contactName" TEXT,
  "email" TEXT,
  "phone" TEXT,
  "website" TEXT,
  "description" TEXT,
  "status" TEXT NOT NULL DEFAULT 'approved',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Advertiser_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AdCampaign" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "advertiserId" TEXT,
  "budget" DECIMAL(12,2),
  "startsAt" TIMESTAMP(3),
  "endsAt" TIMESTAMP(3),
  "status" TEXT NOT NULL DEFAULT 'draft',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AdCampaign_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AdPlacement" (
  "key" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "maxAds" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AdPlacement_pkey" PRIMARY KEY ("key")
);

CREATE TABLE "Advertisement" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "type" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "placement" TEXT NOT NULL,
  "advertiserId" TEXT,
  "campaignId" TEXT,
  "sponsoredMovieId" TEXT,
  "targetAudience" TEXT,
  "category" TEXT,
  "deviceTarget" TEXT NOT NULL DEFAULT 'all',
  "creativeUrl" TEXT,
  "mobileCreativeUrl" TEXT,
  "thumbnailUrl" TEXT,
  "destinationUrl" TEXT,
  "headline" TEXT,
  "body" TEXT,
  "buttonText" TEXT,
  "backgroundColor" TEXT NOT NULL DEFAULT '#18243a',
  "textColor" TEXT NOT NULL DEFAULT '#ffffff',
  "autoPlay" BOOLEAN NOT NULL DEFAULT false,
  "muted" BOOLEAN NOT NULL DEFAULT true,
  "startsAt" TIMESTAMP(3),
  "endsAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Advertisement_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AdEvent" (
  "id" TEXT NOT NULL,
  "advertisementId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "placement" TEXT NOT NULL,
  "device" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AdRevision" (
  "id" TEXT NOT NULL,
  "advertisementId" TEXT NOT NULL,
  "editor" TEXT NOT NULL,
  "snapshot" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdRevision_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Advertiser_status_name_idx" ON "Advertiser"("status", "name");
CREATE INDEX "AdCampaign_status_startsAt_endsAt_idx" ON "AdCampaign"("status", "startsAt", "endsAt");
CREATE INDEX "AdCampaign_advertiserId_idx" ON "AdCampaign"("advertiserId");
CREATE INDEX "Advertisement_status_placement_startsAt_endsAt_idx" ON "Advertisement"("status", "placement", "startsAt", "endsAt");
CREATE INDEX "Advertisement_advertiserId_idx" ON "Advertisement"("advertiserId");
CREATE INDEX "Advertisement_campaignId_idx" ON "Advertisement"("campaignId");
CREATE INDEX "Advertisement_sponsoredMovieId_idx" ON "Advertisement"("sponsoredMovieId");
CREATE INDEX "AdEvent_advertisementId_eventType_createdAt_idx" ON "AdEvent"("advertisementId", "eventType", "createdAt");
CREATE INDEX "AdEvent_placement_createdAt_idx" ON "AdEvent"("placement", "createdAt");
CREATE INDEX "AdRevision_advertisementId_createdAt_idx" ON "AdRevision"("advertisementId", "createdAt");

ALTER TABLE "AdCampaign" ADD CONSTRAINT "AdCampaign_advertiserId_fkey" FOREIGN KEY ("advertiserId") REFERENCES "Advertiser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Advertisement" ADD CONSTRAINT "Advertisement_advertiserId_fkey" FOREIGN KEY ("advertiserId") REFERENCES "Advertiser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Advertisement" ADD CONSTRAINT "Advertisement_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "AdCampaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Advertisement" ADD CONSTRAINT "Advertisement_sponsoredMovieId_fkey" FOREIGN KEY ("sponsoredMovieId") REFERENCES "Movie"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AdEvent" ADD CONSTRAINT "AdEvent_advertisementId_fkey" FOREIGN KEY ("advertisementId") REFERENCES "Advertisement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AdRevision" ADD CONSTRAINT "AdRevision_advertisementId_fkey" FOREIGN KEY ("advertisementId") REFERENCES "Advertisement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AdMedia" (
  "id" TEXT NOT NULL,
  "advertisementId" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "storagePath" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "fileSize" BIGINT NOT NULL,
  "kind" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdMedia_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AdMedia_advertisementId_createdAt_idx" ON "AdMedia"("advertisementId", "createdAt");
ALTER TABLE "AdMedia" ADD CONSTRAINT "AdMedia_advertisementId_fkey" FOREIGN KEY ("advertisementId") REFERENCES "Advertisement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
