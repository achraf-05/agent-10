"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { nextStage, previousStage, stageIndex } from "@/lib/domain/candidature";
import { dateFromDayKey, parisLocalToDate } from "@/lib/domain/dates";
import { requireUserId } from "@/lib/session";
import { id, optionalText, optionalUrl, parseForm, text } from "./form";

const stage = z.enum(["SPOTTED", "APPLIED", "FOLLOWED_UP", "INTERVIEW", "OFFER"]);

function done() {
  revalidatePath("/", "layout");
}

async function ownApplication(userId: string, applicationId: string) {
  const app = await db.application.findFirst({ where: { id: applicationId, userId } });
  if (!app) throw new Error("Candidature introuvable.");
  return app;
}

export async function createGoal(formData: FormData) {
  const userId = await requireUserId();
  const input = parseForm(formData, {
    title: text(120),
    description: optionalText(300),
    isPrimary: z.literal("on").optional(),
  });
  const isPrimary = input.isPrimary === "on";
  await db.$transaction(async (tx) => {
    if (isPrimary) {
      await tx.careerGoal.updateMany({ where: { userId }, data: { isPrimary: false } });
    }
    const order = await tx.careerGoal.count({ where: { userId } });
    await tx.careerGoal.create({
      data: { userId, title: input.title, description: input.description, isPrimary, order },
    });
  });
  done();
}

export async function createApplication(formData: FormData) {
  const userId = await requireUserId();
  const input = parseForm(formData, {
    goalId: id(),
    company: text(120),
    title: text(160),
    url: optionalUrl(),
    source: optionalText(80),
    stage,
    contactName: optionalText(120),
    contactRole: optionalText(120),
  });
  const goal = await db.careerGoal.findFirst({ where: { id: input.goalId, userId } });
  if (!goal) throw new Error("Objectif introuvable.");

  const created = await db.$transaction(async (tx) => {
    const company = await tx.company.upsert({
      where: { userId_name: { userId, name: input.company } },
      create: { userId, name: input.company },
      update: {},
    });
    const contact = input.contactName
      ? await tx.contact.create({
          data: { userId, companyId: company.id, name: input.contactName, role: input.contactRole },
        })
      : null;
    return tx.application.create({
      data: {
        userId,
        goalId: goal.id,
        companyId: company.id,
        contactId: contact?.id,
        title: input.title,
        url: input.url,
        source: input.source,
        stage: input.stage,
        appliedAt: stageIndex(input.stage) >= stageIndex("APPLIED") ? new Date() : null,
        events: { create: { type: input.stage } },
      },
    });
  });
  done();
  redirect(`/candidature?app=${created.id}`);
}

export async function moveStage(formData: FormData) {
  const userId = await requireUserId();
  const { applicationId, direction } = parseForm(formData, {
    applicationId: id(),
    direction: z.enum(["next", "previous"]),
  });
  const app = await ownApplication(userId, applicationId);
  const target = direction === "next" ? nextStage(app.stage) : previousStage(app.stage);
  if (!target) return;
  await db.application.update({
    where: { id: app.id },
    data: {
      stage: target,
      appliedAt: app.appliedAt ?? (target === "APPLIED" ? new Date() : null),
      // Arriver sur « Relancée » consomme la relance prévue.
      nextFollowUpAt: target === "FOLLOWED_UP" ? null : undefined,
      events:
        direction === "next"
          ? { create: { type: target } }
          : { create: { type: "NOTE", summary: `Retour à l'étape précédente` } },
    },
  });
  done();
}

export async function closeApplication(formData: FormData) {
  const userId = await requireUserId();
  const { applicationId, outcome, summary } = parseForm(formData, {
    applicationId: id(),
    outcome: z.enum(["REJECTED", "WITHDRAWN", "HIRED", "ACTIVE"]),
    summary: optionalText(300),
  });
  const app = await ownApplication(userId, applicationId);
  await db.application.update({
    where: { id: app.id },
    data: {
      outcome,
      nextFollowUpAt: outcome === "ACTIVE" ? undefined : null,
      events: {
        create: {
          type:
            outcome === "REJECTED" ? "REJECTED" : outcome === "WITHDRAWN" ? "WITHDRAWN" : "NOTE",
          summary:
            summary ??
            (outcome === "HIRED"
              ? "Embauché !"
              : outcome === "ACTIVE"
                ? "Candidature rouverte"
                : undefined),
        },
      },
    },
  });
  done();
}

export async function setFollowUp(formData: FormData) {
  const userId = await requireUserId();
  const { applicationId, date } = parseForm(formData, {
    applicationId: id(),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  });
  const app = await ownApplication(userId, applicationId);
  await db.application.update({
    where: { id: app.id },
    data: { nextFollowUpAt: date ? dateFromDayKey(date) : null },
  });
  done();
}

export async function addApplicationNote(formData: FormData) {
  const userId = await requireUserId();
  const { applicationId, type, summary } = parseForm(formData, {
    applicationId: id(),
    type: z.enum(["REPLY", "NOTE"]),
    summary: text(500),
  });
  const app = await ownApplication(userId, applicationId);
  await db.applicationEvent.create({ data: { applicationId: app.id, type, summary } });
  done();
}

export async function addApplicationSkill(formData: FormData) {
  const userId = await requireUserId();
  const { applicationId, name } = parseForm(formData, { applicationId: id(), name: text(60) });
  const app = await ownApplication(userId, applicationId);
  const skill = await db.skill.upsert({
    where: { userId_name: { userId, name } },
    create: { userId, name },
    update: {},
  });
  await db.applicationSkill.upsert({
    where: { applicationId_skillId: { applicationId: app.id, skillId: skill.id } },
    create: { applicationId: app.id, skillId: skill.id },
    update: {},
  });
  done();
}

/** Bascule une compétence entre « maîtrisée » (niveau = objectif) et « à renforcer ». */
export async function toggleSkillMastered(formData: FormData) {
  const userId = await requireUserId();
  const { skillId } = parseForm(formData, { skillId: id() });
  const skill = await db.skill.findFirst({ where: { id: skillId, userId } });
  if (!skill) throw new Error("Compétence introuvable.");
  const mastered = skill.level >= skill.target;
  await db.skill.update({
    where: { id: skill.id },
    data: { level: mastered ? 1 : skill.target },
  });
  done();
}

export async function addInterview(formData: FormData) {
  const userId = await requireUserId();
  const { applicationId, scheduledAt, kind } = parseForm(formData, {
    applicationId: id(),
    scheduledAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
    kind: z.enum(["RH", "TECH", "CASE", "FINAL"]),
  });
  const app = await ownApplication(userId, applicationId);
  const reachesInterview = stageIndex(app.stage) < stageIndex("INTERVIEW");
  await db.application.update({
    where: { id: app.id },
    data: {
      stage: reachesInterview ? "INTERVIEW" : undefined,
      interviews: { create: { scheduledAt: parisLocalToDate(scheduledAt), kind } },
      events: { create: { type: "INTERVIEW", summary: `Entretien ${kind} planifié` } },
    },
  });
  done();
}

export async function savePrep(formData: FormData) {
  const userId = await requireUserId();
  const { interviewId, prepSheet } = parseForm(formData, {
    interviewId: id(),
    prepSheet: optionalText(10_000),
  });
  const interview = await db.interview.findFirst({
    where: { id: interviewId, application: { userId } },
  });
  if (!interview) throw new Error("Entretien introuvable.");
  await db.interview.update({
    where: { id: interview.id },
    data: { prepSheet: prepSheet ?? null },
  });
  done();
}
