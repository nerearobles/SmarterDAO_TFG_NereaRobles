CREATE TABLE "ProjectRating" (
    "id" SERIAL NOT NULL,
    "projectId" INTEGER NOT NULL,
    "evaluatorId" INTEGER NOT NULL,
    "evaluateeId" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectRating_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ProjectRating_score_check" CHECK ("score" BETWEEN 1 AND 5),
    CONSTRAINT "ProjectRating_not_self" CHECK ("evaluatorId" <> "evaluateeId"),
    CONSTRAINT "ProjectRating_kind_check" CHECK ("kind" IN ('ClientToConsultant', 'ConsultantToDeveloper'))
);

CREATE UNIQUE INDEX "ProjectRating_projectId_evaluatorId_evaluateeId_key" ON "ProjectRating"("projectId", "evaluatorId", "evaluateeId");
CREATE INDEX "ProjectRating_evaluateeId_idx" ON "ProjectRating"("evaluateeId");

ALTER TABLE "ProjectRating" ADD CONSTRAINT "ProjectRating_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectRating" ADD CONSTRAINT "ProjectRating_evaluatorId_fkey" FOREIGN KEY ("evaluatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectRating" ADD CONSTRAINT "ProjectRating_evaluateeId_fkey" FOREIGN KEY ("evaluateeId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
