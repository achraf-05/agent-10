# 0002 — PostgreSQL + Prisma ORM 7

- **Statut** : Acceptée
- **Date** : 2026-12-22

## Contexte

Les données sont fortement relationnelles : candidature ↔ entreprise ↔ contacts ↔ entretiens ↔ relances,
tâches ↔ objectifs ↔ jalons. Il faut des transactions, des migrations versionnées, et à terme une recherche
sémantique dans les notes.

## Décision

**PostgreSQL** (17) avec **Prisma ORM 7.10.1**, version figée, et le driver adapter `@prisma/adapter-pg`.
Le client est généré dans `src/generated/prisma` (non versionné). En local, Postgres tourne dans Docker
(port 5544).

## Pourquoi Prisma 7 et pas 8

Au 2026-12-22, Prisma 8 n'existe qu'en release candidate (`8.0.0-rc.45`), publiée sous le tag `latest`
mais encore instable. Prisma 7 est stable et éprouvé. La montée vers 8 se fera une fois la version
finale sortie, via une ADR dédiée.

## Alternatives écartées

- **MongoDB** : les relations y sont pénibles ; pas de vrai besoin de schéma libre (JSONB suffit).
- **SQLite** : mal adapté au serverless multi-instances.
- **Drizzle** : alternative sérieuse, plus légère ; Prisma est plus répandu en entreprise et offre une
  meilleure expérience de migration.

## Conséquences

- `pgvector` reste possible plus tard pour la recherche sémantique, sans changer de base.
- Une seule instance de `PrismaClient` par processus (`src/lib/db.ts`).
