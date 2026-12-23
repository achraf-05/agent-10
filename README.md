# Agent 10

Copilote personnel pour piloter deux objectifs sur 10 mois : **décrocher un CDI Full Stack** et
**lancer un produit digital**. Une application web et un bot Telegram partagent **le même agent IA**,
la même mémoire et les mêmes données.

> Projet en cours — **phase 0 (socle technique)**. Voir le [plan par phases](#feuille-de-route).

## Stack

| Couche           | Choix                                                  |
| ---------------- | ------------------------------------------------------ |
| Langage          | TypeScript (strict)                                    |
| App              | Next.js 16 (App Router, Cache Components)              |
| UI               | Tailwind CSS 4, shadcn/ui                              |
| Données          | PostgreSQL 17, Prisma ORM 7                            |
| Auth             | Better Auth — Google, mono-utilisateur (liste blanche) |
| IA _(phase 2)_   | Claude via Vercel AI SDK, boucle d'agent maison        |
| Jobs _(phase 3)_ | Inngest                                                |
| Hébergement      | Vercel + Neon                                          |
| Qualité          | ESLint, Prettier, Vitest, GitHub Actions, Dependabot   |

Le pourquoi de chaque choix : [`docs/adr/`](docs/adr/README.md).

## Démarrer en local

Prérequis : Node.js 24 (voir `.nvmrc`), pnpm, Docker.

```bash
pnpm install
cp .env.example .env        # puis remplir les valeurs (voir commentaires)
pnpm db:up                  # Postgres local dans Docker (port 5544)
pnpm db:migrate             # applique les migrations
pnpm dev                    # http://localhost:3000
```

Sonde de santé : `GET /api/health`.

## Scripts

| Commande          | Rôle                                         |
| ----------------- | -------------------------------------------- |
| `pnpm dev`        | Serveur de développement                     |
| `pnpm check`      | Lint + types + tests (à lancer avant une PR) |
| `pnpm test`       | Tests unitaires (Vitest)                     |
| `pnpm format`     | Formatage Prettier                           |
| `pnpm db:migrate` | Créer / appliquer une migration en local     |
| `pnpm db:studio`  | Explorer la base                             |

## Sécurité

- Aucun secret dans le dépôt : seul `.env.example` est versionné.
- Accès réservé aux adresses de `ALLOWED_EMAILS`, vérifié à la création du compte et à chaque session.
- L'agent agit via des outils à niveaux d'autorisation ; les actions sensibles exigent une confirmation.

## Feuille de route

| Phase | Contenu                                                    | État     |
| ----- | ---------------------------------------------------------- | -------- |
| 0     | Socle : Next.js, base, auth, CI, ADR                       | En cours |
| 1     | Candidatures, tâches, jalons, compétences, tableau de bord | —        |
| 2     | Agent IA (web + Telegram), mémoire, permissions, journal   | —        |
| 3     | Check-in 9h45, brief du matin, bilan hebdo, relances       | —        |
| 4     | Google Calendar                                            | —        |
| 5     | Gmail en lecture seule                                     | —        |
| 6     | Améliorations selon l'usage                                | —        |
