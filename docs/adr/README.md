# Architecture Decision Records

Chaque décision structurante est consignée ici : contexte, choix, alternatives écartées, conséquences.
Une ADR n'est jamais réécrite : si une décision change, une nouvelle ADR la remplace (`Remplacée par …`).

| N°                                          | Décision                                               | Statut   |
| ------------------------------------------- | ------------------------------------------------------ | -------- |
| [0001](0001-monolithe-nextjs-typescript.md) | Monolithe Next.js en TypeScript                        | Acceptée |
| [0002](0002-postgresql-prisma-7.md)         | PostgreSQL + Prisma ORM 7                              | Acceptée |
| [0003](0003-hebergement-vercel-neon.md)     | Hébergement serverless : Vercel + Neon                 | Acceptée |
| [0004](0004-auth-better-auth-google.md)     | Authentification Better Auth, Google, mono-utilisateur | Acceptée |
| [0005](0005-agent-claude-ai-sdk.md)         | Agent : Claude via AI SDK, boucle d'agent maison       | Acceptée |
| [0006](0006-jobs-planifies-inngest.md)      | Automatisations planifiées avec Inngest                | Proposée |
| [0007](0007-ci-cd-github-actions-vercel.md) | CI/CD : GitHub Actions + intégration Git de Vercel     | Acceptée |
| [0008](0008-modele-donnees-life-os.md)      | Modèle de données de la phase 1 (« Life OS »)          | Acceptée |

Modèle : copier une ADR existante, incrémenter le numéro.
