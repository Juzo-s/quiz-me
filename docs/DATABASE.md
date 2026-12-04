# Base de données (prévue en phase 2)

PostgreSQL (Supabase), migrations versionnées dans `supabase/migrations/`. En phase 1, le dépôt `src/lib/data` lit un seed en mémoire dont les types (`src/lib/types.ts`) reflètent déjà ce schéma.

## Entités

| Domaine | Tables |
|---|---|
| Utilisateurs | `profiles`, `user_settings`, `user_roles`, `user_statistics`, `user_theme_statistics` |
| Contenu | `categories`, `quiz_themes`, `questions`, `question_options`, `question_translations`, `question_reports`, `favorites` |
| Jeu | `matches`, `match_players`, `match_questions`, `match_answers`, `matchmaking_queue`, `player_question_history` |
| Progression | `player_ratings`, `seasons`, `leaderboard_entries`, `leaderboard_snapshots`, `achievements`, `user_achievements`, `titles`, `user_titles` |
| Économie | `wallets`, `wallet_transactions`, `cosmetics`, `user_cosmetics`, `equipped_cosmetics` |
| Missions | `missions`, `mission_instances`, `user_mission_progress`, `mission_rewards` |
| Social | `friendships`, `blocked_users`, `chat_channels`, `chat_messages`, `duel_invitations`, `notifications`, `reports` |
| Admin | `moderation_actions`, `admin_audit_logs`, `game_settings` |

## Points clés de conception

- `questions` porte `difficulty`, `status` (draft/published/archived), `version`, `source`, `locale`. `match_questions` stocke un **instantané** (énoncé, options, bonne réponse, version) pour que l'historique reste exact si la question change.
- `match_answers` : clé unique `(match_id, player_id, question_index)` → une seule réponse ; `served_at` et `answered_at` horodatés par le serveur.
- `wallet_transactions` : registre append-only avec `idempotency_key` unique ; le solde est dérivé ou mis à jour dans la même transaction.
- `leaderboard_entries` maintenues incrémentalement (par type × thème × période × zone) ; `leaderboard_snapshots` archivent les périodes terminées et alimentent les titres permanents.
- `player_ratings (user_id, theme_id)` : MMR par thème, indépendant de l'XP.
- RLS : lecture publique du contenu publié ; écriture réservée au service (API serveur) pour tout ce qui touche au score, à l'XP, au MMR, aux QP et aux récompenses ; rôles `player`, `moderator`, `content_manager`, `admin`, `super_admin` vérifiés côté serveur.
- Index : `questions (theme_id, status, difficulty)`, `matches (player, created_at desc)`, `leaderboard_entries (board_key, score desc)`.
