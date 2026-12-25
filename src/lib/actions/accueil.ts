"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { dateFromDayKey, parisDayKey } from "@/lib/domain/dates";
import { requireUserId } from "@/lib/session";
import { id, optionalText, parseForm, text } from "./form";

/** Nombre de pas proposés par jour. */
const DAY_STEPS = 3;

function today() {
  return dateFromDayKey(parisDayKey(new Date()));
}

export async function answerCheckin(formData: FormData) {
  const userId = await requireUserId();
  const { status, startsAt } = parseForm(formData, {
    status: z.enum(["AVAILABLE", "LATER", "OFF"]),
    startsAt: z
      .string()
      .regex(/^\d{2}:\d{2}$/)
      .optional(),
  });
  const date = today();
  const data = { status, startsAt: status === "LATER" ? (startsAt ?? null) : null };
  await db.dayCheckin.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, ...data },
    update: data,
  });
  revalidatePath("/", "layout");
}

export async function resetCheckin() {
  const userId = await requireUserId();
  await db.dayCheckin.deleteMany({ where: { userId, date: today() } });
  revalidatePath("/", "layout");
}

export async function addDayStep(formData: FormData) {
  const userId = await requireUserId();
  const input = parseForm(formData, {
    title: text(160),
    territory: z.enum(["CANDIDATURE", "PROJET"]),
    rationale: optionalText(300),
    estimateMin: z.coerce.number().int().min(5).max(240).optional(),
  });
  const plannedFor = today();
  const planned = await db.task.count({ where: { userId, plannedFor } });
  if (planned >= DAY_STEPS) throw new Error("Tu as déjà 3 pas aujourd'hui.");
  await db.task.create({
    data: { userId, plannedFor, planRank: planned + 1, source: "USER", ...input },
  });
  revalidatePath("/", "layout");
}

export async function toggleTask(formData: FormData) {
  const userId = await requireUserId();
  const { taskId } = parseForm(formData, { taskId: id() });
  const task = await db.task.findFirst({ where: { id: taskId, userId } });
  if (!task) throw new Error("Tâche introuvable.");
  const done = task.status === "DONE";
  await db.task.update({
    where: { id: task.id },
    data: { status: done ? "TODO" : "DONE", doneAt: done ? null : new Date() },
  });
  revalidatePath("/", "layout");
}

/** Retire un pas du jour sans supprimer la tâche, puis renumérote les pas restants. */
export async function unplanTask(formData: FormData) {
  const userId = await requireUserId();
  const { taskId } = parseForm(formData, { taskId: id() });
  const plannedFor = today();
  await db.$transaction(async (tx) => {
    await tx.task.updateMany({
      where: { id: taskId, userId },
      data: { plannedFor: null, planRank: null },
    });
    const rest = await tx.task.findMany({
      where: { userId, plannedFor },
      orderBy: { planRank: "asc" },
      select: { id: true },
    });
    for (const [i, t] of rest.entries()) {
      await tx.task.update({ where: { id: t.id }, data: { planRank: i + 1 } });
    }
  });
  revalidatePath("/", "layout");
}

export async function addGrowth(formData: FormData) {
  const userId = await requireUserId();
  const { kind, content } = parseForm(formData, {
    kind: z.enum(["STRENGTH", "NEXT_CAP"]),
    content: text(200),
  });
  await db.growthEntry.create({
    data: { userId, kind, content, reachedAt: kind === "STRENGTH" ? new Date() : null },
  });
  revalidatePath("/", "layout");
}
