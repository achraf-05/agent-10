import "server-only";
import { db } from "@/lib/db";

export async function getIdeas(userId: string) {
  return db.idea.findMany({
    where: { userId },
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    include: { evidence: { orderBy: { occurredAt: "desc" } } },
  });
}

export type IdeaWithEvidence = Awaited<ReturnType<typeof getIdeas>>[number];

/** L'idée en culture, sinon la plus récente qui n'est pas abandonnée. */
export function pickFocusIdea(ideas: IdeaWithEvidence[], requestedId?: string) {
  return (
    ideas.find((i) => i.id === requestedId) ??
    ideas.find((i) => i.status === "ACTIVE") ??
    ideas.find((i) => i.status !== "DROPPED") ??
    null
  );
}
