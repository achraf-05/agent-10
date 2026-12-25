import "server-only";
import { db } from "@/lib/db";
import { dateFromDayKey, parisDayKey, workWeek } from "@/lib/domain/dates";

export async function getToday(userId: string, now = new Date()) {
  const todayKey = parisDayKey(now);
  const week = workWeek(todayKey);
  // Marge d'un jour pour couvrir le décalage horaire de Paris.
  const since = new Date(dateFromDayKey(week[0]).getTime() - 86_400_000);

  const [checkin, steps, doneThisWeek, strength, nextCap, milestones] = await Promise.all([
    db.dayCheckin.findUnique({
      where: { userId_date: { userId, date: dateFromDayKey(todayKey) } },
    }),
    db.task.findMany({
      where: { userId, plannedFor: dateFromDayKey(todayKey) },
      orderBy: { planRank: "asc" },
    }),
    db.task.findMany({
      where: { userId, status: "DONE", doneAt: { gte: since } },
      select: { doneAt: true },
    }),
    db.growthEntry.findFirst({
      where: { userId, kind: "STRENGTH" },
      orderBy: { createdAt: "desc" },
    }),
    db.growthEntry.findFirst({
      where: { userId, kind: "NEXT_CAP" },
      orderBy: { createdAt: "desc" },
    }),
    db.milestone.findMany({
      where: { userId, doneAt: null },
      orderBy: [{ order: "asc" }, { dueDate: "asc" }],
    }),
  ]);

  const doneDays = new Set(doneThisWeek.map((t) => (t.doneAt ? parisDayKey(t.doneAt) : "")));
  return {
    todayKey,
    checkin,
    steps,
    week: week.map((day) => ({ day, advanced: doneDays.has(day), isToday: day === todayKey })),
    strength,
    nextCap,
    nextMilestone: {
      CANDIDATURE: milestones.find((m) => m.territory === "CANDIDATURE") ?? null,
      PROJET: milestones.find((m) => m.territory === "PROJET") ?? null,
    },
  };
}
