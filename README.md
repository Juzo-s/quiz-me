# Quiz Me

**Know more. Play better.** — Plateforme de quiz compétitive et communautaire.

> Statut : **Phase 2 — Comptes & base de données** (voir [docs/ROADMAP.md](docs/ROADMAP.md)).
> Sans configuration, l'application tourne en **mode démo** (données de démonstration clairement identifiées, pas de comptes). Avec Supabase : voir [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).

## Démarrer

```bash
npm install
npm run dev        # http://localhost:3000
```

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm test` | Tests unitaires (Vitest) : score, sélection des questions, moteur de jeu, progression |
| `npm run typecheck` | Génère les types de routes Next.js puis lance `tsc` |
| `npm run lint` | ESLint |
| `npm run db:seed:generate` | Régénère `supabase/seed.sql` à partir des données de démo |

Node.js 20+ requis. Variables d'environnement : voir `.env.example` et [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).

## Ce qui fonctionne aujourd'hui

- Accueil (reprendre, populaires, favoris, nouveautés, recommandés, catégories), catalogue avec recherche instantanée, filtres et tris, page de thème, profil, paramètres (mode clair/sombre).
- **Partie solo complète** : 8 questions (2 faciles, 3 moyennes, 2 difficiles, 1 experte), 10 s par question, touches 1–4, score calculé **côté serveur** à partir de l'horodatage serveur, révélation de la réponse après verrouillage, écran de résultats et récapitulatif.
- 12 thèmes et 192 questions de démonstration rédigées pour Quiz Me.
- Comptes (Supabase) : inscription, connexion, profil avec pseudo unique et pays ; parties, scores et historique enregistrés en base.
- Sans compte : progression d'invité stockée **sur l'appareil**.

## Documentation

- [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) — cahier des charges
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — architecture et décisions
- [docs/DATABASE.md](docs/DATABASE.md) — schéma, RLS, rôles
- [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md) — brancher Supabase
- [docs/GAMEPLAY.md](docs/GAMEPLAY.md) — règles, score, progression
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — tokens et composants
- [docs/ROADMAP.md](docs/ROADMAP.md) — avancement par phase
- [docs/CHANGELOG.md](docs/CHANGELOG.md)
- [CLAUDE.md](CLAUDE.md) — règles permanentes du projet
