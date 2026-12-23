# 0001 — Monolithe Next.js en TypeScript

- **Statut** : Acceptée
- **Date** : 2026-12-22

## Contexte

Application personnelle (un seul utilisateur), un seul développeur, usage quotidien pendant 10 mois.
Il faut livrer vite, coûter peu et rester maintenable. L'application sert aussi de projet portfolio
pour un poste Full Stack.

## Décision

Une seule application **Next.js 16 (App Router)** en **TypeScript strict**, qui porte l'interface,
l'API (Route Handlers, Server Actions), le webhook Telegram et l'agent IA. UI : **Tailwind CSS 4** et
**shadcn/ui**. Validation : **Zod**, partagée entre formulaires, API et paramètres des outils de l'agent.
Gestionnaire de paquets : **pnpm**.

## Alternatives écartées

- **NestJS + front séparé** : deux applications à déployer et à maintenir, sans bénéfice pour un seul utilisateur.
- **Python (FastAPI) pour l'agent** : excellent écosystème IA, mais deux langages. L'agent appelle surtout
  une API LLM et nos propres outils métier : TypeScript suffit.
- **MUI / Chakra** : composants plus lourds, rendu générique ; shadcn/ui copie le code dans le projet.

## Conséquences

- Types partagés de bout en bout, un seul déploiement.
- Next.js 16 active **Cache Components** : les lectures de session se font à la requête, derrière `<Suspense>`.
- Si une partie devait passer à l'échelle (ex. worker lourd), elle serait extraite plus tard.
