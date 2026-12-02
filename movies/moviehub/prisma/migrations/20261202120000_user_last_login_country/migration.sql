ALTER TABLE "User" ADD COLUMN "lastLoginCountry" CHAR(2);

CREATE INDEX "User_lastLoginCountry_lastLoginAt_idx"
ON "User"("lastLoginCountry", "lastLoginAt");
