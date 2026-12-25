import Link from "next/link";
import { Suspense } from "react";
import { CopilotOrb } from "@/components/life/copilot-orb";
import { Submit } from "@/components/life/form";
import { inputClass, labelClass } from "@/components/life/styles";
import {
  addDayStep,
  addGrowth,
  answerCheckin,
  resetCheckin,
  toggleTask,
  unplanTask,
} from "@/lib/actions/accueil";
import { getToday } from "@/lib/data/accueil";
import { getCandidatureSummary } from "@/lib/data/candidature";
import { getIdeas, pickFocusIdea } from "@/lib/data/projet";
import { STAGE_LABELS, STAGES, stageIndex } from "@/lib/domain/candidature";
import { formatDayLong } from "@/lib/domain/dates";
import { nextUnlock, RING_LABELS, RINGS, ringIndex } from "@/lib/domain/projet";
import { requireSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export default function AccueilPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Accueil />
    </Suspense>
  );
}

function PageSkeleton() {
  return (
    <main className="flex flex-1 flex-col gap-7 p-6 lg:p-10" aria-busy>
      <div className="bg-surface h-[420px] animate-pulse rounded-[28px]" />
      <div className="bg-surface h-48 animate-pulse rounded-3xl" />
    </main>
  );
}

async function Accueil() {
  const { user } = await requireSession();
  const [today, candidature, ideas] = await Promise.all([
    getToday(user.id),
    getCandidatureSummary(user.id),
    getIdeas(user.id),
  ]);

  // Avancée sur chaque sentier : la candidature la plus avancée, l'idée en culture.
  const best = candidature.active.reduce(
    (max, a) => Math.max(max, stageIndex(a.stage)),
    candidature.active.length ? 0 : -1,
  );
  const focus = pickFocusIdea(ideas);
  const candProgress = best < 0 ? 0 : best / (STAGES.length - 1);
  const projProgress = focus ? ringIndex(focus.ring) / (RINGS.length - 1) : 0;

  const candNext =
    today.nextMilestone.CANDIDATURE?.title ??
    (best < 0
      ? "Ajouter ta première candidature"
      : best < STAGES.length - 1
        ? `Atteindre l'étape « ${STAGE_LABELS[STAGES[best + 1]]} »`
        : "Décider de ton offre");
  const unlock = focus ? nextUnlock(focus.ring, focus.evidence) : null;
  const projNext =
    today.nextMilestone.PROJET?.title ??
    (!focus
      ? "Noter ta première idée"
      : unlock?.next
        ? `Débloquer « ${RING_LABELS[unlock.next]} » (${unlock.have}/${unlock.need})`
        : "Faire grandir ton produit");

  const firstName = user.name.split(" ")[0];

  return (
    <div className="flex flex-1 flex-col xl:flex-row">
      <main className="flex min-w-0 flex-[999_1_620px] flex-col gap-7 p-5 lg:p-10">
        <Landscape
          firstName={firstName}
          dateLabel={formatDayLong(today.todayKey)}
          candProgress={candProgress}
          projProgress={projProgress}
          candNext={candNext}
          projNext={projNext}
        />
        <DaySteps steps={today.steps} />
        <Evolution week={today.week} strength={today.strength} nextCap={today.nextCap} />
      </main>
      <CopilotPanel
        checkin={today.checkin}
        waitingCount={candidature.waiting.length}
        firstWaiting={candidature.waiting[0] ?? null}
        projMissing={unlock?.next ? unlock.missing : null}
      />
    </div>
  );
}

// ───────────────────────── Paysage ─────────────────────────

type Point = readonly [number, number];
// Le paysage est rogné sur les côtés (slice) : tout tient entre x = 150 et x = 850,
// et au-dessus des cartes de palier (y < 345).
const CAND_TRAIL: Point[] = [
  [575, 345],
  [605, 320],
  [625, 285],
  [640, 240],
  [650, 175],
];
const PROJ_TRAIL: Point[] = [
  [835, 345],
  [810, 315],
  [800, 270],
  [795, 215],
  [790, 155],
];

