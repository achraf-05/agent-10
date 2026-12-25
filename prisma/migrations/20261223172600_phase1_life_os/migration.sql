-- CreateEnum
CREATE TYPE "Territory" AS ENUM ('CANDIDATURE', 'PROJET');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('TODO', 'DONE');

-- CreateEnum
CREATE TYPE "Actor" AS ENUM ('USER', 'AGENT');

-- CreateEnum
CREATE TYPE "CheckinStatus" AS ENUM ('AVAILABLE', 'LATER', 'OFF');

-- CreateEnum
CREATE TYPE "GrowthKind" AS ENUM ('STRENGTH', 'NEXT_CAP');

-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('ACTIVE', 'PAUSED', 'REACHED');

-- CreateEnum
CREATE TYPE "ApplicationStage" AS ENUM ('SPOTTED', 'APPLIED', 'FOLLOWED_UP', 'INTERVIEW', 'OFFER');

-- CreateEnum
CREATE TYPE "ApplicationOutcome" AS ENUM ('ACTIVE', 'REJECTED', 'WITHDRAWN', 'HIRED');

-- CreateEnum
CREATE TYPE "ApplicationEventType" AS ENUM ('SPOTTED', 'APPLIED', 'FOLLOWED_UP', 'REPLY', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN', 'NOTE');

-- CreateEnum
CREATE TYPE "InterviewKind" AS ENUM ('RH', 'TECH', 'CASE', 'FINAL');

-- CreateEnum
CREATE TYPE "IdeaRing" AS ENUM ('INTUITION', 'PROBLEM_CONFIRMED', 'WILLING_TO_PAY', 'PRODUCT');

-- CreateEnum
CREATE TYPE "IdeaStatus" AS ENUM ('SHELF', 'ACTIVE', 'DROPPED');

-- CreateEnum
CREATE TYPE "EvidenceKind" AS ENUM ('INTERVIEW', 'PREORDER', 'PAYMENT', 'USAGE', 'RESEARCH');

-- CreateEnum
CREATE TYPE "EvidenceSignal" AS ENUM ('CONFIRMED', 'MIXED', 'AGAINST');

-- CreateTable
CREATE TABLE "task" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "territory" "Territory" NOT NULL,
    "title" TEXT NOT NULL,
    "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
    "plannedFor" DATE,
    "planRank" INTEGER,
    "rationale" TEXT,
    "estimateMin" INTEGER,
    "doneAt" TIMESTAMP(3),
    "source" "Actor" NOT NULL DEFAULT 'USER',
    "applicationId" TEXT,
    "ideaId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "day_checkin" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "status" "CheckinStatus" NOT NULL,
    "startsAt" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "day_checkin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "growth_entry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "GrowthKind" NOT NULL,
    "content" TEXT NOT NULL,
    "reachedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "growth_entry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "milestone" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "territory" "Territory" NOT NULL,
    "title" TEXT NOT NULL,
    "dueDate" DATE,
    "doneAt" TIMESTAMP(3),
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "milestone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "career_goal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "status" "GoalStatus" NOT NULL DEFAULT 'ACTIVE',
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "career_goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "company" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "website" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT,
    "email" TEXT,
    "linkedin" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "contactId" TEXT,
    "title" TEXT NOT NULL,
    "url" TEXT,
    "source" TEXT,
    "stage" "ApplicationStage" NOT NULL DEFAULT 'SPOTTED',
    "outcome" "ApplicationOutcome" NOT NULL DEFAULT 'ACTIVE',
    "appliedAt" TIMESTAMP(3),
    "nextFollowUpAt" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "application_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_event" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "type" "ApplicationEventType" NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "summary" TEXT,

    CONSTRAINT "application_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interview" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "kind" "InterviewKind" NOT NULL,
    "prepSheet" TEXT,
    "simulatedAt" TIMESTAMP(3),
    "debrief" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "interview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skill" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "target" INTEGER NOT NULL DEFAULT 3,

    CONSTRAINT "skill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_skill" (
    "applicationId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,

    CONSTRAINT "application_skill_pkey" PRIMARY KEY ("applicationId","skillId")
);

-- CreateTable
CREATE TABLE "idea" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "hypothesis" TEXT NOT NULL,
    "target" TEXT,
    "ring" "IdeaRing" NOT NULL DEFAULT 'INTUITION',
    "status" "IdeaStatus" NOT NULL DEFAULT 'SHELF',
    "droppedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "idea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evidence" (
    "id" TEXT NOT NULL,
    "ideaId" TEXT NOT NULL,
    "kind" "EvidenceKind" NOT NULL,
    "signal" "EvidenceSignal" NOT NULL,
    "personLabel" TEXT,
    "quote" TEXT,
    "amountCents" INTEGER,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "experiment" (
    "id" TEXT NOT NULL,
    "ideaId" TEXT NOT NULL,
    "hypothesis" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "target" DOUBLE PRECISION NOT NULL,
    "result" DOUBLE PRECISION,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "experiment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_metric" (
    "id" TEXT NOT NULL,
    "ideaId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "users" INTEGER NOT NULL,
    "revenueCents" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "product_metric_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "task_userId_plannedFor_idx" ON "task"("userId", "plannedFor");

-- CreateIndex
CREATE INDEX "task_userId_doneAt_idx" ON "task"("userId", "doneAt");

-- CreateIndex
CREATE UNIQUE INDEX "day_checkin_userId_date_key" ON "day_checkin"("userId", "date");

-- CreateIndex
CREATE INDEX "growth_entry_userId_kind_idx" ON "growth_entry"("userId", "kind");

-- CreateIndex
CREATE INDEX "milestone_userId_territory_idx" ON "milestone"("userId", "territory");

-- CreateIndex
CREATE INDEX "career_goal_userId_idx" ON "career_goal"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "company_userId_name_key" ON "company"("userId", "name");

-- CreateIndex
CREATE INDEX "contact_userId_idx" ON "contact"("userId");

-- CreateIndex
CREATE INDEX "application_userId_goalId_idx" ON "application"("userId", "goalId");

-- CreateIndex
CREATE INDEX "application_event_applicationId_occurredAt_idx" ON "application_event"("applicationId", "occurredAt");

-- CreateIndex
CREATE INDEX "interview_applicationId_idx" ON "interview"("applicationId");

-- CreateIndex
CREATE UNIQUE INDEX "skill_userId_name_key" ON "skill"("userId", "name");

-- CreateIndex
CREATE INDEX "idea_userId_status_idx" ON "idea"("userId", "status");

-- CreateIndex
CREATE INDEX "evidence_ideaId_idx" ON "evidence"("ideaId");

-- CreateIndex
CREATE INDEX "experiment_ideaId_idx" ON "experiment"("ideaId");

-- CreateIndex
CREATE UNIQUE INDEX "product_metric_ideaId_date_key" ON "product_metric"("ideaId", "date");

-- AddForeignKey
ALTER TABLE "task" ADD CONSTRAINT "task_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task" ADD CONSTRAINT "task_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "application"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task" ADD CONSTRAINT "task_ideaId_fkey" FOREIGN KEY ("ideaId") REFERENCES "idea"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "day_checkin" ADD CONSTRAINT "day_checkin_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "growth_entry" ADD CONSTRAINT "growth_entry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestone" ADD CONSTRAINT "milestone_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_goal" ADD CONSTRAINT "career_goal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company" ADD CONSTRAINT "company_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact" ADD CONSTRAINT "contact_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact" ADD CONSTRAINT "contact_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application" ADD CONSTRAINT "application_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application" ADD CONSTRAINT "application_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "career_goal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application" ADD CONSTRAINT "application_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application" ADD CONSTRAINT "application_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "contact"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_event" ADD CONSTRAINT "application_event_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview" ADD CONSTRAINT "interview_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill" ADD CONSTRAINT "skill_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_skill" ADD CONSTRAINT "application_skill_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_skill" ADD CONSTRAINT "application_skill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idea" ADD CONSTRAINT "idea_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_ideaId_fkey" FOREIGN KEY ("ideaId") REFERENCES "idea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experiment" ADD CONSTRAINT "experiment_ideaId_fkey" FOREIGN KEY ("ideaId") REFERENCES "idea"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_metric" ADD CONSTRAINT "product_metric_ideaId_fkey" FOREIGN KEY ("ideaId") REFERENCES "idea"("id") ON DELETE CASCADE ON UPDATE CASCADE;
