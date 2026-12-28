ALTER TABLE "Project"
ADD COLUMN "scopeRejectionReason" TEXT,
ADD COLUMN "scopeSubmittedAt" TIMESTAMP(3),
ADD COLUMN "scopeReviewedAt" TIMESTAMP(3);

CREATE TABLE "Milestone" (
 "id" SERIAL NOT NULL,
 "projectId" INTEGER NOT NULL,
 "title" TEXT NOT NULL,
 "description" TEXT NOT NULL,
 "amount" DECIMAL(12,2) NOT NULL,
 "dueDate" DATE NOT NULL,
 "position" INTEGER NOT NULL DEFAULT 0,
 "status" TEXT NOT NULL DEFAULT 'CreatingMilestone',
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "Milestone_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "Milestone_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Milestone_projectId_position_idx" ON "Milestone"("projectId", "position");
