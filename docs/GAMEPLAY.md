# Gameplay

Toutes les valeurs ci-dessous viennent de `src/lib/game/config.ts` et `src/lib/progression/config.ts`.

## Solo (implémenté)

- 8 questions, 4 réponses, une seule bonne, 10 s par question, compte à rebours de 3 s.
- Distribution : 2 faciles, 3 moyennes, 2 difficiles, 1 experte. Si une difficulté manque, on complète avec la plus proche ; les questions vues lors des 2 dernières parties du joueur ne sont réutilisées qu'en dernier recours.
- Positions des réponses mélangées par partie ; identifiants d'options propres à la session.
- Une réponse validée est définitive. Touches 1–4 sur desktop, Entrée pour démarrer / passer.

### Score (serveur)

```
correct && t < limite : round(500 + 500 × (1 − t / limite))
sinon                 : 0
```

| Temps | 0 s | 1 s | 2 s | 5 s | 8 s | 9 s | écoulé / faux |
|---|---|---|---|---|---|---|---|
| Points | 1000 | 950 | 900 | 750 | 600 | 550 | 0 |

Maximum : 8 000 points. Le temps est mesuré par le serveur entre l'envoi de la question et la réception de la réponse ; 750 ms de marge réseau sont tolérées.

### XP

`20 (partie terminée) + 10 × bonnes réponses + 40 si partie parfaite`.
Niveau : passer du niveau n à n+1 coûte `100 × n^1.35` XP. Même formule pour le niveau global et par thème.

## Rangs (prévu phase 4–5)

Elo, MMR de départ 1000, K = 32. Seuls les duels classés modifient le MMR.

| Rang | MMR min |
|---|---|
| Bronze | 0 |
| Argent | 1100 |
| Or | 1250 |
| Platine | 1400 |
| Diamant | 1550 |
| Maître | 1700 |
| Grand Maître | 1850 |
| Légende | 2000 |

## Duel 1v1 et Survie

Spécifiés dans `PRODUCT_SPEC.md` §10–11. Le moteur est pur (temps et hasard injectés) pour être réutilisé par le serveur temps réel.
