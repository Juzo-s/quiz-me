# Connexion avec Google, Discord et X

Les boutons « Continuer avec … » passent par Supabase Auth. Pour chaque service,
il faut créer une « application OAuth » chez le service, coller son identifiant
et son secret dans Supabase, puis activer le bouton sur le site.

**URL de rappel à donner à chaque service (la même pour les trois) :**

```
https://tamjaagkuewyzkjxbqlt.supabase.co/auth/v1/callback
```

Ne colle jamais un secret (Client Secret) dans une discussion ou dans le code :
seulement dans le tableau de bord Supabase.

## 0. Vérifier les URL autorisées dans Supabase (une fois)

Supabase › Authentication › URL Configuration › Redirect URLs doit contenir :

- `https://www.quiz-me.xyz/**`
- `http://localhost:3000/**`

Le `**` est nécessaire : le site renvoie vers `/auth/callback?next=…`.

## 1. Google (gratuit)

1. Va sur https://console.cloud.google.com et crée un projet « Quiz Me » (menu en haut à gauche).
2. Menu › **Google Auth Platform** › **Branding** (ou « Écran de consentement OAuth ») :
   - Nom de l'application : `Quiz Me`, e-mail d'assistance : ton adresse.
   - Domaines autorisés : `quiz-me.xyz` et `supabase.co`.
   - Lien page d'accueil : `https://www.quiz-me.xyz`.
3. **Audience** : type **Externe**, puis **Publier l'application** (sinon seuls les « utilisateurs test » peuvent se connecter). Les droits demandés (e-mail, profil) ne demandent pas de validation par Google.
4. **Data access** (Accès aux données) : ajoute `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`.
5. **Clients** › **Créer un client** › type **Application Web** :
   - Origines JavaScript autorisées : `https://www.quiz-me.xyz`
   - URI de redirection autorisés : l'URL de rappel ci-dessus.
6. Copie l'**ID client** et le **Code secret du client**.
7. Supabase › Authentication › **Sign In / Providers** › **Google** : active, colle l'ID et le secret, **Save**.

## 2. Discord (gratuit)

1. Va sur https://discord.com/developers/applications › **New Application** › nom `Quiz Me`.
2. Onglet **OAuth2** › **Redirects** › **Add Redirect** : colle l'URL de rappel, **Save Changes**.
3. Toujours dans **OAuth2** : copie le **Client ID**, puis **Reset Secret** et copie le **Client Secret**.
4. Supabase › Authentication › Sign In / Providers › **Discord** : active, colle l'ID et le secret, **Save**.

## 3. X / Twitter (peut être payant)

X facture son API à l'usage. D'après sa page de tarifs, il faut acheter des
crédits (carte bancaire) avant que les appels fonctionnent, et chaque connexion
lit le profil du joueur (environ 0,01 $ par lecture). **Ne mets pas de carte
sans l'avoir décidé** : Google et Discord suffisent pour commencer.

Si tu décides de l'activer :

1. https://developer.x.com › crée un projet et une app.
2. App › **User authentication settings** › **Set up** :
   - App permissions : **Read**, et coche **Request email from users**.
   - Type of App : **Web App**.
   - Callback URI : l'URL de rappel ci-dessus. Website URL : `https://www.quiz-me.xyz`.
   - Conditions d'utilisation et politique de confidentialité : des URL du site sont demandées.
3. **Keys and tokens** › OAuth 2.0 : copie le **Client ID**, **Regenerate** le **Client Secret** et copie-le.
4. Supabase › Sign In / Providers › **X / Twitter (OAuth 2.0)** (pas l'ancien « Twitter ») : active, colle l'ID et le secret, **Save**.

## 4. Afficher les boutons sur le site

Les boutons n'apparaissent que pour les services listés dans la variable
`AUTH_PROVIDERS` (ainsi aucun bouton ne s'affiche s'il ne marche pas encore).

- Vercel › projet quiz-me › Settings › **Environment Variables** :
  `AUTH_PROVIDERS` = `google,discord` (ajoute `,x` si X est activé).
- Puis **Deployments** › dernier déploiement › **Redeploy** (la variable est lue au build).
- En local : la même ligne dans `.env.local`.

## Comment les comptes sont reliés

- Première connexion avec un service : un compte est créé, puis le joueur choisit
  son pseudo et son pays (le pseudo est pré-rempli à partir du nom du service).
- Même e-mail vérifié qu'un compte existant (ex. compte e-mail + Google avec la
  même adresse) : Supabase rattache la connexion au compte existant, le joueur
  retrouve sa progression.
- X ne donne pas toujours l'e-mail : dans ce cas, c'est un compte séparé.
