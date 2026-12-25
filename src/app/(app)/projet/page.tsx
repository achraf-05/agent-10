import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CopilotNote } from "@/components/life/copilot-orb";
import { Submit } from "@/components/life/form";
import { inputClass, labelClass } from "@/components/life/styles";
import {
  addEvidence,
  advanceRing,
  createIdea,
  cultivateIdea,
  deleteEvidence,
  dropIdea,
} from "@/lib/actions/projet";
import { getIdeas, pickFocusIdea, type IdeaWithEvidence } from "@/lib/data/projet";
import { formatDayShort, parisDayKey } from "@/lib/domain/dates";
import {
  EVIDENCE_KIND_LABELS,
  nextUnlock,
  RING_LABELS,
  RINGS,
  ringIndex,
  SIGNAL_LABELS,
} from "@/lib/domain/projet";
import { requireUserId } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Projet — Agent 10" };

export default function ProjetPage({ searchParams }: PageProps<"/projet">) {
  return (
    <Suspense
      fallback={
        <main className="flex-1 p-10" aria-busy>
          <div className="bg-surface h-80 animate-pulse rounded-[28px]" />
        </main>
      }
    >
      <Projet searchParams={searchParams} />
    </Suspense>
  );
}

const SIGNAL_COLORS = { CONFIRMED: "#6fe0a8", MIXED: "#ffc76b", AGAINST: "#ff8c7a" } as const;
const STATUS_LABELS = {
  SHELF: "Sur l'étagère",
  ACTIVE: "En culture",
  DROPPED: "Abandonnée",
} as const;

async function Projet({ searchParams }: Pick<PageProps<"/projet">, "searchParams">) {
  const userId = await requireUserId();
  const { idea: requested } = await searchParams;
  const ideas = await getIdeas(userId);
  const focus = pickFocusIdea(ideas, typeof requested === "string" ? requested : undefined);

  return (
    <div className="flex flex-1 flex-col xl:flex-row">
      <main className="flex min-w-0 flex-[999_1_620px] flex-col gap-6 p-5 lg:p-10">
        <header className="flex flex-col gap-2.5">
          <h1 className="font-display text-[clamp(2.5rem,4.4vw,3.75rem)] leading-none font-extrabold tracking-[-0.03em]">
            Le laboratoire
          </h1>
          <p className="text-fg-muted max-w-[58ch] text-[17px]">
            Une idée grandit seulement quand de vraies personnes apportent des preuves. Le reste
            attend sur l&apos;étagère.
          </p>
        </header>

        {focus ? <Culture idea={focus} /> : <NewIdea first />}
      </main>

      <aside
        aria-label="Étagère à idées"
        className="border-line bg-panel flex flex-[1_1_340px] flex-col gap-4 border-t px-6 py-7 xl:max-w-[400px] xl:border-t-0 xl:border-l"
      >
        <h2 className="font-display text-2xl font-bold">L&apos;étagère</h2>
        <p className="text-fg-muted text-[15px]">
          Choisis l&apos;idée à regarder. Plus elle a de preuves, plus elle brille.
        </p>
        {ideas.map((i) => (
          <ShelfItem key={i.id} idea={i} selected={i.id === focus?.id} />
        ))}
        {focus ? <NewIdea /> : null}
      </aside>
    </div>
  );
}

function ShelfItem({ idea, selected }: { idea: IdeaWithEvidence; selected: boolean }) {
  const level = ringIndex(idea.ring);
  const dropped = idea.status === "DROPPED";
  return (
    <Link
      href={`/projet?idea=${idea.id}`}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "flex min-h-[72px] items-center gap-3.5 rounded-[18px] px-4 py-3.5",
        selected ? "bg-proj-deep border-proj border-2" : "border-line bg-surface border",
        dropped && "opacity-60",
      )}
    >
      <span
        aria-hidden
        className="size-[34px] shrink-0 rounded-full bg-[radial-gradient(circle_at_40%_40%,#ffe3a8,#ffb23f_55%,#b86a12)]"
        style={{ opacity: 0.35 + level * 0.22, boxShadow: `0 0 ${level * 8}px #ffb23f` }}
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-semibold">{idea.title}</span>
        <span className="text-fg-muted text-sm">
          {STATUS_LABELS[idea.status]}, {RING_LABELS[idea.ring]}
        </span>
      </span>
    </Link>
  );
}

// ───────────────────────── Idée en culture ─────────────────────────

const RADII = [60, 88, 116, 144];