/** Point situé à la fraction t (0 → 1) de la longueur d'une ligne brisée. */
function pointAlong(points: Point[], t: number): Point {
  const seg = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let left = Math.min(Math.max(t, 0), 1) * seg.reduce((a, b) => a + b, 0);
  for (const [i, len] of seg.entries()) {
    if (left <= len) {
      const [ax, ay] = points[i];
      const [bx, by] = points[i + 1];
      const k = len === 0 ? 0 : left / len;
      return [ax + (bx - ax) * k, ay + (by - ay) * k];
    }
    left -= len;
  }
  return points[points.length - 1];
}

function trailUntil(points: Point[], t: number): string {
  const end = pointAlong(points, t);
  const out: Point[] = [points[0]];
  let acc = 0;
  const total = points
    .slice(1)
    .reduce((s, p, i) => s + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
  for (let i = 1; i < points.length; i++) {
    acc += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    if (acc / total < t) out.push(points[i]);
  }
  out.push(end);
  return out.map((p) => p.join(",")).join(" ");
}

const line = (points: Point[]) => points.map((p) => p.join(",")).join(" ");

function Landscape(props: {
  firstName: string;
  dateLabel: string;
  candProgress: number;
  projProgress: number;
  candNext: string;
  projNext: string;
}) {
  const cand = pointAlong(CAND_TRAIL, props.candProgress);
  const proj = pointAlong(PROJ_TRAIL, props.projProgress);
  return (
    <section className="relative min-h-[440px] overflow-hidden rounded-[28px] bg-[#161a3a]">
      <svg
        viewBox="0 0 1000 440"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 size-full"
        role="img"
        aria-label={`Sentier Candidature avancé à ${Math.round(props.candProgress * 100)} %, sentier Projet avancé à ${Math.round(props.projProgress * 100)} %.`}
      >
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#151938" />
            <stop offset="0.62" stopColor="#3a2a5e" />
            <stop offset="1" stopColor="#6a3a4a" />
          </linearGradient>
          <radialGradient id="sun">
            <stop offset="0" stopColor="#ffd58a" stopOpacity="0.95" />
            <stop offset="0.35" stopColor="#ff9a3c" stopOpacity="0.45" />
            <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1000" height="440" fill="url(#sky)" />
        <circle cx="720" cy="250" r="190" fill="url(#sun)" />
        <circle cx="720" cy="250" r="34" fill="#ffd58a" />
        <path
          d="M0 290 L120 200 L210 250 L330 140 L430 230 L520 190 L620 250 L740 160 L860 220 L1000 150 L1000 440 L0 440 Z"
          fill="#2a2350"
        />
        <path
          d="M0 350 L150 270 L260 320 L360 240 L470 310 L560 280 L680 330 L800 250 L900 300 L1000 260 L1000 440 L0 440 Z"
          fill="#1e1d45"
        />
        <path
          d="M0 400 L180 340 L320 380 L500 350 L700 385 L860 345 L1000 375 L1000 440 L0 440 Z"
          fill="#171838"
        />
        {[
          {
            trail: CAND_TRAIL,
            t: props.candProgress,
            at: cand,
            dim: "#5b7cff",
            lit: "#7fa2ff",
            ring: "#b7c6ff",
          },
          {
            trail: PROJ_TRAIL,
            t: props.projProgress,
            at: proj,
            dim: "#ffb23f",
            lit: "#ffc76b",
            ring: "#ffd58a",
          },
        ].map((s) => {
          const flag = s.trail[s.trail.length - 1];
          return (
            <g key={s.dim}>
              <polyline
                points={line(s.trail)}
                fill="none"
                stroke={s.dim}
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="2 12"
              />
              <polyline
                points={trailUntil(s.trail, s.t)}
                fill="none"
                stroke={s.lit}
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={s.at[0]}
                cy={s.at[1]}
                r="9"
                fill="#11142a"
                stroke={s.ring}
                strokeWidth="4"
              />
              <line
                x1={flag[0]}
                y1={flag[1]}
                x2={flag[0]}
                y2={flag[1] - 42}
                stroke={s.ring}
                strokeWidth="3"
              />
              <path
                d={`M${flag[0]} ${flag[1] - 42} L${flag[0] + 32} ${flag[1] - 32} L${flag[0]} ${flag[1] - 22} Z`}
                fill={s.lit}
              />
            </g>
          );
        })}
      </svg>

      <div className="relative flex max-w-xl flex-col gap-2.5 px-6 pt-8 sm:px-10">
        <span className="text-fg-soft text-[17px]">
          Bonjour {props.firstName}, nous sommes {props.dateLabel}
        </span>
        <h1 className="font-display text-[clamp(2.5rem,4.6vw,4rem)] leading-none font-extrabold tracking-[-0.03em]">
          On avance sur quoi aujourd&apos;hui&#160;?
        </h1>
      </div>

      <div className="relative mt-44 flex flex-col gap-3 px-4 pb-4 sm:absolute sm:inset-x-6 sm:bottom-6 sm:mt-0 sm:flex-row sm:flex-wrap sm:justify-between sm:px-0 sm:pb-0">
        <Link
          href="/candidature"
          className="flex max-w-80 flex-col gap-1 rounded-2xl border border-[#3a4ca8] bg-[#11142a]/80 px-4 py-3.5 backdrop-blur-sm hover:border-[#5b7cff]"
        >
          <span className="text-cand-soft text-sm">Candidature, vers le CDI</span>
          <span className="font-semibold">Prochain palier : {props.candNext}</span>
        </Link>
        <Link
          href="/projet"
          className="flex max-w-80 flex-col gap-1 rounded-2xl border border-[#8a5e1e] bg-[#11142a]/80 px-4 py-3.5 text-right backdrop-blur-sm hover:border-[#ffb23f]"
        >
          <span className="text-proj-soft text-sm">Projet, vers le lancement</span>
          <span className="font-semibold">Prochain palier : {props.projNext}</span>
        </Link>
      </div>
    </section>
  );
}

// ───────────────────────── 3 pas du jour ─────────────────────────

type Step = Awaited<ReturnType<typeof getToday>>["steps"][number];

function DaySteps({ steps }: { steps: Step[] }) {
  const total = steps.reduce((s, t) => s + (t.estimateMin ?? 0), 0);
  return (
    <section aria-labelledby="pas" className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="pas" className="font-display text-[28px] font-bold">
          Tes 3 pas du jour
        </h2>
        <span className="text-fg-muted text-[15px]">
          {steps.length === 0
            ? "Choisis-les toi-même pour l'instant. Le copilote les proposera en phase 2."
            : `${steps.filter((s) => s.status === "DONE").length} sur ${steps.length} faits${total ? `, environ ${total} min au total` : ""}`}
        </span>
      </div>

      {steps.map((s) => {
        const done = s.status === "DONE";
        return (
          <div
            key={s.id}
            className="border-line bg-surface flex flex-wrap items-center gap-4 rounded-[20px] border px-5 py-4"
          >
            <span
              className={cn(
                "size-3 shrink-0 rounded-full",
                s.territory === "CANDIDATURE" ? "bg-cand" : "bg-proj",
              )}
              aria-label={s.territory === "CANDIDATURE" ? "Candidature" : "Projet"}
            />
            <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1">
              <span className={cn("text-lg font-semibold", done && "text-fg-muted line-through")}>
                {s.title}
              </span>
              {s.rationale ? (
                <span className="text-fg-muted text-[15px]">{s.rationale}</span>
              ) : null}
            </div>
            {s.estimateMin ? (
              <span className="bg-surface-2 text-fg-soft rounded-xl px-3 py-1.5 text-sm whitespace-nowrap">
                {s.estimateMin} min
              </span>
            ) : null}
            <form action={toggleTask}>
              <input type="hidden" name="taskId" value={s.id} />
              <Submit tone={done ? "ghost" : "light"} className="min-w-32">
                {done ? "Fait, annuler" : "C'est fait"}
              </Submit>
            </form>
            {!done ? (
              <form action={unplanTask}>
                <input type="hidden" name="taskId" value={s.id} />
                <Submit tone="ghost" className="px-3" pendingLabel="…">
                  <span className="sr-only">Retirer « {s.title} » des pas du jour</span>
                  <span aria-hidden>Retirer</span>
                </Submit>
              </form>
            ) : null}
          </div>
        );
      })}

      {steps.length < 3 ? (
        <form
          action={addDayStep}
          className="border-line-strong grid gap-3 rounded-[20px] border border-dashed p-5 sm:grid-cols-[1fr_1fr]"
        >
          <label className={cn(labelClass, "sm:col-span-2")}>
            Pas n° {steps.length + 1}
            <input
              name="title"
              required
              maxLength={160}
              placeholder="Relancer Alan"
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Pourquoi ce pas
            <input
              name="rationale"
              maxLength={300}
              placeholder="8 jours sans réponse"
              className={inputClass}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelClass}>
              Territoire
              <select name="territory" className={inputClass} defaultValue="CANDIDATURE">
                <option value="CANDIDATURE">Candidature</option>
                <option value="PROJET">Projet</option>
              </select>
            </label>
            <label className={labelClass}>
              Durée
              <select name="estimateMin" className={inputClass} defaultValue="20">
                <option value="10">10 min</option>
                <option value="20">20 min</option>
                <option value="30">30 min</option>
                <option value="60">1 h</option>
              </select>
            </label>
          </div>
          <div className="sm:col-span-2">
            <Submit pendingLabel="Ajout…">Ajouter ce pas</Submit>
          </div>
        </form>
      ) : null}
    </section>
  );
}

// ───────────────────────── Évolution ─────────────────────────

type Today = Awaited<ReturnType<typeof getToday>>;

function Evolution({
  week,
  strength,
  nextCap,
}: {
  week: Today["week"];
  strength: Today["strength"];
  nextCap: Today["nextCap"];
}) {
  const advanced = week.filter((d) => d.advanced).length;
  return (
    <section
      aria-labelledby="evo"
      className="border-line flex flex-wrap gap-6 rounded-[20px] border bg-[#161a36] px-6 py-5"
    >
      <div className="flex flex-[1_1_220px] flex-col gap-2.5">
        <h2 id="evo" className="font-display text-[22px] font-bold">
          Ton évolution
        </h2>
        <div className="flex gap-1.5" aria-hidden>
          {week.map((d) => (
            <span
              key={d.day}
              className={cn(
                "h-2 w-7 rounded",
                d.advanced ? "bg-[#3fe0b0]" : "bg-[#2e345e]",
                d.isToday && "ring-fg-muted ring-1 ring-offset-2 ring-offset-[#161a36]",
              )}
            />
          ))}
        </div>
        <span className="text-fg-muted text-[15px]">
          Tu as avancé {advanced} jour{advanced > 1 ? "s" : ""} sur 5 cette semaine.
        </span>
      </div>
      <GrowthBlock
        kind="STRENGTH"
        label="Nouvelle force"
        color="text-[#3fe0b0]"
        value={strength?.content}
        placeholder="Tu expliques ton projet en 2 minutes"
      />
      <GrowthBlock
        kind="NEXT_CAP"
        label="Prochain cap personnel"
        color="text-warn"
        value={nextCap?.content}
        placeholder="Écrire tes premiers tests Playwright"
      />
    </section>
  );
}

function GrowthBlock(props: {
  kind: "STRENGTH" | "NEXT_CAP";
  label: string;
  color: string;
  value: string | undefined;
  placeholder: string;
}) {
  return (
    <div className="flex flex-[1_1_220px] flex-col gap-2">
      <span className={cn("text-sm", props.color)}>{props.label}</span>
      {props.value ? <span className="text-[17px] font-medium">{props.value}</span> : null}
      <form action={addGrowth} className="flex gap-2">
        <input type="hidden" name="kind" value={props.kind} />
        <label className="sr-only" htmlFor={`growth-${props.kind}`}>
          {props.value ? `Remplacer : ${props.label}` : props.label}
        </label>
        <input
          id={`growth-${props.kind}`}
          name="content"
          required
          maxLength={200}
          placeholder={props.value ? "Mettre à jour" : props.placeholder}
          className={cn(inputClass, "min-h-10 text-sm")}
        />
        <Submit tone="ghost" className="min-h-10 px-3 text-sm" pendingLabel="…">
          OK
        </Submit>
      </form>
    </div>
  );
}

// ───────────────────────── Copilote ─────────────────────────

function CopilotPanel(props: {
  checkin: Today["checkin"];
  waitingCount: number;
  firstWaiting: { id: string; company: string; reason: string | null } | null;
  projMissing: string | null;
}) {
  const answers = {
    AVAILABLE: "Oui, dès 10 h",
    LATER: "Plus tard",
    OFF: "Pas aujourd'hui",
  } as const;
  const replies = {
    AVAILABLE: "Parfait. Journée de 10 h à 17 h : commence par le pas le plus court.",
    LATER: "D'accord. Garde seulement les pas qui tiennent dans ton temps.",
    OFF: "Journée off notée. Repose-toi, on reprend demain.",
  } as const;
  const c = props.checkin;

  return (
    <aside
      aria-label="Copilote"
      className="border-line bg-panel flex flex-[1_1_340px] flex-col gap-4 border-t px-6 py-7 xl:max-w-[400px] xl:border-t-0 xl:border-l"
    >
      <div className="flex items-center gap-3.5">
        <CopilotOrb size={52} />
        <div className="flex flex-col gap-0.5">
          <span className="font-display text-[22px] font-bold">Copilote</span>
          <span className="text-sm text-[#7de8c3]">Il connaît tes deux objectifs</span>
        </div>
      </div>

      <Bubble>Tu es disponible aujourd&apos;hui&#160;?</Bubble>
      {c ? (
        <>
          <div className="bg-copilot self-end rounded-[18px_18px_6px_18px] px-4 py-3 text-[15px]">
            {answers[c.status]}
            {c.status === "LATER" && c.startsAt ? `, à partir de ${c.startsAt}` : ""}
          </div>
          <Bubble>{replies[c.status]}</Bubble>
          <form action={resetCheckin}>
            <Submit tone="ghost" className="min-h-10 text-sm">
              Changer ma réponse
            </Submit>
          </form>
        </>
      ) : (
        <form action={answerCheckin} className="flex flex-col gap-2">
          <Submit
            tone="copilot"
            name="status"
            value="AVAILABLE"
            className="justify-start rounded-2xl"
          >
            Oui, dès 10 h
          </Submit>
          <div className="border-line-strong flex flex-wrap items-center gap-2 rounded-2xl border p-1.5 pl-3">
            <label htmlFor="startsAt" className="text-fg text-[15px]">
              Plus tard, à
            </label>
            <input
              id="startsAt"
              name="startsAt"
              type="time"
              defaultValue="14:00"
              className={cn(inputClass, "min-h-10 w-28")}
            />
            <Submit tone="ghost" name="status" value="LATER" className="ml-auto min-h-10">
              Valider
            </Submit>
          </div>
          <Submit tone="ghost" name="status" value="OFF" className="justify-start rounded-2xl">
            Pas aujourd&apos;hui
          </Submit>
        </form>
      )}

      {props.firstWaiting ? (
        <Bubble muted>
          {props.waitingCount === 1
            ? "Une candidature attend ton action"
            : `${props.waitingCount} candidatures attendent ton action`}
          , dont <strong>{props.firstWaiting.company}</strong> : {props.firstWaiting.reason}.{" "}
          <Link
            href={`/candidature?app=${props.firstWaiting.id}`}
            className="text-copilot-soft underline"
          >
            Voir
          </Link>
        </Bubble>
      ) : null}
      {props.projMissing ? <Bubble muted>Côté projet : {props.projMissing}</Bubble> : null}

      <p className="text-fg-muted mt-auto text-[13px] leading-relaxed">
        En phase 1, le copilote applique des règles simples. La conversation, sur le web et sur
        Telegram, arrive en phase 2.
      </p>
    </aside>
  );
}

function Bubble({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return (
    <div
      className={cn(
        "max-w-[92%] self-start rounded-[18px_18px_18px_6px] px-4 py-3.5 leading-relaxed",
        muted
          ? "border-line-strong border bg-[#1c2148] text-[15px] text-[#d9dcf5]"
          : "bg-[#22285a]",
      )}
    >
      {children}
    </div>
  );
}
