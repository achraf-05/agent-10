"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Accueil", dot: null, active: "bg-surface-2" },
  { href: "/candidature", label: "Candidature", dot: "bg-cand", active: "bg-cand-deep" },
  { href: "/projet", label: "Projet", dot: "bg-proj", active: "bg-proj-deep" },
] as const;

export function Nav() {
  const pathname = usePathname();
  return (
    <ul className="flex flex-wrap gap-1 lg:flex-col">
      {links.map((l) => {
        const current = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors",
                current ? cn(l.active, "text-fg font-semibold") : "text-fg-soft hover:bg-surface",
              )}
            >
              {l.dot ? <span className={cn("size-2.5 rounded-full", l.dot)} aria-hidden /> : null}
              {l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
