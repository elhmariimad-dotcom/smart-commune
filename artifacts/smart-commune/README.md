# Smart Commune

Plateforme de gestion et d'aide à la décision pour une commune marocaine. Le produit centralise les projets, finances, achats, parc roulant, documents administratifs et demandes citoyennes dans une interface française adaptée à une démonstration académique IDIA.

## Objectif

Donner aux élus, à la direction et aux services une vue opérationnelle commune : suivre l'exécution budgétaire, prioriser les projets en risque, tracer les achats et répondre plus vite aux citoyens.

## Architecture

```text
Sources CSV / Excel / exports métier
              ↓
        ETL / validation
              ↓
     PostgreSQL + Drizzle
              ↓
       API Express / Zod
              ↓
 React + React Query + Recharts
              ↓
     Analytics / Assistant IA
```

Le contrat d'API est défini dans `lib/api-spec/openapi.yaml`, puis génère automatiquement les hooks React Query et les schémas Zod partagés. La structure PostgreSQL se trouve dans `lib/db/src/schema/municipal.ts`. Le serveur contient un jeu de données déterministe pour que la démonstration reste immédiatement utilisable, même sans clé de fournisseur IA.

## Technologies

- React, TypeScript, Vite, Tailwind CSS, Lucide
- Express 5, Zod, pino
- PostgreSQL, Drizzle ORM
- React Query, Recharts
- OpenAPI + Orval pour les clients générés

## Fonctionnalités

- Tableau de bord exécutif : indicateurs, exécution budgétaire, alertes et activité récente
- Portefeuille projets : recherche, détail, avancement, budgets et création/mise à jour
- Finances, achats, parc & équipements, documents et demandes citoyennes
- Analytique transversale par domaine, service et période
- Assistant communal avec réponses déterministes et sources affichées
- Génération de rapports de gestion
- Administration : utilisateurs, permissions, architecture et import de données
- Paramètres de la commune et accès de démonstration par profil

## Installation et lancement

```bash
pnpm install
pnpm --filter @workspace/api-spec run codegen
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run dev
pnpm --filter @workspace/smart-commune run dev
```

Les workflows Replit configurés lancent déjà les deux services avec leurs ports et chemins de proxy.

Variables requises :

- `DATABASE_URL` pour PostgreSQL
- `SESSION_SECRET` pour une future session sécurisée

## Accès de démonstration

La route `/login` propose trois contextes de présentation :

- Direction générale — vue complète et arbitrages
- Responsable de service — suivi de périmètre
- Élu communal — lecture des indicateurs clés

L'écran est volontairement sans mot de passe pour une soutenance locale. En production, brancher le flux d'authentification géré par la plateforme et appliquer les rôles ADMIN, PRESIDENT, DIRECTOR, FINANCE, TECHNICAL et ADMINISTRATIVE côté serveur.

## Données et modèle

Le modèle relationnel comprend notamment `users`, `departments`, `projects`, `suppliers`, `expenses`, `vehicles`, `documents`, `citizen_requests` et `activity_logs`, avec clés étrangères et métadonnées temporelles. Il est prêt à être complété par les tables détaillées de demandes d'achat, commandes, paiements et maintenances.

## Évolutions prévues

- Authentification gérée et permissions côté API
- Import CSV/Excel avec validation ligne par ligne, doublons et rapport d'erreurs
- Stockage objet pour les documents et signature électronique
- Connecteur LLM avec garde-fous de provenance
- Cartographie Leaflet des projets et indicateurs géographiques
- Export PDF/XLSX complet avec pièces jointes