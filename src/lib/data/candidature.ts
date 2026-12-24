import "server-only";
import { db } from "@/lib/db";
import { actionReason } from "@/lib/domain/candidature";
import { dayKeyFromDbDate, parisDayKey } from "@/lib/domain/dates";

/** Candidatures avec ce qu'il faut pour savoir si elles attendent ton action. */
async function applicationsWithReason(userId: string, now: Date) {
  const today = parisDayKey(now);
  const apps = await db.application.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: {
      company: { select: { name: true } },
      events: { orderBy: { occurredAt: "desc" }, take: 1, select: { occurredAt: true } },
      interviews: {
        where: { scheduledAt: { gte: now } },
        orderBy: { scheduledAt: "asc" },
        take: 1,
        select: { scheduledAt: true },
      },
      _count: { select: { tasks: { where: { status: "TODO" } } } },
    },
  });
  return apps.map((a) => ({
    id: a.id,
    goalId: a.goalId,
    company: a.company.name,
    title: a.title,
    stage: a.stage,
    outcome: a.outcome,
    reason: actionReason(
      {
        stage: a.stage,
        outcome: a.outcome,
        nextFollowUp: a.nextFollowUpAt ? dayKeyFromDbDate(a.nextFollowUpAt) : null,
        lastEvent: parisDayKey(a.events[0]?.occurredAt ?? a.createdAt),
        nextInterview: a.interviews[0] ? parisDayKey(a.interviews[0].scheduledAt) : null,
        openTasks: a._count.tasks,
      },
      today,
    ),
  }));
}

export type ApplicationSummary = Awaited<ReturnType<typeof applicationsWithReason>>[number];

export async function getCandidatureBoard(userId: string, now = new Date()) {
  const [goals, apps] = await Promise.all([
    db.careerGoal.findMany({
      where: { userId },
      orderBy: [{ isPrimary: "desc" }, { order: "asc" }],
    }),
    applicationsWithReason(userId, now),
  ]);
  return {
    goals: goals.map((g) => ({
      ...g,
      active: apps.filter((a) => a.goalId === g.id && a.outcome === "ACTIVE"),
      closed: apps.filter((a) => a.goalId === g.id && a.outcome !== "ACTIVE"),
    })),
    waiting: apps.filter((a) => a.reason !== null),
  };
}

export async function getApplicationDetail(userId: string, applicationId: string) {
  return db.application.findFirst({
    where: { id: applicationId, userId },
    include: {
      company: true,
      contact: true,
      goal: { select: { title: true } },
      events: { orderBy: { occurredAt: "desc" } },
      interviews: { orderBy: { scheduledAt: "asc" } },
      skills: { include: { skill: true }, orderBy: { skill: { name: "asc" } } },
    },
  });
}

export type ApplicationDetail = NonNullable<Awaited<ReturnType<typeof getApplicationDetail>>>;

/** Résumé pour l'accueil : avancée la plus forte et candidatures en attente. */
export async function getCandidatureSummary(userId: string, now = new Date()) {
  const apps = await applicationsWithReason(userId, now);
  const active = apps.filter((a) => a.outcome === "ACTIVE");
  return { active, waiting: active.filter((a) => a.reason !== null) };
}
