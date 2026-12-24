import type { EvidenceKind, EvidenceSignal, IdeaRing } from "@/generated/prisma/enums";

export const RINGS: readonly IdeaRing[] = [
  "INTUITION",
  "PROBLEM_CONFIRMED",
  "WILLING_TO_PAY",
  "PRODUCT",
];

export const RING_LABELS: Record<IdeaRing, string> = {
  INTUITION: "Intuition",
  PROBLEM_CONFIRMED: "Problème confirmé",
  WILLING_TO_PAY: "Prêt à payer",
  PRODUCT: "Produit",
};

export const EVIDENCE_KIND_LABELS: Record<EvidenceKind, string> = {
  INTERVIEW: "Entretien",
  PREORDER: "Pré-commande",
  PAYMENT: "Paiement",
  USAGE: "Usage réel",
  RESEARCH: "Recherche",
};

export const SIGNAL_LABELS: Record<EvidenceSignal, string> = {
  CONFIRMED: "Confirmé",
  MIXED: "Mitigé",
  AGAINST: "Contre",
};

/** Seuils par défaut de l'ADR 0008. */
export const PROBLEM_INTERVIEWS_NEEDED = 3;
export const PAYERS_NEEDED = 3;
export const USAGE_NEEDED = 1;

export type EvidenceLike = { kind: EvidenceKind; signal: EvidenceSignal };

export function ringIndex(ring: IdeaRing): number {
  return RINGS.indexOf(ring);
}

export type Unlock = {
  /** Anneau suivant, ou null si l'idée est déjà au dernier. */
  next: IdeaRing | null;
  /** Preuves comptées pour la règle, et seuil à atteindre. */
  have: number;
  need: number;
  /** La règle est remplie : l'application propose de passer l'anneau. */
  ready: boolean;
  /** Ce qui manque, en une phrase. */
  missing: string;
};

function count(evidence: readonly EvidenceLike[], kinds: EvidenceKind[]): number {
  return evidence.filter((e) => kinds.includes(e.kind) && e.signal === "CONFIRMED").length;
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? `1 ${one}` : `${n} ${many}`;
}

/** Règle de déblocage de l'anneau suivant (ADR 0008). */
export function nextUnlock(ring: IdeaRing, evidence: readonly EvidenceLike[]): Unlock {
  switch (ring) {
    case "INTUITION": {
      const have = count(evidence, ["INTERVIEW"]);
      const left = PROBLEM_INTERVIEWS_NEEDED - have;
      return {
        next: "PROBLEM_CONFIRMED",
        have,
        need: PROBLEM_INTERVIEWS_NEEDED,
        ready: left <= 0,
        missing:
          left <= 0
            ? "Le problème est confirmé par assez de personnes."
            : `Il manque ${plural(left, "entretien qui confirme", "entretiens qui confirment")} le problème.`,
      };
    }
    case "PROBLEM_CONFIRMED": {
      const have = count(evidence, ["PREORDER", "PAYMENT"]);
      const left = PAYERS_NEEDED - have;
      return {
        next: "WILLING_TO_PAY",
        have,
        need: PAYERS_NEEDED,
        ready: left <= 0,
        missing:
          left <= 0
            ? "Assez de personnes sont prêtes à payer."
            : `Il manque ${plural(left, "personne prête", "personnes prêtes")} à payer ou pré-commander. Ne code pas encore.`,
      };
    }
    case "WILLING_TO_PAY": {
      const have = count(evidence, ["USAGE"]);
      const left = USAGE_NEEDED - have;
      return {
        next: "PRODUCT",
        have,
        need: USAGE_NEEDED,
        ready: left <= 0,
        missing:
          left <= 0
            ? "Ton MVP est utilisé pour de vrai."
            : "Il manque un premier usage réel de ton MVP.",
      };
    }
    case "PRODUCT":
      return { next: null, have: 0, need: 0, ready: false, missing: "Dernier anneau atteint." };
  }
}
