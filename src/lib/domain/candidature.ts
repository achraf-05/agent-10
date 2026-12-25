import type { ApplicationOutcome, ApplicationStage } from "@/generated/prisma/enums";
import { daysBetween } from "./dates";

export const STAGES: readonly ApplicationStage[] = [
  "SPOTTED",
  "APPLIED",
  "FOLLOWED_UP",
  "INTERVIEW",
  "OFFER",
];

export const STAGE_LABELS: Record<ApplicationStage, string> = {
  SPOTTED: "Repérée",
  APPLIED: "Envoyée",
  FOLLOWED_UP: "Relancée",
  INTERVIEW: "Entretien",
  OFFER: "Offre",
};

export const OUTCOME_LABELS: Record<ApplicationOutcome, string> = {
  ACTIVE: "En cours",
  REJECTED: "Refusée",
  WITHDRAWN: "Abandonnée",
  HIRED: "Embauché",
};

export function stageIndex(stage: ApplicationStage): number {
  return STAGES.indexOf(stage);
}

export function nextStage(stage: ApplicationStage): ApplicationStage | null {
  return STAGES[stageIndex(stage) + 1] ?? null;
}

export function previousStage(stage: ApplicationStage): ApplicationStage | null {
  const i = stageIndex(stage);
  return i > 0 ? STAGES[i - 1] : null;
}

/** Délai sans réponse après lequel une candidature envoyée mérite une relance. */
export const SILENCE_DAYS = 7;
/** Une offre repérée et pas envoyée au bout de ce délai remonte. */
export const SPOTTED_DAYS = 3;
/** Un entretien dans ce délai est « à préparer ». */
export const INTERVIEW_PREP_DAYS = 3;

export type ActionInput = {
  stage: ApplicationStage;
  outcome: ApplicationOutcome;
  /** Jour de la relance prévue (AAAA-MM-JJ), s'il y en a une. */
  nextFollowUp: string | null;
  /** Jour du dernier événement de l'historique. */
  lastEvent: string;
  /** Jour du prochain entretien à venir, s'il y en a un. */
  nextInterview: string | null;
  openTasks: number;
};

/**
 * Raison pour laquelle une candidature attend ton action aujourd'hui, ou null.
 * Calculé à chaque affichage, jamais stocké (ADR 0008).
 */
export function actionReason(input: ActionInput, today: string): string | null {
  if (input.outcome !== "ACTIVE") return null;

  if (input.nextInterview !== null) {
    const days = daysBetween(today, input.nextInterview);
    if (days >= 0 && days <= INTERVIEW_PREP_DAYS) {
      return days === 0 ? "Entretien aujourd'hui" : `Entretien dans ${days} j, à préparer`;
    }
  }

  if (input.nextFollowUp !== null && input.nextFollowUp <= today) {
    return "Relance prévue";
  }

  const silence = daysBetween(input.lastEvent, today);
  if (
    input.nextFollowUp === null &&
    (input.stage === "APPLIED" || input.stage === "FOLLOWED_UP") &&
    silence >= SILENCE_DAYS
  ) {
    return `Sans réponse depuis ${silence} jours`;
  }

  if (input.stage === "SPOTTED" && silence >= SPOTTED_DAYS) {
    return `Repérée il y a ${silence} jours, pas encore envoyée`;
  }

  if (input.openTasks > 0) {
    return input.openTasks === 1 ? "1 tâche ouverte" : `${input.openTasks} tâches ouvertes`;
  }

  return null;
}