function Orb({ idea }: { idea: IdeaWithEvidence }) {
  const level = ringIndex(idea.ring);
  const shown = idea.evidence.slice(0, 12);
  const r = RADII[level];
  return (
    <svg
      viewBox="0 -12 300 312"
      className="h-auto w-full max-w-[300px]"
      role="img"
      aria-label={`${idea.title} : anneau atteint « ${RING_LABELS[idea.ring]} », ${idea.evidence.length} preuve${idea.evidence.length > 1 ? "s" : ""}.`}
    >
      <defs>
        <radialGradient id="idea-core" cx="0.4" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#ffe3a8" />
          <stop offset="0.6" stopColor="#ffb23f" />
          <stop offset="1" stopColor="#b86a12" />
        </radialGradient>
      </defs>
      {RINGS.map((ring, k) => {
        const reached = k <= level;
        return (
          <g key={ring}>
            <circle
              cx="150"
              cy="150"
              r={RADII[k]}
              fill="none"
              stroke={reached ? "#ffb23f" : "#3a3550"}
              strokeWidth={reached ? 2.5 : 1.5}
              strokeDasharray={reached ? undefined : "3 6"}
            />
            <text
              x="150"
              y={150 - RADII[k] - 5}
              textAnchor="middle"
              fontSize="12"
              fill={reached ? "#ffd58a" : "#8f8aa8"}
              stroke="#1e1a30"
              strokeWidth="4"
              paintOrder="stroke"
            >
              {RING_LABELS[ring]}
            </text>
          </g>
        );
      })}
      <circle
        cx="150"
        cy="150"
        r={26 + level * 8}
        fill="url(#idea-core)"
        className="origin-center animate-[breathe_3s_ease-in-out_infinite_alternate]"
      />
      {shown.map((e, k) => {
        const angle = -Math.PI / 2 + ((k + 1) * (Math.PI * 2)) / (shown.length + 1);
        return (
          <circle
            key={e.id}
            cx={150 + r * Math.cos(angle)}
            cy={150 + r * Math.sin(angle)}
            r="7"
            fill={SIGNAL_COLORS[e.signal]}
            stroke="#11142a"
            strokeWidth="2"
          />
        );
      })}
    </svg>
  );
}

