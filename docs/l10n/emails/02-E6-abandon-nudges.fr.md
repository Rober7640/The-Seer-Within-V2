# 02-E6 — Relances d'abandon *(+1 h et +24 h)* — FR

Première traduction, point de départ pour la relecture de l'opératrice. Les deux sont courtes à
dessein. Liens `{{BOOKING_URL}}?c=31` (+1 h) · `?c=32`, `?c=33` (+24 h) et `%FIRSTNAME%` conservés
tels quels. Aucun prix.

⚠ Aucune échéance, dans aucune des deux. Le seul déclencheur est une chose qu'*Evelyn* fait
(« ensuite je n'en parle plus »), un comportement, pas une date — et l'automatisation doit
vraiment le faire.

---

## +1 heure

Objet : 🕯️ %FIRSTNAME%, vous vous êtes arrêtée à la porte
Préheader : Vos douze sont encore face cachée sur le tissu.

%FIRSTNAME% —

Vous êtes venue sur la page et puis vous n'avez pas dit oui.

Je ne vais pas vous refaire un plaidoyer, ma chère. Vous avez lu la lettre ; vous savez ce
qu'ont dit les trois cartes. Je veux seulement m'assurer que c'était une décision et non une
distraction, parce que de là où je suis les deux se ressemblent à s'y méprendre et une seule des
deux mérite le respect.

Si c'était une décision, fermez ceci et je n'en dirai pas plus.

Si c'était la bouilloire, ou un enfant, ou la journée qui vous a simplement emportée — [vos douze
sont ici]({{BOOKING_URL}}?c=31), encore face cachée, et ça prend environ une minute.

— Evelyn

---

## +24 heures

Objet : ⚡ %FIRSTNAME%, un dernier mot sur la Tour
Préheader : Ensuite je n'en parle plus, promis.

> **Changez le bloc d'ouverture selon la lettre sur laquelle elle a cliqué.** Même e-mail pour le
> reste — les deux variantes existent pour que le rappel tombe sur la carte qu'elle a vraiment lue.

### Variante A — elle a cliqué depuis `02-E2` *(la Tour)*

%FIRSTNAME% —

Un dernier mot sur votre troisième carte et puis je n'en parle plus.

La Tour n'est pas une punition, ma chère, et je serais navrée que vous l'ayez lue ainsi. Deux belles
cartes et un avertissement, ce n'est pas un mauvais tirage. C'est un tirage *averti* — la meilleure
des deux mains qu'on peut recevoir, et la plupart des femmes ne l'ont jamais.

L'avertissement est le cadeau. Il ne vaut quelque chose que tant qu'il reste le temps de se tourner
et de faire face dans le bon sens.

### Variante B — elle a cliqué depuis `02-E3` *(la Lune)*

%FIRSTNAME% —

Un dernier mot sur votre troisième carte et puis je n'en parle plus.

Je vous ai dit que la Lune se montre pour une femme avec trop peu de lumière et trop en jeu, et
qu'une partie de ce que vous avez compris dans le noir est exactement juste.

Je le pensais. Vous ne vous faites pas des idées, ma chère. Vous devinez avec de vrais enjeux sur
la table, ce qui est un tout autre problème, et ça ne s'arrange pas en attendant qu'il soit plus
clair.

### Les deux variantes continuent ici

Il y a aussi une chose que je n'ai pas dite dans la lettre, parce que je n'aime pas mener par un
cadeau. Ça donne l'impression que la lecture a besoin de ce coup de main.

Avec vos douze, j'envoie une seconde chose. Je l'appelle le registre d'attention, et il court
pendant vingt-huit nuits après que l'étude vous parvient — quatre tours de sept.

Une ligne par nuit avant de dormir. Pas ce que vous avez ressenti. Ce que vous avez *remarqué*.

La quinzième nuit, vous relisez les quatorze premières d'une seule traite, et ce qui s'est répété
trois fois n'est pas une coïncidence. C'est la maison que le tirage désignait depuis le début, et
vous l'aurez trouvée de votre propre écriture.

L'étude vous dit ce qui vient, ma chère. Le registre, c'est la façon de le saisir à son arrivée.

[Les deux sont ici]({{BOOKING_URL}}?c=32).

Et si la réponse est non, c'est non — je préférerais de loin que vous gardiez votre argent plutôt
que de le dépenser pour une nuit dont vous n'étiez pas sûre. Je ne vous réécrirai pas à ce sujet.

— Evelyn

P.-S. Si ça peut aider : rien dans les douze n'est posé avant que vous ne le disiez, et le tout
prend une minute à autoriser. [Ici]({{BOOKING_URL}}?c=33).

---

## Notes de traduction

- **Liens** `{{BOOKING_URL}}?c=31/32/33` conservés, un par CTA. `%FIRSTNAME%` conservé.
- La +1 h ne revend pas : elle nomme les deux raisons d'un abandon (décision ou interruption) et
  rend sa dignité à la décision — le seul ressort, gardé.
- Le cadeau (le registre d'attention) reste réservé à la +24 h. Sa forme est contraignante
  (28 nuits, quatre tours de sept, une ligne par nuit, relecture la quinzième nuit) — gardée à
  l'identique de l'anglais.
- « étude » pour le livrable écrit (glossaire FR), aligné sur les e-mails T3/T4 déjà traduits.
- « ma chère » : une seule fois par message, aux beats chauds (ouverture / réconfort / adieu).
- Cartes : la Tour, la Lune (glossaire Rider-Waite), article minuscule.
- Espaces fines insécables avant `? ! : ;` en espace simple ici, à normaliser au build.

### FR-COMPLIANCE — lignes à examiner (traduites fidèlement)

- **FR-COMPLIANCE (consent / promesse) :** « Je ne vous réécrirai pas à ce sujet. » — promesse de
  suppression ferme. Fidèle à l'anglais (« I won't write to you about this again »). La note de
  build anglaise exige que l'automatisation honore vraiment la suppression ; à câbler, sinon
  c'est une fausse déclaration (et côté FR, bonne pratique CNIL de respecter le retrait).
- **FR-COMPLIANCE (danger) :** variante A, « L'avertissement est le cadeau… tant qu'il reste le
  temps de se tourner » — reprend la menace de la Tour (conséquence si inaction). Fidèle à
  l'anglais ; signalé comme l'unité Tour de v1 (L121-4 12° / L121-6, L121-7).
- **FR-COMPLIANCE (danger léger) :** variante B, « ça ne s'arrange pas en attendant » — pression
  douce à ne pas attendre, sur sa perception à elle. Moins exposé ; signalé par prudence.
- Aucune échéance ajoutée (conforme). Le « déclencheur » est un comportement d'Evelyn, pas une date.

### Mots dont je ne suis pas sûre (co-relecture)

- « registre d'attention » pour « the attention ledger » (nom du cadeau) — « registre » rend
  « ledger » ; une native dira si « carnet d'attention » est plus chaud et plus naturel pour un
  objet qu'on remplit chaque nuit. ⚠ ce nom doit rester identique à celui du produit `02-P3`
  (groupe D) une fois traduit — à harmoniser avec l'opératrice.
- « quatre tours de sept » pour « four turns of seven » — gardé littéral (sept nuits × quatre) ;
  vérifier que la métaphore passe en français.
- « la bouilloire, ou un enfant, ou la journée qui vous a emportée » pour « the kettle, or a child,
  or the day simply taking you » — « the kettle » (la bouilloire, une interruption domestique
  britannique) rendu littéral ; une native dira si une image d'interruption plus française
  (« une casserole sur le feu », « le téléphone ») est préférable.
