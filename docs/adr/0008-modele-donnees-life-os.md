# 0008 — Modèle de données de la phase 1 (« Life OS »)

- **Statut** : Acceptée
- **Date** : 2026-12-23

## Contexte

La maquette V2 « Life OS » est validée. Elle remplace la logique « tableau de bord » par trois idées :

- l'**accueil** propose 3 pas du jour, chacun avec une raison et une durée ;
- **Candidature** est un parcours : chaque candidature avance sur la piste d'un **objectif
  professionnel** ;
- **Projet** est un laboratoire : une idée franchit des **anneaux** (Intuition, Problème confirmé, Prêt à
  payer, Produit) à mesure qu'elle accumule des **preuves**.

Le schéma de la V1 (notes chiffrées sur 4 critères, étapes « Problème → Revenus », entretiens de
validation seuls) ne porte pas ces notions.

## Décision

Toutes les tables portent `userId` (mono-utilisateur, mais requêtes toujours filtrées).

### Tronc commun

| Table         | Rôle                                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Task`        | Une action. Ajouts V2 : `plannedFor` (jour où c'est un « pas du jour »), `planRank` (1 à 3), `rationale` (pourquoi ce pas), `estimateMin`, `source` (USER · AGENT). |
| `DayCheckin`  | Réponse au check-in du matin : AVAILABLE · LATER · OFF, heures de début et de fin.                                                                                  |
| `GrowthEntry` | Nouveau. Évolution personnelle : STRENGTH (force acquise) ou NEXT_CAP (prochain cap).                                                                               |
| `Milestone`   | Paliers et drapeaux de fin des deux sentiers de l'accueil.                                                                                                          |
| `Reminder`    | Rappels (web, Telegram en phase 3).                                                                                                                                 |
| `Note`        | Notes libres rattachables.                                                                                                                                          |
| `Settings`    | Fuseau, jours ouvrés, répartition 60/40, heure du check-in, heures calmes.                                                                                          |

### Candidature

| Table                                      | Rôle                                                                                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `CareerGoal`                               | Nouveau. Un objectif professionnel = une piste (ex. « Full Stack TS en scale-up »). `isPrimary`, `status` ACTIVE · PAUSED · REACHED. |
| `Application`                              | Ajout de `goalId`. `stage` : SPOTTED · APPLIED · FOLLOWED_UP · INTERVIEW · OFFER. `outcome` : ACTIVE · REJECTED · WITHDRAWN · HIRED. |
| `ApplicationEvent`                         | Historique daté de chaque candidature (inchangé).                                                                                    |
| `ApplicationSkill`                         | Nouveau. Compétences demandées par une offre (lien `Application` ↔ `Skill`).                                                         |
| `Company`, `Contact`, `Interview`, `Skill` | Inchangés.                                                                                                                           |

### Projet

| Table           | Rôle                                                                                                                                                                                                       |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Idea`          | `hypothesis` (l'hypothèse de départ), `ring` : INTUITION · PROBLEM_CONFIRMED · WILLING_TO_PAY · PRODUCT, `status` : SHELF · ACTIVE · DROPPED. Les 4 notes sur 5 de la V1 sont supprimées.                  |
| `Evidence`      | Nouveau, remplace `ValidationInterview`. Une preuve : `kind` (INTERVIEW · PREORDER · PAYMENT · USAGE · RESEARCH), `signal` (CONFIRMED · MIXED · AGAINST), personne anonymisée, citation, montant éventuel. |
| `Experiment`    | Test concret (landing, post, prototype), inchangé.                                                                                                                                                         |
| `ProductMetric` | Chiffres après lancement, inchangé.                                                                                                                                                                        |

### Ce qui est calculé, pas stocké

- **Une candidature « attend ton action »** : relance due (`nextFollowUpAt` passé), entretien à
  préparer, ou tâche ouverte liée. Rien n'est stocké, pour éviter les états qui se contredisent.
- **Les jours avancés de la semaine** : jours avec au moins une tâche terminée.
- **Le prochain déblocage d'une idée** : règles appliquées aux preuves. Par défaut :
  - Problème confirmé : au moins 3 preuves INTERVIEW au signal CONFIRMED ;
  - Prêt à payer : au moins 3 preuves PREORDER ou PAYMENT ;
  - Produit : un MVP utilisé (preuve USAGE).

  Quand une règle est remplie, l'application propose de passer l'anneau. L'anneau ne change qu'après
  ta confirmation (`ring` est stocké).

### Phase 2 (agent), inchangé

`MemoryFact`, `Conversation` et `Message`, `PendingAction`, `ActivityLog`. Les pas du jour choisis par
le copilote seront des `Task` avec `source = AGENT`. En phase 1, on les choisit à la main.

## Alternatives écartées

- **Garder les notes sur 5 critères** : la V2 juge une idée par ses preuves, pas par une note
  subjective. Une note donne une fausse impression de précision.
- **Stocker un statut « urgent » sur les candidatures** : il se désynchronise de l'historique.
- **Faire avancer les anneaux automatiquement** : une preuve peut être mal saisie. La confirmation
  humaine reste la règle.
- **Une table séparée « pas du jour »** : un pas est une tâche planifiée pour une date. Un champ
  suffit.

## Conséquences

- Une migration Prisma crée ces tables. La base n'a aucune donnée métier, donc rien n'est à migrer.
- Les seuils de déblocage sont dans le code, et pourront passer dans `Settings` si tu veux les régler.
- Le schéma visuel à jour est sur le canvas de la maquette, page « V2 — Life OS ».
