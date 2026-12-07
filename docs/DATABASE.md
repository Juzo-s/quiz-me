# Base de données

PostgreSQL (Supabase). Migrations versionnées dans `supabase/migrations/`, contenu de démo dans `supabase/seed.sql` (généré depuis `src/data/demo/*` par `npm run db:seed:generate`, ne pas l'éditer à la main).

## Modes de l'application

| Variables présentes | Mode |
|---|---|
| aucune / incomplètes | **Démo** : contenu de `src/data/demo`, parties en mémoire, comptes désactivés |
| `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` + `SUPABASE_SECRET_KEY` | **Base** : contenu, parties et comptes dans Supabase |

## Tables (phase 2)

| Domaine | Tables |
|---|---|
| Utilisateurs | `profiles` (pseudo unique insensible à la casse, pays ISO), `user_roles`, `user_statistics`, `user_theme_statistics` |
| Contenu | `categories`, `quiz_themes`, `questions`, `question_options` (une seule bonne réponse par question, index unique partiel) |
| Jeu | `matches` (état du moteur en `jsonb`, `revision` pour le verrou optimiste), `match_players`, `match_questions` (instantané), `match_answers`, `player_question_history` |
| Progression (phase 6) | `player_progress` (compteurs jour / semaine / vie / thèmes en `jsonb`, verrou optimiste), `qp_ledger` (`unique (user_id, ref)` : une récompense n'est créditée qu'une fois), `user_wallets`, `user_cosmetics` ; `profiles.equipped_frame`, `profiles.equipped_title`, `profiles.avatar_path` (photo dans le bucket Storage public `avatars`, écrit uniquement par le serveur). Fonctions serveur : `grant_reward`, `theme_mastery_counts`, `theme_perfect_counts`. Les règles des missions sont dans `src/lib/progression/missions-config.ts`. |
| Phase 3 | `matches.mode` accepte `survival` ; `user_statistics` et `user_theme_statistics` ont `survival_runs`, `survival_best`, `survival_best_score` (le meilleur score et les parties parfaites ne comptent que le solo). `rate_limits` (compteurs par fenêtre, serveur seulement) et `rate_limit_hit(key, window_start)`. `admin_save_questions(jsonb)` crée ou modifie des questions et leurs 4 options dans une seule transaction, et incrémente `version` si le texte, les réponses ou la difficulté changent. |
| Administration | `user_restrictions` (ban et sourdine : date de fin et raison ; le joueur ne lit que la sienne), `admin_actions` (journal de chaque action, serveur seulement). Fonctions serveur : `admin_adjust_qp` (donne ou retire des QP, jamais sous zéro, passe par `qp_ledger`), `admin_site_stats` (chiffres du tableau de bord). |

Identifiants du contenu : `text` lisibles (`th-jjk`, `th-jjk-q001`) pour garder les ids du seed ; les nouveaux contenus reçoivent un UUID texte par défaut.

Prévues pour les phases suivantes : `question_translations`, `question_reports`, `favorites`, `matchmaking_queue`, `player_ratings`, `seasons`, `leaderboard_*`, `friendships`, `chat_*`, `notifications`, `reports`, `game_settings`.

## Sécurité

- **Clé publique** (navigateur) : lecture seule via RLS. Elle lit les catégories et thèmes publiés, les profils et statistiques publics, et ses propres résultats. Elle ne peut **rien écrire**.
- **Bonnes réponses** : `questions`, `question_options` et `matches` n'ont aucune policy et les droits `anon`/`authenticated` sont révoqués : seule la clé secrète du serveur y accède. Le nombre de questions par thème passe par `theme_question_counts()` (security definer, agrégat uniquement).
- **Écritures** : uniquement par le serveur Next.js avec la clé secrète, après vérification de la session (`getClaims`). Les scores viennent du moteur serveur.
- `record_solo_result(match, payload)` : transaction unique, idempotente (clé `match_players (match_id, user_id)`), exécutable seulement par le serveur. Met à jour statistiques globales, par thème et historique des questions vues.
- Rôles : `player`, `moderator`, `content_manager`, `admin`, `super_admin` (`user_roles`). Tout nouveau compte reçoit `player` (trigger sur `auth.users`). `has_role()` sert aux policies ; `can()` (`src/lib/auth/roles.ts`) côté serveur.

Donner un rôle (SQL editor Supabase) :

```sql
insert into public.user_roles (user_id, role)
select id, 'super_admin' from public.profiles where lower(username) = lower('TonPseudo');
```

## Points clés de conception

- `match_questions` stocke un **instantané** (énoncé, options, bonne réponse, version, source) pour que l'historique reste exact si la question change.
- `match_answers` : une réponse par `(match_id, user_id, question_index)` ; `served_at` et `answered_at` sont des horodatages serveur.
- Les parties d'invités sont aussi stockées dans `matches` (sans propriétaire) pour survivre aux redémarrages ; `purge_expired_matches()` les supprime une fois expirées (à planifier).
- Index : `questions (theme_id, status, difficulty)`, `match_players (user_id, finished_at desc)`, `player_question_history (user_id, last_seen_at desc)`.

## Tests

La migration et le seed ont été exécutés sur PostgreSQL 16 avec un schéma `auth` simulé : unicité du pseudo, idempotence de `record_solo_result`, refus d'accès `anon` aux questions et aux parties, refus d'écriture, isolation des résultats entre joueurs.
