ALTER TABLE "Milestone" ADD COLUMN "developerId" INTEGER;
ALTER TABLE "Milestone" ADD CONSTRAINT "Milestone_developerId_fkey" FOREIGN KEY ("developerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Milestone_developerId_status_idx" ON "Milestone"("developerId", "status");
CREATE TABLE "MilestoneAssignment" (
 "id" SERIAL NOT NULL,
 "milestoneId" INTEGER NOT NULL,
 "developerId" INTEGER NOT NULL,
 "status" TEXT NOT NULL DEFAULT 'Offered',
 "reason" TEXT,
 "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "respondedAt" TIMESTAMP(3),
 CONSTRAINT "MilestoneAssignment_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "MilestoneAssignment_milestoneId_fkey" FOREIGN KEY ("milestoneId") REFERENCES "Milestone"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 CONSTRAINT "MilestoneAssignment_developerId_fkey" FOREIGN KEY ("developerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "MilestoneAssignment_milestoneId_developerId_key" ON "MilestoneAssignment"("milestoneId", "developerId");
