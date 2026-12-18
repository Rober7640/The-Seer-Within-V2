# 02-E1 — Banque de lignes objet *(tarot de la Flamme jumelle)* — FR

Première traduction, point de départ pour la relecture de l'opératrice. Conserve la forme
éprouvée : un emoji en tête, `%FIRSTNAME%` en deuxième élément, la curiosité sans la révélation.
Aucune échéance. Le préheader prolonge l'objet, il ne le répète pas.

⚠ `%FIRSTNAME%` est le jeton de fusion AWeber — ne pas le traduire ni le modifier. Sur AWeber il
se construit en `{{ subscriber.first_name | capitalize }}` au build.

⚠ Longueur : le français est plus long que l'anglais. L'opératrice doit remesurer chaque objet
en octets, tag développé, avant envoi — la marge anglaise de ~35 octets n'est pas acquise en
français.

---

## Pour `02-E2` — la première lettre

| # | Objet | Préheader |
|---|---|---|
| **1 ★** | 🔮 %FIRSTNAME%, trois cartes sont sorties toutes seules | Je rangeais le jeu quand c'est arrivé. |
| 2 | 🔮 %FIRSTNAME%, j'ai tiré trois cartes pour vous cette nuit | Personne ne me l'a demandé. C'est bien là le point. |
| 3 | 🕯️ %FIRSTNAME%, deux belles cartes et une que je n'aime pas | Prenez les deux premières. Puis lisez la troisième deux fois. |
| 4 | ⚡ %FIRSTNAME%, la Tour n'arrive pas comme un événement | Elle arrive comme une personne. Souvent une déjà là. |
| 5 | 🌙 %FIRSTNAME%, un quart de réponse n'est pas une réponse | Trois cartes vous donnent le temps qu'il fait. Douze, le jour. |
| 6 | 🕯️ %FIRSTNAME%, je ne fais pas ça une par une | Ce que j'écris la plupart du temps est pour tout le monde. Pas ceci. |
| 7 | 🔮 %FIRSTNAME%, lisez la troisième deux fois | Les deux premières, c'est la chance. La troisième, un avertissement. |
| 8 | 🔮 %FIRSTNAME%, vos trois cartes sont sur le tissu | Et l'une d'elles tient les deux autres. |

★ = tête de série. Elle porte le geste non sollicité, le moteur de la lettre, et tait ce
qu'étaient les cartes.

**Challengers sans prénom** — le motif de la source, gardé pour prouver l'override. Au plus un par
envoi, contre la tête de série.

- `Deux belles cartes et une qui ne l'est pas`
- `La troisième carte est celle à lire deux fois`

## Pour `02-E3` — la deuxième lettre

Le mot **ENCORE** fait le travail dans le titre ; au moins un objet doit le porter aussi.

| # | Objet | Préheader |
|---|---|---|
| **1 ★** | 🌙 %FIRSTNAME%, j'ai tiré trois cartes de PLUS pour vous | Trois autres. L'une d'elles court déjà. |
| 2 | 🌙 %FIRSTNAME%, vous le lisez dans le noir | Le clair de lune est la seule lumière à ne jamais croire. |
| 3 | 🌙 %FIRSTNAME%, la moitié de ce que vous savez n'est que clair de lune | Votre esprit comble ce que vos yeux ne voient pas. |
| 4 | ⭐ %FIRSTNAME%, le ciel au-dessus des décombres est à vous | L'Étoile est peinte pour venir après le désastre. |
| 5 | 🌙 %FIRSTNAME%, vous répondez à des choses qu'il n'a pas dites | Et lui reçoit des réponses à des choses qu'il n'a pas dites. |
| 6 | 🔮 %FIRSTNAME%, trois cartes nouvelles, et l'une n'attendra pas | Elle ne vient pas. Elle court. |

## Pour `02-E6` — les relances d'abandon

| Relance | Objet | Préheader |
|---|---|---|
| +1 h | 🕯️ %FIRSTNAME%, vous vous êtes arrêtée à la porte | Vos douze sont encore face cachée sur le tissu. |
| +1 h alt | 🔮 %FIRSTNAME%, elles sont encore face cachée | Rien n'a été posé. Il suffit de votre accord. |
| +24 h | ⚡ %FIRSTNAME%, un dernier mot sur la Tour | Ensuite je n'en parle plus, promis. |
| +24 h alt | 🌙 %FIRSTNAME%, je vous le demande une fois et puis j'arrête | Il y a une chose que je n'ai pas dite et qui vient avec. |

---

## Notes de traduction

- `%FIRSTNAME%` conservé partout (jeton de fusion). Emoji en tête, un seul, comme la source.
- Casse de phrase française (majuscule au premier mot et aux noms seulement) ; jamais la casse
  titre anglaise. **ENCORE** / **PLUS** en capitales comme l'anglais met **MORE** en relief.
- Espaces fines insécables avant `? ! : ;` — le checker les pose ; je les ai écrites en espace
  simple ici, à normaliser au build.
- **FR-COMPLIANCE :** aucune échéance ajoutée, conforme à la règle. Les objets 02-E3 #1/#6
  (« court déjà », « n'attendra pas ») portent une urgence : fidèles à l'anglais, mais c'est une
  urgence de *perception* (une carte), pas une fausse rareté — à vérifier par l'opératrice qu'elle
  ne se lise pas comme une limite de temps commerciale (L121-4 7°).
- Aucun prix n'apparaît dans les objets.
