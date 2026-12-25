/** Le copilote : un orbe violet, sans mascotte. */
export function CopilotOrb({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 52 52" aria-hidden className="shrink-0">
      <defs>
        <radialGradient id="copilot-orb" cx="0.35" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#c9b8ff" />
          <stop offset="1" stopColor="#6a4cf0" />
        </radialGradient>
      </defs>
      <circle cx="26" cy="26" r="22" fill="url(#copilot-orb)" />
      <circle
        cx="26"
        cy="26"
        r="25"
        fill="none"
        stroke="#8b6cff"
        strokeOpacity="0.4"
        strokeWidth="2"
      />
    </svg>
  );
}

/** Carte « le copilote dit » : en phase 1, des règles simples, pas d'IA. */
export function CopilotNote({
  children,
  tone = "cand",
}: {
  children: React.ReactNode;
  tone?: "cand" | "proj";
}) {
  return (
    <section
      aria-label="Analyse du copilote"
      className={
        tone === "cand"
          ? "flex flex-wrap items-start gap-4 rounded-3xl border border-[#343b8a] bg-[#181d45] px-6 py-5"
          : "flex flex-wrap items-start gap-4 rounded-3xl border border-[#5a3f16] bg-[#1e1a2e] px-6 py-5"
      }
    >
      <CopilotOrb />
      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-3">{children}</div>
    </section>
  );
}
