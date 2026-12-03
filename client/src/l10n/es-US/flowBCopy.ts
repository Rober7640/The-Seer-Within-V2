// Mexican Spanish twins for /fb chat flow B lines whose ENGLISH KEY changed when the
// French work (Mayur, 2026-12-02) re-keyed fbChatFlowB.ts: the nine name-number lines
// moved from the pick() data twin "chat.fbB.numberLines" to one t() each, and the
// name-number line's placeholder became {number}. The Spanish TEXT is unchanged — it
// is copied verbatim from the reviewed run2-fbB output (shared/l10n/es-US/data.ts +
// catalog.ts); only the keys follow the new English.
//
// Merged into the catalog in index.ts, like French's flowBCopy.ts, because the
// generated shared/l10n/es-US/catalog.ts is "do not edit by hand". The next
// funnel-localize run folds these in natively and this supplement can go.
//
// Each KEY must match the English source in fbChatFlowB.ts byte-for-byte, or t() falls
// back to English silently. flowBCopy.test.ts proves every line comes out Spanish.
export const FLOW_B_ES_CATALOG: Readonly<Record<string, string>> = {
  "Your name carries a number too. {name} comes to a {number}.":
    "Tu nombre también tiene un número. {name} suma {number}.",

  // ── Name-number line (1–9) ──
  "Ones go first. You've always been the one who figures it out alone... even when you wish you didn't have to.":
    "Las del 1 van al frente. Tú siempre has sido la que resuelve todo sola… aun cuando quisieras no tener que hacerlo.",
  "Twos feel everything in a room before anyone speaks. You give people a softness you rarely get back.":
    "Las del 2 sienten todo lo que pasa en un lugar antes de que alguien hable. Le das a la gente una ternura que casi nunca te regresan.",
  "Threes light up a room... then go home and wonder why it still feels empty.":
    "Las del 3 llenan de luz cualquier lugar… y luego llegan a casa y se preguntan por qué todavía se siente vacía.",
  "Fours are the steady ones. Everyone leans on you. Nobody asks what it costs you to stay standing.":
    "Las del 4 son las firmes. Todos se apoyan en ti. Nadie te pregunta cuánto te cuesta seguir de pie.",
  "Fives were born restless. You keep reaching for a life that feels like yours... and it keeps slipping out of reach.":
    "Las del 5 nacieron inquietas. Sigues buscando una vida que se sienta tuya… y se te sigue escapando de las manos.",
  "Sixes hold everyone else together... and quietly wait for someone to hold them.":
    "Las del 6 sostienen a todos los demás… y en silencio esperan que alguien las sostenga a ellas.",
  "Sevens see straight through people. You've always known things you couldn't explain... and kept most of it to yourself.":
    "Las del 7 ven a la gente tal como es. Siempre has sabido cosas que no podías explicar… y casi todo te lo has guardado.",
  "Eights were built to carry weight. You've worked harder than most for what should have come easier.":
    "Las del 8 están hechas para cargar peso. Has trabajado más que la mayoría por lo que debió llegarte más fácil.",
  "Nines give and give. You've loved people through things that would have broken others... and you're tired.":
    "Las del 9 dan y dan. Has acompañado con amor a personas en cosas que a otras las habrían quebrado… y estás cansada.",
};
