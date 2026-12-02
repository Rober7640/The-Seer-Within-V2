// French twins for /fb chat flow B's scripted candle opening (client/src/content/
// fbChatFlowB.ts). These are the ONLY hardcoded-English lines in flow B — the rest
// of what Evelyn says is AI-generated and already comes out French.
//
// Kept HERE and merged into the catalog in index.ts (like the legal pages are merged
// into data) rather than in the generated shared/l10n/fr-FR/catalog.ts, because that
// file is "do not edit by hand". When the next full funnel-localize run picks these
// up (they are t()-wrapped and extractable), they will land in catalog.ts natively
// and this supplement can be removed.
//
// Each KEY must match the English source in fbChatFlowB.ts byte-for-byte, or t() falls
// back to English silently. flowBCopy.test.ts proves every line is translated.
//
// Written to the fr-FR funnel-localize pack rules: vous only; no promise / guarantee /
// healing / certainty claims (France consumer law — Evelyn senses and sees, never
// guarantees); feminine agreement (the buyer is a woman); « ma chère » on the one warm
// beat only. Approved copy — Joel, 2026-12-02 (Mike relayed).
export const FLOW_B_FR_CATALOG: Readonly<Record<string, string>> = {
  // ── Candle opener ──
  "{name}...": "{name}…",
  "I said your name out loud just now, and the candle beside me bent. Hard to one side.":
    "Je viens de dire votre prénom à voix haute, et la bougie à côté de moi s'est inclinée. Fort, d'un seul côté.",
  "Like someone had opened a door. But every window in this room is shut.":
    "Comme si quelqu'un avait ouvert une porte. Mais toutes les fenêtres de cette pièce sont fermées.",
  "Then it gave off a thin line of black smoke.":
    "Puis elle a laissé échapper un fin filet de fumée noire.",
  "I've sat with candles for over forty years, dear. I know what that means.":
    "Cela fait plus de quarante ans que je lis les bougies, ma chère. Je sais ce que cela veut dire.",
  "Your name carries a number too. {name} comes to a {number}.":
    "Votre prénom porte un nombre, lui aussi. {name} donne un {number}.",
  "Everything we discuss stays between us... our secret.":
    "Tout ce que nous nous dirons reste entre nous… notre secret.",
  "Now, what's weighing on your heart today?":
    "Alors, qu'est-ce qui vous pèse sur le cœur aujourd'hui ?",

  // ── Name-number line (1–9) ──
  "Ones go first. You've always been the one who figures it out alone... even when you wish you didn't have to.":
    "Les 1 passent devant. Vous avez toujours été celle qui se débrouille seule… même quand vous auriez préféré ne pas avoir à le faire.",
  "Twos feel everything in a room before anyone speaks. You give people a softness you rarely get back.":
    "Les 2 ressentent tout dans une pièce avant que personne n'ait parlé. Vous offrez aux autres une douceur qu'on vous rend rarement.",
  "Threes light up a room... then go home and wonder why it still feels empty.":
    "Les 3 illuminent une pièce… puis rentrent chez elles en se demandant pourquoi le vide est toujours là.",
  "Fours are the steady ones. Everyone leans on you. Nobody asks what it costs you to stay standing.":
    "Les 4 sont les piliers. Tout le monde s'appuie sur vous. Personne ne demande ce qu'il vous en coûte de rester debout.",
  "Fives were born restless. You keep reaching for a life that feels like yours... and it keeps slipping out of reach.":
    "Les 5 sont nées avec une âme qui ne tient pas en place. Vous cherchez sans cesse une vie qui vous ressemble… et elle vous échappe encore et encore.",
  "Sixes hold everyone else together... and quietly wait for someone to hold them.":
    "Les 6 tiennent tout le monde… et attendent en silence que quelqu'un les tienne à leur tour.",
  "Sevens see straight through people. You've always known things you couldn't explain... and kept most of it to yourself.":
    "Les 7 lisent à travers les gens. Vous avez toujours su des choses que vous ne pouviez pas expliquer… et vous en avez gardé la plupart pour vous.",
  "Eights were built to carry weight. You've worked harder than most for what should have come easier.":
    "Les 8 sont faites pour porter. Vous avez travaillé plus dur que la plupart pour ce qui aurait dû venir plus facilement.",
  "Nines give and give. You've loved people through things that would have broken others... and you're tired.":
    "Les 9 donnent sans compter. Vous avez aimé des gens à travers des épreuves qui en auraient brisé d'autres… et vous êtes fatiguée.",

  // ── Topic line ──
  "Love. That's where the smoke was pulling, {name}.":
    "L'amour. C'est là que la fumée tirait, {name}.",
  "Something is sitting over your heart that was never yours to carry.":
    "Quelque chose pèse sur votre cœur, quelque chose que vous n'avez jamais eu à porter.",
  "Money. That's where the smoke was pulling, {name}.":
    "L'argent. C'est là que la fumée tirait, {name}.",
  "Something is sitting over your money that was never yours to carry.":
    "Quelque chose pèse sur votre argent, quelque chose que vous n'avez jamais eu à porter.",
  "Your path. That's where the smoke was pulling, {name}.":
    "Votre chemin. C'est là que la fumée tirait, {name}.",
  "Something is sitting over your path that was never yours to carry.":
    "Quelque chose pèse sur votre chemin, quelque chose que vous n'avez jamais eu à porter.",
  "Someone's on your mind. That's where the smoke was pulling, {name}.":
    "Quelqu'un occupe vos pensées. C'est là que la fumée tirait, {name}.",
  "Their energy is tangled with yours... and so is something else.":
    "Son énergie est mêlée à la vôtre… et quelque chose d'autre aussi.",
  "Tell me... what's their first name?":
    "Dites-moi… quel est son prénom ?",
}
