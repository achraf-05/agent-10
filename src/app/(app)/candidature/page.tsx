import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CopilotNote } from "@/components/life/copilot-orb";
import { Submit } from "@/components/life/form";
import { inputClass, labelClass } from "@/components/life/styles";
import {
  addApplicationNote,
  addApplicationSkill,
  addInterview,
  closeApplication,
  createApplication,
  createGoal,
  moveStage,
  savePrep,
  setFollowUp,
  toggleSkillMastered,
} from "@/lib/actions/candidature";
import {
  getApplicationDetail,
  getCandidatureBoard,
  type ApplicationDetail,
  type ApplicationSummary,
} from "@/lib/data/candidature";
import {
  nextStage,
  OUTCOME_LABELS,
  previousStage,
  STAGE_LABELS,
  STAGES,
  stageIndex,
} from "@/lib/domain/candidature";
import { dayKeyFromDbDate, formatDayShort, formatInstant, parisDayKey } from "@/lib/domain/dates";
import { requireUserId } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Candidature — Agent 10" };

export default function CandidaturePage({ searchParams }: PageProps<"/candidature">) {
  return (
    <Suspense
      fallback={
        <main className="flex-1 p-10" aria-busy>
          <div className="bg-surface h-64 animate-pulse rounded-3xl" />
        </main>
      }
    >
      <Candidature searchParams={searchParams} />
    </Suspense>
  );
}

async function Candidature({ searchParams }: Pick<PageProps<"/candidature">, "searchParams">) {
  const userId = await requireUserId();
  const { app } = await searchParams;
  const board = await getCandidatureBoard(userId);
  const all = board.goals.flatMap((g) => [...g.active, ...g.closed]);
  const selectedId =
    (typeof app === "string" && all.some((a) => a.id === app) ? app : null) ??
    board.waiting[0]?.id ??
    board.goals[0]?.active[0]?.id ??
    null;
  const detail = selectedId ? await getApplicationDetail(userId, selectedId) : null;

  return (
    <div className="flex flex-1 flex-col xl:flex-row">
      <main className="flex min-w-0 flex-[999_1_620px] flex-col gap-6 p-5 lg:p-10">
        <header className="flex flex-col gap-2.5">
          <h1 className="font-display text-[clamp(2.5rem,4.4vw,3.75rem)] leading-none font-extrabold tracking-[-0.03em]">
            Le parcours vers le CDI
          </h1>
          <p className="text-fg-muted max-w-[58ch] text-[17px]">
            Chaque candidature voyage sur la piste de son objectif. Celles qui attendent ton action
            brillent.
          </p>
        </header>

        {board.goals.length > 0 ? <Analysis waiting={board.waiting} /> : null}

        {board.goals.map((g) => (
          <GoalTrack key={g.id} goal={g} selectedId={selectedId} />
        ))}

        {board.goals.length > 0 ? (
          <NewApplication goals={board.goals.map((g) => ({ id: g.id, title: g.title }))} />
        ) : null}
        <NewGoal first={board.goals.length === 0} />
      </main>

      <aside
        aria-label="Détail de la candidature"
        className="border-line bg-panel flex flex-[1_1_360px] flex-col gap-6 border-t px-6 py-7 xl:max-w-[440px] xl:border-t-0 xl:border-l"
      >
        {detail ? (
          <Detail app={detail} />
        ) : (
          <p className="text-fg-muted">
            Ajoute une candidature : son détail, son historique et sa préparation apparaîtront ici.
          </p>
        )}
      </aside>
    </div>
  );
}

// ───────────────────────── Analyse ─────────────────────────

