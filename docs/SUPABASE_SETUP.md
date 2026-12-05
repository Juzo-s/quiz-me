# Brancher Supabase

1. **Projet** : sur supabase.com, *New project*, plan **Free**.
2. **Clés** (*Project Settings → API Keys*) : crée `.env.local` à la racine à partir de `.env.example` :
   - `NEXT_PUBLIC_SUPABASE_URL` : `https://<ref>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` : clé *publishable* (publique)
   - `SUPABASE_SECRET_KEY` : clé *secret* (**ne jamais la partager ni la committer**)
3. **Tables** : *SQL Editor → New query*, colle le contenu de `supabase/migrations/20261204120000_phase2_init.sql`, *Run*. Puis une nouvelle requête avec `supabase/seed.sql`, *Run*.
   (Ou avec la CLI : `npx supabase link --project-ref <ref>` puis `npx supabase db push --include-seed`.)
4. **Authentification** (*Authentication → URL Configuration*) :
   - *Site URL* : `http://localhost:3000` (puis l'URL de production)
   - *Redirect URLs* : ajoute `http://localhost:3000/**`
5. Redémarre `npm run dev`.

## E-mails

L'envoi d'e-mails intégré de Supabase est limité (quelques e-mails par heure, et seulement vers les adresses des membres de l'équipe du projet). Pour tester seul, utilise ton propre e-mail. Pour ouvrir les inscriptions à d'autres personnes, configure un SMTP (*Authentication → Emails → SMTP*), par exemple Resend (offre gratuite).

## Vérifier

- `/signup` → e-mail de confirmation → `/onboarding` (pseudo + pays) → `/profile`.
- Joue une partie connecté : elle apparaît dans *Dernières parties* du profil, et dans la table `match_players`.

## Connexion sociale

Google, Discord et X : voir [SOCIAL_LOGIN.md](SOCIAL_LOGIN.md).
