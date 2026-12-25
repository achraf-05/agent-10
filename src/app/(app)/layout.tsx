import { Nav } from "@/components/life/nav";
import { SignOutButton } from "@/components/life/sign-out-button";

/** Coquille de l'application : navigation statique, contenu protégé dans chaque page. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col lg:flex-row">
      <nav
        aria-label="Navigation"
        className="border-line flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-3 lg:w-56 lg:shrink-0 lg:flex-col lg:flex-nowrap lg:items-stretch lg:justify-start lg:border-r lg:border-b-0 lg:px-4 lg:py-7"
      >
        <div className="flex items-center gap-2.5 lg:px-3 lg:pb-6">
          <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
            <path
              d="M4 26 L14 6 L20 18 L24 12 L28 26 Z"
              fill="none"
              stroke="#7fa2ff"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="24" cy="7" r="2.5" fill="#ffb23f" />
          </svg>
          <span className="font-display text-xl font-extrabold whitespace-nowrap">Agent 10</span>
        </div>
        <Nav />
        <div className="hidden lg:mt-auto lg:block">
          <SignOutButton />
        </div>
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