function Analysis({ waiting }: { waiting: ApplicationSummary[] }) {
  if (waiting.length === 0) {
    return (
      <CopilotNote>
        <p className="text-lg leading-relaxed">
          Aucune candidature n&apos;attend ton action aujourd&apos;hui. C&apos;est le bon moment
          pour en repérer une nouvelle.
        </p>
      </CopilotNote>
    );
  }
  // La plus avancée d'abord : c'est elle qui a le plus de chances d'aboutir.
  const top = [...waiting].sort((a, b) => stageIndex(b.stage) - stageIndex(a.stage))[0];
  return (
    <CopilotNote>
      <p className="text-lg leading-relaxed">
        {waiting.length === 1
          ? "1 candidature attend ton action."
          : `${waiting.length} candidatures attendent ton action.`}{" "}
        La plus importante est <strong>{top.company}</strong> : elle est à l&apos;étape «{" "}
        {STAGE_LABELS[top.stage]} », la plus avancée de celles qui attendent.
      </p>
      <ul className="text-fg-soft flex flex-col gap-1 text-[15px]">
        {waiting.map((w) => (
          <li key={w.id}>
            <Link
              href={`/candidature?app=${w.id}`}
              className="hover:text-fg underline-offset-4 hover:underline"
            >
              {w.company} : {w.reason}
            </Link>
          </li>
        ))}
      </ul>
    </CopilotNote>
  );
}

// ───────────────────────── Piste ─────────────────────────

const LEFTS = ["4%", "26%", "48%", "70%", "92%"];

