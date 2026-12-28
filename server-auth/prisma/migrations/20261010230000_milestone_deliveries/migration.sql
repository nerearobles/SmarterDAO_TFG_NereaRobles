CREATE TABLE "MilestoneDelivery" (
  "id" SERIAL NOT NULL,
  "milestoneId" INTEGER NOT NULL,
  "description" TEXT NOT NULL,
  "url" TEXT,
  "status" TEXT NOT NULL DEFAULT 'Submitted',
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  "reviewReason" TEXT,
  CONSTRAINT "MilestoneDelivery_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "MilestoneDelivery_milestoneId_submittedAt_idx" ON "MilestoneDelivery"("milestoneId", "submittedAt");
ALTER TABLE "MilestoneDelivery" ADD CONSTRAINT "MilestoneDelivery_milestoneId_fkey" FOREIGN KEY ("milestoneId") REFERENCES "Milestone"("id") ON DELETE CASCADE ON UPDATE CASCADE;
