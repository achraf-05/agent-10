"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { nextUnlock } from "@/lib/domain/projet";
import { requireUserId } from "@/lib/session";
import { id, optionalText, parseForm, text } from "./form";

function done() {
  revalidatePath("/", "layout");
}

async function ownIdea(userId: string, ideaId: string) {
  const idea = await db.idea.findFirst({ where: { id: ideaId, userId } });
  if (!idea) throw new Error("Idée introuvable.");
  return idea;
}

export async function createIdea(formData: FormData) {
  const userId = await requireUserId();
  const input = parseForm(formData, {
    title: text(120),
    hypothesis: text(600),
    target: optionalText(200),
  });
  const hasActive = await db.idea.count({ where: { userId, status: "ACTIVE" } });
  await db.idea.create({
    data: { userId, ...input, status: hasActive ? "SHELF" : "ACTIVE" },
  });
  done();
}

/** Met une idée en culture. Une seule idée est en culture à la fois. */
export async function cultivateIdea(formData: FormData) {
  const userId = await requireUserId();
  const { ideaId } = parseForm(formData, { ideaId: id() });
  const idea = await ownIdea(userId, ideaId);
  await db.$transaction([
    db.idea.updateMany({ where: { userId, status: "ACTIVE" }, data: { status: "SHELF" } }),
    db.idea.update({ where: { id: idea.id }, data: { status: "ACTIVE", droppedReason: null } }),
  ]);
  done();
}

export async function dropIdea(formData: FormData) {
  const userId = await requireUserId();
  const { ideaId, reason } = parseForm(formData, { ideaId: id(), reason: optionalText(300) });
  const idea = await ownIdea(userId, ideaId);
  await db.idea.update({
    where: { id: idea.id },
    data: { status: "DROPPED", droppedReason: reason ?? null },
  });
  done();
}

export async function addEvidence(formData: FormData) {
  const userId = await requireUserId();
  const input = parseForm(formData, {
    ideaId: id(),
    kind: z.enum(["INTERVIEW", "PREORDER", "PAYMENT", "USAGE", "RESEARCH"]),
    signal: z.enum(["CONFIRMED", "MIXED", "AGAINST"]),
    personLabel: optionalText(80),
    quote: optionalText(600),
    amountEuros: z.coerce.number().min(0).max(100_000).optional(),
  });
  const idea = await ownIdea(userId, input.ideaId);
  await db.evidence.create({
    data: {
      ideaId: idea.id,
      kind: input.kind,
      signal: input.signal,
      personLabel: input.personLabel,
      quote: input.quote,
      amountCents: input.amountEuros === undefined ? null : Math.round(input.amountEuros * 100),
    },
  });
  done();
}

export async function deleteEvidence(formData: FormData) {
  const userId = await requireUserId();
  const { evidenceId } = parseForm(formData, { evidenceId: id() });
  await db.evidence.deleteMany({ where: { id: evidenceId, idea: { userId } } });
  done();
}

/** Passe l'anneau suivant : la règle est revérifiée côté serveur (ADR 0008). */
export async function advanceRing(formData: FormData) {
  const userId = await requireUserId();
  const { ideaId } = parseForm(formData, { ideaId: id() });
  const idea = await db.idea.findFirst({
    where: { id: ideaId, userId },
    include: { evidence: { select: { kind: true, signal: true } } },
  });
  if (!idea) throw new Error("Idée introuvable.");
  const unlock = nextUnlock(idea.ring, idea.evidence);
  if (!unlock.ready || !unlock.next) throw new Error("Cet anneau n'est pas encore débloqué.");
  await db.idea.update({ where: { id: idea.id }, data: { ring: unlock.next } });
  done();
}