function Culture({ idea }: { idea: IdeaWithEvidence }) {
  const unlock = nextUnlock(idea.ring, idea.evidence);
  const confirmed = idea.evidence.filter((e) => e.signal === "CONFIRMED").length;
  const against = idea.evidence.filter((e) => e.signal === "AGAINST").length;

  return (
    <>
      <section
        aria-label="Idée en culture"
        className="flex flex-wrap gap-7 rounded-[28px] border border-[#5a3f16] bg-[radial-gradient(120%_90%_at_30%_40%,#3a2a12_0%,#1a1830_70%)] p-7"
      >
        <div className="flex flex-[0_1_300px] items-center justify-center">
          <Orb idea={idea} />
        </div>
        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-4">
          <span className="text-proj-soft text-[15px]">
            {STATUS_LABELS[idea.status]}, anneau atteint : {RING_LABELS[idea.ring]}
          </span>
          <h2 className="font-display text-[34px] leading-[1.08] font-extrabold">{idea.title}</h2>
          <div className="flex flex-col gap-1">
            <span className="text-fg-muted text-sm">L&apos;hypothèse de départ</span>
            <span className="text-[17px] leading-relaxed">{idea.hypothesis}</span>
            {idea.target ? (
              <span className="text-fg-soft text-[15px]">Pour : {idea.target}</span>
            ) : null}
          </div>
          {idea.status === "DROPPED" && idea.droppedReason ? (
            <p className="text-fg-soft text-[15px]">Abandonnée : {idea.droppedReason}</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {idea.status !== "ACTIVE" ? (
              <form action={cultivateIdea}>
                <input type="hidden" name="ideaId" value={idea.id} />
                <Submit tone="proj" pendingLabel="…">
                  Mettre en culture
                </Submit>
              </form>
            ) : null}
            {idea.status !== "DROPPED" ? (
              <details className="relative">
                <summary className="border-line-strong hover:bg-surface-2 inline-flex min-h-11 cursor-pointer list-none items-center rounded-full border px-4 text-[15px] font-semibold">
                  Abandonner cette idée
                </summary>
                <form action={dropIdea} className="mt-2 flex gap-2">
                  <input type="hidden" name="ideaId" value={idea.id} />
                  <label htmlFor="drop-reason" className="sr-only">
                    Raison
                  </label>
                  <input
                    id="drop-reason"
                    name="reason"
                    maxLength={300}
                    placeholder="Pourquoi (facultatif)"
                    className={inputClass}
                  />
                  <Submit tone="ghost">Confirmer</Submit>
                </form>
              </details>
            ) : null}
          </div>
        </div>
      </section>

      <CopilotNote tone="proj">
        <p className="text-lg leading-relaxed">
          {idea.evidence.length === 0
            ? "C'est encore une intuition : aucune preuve pour l'instant."
            : `${confirmed} preuve${confirmed > 1 ? "s" : ""} confirment l'idée${against ? `, ${against} vont contre` : ""}.`}{" "}
          {unlock.missing}
        </p>
        {unlock.next ? (
          <div className="flex flex-col gap-2">
            <span className="text-fg-soft text-[15px]">
              Prochain anneau : {RING_LABELS[unlock.next]} ({Math.min(unlock.have, unlock.need)}/
              {unlock.need})
            </span>
            <div className="bg-surface-2 h-2 max-w-sm overflow-hidden rounded" aria-hidden>
              <div
                className="bg-proj h-full rounded"
                style={{ width: `${Math.min(100, (unlock.have / unlock.need) * 100)}%` }}
              />
            </div>
          </div>
        ) : null}
        {unlock.ready && unlock.next ? (
          <form action={advanceRing}>
            <input type="hidden" name="ideaId" value={idea.id} />
            <Submit tone="proj" pendingLabel="…">
              Passer l&apos;anneau « {RING_LABELS[unlock.next]} »
            </Submit>
          </form>
        ) : null}
      </CopilotNote>

      <section aria-labelledby="preuves" className="flex flex-col gap-3.5">
        <h2 id="preuves" className="font-display text-[26px] font-bold">
          Les preuves
        </h2>
        {idea.evidence.length === 0 ? (
          <p className="text-fg-muted">
            Parle à de vraies personnes concernées, puis note ce qu&apos;elles disent ici.
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {idea.evidence.map((e) => (
              <li
                key={e.id}
                className="border-line bg-surface flex flex-wrap items-start gap-3 rounded-2xl border px-4 py-3"
              >
                <span
                  className="mt-1.5 size-2.5 shrink-0 rounded-full"
                  style={{ background: SIGNAL_COLORS[e.signal] }}
                  aria-hidden
                />
                <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1">
                  <span className="text-[15px]">
                    <strong className="font-semibold">
                      {EVIDENCE_KIND_LABELS[e.kind]}, {SIGNAL_LABELS[e.signal].toLowerCase()}
                    </strong>
                    {e.personLabel ? ` · ${e.personLabel}` : ""}
                    {e.amountCents !== null
                      ? ` · ${(e.amountCents / 100).toLocaleString("fr-FR")} €`
                      : ""}
                  </span>
                  {e.quote ? <span className="text-fg-soft text-[15px]">« {e.quote} »</span> : null}
                </div>
                <span className="text-fg-muted text-sm">
                  {formatDayShort(parisDayKey(e.occurredAt))}
                </span>
                <form action={deleteEvidence}>
                  <input type="hidden" name="evidenceId" value={e.id} />
                  <Submit tone="ghost" className="min-h-9 px-3 text-sm" pendingLabel="…">
                    <span aria-hidden>Retirer</span>
                    <span className="sr-only">Retirer cette preuve</span>
                  </Submit>
                </form>
              </li>
            ))}
          </ul>
        )}

        <form
          action={addEvidence}
          className="border-line-strong grid gap-3 rounded-[20px] border border-dashed p-5 sm:grid-cols-2"
        >
          <input type="hidden" name="ideaId" value={idea.id} />
          <label className={labelClass}>
            Type de preuve
            <select name="kind" defaultValue="INTERVIEW" className={inputClass}>
              {Object.entries(EVIDENCE_KIND_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Signal
            <select name="signal" defaultValue="CONFIRMED" className={inputClass}>
              <option value="CONFIRMED">Confirme l&apos;idée</option>
              <option value="MIXED">Mitigé</option>
              <option value="AGAINST">Va contre</option>
            </select>
          </label>
          <label className={labelClass}>
            Personne (anonymisée, facultatif)
            <input
              name="personLabel"
              maxLength={80}
              placeholder="Freelance React, Lyon"
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Montant en € (pré-commande ou paiement)
            <input
              name="amountEuros"
              type="number"
              min={0}
              step="0.01"
              placeholder="9"
              className={inputClass}
            />
          </label>
          <label className={cn(labelClass, "sm:col-span-2")}>
            Ce qu&apos;elle a dit (facultatif)
            <textarea
              name="quote"
              rows={2}
              maxLength={600}
              placeholder="Je passe une demi-journée par mois à relancer mes clients."
              className={cn(inputClass, "py-2")}
            />
          </label>
          <div className="sm:col-span-2">
            <Submit tone="proj" pendingLabel="Ajout…">
              Ajouter la preuve
            </Submit>
          </div>
        </form>
      </section>
    </>
  );
}

function NewIdea({ first = false }: { first?: boolean }) {
  return (
    <details
      open={first}
      className="border-line-strong mt-2 rounded-[20px] border border-dashed p-5"
    >
      <summary className="font-display cursor-pointer text-lg font-bold">
        {first ? "Note ta première idée" : "Noter une idée"}
      </summary>
      <form action={createIdea} className="mt-4 flex flex-col gap-3">
        <label className={labelClass}>
          Idée
          <input
            name="title"
            required
            maxLength={120}
            placeholder="Relances de factures pour freelances"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Hypothèse : quel problème, pour qui ?
          <textarea
            name="hypothesis"
            required
            rows={3}
            maxLength={600}
            placeholder="Les freelances tech perdent du temps à relancer leurs factures en retard."
            className={cn(inputClass, "py-2")}
          />
        </label>
        <label className={labelClass}>
          Cible (facultatif)
          <input
            name="target"
            maxLength={200}
            placeholder="Freelances tech qui facturent à la journée"
            className={inputClass}
          />
        </label>
        <Submit tone="proj" className="self-start" pendingLabel="Ajout…">
          Poser sur l&apos;étagère
        </Submit>
      </form>
    </details>
  );
}