function GoalTrack({
  goal,
  selectedId,
}: {
  goal: {
    title: string;
    description: string | null;
    isPrimary: boolean;
    active: ApplicationSummary[];
    closed: ApplicationSummary[];
  };
  selectedId: string | null;
}) {
  // Deux jetons au plus par station sur la piste ; les suivants sont listés dessous.
  const rank = new Map<string, number>();
  const placed = goal.active.map((a) => {
    const n = rank.get(a.stage) ?? 0;
    rank.set(a.stage, n + 1);
    return { app: a, n };
  });
  const overflow = placed.filter((p) => p.n > 1).map((p) => p.app);
  return (
    <section className="border-line flex flex-col gap-4 rounded-3xl border bg-[#161a3a] px-6 pt-5 pb-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-bold">{goal.title}</h2>
        <span className="text-fg-muted text-[15px]">
          {goal.isPrimary ? "Ton objectif principal" : "Objectif secondaire"}
          {goal.closed.length
            ? `, ${goal.closed.length} close${goal.closed.length > 1 ? "s" : ""}`
            : ""}
        </span>
      </div>
      {goal.description ? (
        <p className="text-fg-soft -mt-2 text-[15px]">{goal.description}</p>
      ) : null}

      {goal.active.length === 0 ? (
        <p className="text-fg-muted text-[15px]">Aucune candidature en cours sur cette piste.</p>
      ) : (
        <>
          {/* Grand écran : la piste */}
          <div className="relative hidden h-[150px] sm:block">
            <div className="absolute inset-x-[4%] top-16 h-1 rounded bg-gradient-to-r from-[#5b7cff] to-[#2c356e]" />
            {STAGES.map((s, i) => (
              <div key={s}>
                <div
                  className="bg-night absolute top-14 -ml-2.5 size-5 rounded-full border-[3px] border-[#3a4ca8]"
                  style={{ left: LEFTS[i] }}
                />
                <div
                  className="text-fg-muted absolute top-[120px] -translate-x-1/2 text-[13px] whitespace-nowrap"
                  style={{ left: LEFTS[i] }}
                >
                  {STAGE_LABELS[s]}
                </div>
              </div>
            ))}
            {placed
              .filter((p) => p.n <= 1)
              .map(({ app: a, n }) => (
                <Token
                  key={a.id}
                  app={a}
                  selected={a.id === selectedId}
                  style={{ left: LEFTS[stageIndex(a.stage)], top: n === 0 ? 8 : 86 }}
                />
              ))}
          </div>
          {/* Petit écran : une liste */}
          <ul className="flex flex-col gap-2 sm:hidden">
            {goal.active.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/candidature?app=${a.id}`}
                  className={cn(
                    "flex min-h-11 items-center justify-between gap-3 rounded-2xl border px-4 py-2",
                    a.reason ? "border-[#7fa2ff] bg-[#26307a]" : "border-line-strong bg-[#1c2148]",
                  )}
                >
                  <span className="font-semibold">{a.company}</span>
                  <span className="text-fg-soft text-sm">{STAGE_LABELS[a.stage]}</span>
                </Link>
              </li>
            ))}
          </ul>
          {overflow.length > 0 ? (
            <p className="text-fg-muted hidden text-sm sm:block">
              Aussi sur la piste :{" "}
              {overflow.map((a, i) => (
                <span key={a.id}>
                  {i > 0 ? ", " : ""}
                  <Link href={`/candidature?app=${a.id}`} className="text-fg-soft underline">
                    {a.company} ({STAGE_LABELS[a.stage]})
                  </Link>
                </span>
              ))}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}

function Token({
  app,
  selected,
  style,
}: {
  app: ApplicationSummary;
  selected: boolean;
  style: React.CSSProperties;
}) {
  return (
    <Link
      href={`/candidature?app=${app.id}`}
      aria-current={selected ? "true" : undefined}
      title={app.reason ?? `${app.company}, ${STAGE_LABELS[app.stage]}`}
      className={cn(
        "absolute inline-flex min-h-9 -translate-x-1/2 items-center rounded-full px-3.5 text-sm font-semibold whitespace-nowrap",
        selected
          ? "bg-cand border-fg border-2"
          : app.reason
            ? "animate-[halo_1.8s_ease-out_infinite] border-2 border-[#7fa2ff] bg-[#26307a]"
            : "border-line-strong border bg-[#1c2148]",
      )}
      style={style}
    >
      {app.company}
      {app.reason ? <span className="sr-only"> : {app.reason}</span> : null}
    </Link>
  );
}

// ───────────────────────── Formulaires de création ─────────────────────────

function NewGoal({ first }: { first: boolean }) {
  return (
    <details open={first} className="border-line-strong rounded-3xl border border-dashed p-5">
      <summary className="font-display cursor-pointer text-lg font-bold">
        {first ? "Commence par ton objectif professionnel" : "Ajouter un objectif professionnel"}
      </summary>
      <form action={createGoal} className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Objectif
          <input
            name="title"
            required
            maxLength={120}
            placeholder="Full Stack TypeScript en scale-up produit"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Précision (facultatif)
          <input
            name="description"
            maxLength={300}
            placeholder="Paris ou remote, 45 k€ et plus"
            className={inputClass}
          />
        </label>
        <label className="text-fg-soft flex items-center gap-2 text-[15px]">
          <input
            type="checkbox"
            name="isPrimary"
            defaultChecked={first}
            className="accent-cand size-5"
          />
          C&apos;est mon objectif principal
        </label>
        <div className="sm:col-span-2">
          <Submit tone="cand" pendingLabel="Création…">
            Créer la piste
          </Submit>
        </div>
      </form>
    </details>
  );
}

function NewApplication({ goals }: { goals: { id: string; title: string }[] }) {
  return (
    <details className="border-line-strong rounded-3xl border border-dashed p-5">
      <summary className="font-display cursor-pointer text-lg font-bold">
        Ajouter une candidature
      </summary>
      <form action={createApplication} className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Entreprise
          <input
            name="company"
            required
            maxLength={120}
            placeholder="Doctolib"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Poste
          <input
            name="title"
            required
            maxLength={160}
            placeholder="Développeur Full Stack"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Piste
          <select name="goalId" required className={inputClass}>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Où en es-tu
          <select name="stage" defaultValue="SPOTTED" className={inputClass}>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Lien de l&apos;offre (facultatif)
          <input
            name="url"
            type="url"
            maxLength={500}
            placeholder="https://…"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Source (facultatif)
          <input
            name="source"
            maxLength={80}
            placeholder="LinkedIn, Welcome to the Jungle…"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Contact (facultatif)
          <input
            name="contactName"
            maxLength={120}
            placeholder="Camille R."
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Son rôle (facultatif)
          <input
            name="contactRole"
            maxLength={120}
            placeholder="Engineering Manager"
            className={inputClass}
          />
        </label>
        <div className="sm:col-span-2">
          <Submit tone="cand" pendingLabel="Ajout…">
            Ajouter à la piste
          </Submit>
        </div>
      </form>
    </details>
  );
}

// ───────────────────────── Détail ─────────────────────────

const EVENT_LABELS: Record<string, string> = {
  SPOTTED: "Offre repérée",
  APPLIED: "Candidature envoyée",
  FOLLOWED_UP: "Relance faite",
  REPLY: "Réponse reçue",
  INTERVIEW: "Entretien",
  OFFER: "Offre reçue",
  REJECTED: "Refus",
  WITHDRAWN: "Abandon",
  NOTE: "Note",
};

const INTERVIEW_LABELS = {
  RH: "RH",
  TECH: "Technique",
  CASE: "Étude de cas",
  FINAL: "Final",
} as const;

function Detail({ app }: { app: ApplicationDetail }) {
  const next = nextStage(app.stage);
  const prev = previousStage(app.stage);
  const closed = app.outcome !== "ACTIVE";
  const now = new Date();
  const upcoming = app.interviews.find((i) => i.scheduledAt >= now) ?? null;
  const hidden = <input type="hidden" name="applicationId" value={app.id} />;

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <span className="text-cand-soft text-sm">
          {closed ? OUTCOME_LABELS[app.outcome] : `Étape : ${STAGE_LABELS[app.stage]}`}, piste «{" "}
          {app.goal.title} »
        </span>
        <h2 className="font-display text-[34px] leading-[1.05] font-extrabold">
          {app.company.name}
        </h2>
        <span className="text-fg-soft">
          {app.title}
          {app.url ? (
            <>
              {" "}
              <a
                href={app.url}
                target="_blank"
                rel="noreferrer"
                className="text-cand-soft underline"
              >
                Voir l&apos;offre
              </a>
            </>
          ) : null}
        </span>
      </div>

      {!closed ? (
        <div className="bg-cand-deep flex flex-col gap-3 rounded-[18px] px-4 py-4">
          <span className="text-cand-soft text-sm">Avancer sur la piste</span>
          <div className="flex flex-wrap gap-2">
            {next ? (
              <form action={moveStage}>
                {hidden}
                <input type="hidden" name="direction" value="next" />
                <Submit pendingLabel="…">Passer à « {STAGE_LABELS[next]} »</Submit>
              </form>
            ) : null}
            {prev ? (
              <form action={moveStage}>
                {hidden}
                <input type="hidden" name="direction" value="previous" />
                <Submit tone="ghost" pendingLabel="…">
                  Revenir en arrière
                </Submit>
              </form>
            ) : null}
          </div>
          <form action={setFollowUp} className="flex flex-wrap items-end gap-2">
            {hidden}
            <label className={cn(labelClass, "text-cand-soft")}>
              Relance prévue le
              <input
                type="date"
                name="date"
                defaultValue={app.nextFollowUpAt ? dayKeyFromDbDate(app.nextFollowUpAt) : ""}
                min={parisDayKey(now)}
                className={cn(inputClass, "w-44")}
              />
            </label>
            <Submit tone="ghost" pendingLabel="…">
              Enregistrer
            </Submit>
          </form>
        </div>
      ) : null}

      <Block title="Contact">
        <span>
          {app.contact
            ? `${app.contact.name}${app.contact.role ? `, ${app.contact.role}` : ""}`
            : "Aucun contact identifié"}
        </span>
      </Block>

      <Block title="Entretiens">
        {app.interviews.length === 0 ? (
          <span className="text-fg-muted">Aucun pour l&apos;instant.</span>
        ) : null}
        {app.interviews.map((i) => (
          <div key={i.id} className="border-line-strong flex flex-col gap-2 rounded-2xl border p-3">
            <span className="font-semibold">
              {INTERVIEW_LABELS[i.kind]}, {formatInstant(i.scheduledAt)}
              {i === upcoming ? <span className="text-ok"> · à venir</span> : null}
            </span>
            <form action={savePrep} className="flex flex-col gap-2">
              <input type="hidden" name="interviewId" value={i.id} />
              <label className={labelClass}>
                Fiche de préparation
                <textarea
                  name="prepSheet"
                  rows={4}
                  maxLength={10_000}
                  defaultValue={i.prepSheet ?? ""}
                  placeholder="Sujets probables, questions à poser, histoires à raconter…"
                  className={cn(inputClass, "py-2")}
                />
              </label>
              <Submit tone="ghost" className="self-start" pendingLabel="Enregistrement…">
                Enregistrer la fiche
              </Submit>
            </form>
          </div>
        ))}
        {!closed ? (
          <form action={addInterview} className="flex flex-wrap items-end gap-2">
            {hidden}
            <label className={labelClass}>
              Date et heure
              <input
                type="datetime-local"
                name="scheduledAt"
                required
                className={cn(inputClass, "w-56")}
              />
            </label>
            <label className={labelClass}>
              Type
              <select name="kind" defaultValue="TECH" className={cn(inputClass, "w-36")}>
                {Object.entries(INTERVIEW_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <Submit tone="ghost" pendingLabel="…">
              Planifier
            </Submit>
          </form>
        ) : null}
      </Block>

      <Block title="Compétences demandées">
        <div className="flex flex-wrap gap-2">
          {app.skills.map(({ skill }) => {
            const mastered = skill.level >= skill.target;
            return (
              <form key={skill.id} action={toggleSkillMastered}>
                <input type="hidden" name="skillId" value={skill.id} />
                <button
                  type="submit"
                  aria-pressed={mastered}
                  title={
                    mastered
                      ? "Maîtrisée. Cliquer pour la marquer à renforcer."
                      : "À renforcer. Cliquer pour la marquer maîtrisée."
                  }
                  className={cn(
                    "min-h-9 cursor-pointer rounded-2xl border px-3 text-sm",
                    mastered
                      ? "text-night border-[#c9d3ff] bg-[#c9d3ff]"
                      : "border-[#c9d3ff] text-[#c9d3ff]",
                  )}
                >
                  {skill.name}
                </button>
              </form>
            );
          })}
        </div>
        <form action={addApplicationSkill} className="flex gap-2">
          {hidden}
          <label htmlFor="skill-name" className="sr-only">
            Nouvelle compétence
          </label>
          <input
            id="skill-name"
            name="name"
            required
            maxLength={60}
            placeholder="TypeScript"
            className={cn(inputClass, "min-h-10")}
          />
          <Submit tone="ghost" className="min-h-10" pendingLabel="…">
            Ajouter
          </Submit>
        </form>
        <span className="text-fg-muted text-[13px]">Plein : maîtrisée. Contour : à renforcer.</span>
      </Block>

      <Block title="Historique">
        {app.events.map((e) => (
          <div
            key={e.id}
            className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 text-[15px] leading-snug"
          >
            <span className="text-fg-muted">{formatDayShort(parisDayKey(e.occurredAt))}</span>
            <span>
              {EVENT_LABELS[e.type]}
              {e.summary ? ` : ${e.summary}` : ""}
            </span>
          </div>
        ))}
        <form action={addApplicationNote} className="flex flex-col gap-2">
          {hidden}
          <div className="flex gap-2">
            <label htmlFor="note-type" className="sr-only">
              Type
            </label>
            <select
              id="note-type"
              name="type"
              defaultValue="NOTE"
              className={cn(inputClass, "min-h-10 w-36")}
            >
              <option value="NOTE">Note</option>
              <option value="REPLY">Réponse reçue</option>
            </select>
            <label htmlFor="note-summary" className="sr-only">
              Contenu
            </label>
            <input
              id="note-summary"
              name="summary"
              required
              maxLength={500}
              placeholder="Appel RH positif"
              className={cn(inputClass, "min-h-10")}
            />
          </div>
          <Submit tone="ghost" className="min-h-10 self-start" pendingLabel="…">
            Ajouter à l&apos;historique
          </Submit>
        </form>
      </Block>

      <Block title={closed ? "Rouvrir" : "Clore la candidature"}>
        <form action={closeApplication} className="flex flex-wrap gap-2">
          {hidden}
          {closed ? (
            <Submit tone="ghost" name="outcome" value="ACTIVE">
              Rouvrir
            </Submit>
          ) : (
            <>
              <Submit tone="ghost" name="outcome" value="REJECTED">
                Refusée
              </Submit>
              <Submit tone="ghost" name="outcome" value="WITHDRAWN">
                J&apos;abandonne
              </Submit>
              {app.stage === "OFFER" ? (
                <Submit tone="cand" name="outcome" value="HIRED">
                  J&apos;accepte l&apos;offre
                </Submit>
              ) : null}
            </>
          )}
        </form>
      </Block>
    </>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="text-fg-muted text-[15px] font-medium">{title}</h3>
      {children}
    </section>
  );
}
