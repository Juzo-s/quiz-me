# Quiz Me

**Know more. Play better.** — Plateforme de quiz compétitive et communautaire.

> Statut : **Phase 1 — Fondations & design system** (voir [docs/ROADMAP.md](docs/ROADMAP.md)).
> L'application tourne sans aucun service externe, sur des **données de démonstration clairement identifiées**.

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

Node.js 20+ requis. Aucune variable d'environnement n'est nécessaire en phase 1 (voir `.env.example` pour la suite).

## Ce qui fonctionne aujourd'hui

- Accueil (reprendre, populaires, favoris, nouveautés, recommandés, catégories), catalogue avec recherche instantanée, filtres et tris, page de thème, profil, paramètres (mode clair/sombre).
- **Partie solo complète** : 8 questions (2 faciles, 3 moyennes, 2 difficiles, 1 experte), 10 s par question, touches 1–4, score calculé **côté serveur** à partir de l'horodatage serveur, révélation de la réponse après verrouillage, écran de résultats et récapitulatif.
- 12 thèmes et 192 questions de démonstration rédigées pour Quiz Me.
- Progression d'invité (historique, XP, niveaux par thème, favoris) stockée **sur l'appareil** en attendant les comptes (phase 2).

## Documentation

- [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) — cahier des charges
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — architecture et décisions
- [docs/DATABASE.md](docs/DATABASE.md) — schéma prévu (phase 2)
- [docs/GAMEPLAY.md](docs/GAMEPLAY.md) — règles, score, progression
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — tokens et composants
- [docs/ROADMAP.md](docs/ROADMAP.md) — avancement par phase
- [docs/CHANGELOG.md](docs/CHANGELOG.md)
- [CLAUDE.md](CLAUDE.md) — règles permanentes du projet
