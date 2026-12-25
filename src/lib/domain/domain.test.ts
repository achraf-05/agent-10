import { describe, expect, it } from "vitest";
import { actionReason, nextStage, previousStage, type ActionInput } from "./candidature";
import {
  addDays,
  dateFromDayKey,
  daysBetween,
  parisDayKey,
  parisLocalToDate,
  workWeek,
} from "./dates";
import { nextUnlock, type EvidenceLike } from "./projet";

describe("dates", () => {
  it("donne le jour à Paris, pas en UTC", () => {
    // 23 h 30 UTC le 23 décembre = 0 h 30 le 24 à Paris (UTC+1 en hiver)
    expect(parisDayKey(new Date("2026-12-23T23:30:00Z"))).toBe("2026-12-24");
    expect(parisDayKey(new Date("2026-12-23T10:00:00Z"))).toBe("2026-12-23");
  });

  it("compte et ajoute des jours", () => {
    expect(daysBetween("2026-12-15", "2026-12-23")).toBe(8);
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(dateFromDayKey("2026-12-23").toISOString()).toBe("2026-12-23T00:00:00.000Z");
  });

  it("convertit une heure de Paris en instant, hiver comme été", () => {
    expect(parisLocalToDate("2026-12-24T14:00").toISOString()).toBe("2026-12-24T13:00:00.000Z");
    expect(parisLocalToDate("2027-06-10T09:30").toISOString()).toBe("2027-06-10T07:30:00.000Z");
    expect(() => parisLocalToDate("demain")).toThrow();
  });

  it("refuse une clé de jour invalide", () => {
    expect(() => dateFromDayKey("23/12/2026")).toThrow();
  });

  it("donne la semaine ouvrée du lundi au vendredi", () => {
    // le 23 décembre 2026 est un mercredi
    expect(workWeek("2026-12-23")).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
    ]);
    // un dimanche appartient à la semaine qui se termine
    expect(workWeek("2026-12-27")[0]).toBe("2026-12-21");
  });
});

describe("candidature : étapes", () => {
  it("avance et recule d'une station", () => {
    expect(nextStage("APPLIED")).toBe("FOLLOWED_UP");
    expect(nextStage("OFFER")).toBeNull();
    expect(previousStage("SPOTTED")).toBeNull();
    expect(previousStage("INTERVIEW")).toBe("FOLLOWED_UP");
  });
});

describe("candidature : attend ton action", () => {
  const today = "2026-12-23";
  const base: ActionInput = {
    stage: "APPLIED",
    outcome: "ACTIVE",
    nextFollowUp: null,
    lastEvent: "2026-12-20",
    nextInterview: null,
    openTasks: 0,
  };

  it("rien à faire juste après l'envoi", () => {
    expect(actionReason(base, today)).toBeNull();
  });

  it("une candidature close n'attend plus rien", () => {
    expect(
      actionReason({ ...base, outcome: "REJECTED", lastEvent: "2026-12-01" }, today),
    ).toBeNull();
  });

  it("silence de 7 jours après l'envoi", () => {
    expect(actionReason({ ...base, lastEvent: "2026-12-15" }, today)).toBe(
      "Sans réponse depuis 8 jours",
    );
  });

  it("une relance prévue et échue prime sur le silence", () => {
    expect(actionReason({ ...base, nextFollowUp: "2026-12-23" }, today)).toBe("Relance prévue");
  });

  it("une relance prévue plus tard fait taire le silence", () => {
    expect(
      actionReason({ ...base, lastEvent: "2026-12-01", nextFollowUp: "2026-12-28" }, today),
    ).toBeNull();
  });

  it("un entretien proche passe en premier", () => {
    expect(actionReason({ ...base, stage: "INTERVIEW", nextInterview: "2026-12-24" }, today)).toBe(
      "Entretien dans 1 j, à préparer",
    );
    expect(actionReason({ ...base, nextInterview: "2026-12-23" }, today)).toBe(
      "Entretien aujourd'hui",
    );
    expect(actionReason({ ...base, nextInterview: "2026-12-30" }, today)).toBeNull();
  });

  it("une offre repérée et pas envoyée remonte après 3 jours", () => {
    expect(actionReason({ ...base, stage: "SPOTTED", lastEvent: "2026-12-19" }, today)).toBe(
      "Repérée il y a 4 jours, pas encore envoyée",
    );
  });

  it("une tâche ouverte suffit", () => {
    expect(actionReason({ ...base, openTasks: 2 }, today)).toBe("2 tâches ouvertes");
  });
});

describe("projet : déblocage des anneaux", () => {
  const ev = (kind: EvidenceLike["kind"], signal: EvidenceLike["signal"] = "CONFIRMED") => ({
    kind,
    signal,
  });

  it("3 entretiens confirmés débloquent « Problème confirmé »", () => {
    const two = [ev("INTERVIEW"), ev("INTERVIEW"), ev("INTERVIEW", "MIXED")];
    expect(nextUnlock("INTUITION", two)).toMatchObject({ have: 2, need: 3, ready: false });
    expect(nextUnlock("INTUITION", two).missing).toContain("1 entretien qui confirme");
    expect(nextUnlock("INTUITION", [...two, ev("INTERVIEW")]).ready).toBe(true);
  });

  it("les entretiens ne comptent pas comme paiements", () => {
    const u = nextUnlock("PROBLEM_CONFIRMED", [ev("INTERVIEW"), ev("INTERVIEW"), ev("INTERVIEW")]);
    expect(u).toMatchObject({ next: "WILLING_TO_PAY", have: 0, ready: false });
    expect(u.missing).toContain("Ne code pas encore");
  });

  it("pré-commandes et paiements s'additionnent", () => {
    const u = nextUnlock("PROBLEM_CONFIRMED", [ev("PREORDER"), ev("PAYMENT"), ev("PREORDER")]);
    expect(u.ready).toBe(true);
  });

  it("un usage réel débloque « Produit », puis plus rien", () => {
    expect(nextUnlock("WILLING_TO_PAY", [ev("USAGE")]).ready).toBe(true);
    expect(nextUnlock("PRODUCT", [ev("USAGE")])).toMatchObject({ next: null, ready: false });
  });
});
