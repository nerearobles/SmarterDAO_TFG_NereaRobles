ALTER TABLE "User" ADD COLUMN "canConsult" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Project" ADD COLUMN "consultantId" INTEGER,
  ADD COLUMN "rejectionReason" TEXT,
  ADD COLUMN "submittedAt" TIMESTAMP(3),
  ADD COLUMN "reviewedAt" TIMESTAMP(3),
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "ProjectObjective" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "ProjectConstraint" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;
WITH positions AS (SELECT "id", ROW_NUMBER() OVER (PARTITION BY "projectId" ORDER BY "id") - 1 AS position FROM "ProjectObjective")
UPDATE "ProjectObjective" AS item SET "position" = positions.position FROM positions WHERE item."id" = positions."id";
WITH positions AS (SELECT "id", ROW_NUMBER() OVER (PARTITION BY "projectId" ORDER BY "id") - 1 AS position FROM "ProjectConstraint")
UPDATE "ProjectConstraint" AS item SET "position" = positions.position FROM positions WHERE item."id" = positions."id";
CREATE INDEX "Project_consultantId_status_idx" ON "Project"("consultantId", "status");
CREATE INDEX "Project_clientId_idx" ON "Project"("clientId");
ALTER TABLE "Project" ADD CONSTRAINT "Project_consultantId_fkey" FOREIGN KEY ("consultantId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
