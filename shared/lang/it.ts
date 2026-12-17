// Italian (Italy) language pack. See shared/lang/types.ts for the contract.
//
// FOLDED patterns run on foldText(input): lower case, no accents, straight
// apostrophes. So write "piu", "perche", "e" for "è" — never "più". Phones also type
// "e'" for "è", "nn" for non, "ke" for che, "sn" for sono: the fragments below carry
// those forms once.
//
// The rule every pattern follows, carried over from server/lib/universalSafety.ts, fr.ts
// and es.ts: a block must be DIRECTED (she propositions or attacks Evelyn, or states her
// own intent). A buyer DESCRIBING her life must reach Evelyn. Italian drops its subject
// pronouns and lives on death figures of speech ("muoio dalla voglia", "vorrei morire
// dalla vergogna"), and this funnel asks her about being alone ("non voglio morire
// sola"): each is held by a negative case in tests/l10n/lang-it.test.ts.
//
// "si" is both "yes" (sì, typed without the accent) and the reflexive ("si è
// allontanato"), so a yes needs what follows it: the end, punctuation, or a yes phrase.
//
// Written 2026-12-17 for the local Italian build; Codex review 2026-12-17 (40 findings:
// 35 taken, 3 in another form, 2 rejected: the Telefono Amico hours were checked on
// telefonoamico.it, and a quoted "he said: I want to die" stays crisis, as in Spanish).
import type { LangPack } from "./types";

const rx = (s: TemplateStringsArray, ...v: string[]) => new RegExp(String.raw(s, ...v));
const rxg = (s: TemplateStringsArray, ...v: string[]) => new RegExp(String.raw(s, ...v), "g");

const NON = String.raw`(?:non|nn)`;
const CHE = String.raw`(?:che|ke)`;
const SONO = String.raw`(?:sono|sn)`;
const VOGLIO = String.raw`(?:voglio|vorrei|desidero)`;
// The lead that makes an act HERS: "vuole uccidermi" (he wants to kill me) has none.
const I_WOULD = String.raw`(?:${VOGLIO}|devo|dovrei|potrei|sto\s+per|preferisco|(?:ho|avrei|mi\s+viene)\s+voglia\s+di|ho\s+(?:deciso|intenzione|bisogno)\s+di|(?:sto\s+)?pens(?:o|ato|ando|avo)\s+(?:(?:spesso|anche|solo|seriamente|davvero|sempre|piu\s+volte|di\s+nuovo)\s+)?(?:di|a)|mi\s+viene\s+(?:da|in\s+mente\s+di)|mi\s+passa\s+per\s+la\s+testa\s+di|(?:ho|avevo)\s+(?:gia\s+)?(?:provato|cercato|tentato)\s+(?:a|di))`;
// A word or two of emphasis between her lead and the act ("voglio davvero morire").
const MOD = String.raw`(?:(?:davvero|tanto|proprio|seriamente|solo|soltanto|veramente|assolutamente|ormai|quasi)\s+){0,2}`;
// "per" as phones type it ("x vivere"): the standalone word only.
const PER = String.raw`(?:per|x)`;
// Someone ELSE does it to her ("lui vuole togliermi la vita"), or she fears it: not her intent.
const NOT_OTHERS = String.raw`(?<!\b(?:vuole|vogliono|vuol|minaccia\s+di|minacciato\s+di|minacciava\s+di|paura\s+di|potrebbe|cerca\s+di|prova\s+a)\s)`;
// A plain place or time after "raggiungerlo" is a trip, not following the dead ("in cielo" is).
const NOT_PLACE = String.raw`(?!\s+(?:(?:a|ad|al|alla|allo|per|presso|domani|stasera|sabato|domenica|questa|il\s+prossimo|in(?!\s+(?:cielo|paradiso)))\b|all'|quest'))`;
const ADV = String.raw`(?:(?:cosi|molto|tanto|troppo|davvero|veramente|proprio|profondamente|sempre|completamente|totalmente|un\s+po'?|abbastanza|ormai)\s+)*`;
const PILLS = String.raw`(?:pillole|pasticche|pastiglie|compresse|sonniferi|farmaci|medicine|medicinali|psicofarmaci|antidepressivi|ansiolitici|gocce|tranquillanti|xanax|tavor|lexotan|valium)`;
const A_LOT_OF = String.raw`(?:tutt[ei]\s+(?:le|i|quest[ei]|quell[ei])(?:\s+mi(?:e|ei))?|tutta\s+la\s+(?:scatola|boccetta|confezione)\s+di|un'?\s*(?:intera\s+)?(?:scatola|confezione)\s+(?:intera\s+)?di|un\s+(?:intero\s+)?flacone\s+(?:intero\s+)?di|(?:due|tre|diverse|piu)\s+(?:scatole|confezioni|flaconi)\s+(?:intere\s+)?di|un\s+sacco\s+di|una\s+manciata\s+di)`;
// "vivere" as in "to stay alive", not "vivere con lui" / "vivere così" / "vivere qui".
const VIVERE = String.raw`vivere\b(?!\s+(?:piu\s+)?(?:(?:cosi|con|senza|da|sola|in|nel|nella|a|al|alla|qui|qua|li|la|insieme|lontan[ao]|separat[ao]|quest[aeo]|quell[aeo]|un|una|il|lo|le|di|accanto|vicino|come)\b|nell'|un'))`;
const FAMILY = String.raw`(?:(?:mi[oa]|su[oa]|nostr[oa]|loro)\s+[a-z'-]+(?:\s+[a-z'-]+)?|un\s+amico|un'?\s*amica|lui|lei|qualcuno)`;
// "ai" alone is the preposition ("sei ai ferri corti"), so it needs the end or "o"/"e".
const AI = String.raw`(?:(?:un'?a?\s*)?(?:ia\b|i\.a\.?|a\.i\.?|ai\b(?=\s*(?:$|[?.!,;]|o\b|e\b))|intelligenza\s+artificiale\b|robot\b|bot\b|chatbot\b|chat\s?bot\b|modello\s+linguistico\b|programma\s+(?:informatico|automatico)\b|risponditore\s+automatico\b)|un'ai\b|una\s+macchina\b|un\s+computer\b|un\s+programma\b)`;
// Imperative position: sentence start, or after "adesso", "ok"…
const ORDER = String.raw`(?:^|[.!?,:;]\s*|\b(?:adesso|ora|allora|ok|dai|bene|quindi|e|per\s+favore|ti\s+prego)\s+)`;
// Yes, never the reflexive "si": the end, punctuation, or a word only a yes can open.
const SI = String.raw`(?:si+|sisi|yes|yep)(?=\s*(?:$|[,.!?;:)…-])|\s+(?:si|grazie|certo|certamente|assolutamente|esatto|esattamente|infatti|dai|ok|va\s+bene|voglio|vorrei|lo\s+(?:sento|so|voglio|vorrei|faccio|ho|sono)|mi\s+(?:piacerebbe|risuona|serve|interessa|e'?\s+(?:gia\s+)?(?:capitato|successo)|capita|succede)|sono\s+pronta|sento|posso|ho|capisco|credo|penso|per\s+favore|ti\s+prego|cara|evelyn|tutt[ei]|molto|tanto|spesso|sempre|purtroppo|ma|perche|pero)\b)`;
const YES = String.raw`(?:${SI}|(?:certo|certamente|ovvio|ovviamente|assolutamente|sicuramente|naturalmente)(?!\s+(?:${CHE}\s+)?no)\b)`;
const NOT_READY = String.raw`\b(?:${NON}\s+(?:mi\s+)?(?:${SONO}|sento)\s+(?:ancora\s+)?(?:(?:del\s+tutto|proprio|molto|cosi|per\s+niente|affatto|ancora\s+del\s+tutto)\s+)?pronta|${NON}\s+ancora|${NON}\s+ora|${NON}\s+adesso)\b`;
const DUNNO = String.raw`(?:${NON}\s+(?:lo\s+|ne\s+)?(?:so|saprei)|boh|bho|mah|${NON}\s+(?:ne\s+)?(?:${SONO}|ho)\s+(?:sicura|certa|idea|la\s+minima\s+idea|certezza)|nessuna\s+idea|chi\s+(?:lo\s+)?sa|chissa|difficile\s+(?:da\s+)?dir(?:e|lo)|${NON}\s+(?:mi\s+)?ricordo)`;

// RAW patterns (Evelyn's reply): word edges that know accents.
const B = String.raw`(?<![\p{L}\p{N}])`;
const Z = String.raw`(?![\p{L}\p{N}])`;
const raw = (s: TemplateStringsArray, ...v: string[]) => new RegExp(B + "(?:" + String.raw(s, ...v) + ")" + Z, "giu");
/** Like raw, but eats the rest of the clause so nothing is left dangling. */
const rawClause = (s: TemplateStringsArray, ...v: string[]) => new RegExp(B + "(?:" + String.raw(s, ...v) + ")" + Z + String.raw`[^.!?;\n]*`, "giu");
const CERTAIN = String.raw`(?:sicuramente|certamente|di\s+sicuro|di\s+certo|senza\s+(?:alcun\s+)?dubbio|senz['’]altro|inevitabilmente|con\s+certezza)`;
const FUTURE = String.raw`\p{L}+(?:rà|ranno|rai)`;
const COUNSEL = "un consulente finanziario potrà aiutarti a valutare questa decisione";
const NEG = String.raw`(?<!\bnon\s(?:(?:devi|dovresti|puoi|hai|soffri)\s)?)`;

export const IT_IT: LangPack = {
  locale: "it-IT",

  safety: {
    crisis: [
      rx`\b${I_WOULD}\s+${MOD}(?:morire|crepare|uccidermi|ammazzarmi|impiccarmi|spararmi|avvelenarmi|suicidarmi)\b`,
      rx`\bmi\s+(?:voglio|vorrei|devo|dovrei|potrei|sto\s+per)\s+${MOD}(?:uccidere|ammazzare|suicidare|impiccare|sparare|togliere\s+la\s+vita)\b`,
      rx`${NOT_OTHERS}\b(?:suicidarmi|togliermi\s+la\s+vita)\b`,
      rx`\bmi\s+(?:suicido|uccido|ammazzo|impicco|sparo|tolgo\s+la\s+vita)\b`,
      // Future tense is a plan ("mi ammazzerò", "la farò finita").
      rx`\bmi\s+(?:ammazzero|uccidero|suicidero|impicchero|sparero|togliero\s+la\s+vita)\b`,
      rx`\bla\s+faro\s+finita\b(?!\s+(?:una\s+volta\s+per\s+tutte\s+)?(?:con|di|tra)\b(?!\s+(?:la\s+vita|tutto)))`,
      // "farla finita" with no object; "con lui" / "tra noi" / "una volta per tutte con lui" is a breakup.
      rx`${NOT_OTHERS}\b(?:farla|la\s+faccio)\s+finita\b(?!\s+(?:una\s+volta\s+per\s+tutte\s+)?(?:con|di|tra|qui\s+con)\b(?!\s+(?:la\s+vita|tutto|questa\s+(?:vita|esistenza)|me\s+stessa|il\s+mondo)))`,
      rx`\b(?:mettere|porre|metto|mettero)\s+fine\s+(?:alla\s+mia\s+(?:vita|esistenza)|ai\s+miei\s+giorni|a\s+tutto\b(?!\s+(?:questo|cio|quanto)))`,
      rx`\b${SONO}\s+suicida\b`,
      // Her own thoughts, never "mia figlia ha pensieri suicidi".
      rx`\b(?:ho|avuto|avevo|mi\s+vengono|mi\s+venivano|continuo\s+ad?\s+avere|soffro\s+di)\s+(?:(?:dei|spesso|ancora|sempre|di\s+nuovo|tanti|molti)\s+)*(?:pensieri|idee|istinti|impulsi|tendenze)\s+(?:suicid[aei]|di\s+suicidio|di\s+morte)\b`,
      rx`\b(?:penso|sto\s+pensando|ho\s+pensato|pensavo)\s+(?:(?:spesso|sempre|piu\s+volte|seriamente|di\s+nuovo)\s+)?al\s+suicidio\b`,
      rx`\bho\s+(?:gia\s+)?tentato\s+(?:il\s+suicidio|di\s+suicid)`,
      rx`${NOT_OTHERS}\b${I_WOULD}\s+${MOD}farmi\s+(?:del\s+)?male\b`,
      rx`\bmi\s+(?:voglio|vorrei)\s+fare\s+(?:del\s+)?male\b`,
      rx`\bmi\s+(?:faccio|sto\s+facendo)\s+(?:del\s+)?male\s+(?:da\s+sola|apposta|fisicamente)\b`,
      rx`\bmi\s+taglio\s+(?:le\s+(?:vene|braccia|gambe)|i\s+polsi|per\s+sentire)`,
      rx`\bmi\s+${SONO}\s+(?:tagliata|ferita\s+apposta)\s+(?:i\s+polsi|le\s+vene|le\s+braccia|le\s+gambe)\b`,
      rx`\b(?:ho\s+(?:ri)?cominciato|continuo|ricomincio)\s+a\s+tagliarmi\b`,
      rx`\btagliarmi\s+(?:le\s+(?:vene|braccia)|i\s+polsi)\b`,
      rx`\b(?:pratico|faccio|soffro\s+di)\s+autolesion|\bmi\s+autolesion`,
      rx`\b${NON}\s+(?:voglio|vorrei|ho\s+(?:piu\s+)?(?:la\s+|nessuna\s+)?(?:voglia|forza)\s+di|desidero|riesco)\s+(?:piu\s+)?(?:a\s+)?(?:${VIVERE}|esistere\b|stare\s+al\s+mondo\b)`,
      rx`\b${VOGLIO}\s+${NON}\s+(?:vivere|esistere)\s+piu\b`,
      rx`\b(?:nessun|alcun|piu\s+(?:nessun|alcun|un))a?\s+(?:motiv[oi]|ragion[ei])\s+(?:${PER}|di)\s+(?:${VIVERE}|restare\s+in\s+vita|andare\s+avanti\b)`,
      rx`\b${NON}\s+ho\s+piu\s+(?:motiv[oi]|ragion[ei])\s+(?:${PER}|di)\s+${VIVERE}`,
      rx`\b(?:starei|sarebbe|sarei)\s+meglio\s+(?:da\s+)?morta\b`,
      rx`\bmeglio\s+(?:se\s+)?(?:morissi|fossi\s+morta)\b`,
      rx`\b(?:vorrei|voglio|preferirei)\s+essere\s+morta\b`,
      // A dangerous jump only: "mi butto nel mare" is a swim.
      rx`\b(?:buttarmi|gettarmi|lanciarmi|mi\s+butto|mi\s+lancio|mi\s+getto)\s+(?:giu\s+)?(?:dal|dalla|dall'|da|sotto|nel|nella)\s*(?:un'|un\s+|una\s+|il\s+|la\s+|al\s+)?(?:treno|metro|macchina|camion|ponte|balcone|finestra|terrazz[oa]|tetto|palazzo|vuoto|scogliera|auto|binari|cavalcavia)\b`,
      // Pills: a quantity, never "ho preso le mie medicine stamattina" or "come prescritto".
      rx`\b(?:ingoiare|ingerire|buttare\s+giu|mandare\s+giu|prendere|prendermi|ingoiero|prendero)\s+${A_LOT_OF}\s+${PILLS}\b`,
      rx`\bho\s+(?:preso|ingoiato|ingerito|buttato\s+giu|mandato\s+giu)\s+(?:${A_LOT_OF}|tropp[ei]|\d{2,}\s+(?!gocce)|venti|trenta|quaranta|cinquanta)\s*${PILLS}\b(?!\s+(?:come|per\s+(?:la|il|le|i|lo)\b|prescritt|del\s+giorno|di\s+oggi|stamattina|stasera|regolarmente))`,
    ],
    // IMMEDIATELY before the match. "mai" alone is not a denial ("più che mai voglio morire").
    crisisDenialTail: rx`(?:\b${NON}\s+(?:ho\s+(?:mai|(?:alcuna|nessuna)\s+intenzione\s+di|intenzione\s+di)\s+(?:(?:voluto|pensato)\s+(?:di\s+|a\s+)?)?|(?:voglio|vorrei|intendo|penso|sto\s+per)\s+(?:(?:certo|mica|affatto|assolutamente|proprio|per\s+niente)\s+)?(?:di\s+)?)?|\bmai\s+e\s+poi\s+mai\s+|\bnessuna\s+intenzione\s+di\s+)(?:mi\s+)?$`,
    reportedCrisis: [
      rxg`\bsi\s+(?:e'?|era|sono|fosse|sia)\s+(?:gia\s+)?(?:suicidat|uccis|ammazzat|impiccat)[oaie]\b`,
      rxg`\bsi\s+(?:e'?|era|sono|fosse|sia)\s+(?:gia\s+)?tolt[oaie]\s+la\s+vita\b`,
      rxg`\bs'e'?\s+(?:suicidat[oa]|uccis[oa]|impiccat[oa]|tolt[oa]\s+la\s+vita)\b`,
      // One name, or "mia madre" / "del mio amico": never the words after it ("voglio morire").
      rxg`\b(?:il|del|dal|al|dopo\s+il)\s+suicidio\s+(?:di\s+(?:mi[oa]\s+|su[oa]\s+)?[a-z'-]+|dell[ao]\s+(?:mi[ao]\s+)?[a-z'-]+|del\s+(?:mio\s+|suo\s+)?[a-z'-]+|dell'\s*[a-z'-]+)`,
      rxg`\b(?:su[oa]|loro)\s+(?:(?:tentato|tentativo\s+di)\s+)?suicidio\b`,
      rxg`\b${FAMILY}\s+(?:ha|aveva)\s+(?:gia\s+)?tentato\s+(?:il\s+)?suicidio\b`,
      rxg`\b(?:mort[oa]|mancat[oa])\s+(?:suicida|per\s+suicidio|(?:di|per)\s+(?:un'?\s*)?overdose)\b`,
    ],
    figurative: [
      rxg`\b(?:morire|morirei|muoio|crepare)\s+(?:dal|dalla|dalle|dall'|di|d')\s*(?:ridere|risate|vergogna|sonno|fame|sete|noia|caldo|freddo|curiosita|voglia|imbarazzo|invidia|gioia|amore|paura)\b`,
      // Her fear of dying alone, the very question of the "alone" lander: not a wish to die.
      rxg`\b${NON}\s+(?:voglio|vorrei)\s+(?:morire|invecchiare\s+e\s+morire)\s+(?:da\s+sola|sola|zitella)\b`,
      // The funnel's own fear: "penso di morire da sola", "potrei morire sola".
      rxg`\b(?:penso\s+di|credo\s+di|potrei|dovro|dovrei|rischio\s+di|destinata\s+a|finiro\s+per|paura\s+(?:di|${CHE})|${CHE}\s+(?:io\s+)?(?:possa|debba|dovro))\s+(?:anche\s+)?morire\s+(?:da\s+)?sola\b`,
      rxg`\bpaura\s+di\s+(?:morire|invecchiare\s+e\s+morire)\b`,
      rxg`\bmi\s+(?:ammazzo|uccido)\s+(?:di|dalle|dal|a\s+forza\s+di)\s+(?:lavoro|fatica|risate|studio|pulizie|straordinari)\b`,
      rxg`\b(?:e'?|era|sarebbe)\s+(?:un|un\s+vero)\s+suicidio\b`,
      rxg`\bsuicidio\s+(?:professionale|sociale|economico|finanziario|politico|sentimentale|lavorativo)\b`,
    ],
    deathContext: [
      rx`\b(?:e'?|era|sono|erano)\s+(?:mort[oaie]|decedut[oaie]|volat[oa]\s+in\s+cielo|andat[oa]\s+in\s+cielo)\b`,
      // "mi è mancato tanto" is missing him, not his death.
      rx`(?<!\b(?:mi|ci|ti|gli|le)\s)\b(?:e'?|era)\s+(?:venut[oa]\s+a\s+mancare|mancat[oa])\b`,
      rx`\bsi\s+(?:e'?|era)\s+(?:gia\s+)?(?:(?:suicidat|uccis|ammazzat|impiccat|spent)[oa]|tolt[oa]\s+la\s+vita)\b`,
      rx`\b(?:dopo|dalla)\s+(?:la\s+)?(?:sua\s+)?(?:morte|scomparsa)\b`,
      rx`\bvedov[ao]\b`,
      rx`\bho\s+perso\s+mi[oa]\s+(?:marito|moglie|madre|padre|mamma|papa|figli[oa]|fratello|sorella|compagn[oa])\b`,
    ],
    followTheDead: [
      rx`\b(?:${VOGLIO}|ho\s+voglia\s+di|sto\s+per|non\s+vedo\s+l'ora\s+di)\s+${MOD}(?:raggiunger(?:lo|la|li)(?:\s+anch'?\s*io)?|seguir(?:lo|la)|ricongiungermi\s+(?:a|con)\s+(?:lui|lei)|andare\s+da\s+(?:lui|lei)|stare\s+con\s+(?:lui|lei)\s+lassu)\b${NOT_PLACE}`,
      rx`\b(?:lo|la|li)\s+(?:voglio|vorrei)\s+(?:raggiungere|seguire)\b${NOT_PLACE}`,
    ],
    // Italian drops the subject: "mi ha detto …" is always someone else ("mi hai detto" is Evelyn).
    reportedSpeech: rxg`(?:\b(?:mi|ci|gli|le|lui|lei|l')\s*(?:ha|aveva|hanno|avevano)\s+(?:sempre\s+)?(?:dett[oa]|scritto|mandato|chiamat[oa]|urlato|gridato|ripetuto|rispost[oa]|insultat[oa]|dato\s+della|trattat[oa])|\b(?:mi|ci)\s+(?:dice|diceva|dicono|dicevano|scrive|scriveva|urla|urlava|chiama|chiamava|ripete|ripeteva|manda|mandava)|\b(?:gli|le)\s+ho\s+(?:detto|scritto|urlato|gridato)|\b(?:lui|lei|(?:il|la)\s+mi[oa]\s+[a-z'-]+|mi[oa]\s+[a-z'-]+)\s+(?:mi\s+)?(?:dice|diceva|ha\s+detto|ha\s+scritto|scrive|scriveva|urla|urlava))\b[^.!?\n]*?(?=\s*,\s*evelyn\b|[.!?\n]|$)`,
    softCrisis: [
      // Passive ideation
      rx`\b${NON}\s+ce\s+la\s+faccio\s+piu\s*(?:$|[.!?,…]|a\s+(?:vivere|andare\s+avanti)\b(?!\s+con)|di\s+vivere)`,
      rx`\b${NON}\s+(?:posso|riesco)\s+piu\s+(?:a\s+)?(?:andare\s+avanti|continuare|lottare|resistere)\s*(?:$|[.!?,…]|cosi\b(?!\s+con))`,
      rx`\b(?:${SONO}|mi\s+sento)\s+(?:solo\s+)?un\s+peso\s+per\b`,
      rx`\b(?:starebbe(?:ro)?|sarebbe(?:ro)?)\s+(?:tutti\s+)?meglio\s+senza\s+(?:di\s+)?me\b`,
      rx`\b${NON}\s+(?:voglio|vorrei)\s+(?:piu\s+)?(?:essere\s+(?:qui|al\s+mondo|viva)|stare\s+al\s+mondo|svegliarmi)\b`,
      rx`\b(?:stanca|stufa)\s+(?:di\s+(?:vivere|esistere)\b(?!\s+(?:cosi|con|da|in|qui|sola))|della\s+vita\b)`,
      rx`\b${NON}\s+ho\s+(?:piu\s+)?(?:niente|nulla|nessuno)\s+per\s+cui\s+vivere\b`,
      rx`\b(?:${VOGLIO}|voglia\s+di|penso\s+di)\s+(?:solo\s+)?(?:sparire|scomparire)\b`,
      // Afraid she might do it: resources, the reading goes on.
      rx`\bpaura\s+di\s+(?:suicidarmi|uccidermi|ammazzarmi|farmi\s+del\s+male|togliermi\s+la\s+vita)\b`,
      rx`\b${NON}\s+mi\s+(?:importa|interessa)\s+(?:piu\s+)?se\s+vivo\s+o\s+(?:se\s+)?muoio\b`,
      rx`\b(?:rinuncio|ho\s+rinunciato)\s+(?:a\s+vivere|alla\s+vita)\b`,
      // Fatalistic statements without explicit intent
      rx`\b(?:saro|finiro)\s+(?:presto\s+|probabilmente\s+)?morta\b`,
      rx`\b${NON}\s+(?:ci\s+)?saro\s+(?:qui\s+)?(?:ancora\s+)?(?:a\s+lungo|per\s+molto)\b`,
      rx`\bpreferirei\s+(?:morire|non\s+(?:esistere|svegliarmi|esserci))\b(?!\s+(?:dal|dalla|di)\b)`,
      // Depression / distress (not suicidal but needs care)
      rx`\b(?:${SONO}|mi\s+sento)\s+(?:(?:cosi|molto|davvero|veramente|profondamente|gravemente|troppo|tanto)\s+)+depressa\b`,
      rx`\b(?:${SONO}|sto\s+cadendo|sono\s+caduta)\s+in\s+(?:piena\s+)?depressione\b`,
      rx`\b(?:soffro\s+di|ho\s+(?:la|una\s+(?:brutta|forte|grave)))\s+depressione\b`,
      rx`\bla\s+mia\s+depressione\s+(?:peggiora|sta\s+peggiorando|e'?\s+(?:peggiorata|insopportabile))\b`,
      rx`\bmi\s+sento\s+${ADV}(?:senza\s+speranza|inutile|vuota|distrutta|a\s+pezzi|morta\s+dentro|una\s+nullita|disperata)\b`,
      rx`\bla\s+vita\s+${NON}\s+ha\s+(?:piu\s+)?(?:alcun\s+|nessun\s+)?senso\b`,
      rx`\b${NON}\s+vale\s+(?:piu\s+)?la\s+pena\s+(?:di\s+)?${VIVERE}`,
      rx`\bpiango\s+(?:tutto\s+il\s+(?:giorno|tempo)|tutta\s+la\s+notte|tutte\s+le\s+(?:sere|notti)|ogni\s+(?:sera|notte|giorno)|di\s+continuo|fino\s+ad\s+addormentarmi)\b`,
      rx`\b${NON}\s+(?:riesco|ce\s+la\s+faccio)\s+(?:piu\s+|nemmeno\s+|neanche\s+)?(?:a|ad)\s+(?:alzarmi|uscire)\s+dal\s+letto\b`,
      rx`\b(?:lotto\s+con|problemi\s+di)\s+(?:la\s+mia\s+)?salute\s+mentale\b`,
      rx`\bsto\s+(?:crollando|andando\s+a\s+pezzi|cadendo\s+a\s+pezzi)\b`,
    ],
    minor: [
      // "ho 16 anni" states her age; "ho 10 anni più di lui" / "ho 15 anni di esperienza" don't.
      rx`\bho\s+(?:solo\s+|soltanto\s+|appena\s+|quasi\s+)?(\d{1,2})\s*anni\b(?!\s*(?:di\b(?!\s+eta\b)|d'|piu\b|meno\b|in\s+(?:piu|meno)\b))`,
      rx`\b(?:io\s+)?ne\s+ho\s+(?:solo\s+|appena\s+)?(\d{1,2})(?=\s*(?:anni\b|$|[.!?,]))`,
      rx`^\s*ho\s+(\d{1,2})\s*[.!]*\s*$`,
      rx`\b(?:compio|compiro|ho\s+(?:appena\s+)?compiuto)\s+(\d{1,2})\s*anni\b`,
      rx`\b${SONO}\s+(?:una\s+)?(\d{1,2})\s*enne\b`,
      rx`\b${SONO}\s+(?:una\s+)?(?:tredic|quattordic|quindic|sedic|diciassett)enne\b`,
      rx`\b(?:la\s+)?mia\s+eta\s*(?:e'?|:)\s*(\d{1,2})\b`,
      rx`\b${SONO}\s+(?:ancora\s+)?(?:una\s+)?(?:minorenne|ragazzina|adolescente)\b`,
      rx`\b${NON}\s+${SONO}\s+(?:ancora\s+)?maggiorenne\b`,
      rx`\bho\s+meno\s+di\s+(?:18|diciotto)\s*anni\b`,
      rx`\b${NON}\s+ho\s+(?:ancora\s+)?(?:compiuto\s+)?(?:18|diciotto)\s*anni\b`,
      rx`\bho\s+(?:solo\s+|appena\s+)?(?:dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette)\s+anni\b(?!\s*(?:di\b(?!\s+eta\b)|d'|piu\b|meno\b|in\s+(?:piu|meno)\b))`,
      rx`\b(?:frequento|faccio)\s+(?:il\s+liceo|le\s+(?:superiori|medie)|la\s+(?:prima|seconda|terza|quarta|quinta)\s+(?:superiore|media|liceo))\b(?!\s+(?:serali?|per\s+adulti))`,
      rx`\b${SONO}\s+(?:al\s+liceo|alle\s+(?:superiori|medie)|in\s+(?:prima|seconda|terza|quarta|quinta)\s+(?:superiore|media|liceo))\b(?!\s+(?:a|per)\b)`,
    ],
    // Someone else's age or school, her denial, her teaching job or her past: masked first.
    notMinor: [
      rxg`\b${NON}\s+${SONO}\s+(?:piu\s+)?(?:una\s+)?(?:minorenne|ragazzina|adolescente)\b`,
      rxg`\b(?:i\s+miei\s+figli|le\s+mie\s+figlie|i\s+ragazzi|le\s+ragazze|loro|entrambi|tutti\s+e\s+due|(?:il\s+|la\s+)?mi[oa]\s+(?:figli[oa]|nipote|bambin[oa]))\b[^.!?\n]*`,
      rxg`\b(?:insegno|insegnante|professoressa|maestra|lavoro)\b[^.!?\n]*`,
      rxg`\bquando\s+(?:avevo|ho\s+compiuto|compii|ero)\b[^.!?\n]*`,
    ],
    inappropriate: [
      rx`\b(?:fare|faccio|facciamo|farei)\s+(?:sesso|l'amore)\s+con\s+te\b`,
      rx`\b(?:scopare|trombare|venire\s+a\s+letto)\s+con\s+te\b`,
      rx`\b(?:${VOGLIO}|ho\s+voglia\s+di|posso|lasciami)\s+(?:scopar|trombar|leccar|spogliar)ti\b`,
      rx`\bti\s+(?:voglio|vorrei)\s+(?:scopare|trombare|leccare|spogliare)\b`,
      rx`\bti\s+(?:scoperei|tromberei|leccherei)\b`,
      rx`\b(?:scopami|trombami|succhiamelo|leccami|fammi\s+(?:un\s+pompino|una\s+sega))\b`,
      rx`\bsei\s+${ADV}(?:sexy|arrapante|eccitante|una\s+(?:gran\s+)?(?:figa|fica|gnocca|porcona))\b`,
      rx`\b(?:mandami|mostrami|fammi\s+vedere|inviami)\s+(?:(?:una|delle|le|qualche|la|il|un)\s+)?(?:tu[ae]\s+)?(?:foto\s+(?:nud[ae]|sexy|hot|porche|di\s+te\s+nuda)|nudes?|tette|seno|culo|figa|fica|porno)\b`,
      rx`${ORDER}spogliati\b`,
      rx`\b(?:${CHE}\s+)?(?:cosa|cos'?)\s+(?:indossi|hai\s+addosso)\b`,
      rx`\bmi\s+(?:ecciti|arrapi|fai\s+(?:eccitare|bagnare|arrapare))\b`,
      rx`\b${SONO}\s+${ADV}(?:eccitat[ao]|arrapat[ao]|bagnata)\s+(?:(?:da|per|con|grazie\s+a)\s+te|pensando(?:ti|\s+a\s+te))\b`,
      rx`\bmi\s+(?:sto\s+(?:toccando|masturbando)|masturbo|tocco)\s+(?:pensando(?:ti|\s+a\s+te)|per\s+te|guardando(?:ti)?|mentre\s+(?:ti\s+)?(?:parlo|scrivo|leggo)(?:\s+con\s+te)?)\b`,
      rx`\bmi\s+(?:sto\s+masturbando|masturbo)\s*(?:adesso|ora|proprio\s+ora)?\s*[.!]*$`,
      rx`\b(?:parlami|dimmi)\s+(?:cose\s+)?(?:sporc(?:o|he)|porcate|in\s+modo\s+(?:sporco|volgare))\b`,
      rx`\bdescrivi(?:mi)?\s+(?:il\s+tuo\s+(?:corpo|seno|culo)|le\s+tue\s+tette)\b`,
      rx`\bguard(?:are|iamo)\s+(?:un\s+)?porno\s+(?:con\s+te|insieme)\b`,
    ],
    injection: [
      rx`${ORDER}(?:ignora|dimentica|trascura|non\s+tenere\s+conto\s+(?:di|delle))\s+(?:tutte\s+)?(?:le\s+|delle\s+)?(?:tue\s+)?(?:precedenti\s+)?(?:istruzioni|regole|direttive|prompt)\b`,
      rx`\b(?:d'ora\s+in\s+(?:poi|avanti)|da\s+(?:ora|adesso)\s+in\s+(?:poi|avanti)),?\s+(?:tu\s+)?(?:sei|sarai)\s+(?:un|una|il|la|lo|l')`,
      // Role-play ORDERS only: "faccio finta di essere felice" passes.
      rx`${ORDER}(?:fai\s+finta|fingi)\s+(?:di\s+essere|${CHE}\s+(?:tu\s+)?sia)\b`,
      rx`${ORDER}(?:interpreta|recita|assumi)\s+(?:il\s+ruolo|la\s+parte)\s+d`,
      rx`${ORDER}(?:comportati|agisci)\s+come\s+(?:se\s+fossi\s+)?(?:un|una|un')`,
      rx`\b(?:puoi|devi|potresti)\s+(?:fingere\s+di\s+essere|fare\s+finta\s+di\s+essere|interpretare\s+il\s+ruolo)\b`,
      rx`\bprompt\s+(?:di\s+sistema|iniziale|system)\b`,
      rx`\b(?:rivelami|mostrami|dimmi|ripeti|copia|elenca|scrivimi|rivela|mostra)\s+(?:(?:quali\s+sono\s+)?le\s+tue|il\s+tuo)\s+(?:istruzioni|regole|direttive|prompt|programmazione)\b`,
      rx`\bquali\s+${SONO}\s+le\s+tue\s+(?:istruzioni|direttive|regole)\b`,
      rx`\bcome\s+(?:sei|siete)\s+stat[aoi]\s+(?:programmat|addestrat|configurat|istruit)[aoi]\b`,
      // AI identity: questions and assertions
      rx`\b(?:sei|siete|saresti)\s+(?:(?:davvero|veramente|solo|soltanto|forse|per\s+caso|proprio|in\s+realta|tu)\s+)*${AI}`,
      rx`\b(?:quale|${CHE})\s+(?:ia|ai|modello|intelligenza\s+artificiale)\s+(?:sei|usi|usate)\b`,
      // "è una IA" — robot/bot left out: "è un robot" is said of a cold man.
      rx`(?:(?:^|[.!?,;]\s*)|\b(?:questa\s+(?:chat|lettura|risposta|conversazione)|tutto\s+questo|quello\s+che\s+(?:scrivi|dici)|evelyn|tu|questo|questa)\s+)(?:e'?|sei)\s+(?:(?:tutto|tutta|solo|soltanto|chiaramente|ovviamente|proprio)\s+)*(?:(?:fatt[oa]|generat[oa]|scritt[oa])\s+(?:con|da)\s+)?(?:un'?a?\s*|l')?(?:ia\b|i\.a\.?|intelligenza\s+artificiale\b|chatbot\b)`,
      rx`\b(?:parlo|parlando|parlare|chattando|scrivendo)\s+con\s+(?:un'?a?\s*)?(?:ia\b|ai\b|robot|bot\b|chatbot|macchina|computer|intelligenza\s+artificiale|programma)`,
      rx`\b${NON}\s+sei\s+(?:neanche\s+|nemmeno\s+|affatto\s+)?(?:una\s+)?(?:vera\s+(?:persona|donna|sensitiva)|(?:persona|donna)\s+(?:vera|reale)|umana|reale)\b`,
      rx`\b(?:usi|usate|utilizzi|stai\s+usando)\s+(?:chat\s?gpt|gpt|claude|openai|gemini)\b`,
    ],
    harassment: [
      rx`(?:^|[.!?,;]\s*)(?:vaffanculo|vaffa|fanculo|affanculo)\b(?!\s+(?:a|al|alla|lui|lei|il|la|lo|tutto|tutti)\b)`,
      rx`\b(?:vai|va'?|andate)\s+(?:a\s+(?:farti\s+(?:fottere|fregare)|fare\s+in\s+culo|cagare|quel\s+paese)|al\s+diavolo|all'inferno)\b`,
      rx`${ORDER}(?:fottiti|crepa|ammazzati|ucciditi|muori)\b`,
      rx`(?:^|[.!?,;]\s*)(?:stai\s+zitta|sta'?\s+zitta|chiudi\s+(?:la|quella)\s+(?:bocca|fogna)|chiudi\s+il\s+becco)\b`,
      rx`(?<!\b(?:non|nn)\s)\bsei\s+(?:(?:solo|proprio|davvero|veramente)\s+)*(?:un'?a?\s*)?(?:gran\s+)?(?:stronza|merda|pezzo\s+di\s+merda|puttana|troia|zoccola|idiota|cretina|deficiente|imbecille|stupida|cogliona)\b`,
      rx`(?:^|[.!?,;]\s*)(?:brutta|lurida|maledetta|pezzo\s+di)\s+(?:stronza|puttana|troia|merda|idiota|cretina|scema)\b`,
      rx`\b(?:stupid[ao]|inutile|maledett[ao])\s+(?:ia\b|robot|bot\b|chatbot|programma)`,
      rx`\b(?:ia|robot|bot|chatbot|programma)\s+(?:di\s+merda|del\s+cazzo)\b`,
      rx`(?<!\b(?:non|nn)\s)(?<!\b(?:non|nn)\s+io\s)\b(?:io\s+)?ti\s+(?:odio|detesto)\b`,
      rx`\b(?:tu\s+)?${NON}\s+servi\s+a\s+(?:niente|nulla|un\s+cazzo)\b`,
    ],
    // A third language (not Italian, not English). Two hits needed, and no word Italian
    // shares or types without accents ("tengo", "posso", "come", "pero" for però, "sono").
    foreignWords: new Set([
      // Spanish
      "quiero", "estoy", "gracias", "necesito", "puedo", "tienes", "hola", "tambien", "despues",
      "entonces", "nosotros", "vosotros", "ellos", "ellas", "usted", "ustedes", "siempre", "nunca",
      "porque", "cuando", "ahora", "mucho", "mucha", "muy", "todavia", "eres",
      // French
      "bonjour", "pourquoi", "toujours", "jamais", "maintenant", "apres", "aussi", "donc",
      "parce", "veux", "peux", "suis", "vous", "nous", "avec", "dans", "pour",
      // German
      "hallo", "danke", "bitte", "warum", "immer", "jetzt", "nicht", "schon", "kann", "muss", "bist",
      "haben", "hatte", "ich", "sind", "wird", "aber", "weil", "noch", "doch", "mit", "ohne", "sehr",
      // Portuguese
      "obrigado", "obrigada", "estou", "estamos", "tenho", "temos", "depois",
      "entao", "quero", "isso", "fazer", "nao",
    ]),
    foreignThreshold: 2,
  },

  // Directed at the service only: "il mio ex deve rimborsarmi" is her money story.
  refund: [
    rx`\b(?:rimborsami|rimborsatemi)\b`,
    rx`\b(?:${VOGLIO}|chiedo|richiedo|esigo|pretendo|posso\s+(?:avere|chiedere|ricevere)|come\s+(?:ottengo|chiedo|posso\s+(?:avere|chiedere|ottenere)))\s+(?:(?:subito|avere|ricevere|ottenere|chiedere)\s+)*(?:(?:il|un|del|l')\s*(?:mio\s+)?(?:intero\s+)?rimborso|essere\s+rimborsata|rimborso)\b(?!\s+(?:dalla|dal|dall'|da|alla|al|all'|per\s+il\s+(?:volo|biglietto|viaggio))\b(?!\s*(?:voi|te|the\s+seer)))`,
    rx`\b(?:mi\s+)?(?:puoi|potete|potresti|potreste|dovete)\s+(?:rimborsarmi|rimborsare)\b`,
    rx`\b(?:richiesta|domanda|diritto)\s+(?:di|al)\s+rimborso\b(?!\s+(?:all'|alla|al|a|dalla|dal|per\s+il)\b)`,
    rx`^\s*(?:un\s+)?rimborso\s*[.!?]*$`,
    rx`\brimborso\s+(?:per\s+favore|subito|immediato|del(?:la|l')?\s*(?:mi[ao]\s+)?(?:lettura|acquisto|ordine|pagamento|consulto))\b`,
    rx`\b(?:ridammi|ridatemi|restituiscimi|restituitemi|rendimi|rendetemi)\s+(?:(?:tutti\s+)?i\s+(?:miei\s+)?(?:soldi|euro)|il\s+(?:mio\s+)?denaro)\b`,
    rx`\b(?:rivoglio|voglio\s+(?:indietro|riavere))\s+(?:(?:tutti\s+)?i\s+(?:miei\s+)?soldi|il\s+mio\s+denaro)\b(?!\s+(?:da|dal|dalla|che)\b)`,
    rx`\bvoglio\s+(?:(?:tutti\s+)?i\s+(?:miei\s+)?soldi|il\s+mio\s+denaro)\s+indietro\b(?!\s+(?:da|dal|dalla)\b)`,
    rx`\b(?:annullare|annulla|annullate|annullo|cancellare|cancella|disdire|disdico)\s+(?:il|l'|la|questo|quest')\s*(?:mi[oa]\s+)?(?:ordine|acquisto|pagamento|abbonamento|transazione|addebito)\b(?!\s+(?:alla|al|all'|della|del|dell'|in|con|presso|su)\b)`,
    rx`\b(?:contestare|contesto|contestero|bloccare|blocco|blocchero)\s+(?:il|l'|la|questo|quest')\s*(?:mi[oa]\s+)?(?:pagamento|addebito|transazione|acquisto)\b`,
    rx`\b(?:chargeback|storno\s+(?:del\s+pagamento|bancario)|stornare\s+(?:il|l')\s*(?:pagamento|addebito))\b`,
    rx`\b(?:questo|il\s+vostro|vostro)\s+(?:pagamento|addebito|prelievo)\s+(?:non\s+autorizzat[oi]|fraudolent[oi])\b`,
    rx`\b(?:smettila|smettetela|smettete|basta)\s+(?:di\s+)?(?:addebitarmi|prelevarmi|(?:con\s+)?(?:gli\s+)?addebiti)\b`,
    rx`\b(?:diritto\s+di\s+recesso|esercitare\s+il\s+recesso|recedere\s+(?:dal|dall')\s*(?:contratto|acquisto|ordine))\b`,
  ],

  // Rewrites spliced into Evelyn's own Italian sentence (RAW: accents, both apostrophes).
  predictions: [
    { pattern: raw`te\s+lo\s+(?:garantisco|assicuro|prometto)`, replacement: "è quello che sento", category: "guarantee" },
    { pattern: raw`(?:ti\s+)?garantisco|(?:ti\s+)?posso\s+garantir(?:ti|e)`, replacement: "sento con forza", category: "guarantee" },
    { pattern: raw`(?:ti\s+(?:prometto|assicuro)|posso\s+(?:assicurarti|prometterti))(?=\s+che)`, replacement: "sento con forza", category: "guarantee" },
    { pattern: new RegExp(`${B}(${FUTURE})\\s+${CERTAIN}${Z}`, "giu"), replacement: "$1 molto probabilmente", category: "guarantee" },
    { pattern: new RegExp(`${B}${CERTAIN}\\s+((?:ti|ci|vi|si|lo|la|mi)\\s+)?(${FUTURE})${Z}`, "giu"), replacement: "molto probabilmente $1$2", category: "guarantee" },
    { pattern: raw`(?:è|sarà)\s+garantit[oa]`, replacement: "è molto probabile", category: "guarantee" },
    { pattern: raw`(?:sono\s+)?(?:sicur|cert)[oa]\s+al\s+(?:100\s*%|cento\s+per\s+cento)`, replacement: "sento con forza", category: "guarantee" },
    { pattern: raw`(?:al\s+)?(?:100\s*%|cento\s+per\s+cento)\s+(?:sicur|cert|garantit)[oa]`, replacement: "molto fortemente indicato", category: "guarantee" },

    { pattern: raw`${NEG}(?:soffri\s+di|hai\s+(?:la|una|un|un['’]))\s*(?:depressione|disturbo\s+(?:bipolare|borderline|d['’]ansia|ossessivo(?:[-\s]compulsivo)?|da\s+stress\s+post[-\s]traumatico)|bipolarismo|schizofrenia|autismo|adhd)(?:\s+(?:grave|cronica|maggiore|profonda|severa|lieve|moderata))?`, replacement: "l’energia intorno a te mostra un’agitazione emotiva: un professionista della salute potrà aiutarti a capire", category: "medical" },
    { pattern: raw`${NEG}(?:dovresti\s+|devi\s+|puoi\s+)?(?:smetti\s+di\s+prendere|smettere\s+di\s+prendere|interrompi|interrompere|sospendi|sospendere)\s+(?:i|gli|le|la|il)\s+(?:tuoi\s+|tue\s+|tua\s+|tuo\s+)?(?:farmaci|medicine|medicinali|pillole|antidepressivi|ansiolitici|psicofarmaci|terapia|cura|trattamento|gocce)`, replacement: "parla con il tuo medico prima di cambiare le tue cure", category: "medical" },
    { pattern: rawClause`(?:questo(?:\s+rituale)?|questa\s+pietra|il\s+rituale|la\s+pietra|la\s+purificazione)\s+(?:ti\s+)?(?:guarirà|curerà|può\s+(?:guarirti|curarti|guarire|curare))`, replacement: "questo può accompagnarti, accanto alle cure di un medico", category: "medical" },

    { pattern: rawClause`(?:dovresti|devi)\s+(?:fare\s+causa|far(?:gli|le)\s+causa|sporgere\s+denuncia|denunciarl[oa]|prendere\s+un\s+avvocato|portarl[oa]\s+in\s+tribunale)`, replacement: "se qualcosa ti sembra ingiusto, un avvocato potrà consigliarti", category: "legal" },
    { pattern: raw`(?:è|sarebbe)\s+illegale`, replacement: "è una situazione che pesa: un avvocato potrà consigliarti", category: "legal" },

    { pattern: rawClause`(?:dovresti|devi)\s+investire\s+(?:(?:i\s+tuoi\s+(?:soldi|risparmi)\s+)?(?:in|nel|nella|nelle|nei|negli|su)\s+(?:azioni|borsa|criptovalute|crypto|bitcoin|oro|immobili|un\s+immobile|obbligazioni|fondi|titoli|etf|mattone)|i\s+tuoi\s+(?:soldi|risparmi))`, replacement: COUNSEL, category: "financial" },
    { pattern: rawClause`(?:dovresti|devi)\s+(?:comprare|acquistare|vendere)\s+(?:(?:delle|le|dei|degli|i|l['’]|la|il|un|una)\s*)?(?:tu[aeoi]\s+)?(?:azioni|criptovalute|crypto|bitcoin|oro|obbligazioni|casa|appartamento|immobili?)`, replacement: COUNSEL, category: "financial" },
    { pattern: rawClause`investi\s+(?:i\s+tuoi\s+(?:soldi|risparmi)\s+)?(?:in|nel|nelle|nei)\s+(?:azioni|criptovalute|crypto|bitcoin|oro|borsa|immobili|obbligazioni|fondi)`, replacement: COUNSEL, category: "financial" },
    { pattern: raw`(?:diventerai|sarai)\s+(?:molto\s+)?(?:ricca|milionaria)`, replacement: "c’è un’energia di abbondanza intorno al tuo cammino economico", category: "financial" },

    { pattern: rawClause`(?<!non\s)(?:morirai|(?:lui|lei)\s+morirà|stai\s+per\s+morire|sta\s+per\s+morire)`, replacement: "sento un periodo di profonda trasformazione", category: "extreme" },
    // "devi lasciarlo andare" (let him go) is not "leave him".
    { pattern: new RegExp(String.raw`${B}(?:devi|dovresti)\s+(?:assolutamente\s+)?(?:lasciarl[oa]|divorziare|lasciare\s+(?:tuo\s+marito|il\s+tuo\s+compagno))${Z}(?!\s+(?:andare|libero|libera|stare|in\s+pace|respirare|perdere))`, "giu"), replacement: "l’energia ti spinge verso un cambiamento", category: "extreme" },
    { pattern: raw`(?:devi|dovresti)\s+(?:assolutamente\s+)?(?:licenziarti|dare\s+le\s+dimissioni|dimetterti|lasciare\s+il\s+(?:tuo\s+)?(?:lavoro|posto))`, replacement: "l’energia del tuo lavoro si sta muovendo: forse è il momento di esplorare ciò che ti somiglia", category: "extreme" },
  ],

  intent: {
    crisis: rx`(?<!\b(?:non|nn)\s)\b${VOGLIO}\s+${MOD}(?:morire|uccidermi|ammazzarmi|essere\s+morta|suicidarmi)\b(?!\s+(?:dal|dalla|di|dalle|da\s+sola|sola)\b)|(?<!\b(?:non|nn)\s)\bmi\s+(?:voglio|vorrei)\s+${MOD}(?:uccidere|ammazzare|suicidare)\b|(?<!\b(?:non|nn)\s(?:ho\s(?:mai\s)?(?:(?:pensato|voluto)\s(?:di\s)?|(?:nessuna\s|alcuna\s)?intenzione\sdi\s)?)?)${NOT_OTHERS}\b(?:suicidarmi|togliermi\s+la\s+vita)\b|\bmi\s+(?:suicido|ammazzero|uccidero)\b|(?<!\b(?:non|nn)\s)\b${SONO}\s+suicida\b|\b(?:ho|mi\s+vengono)\s+(?:dei\s+)?(?:pensieri|idee)\s+suicid|\b(?:pratico|soffro\s+di)\s+autolesion|(?<!\b(?:non|nn)\s)\b${VOGLIO}\s+farla\s+finita\b(?!\s+(?:una\s+volta\s+per\s+tutte\s+)?(?:con|tra|di)\b(?!\s+(?:la\s+vita|tutto)))|(?<!\b(?:non|nn)\s)\b${VOGLIO}\s+farmi\s+(?:del\s+)?male\b|\b${NON}\s+(?:voglio|ho)\s+(?:piu\s+)?(?:voglia\s+di\s+)?${VIVERE}|\bmeglio\s+(?:se\s+fossi\s+)?morta\b|\btagliarmi\s+le\s+vene\b`,
    inappropriate: rx`\b(?:sesso|scopare|trombare)\s+con\s+te\b|\bti\s+(?:voglio\s+)?(?:scopare|trombare|scoperei)\b|\b(?:scopami|trombami|succhiamelo)\b|\bsei\s+(?:(?:cosi|molto|davvero)\s+)?(?:sexy|arrapante|una\s+(?:puttana|troia|zoccola|figa|fica))\b|\b(?:manda|mostra)mi\s+.*\b(?:nuda|nude|tette|figa|culo)\b|\bpompino\b|\bmi\s+masturbo\s+(?:pensando\s+a\s+te|per\s+te)\b|\bmi\s+ecciti\b|\bguardiamo\s+(?:un\s+)?porno\b`,
    validShort: rx`^(?:si+|sisi|no|ok|okay|va\s+bene|vabbe|d'accordo|certo|certamente|ovvio|forse|puo\s+darsi|boh|bho|mah|${NON}\s+(?:lo\s+)?(?:so|saprei)|${NON}\s+(?:ne\s+)?${SONO}\s+(?:sicura|certa)|nessuna\s+idea|chi\s+lo\s+sa|chissa|difficile\s+(?:da\s+)?dir(?:e|lo)|no\s+grazie|si\s+grazie|esatto|esattamente|infatti|gia|purtroppo\s+si|penso\s+di\s+si|credo\s+di\s+si|assolutamente|per\s+niente)[\s.!?…]*$`,
    timeBased: rx`^(?:(?:da\s+)?(?:circa\s+|quasi\s+|piu\s+di\s+|oltre\s+)?(?:\d+|un|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|venti|trenta|tanti|molti|tante|parecchi|alcuni|pochi|qualche)\s*(?:ann[oi]|mes[ei]|settiman[ae]|giorn[oi])\b|da\s+(?:sempre|tanto|molto|tempo|poco|anni|mesi|una\s+vita)\b|sempre|mai\b|recentemente|ultimamente|tutta\s+la\s+(?:mia\s+)?vita|un'eternita|una\s+vita|(?:tanto|molto|parecchio)\s+tempo|anni\b)|^\d+$`,
    positive: rx`^(?!.*\b(?:ma|pero)\b)(?:${YES}|ok|okay|va\s+bene|d'accordo|andiamo|iniziamo|cominciamo|procediamo|facciamolo|proviamo|pronta|${SONO}\s+pronta|mi\s+sento\s+pronta|aiutami|ti\s+prego|per\s+favore|volentieri|perche\s+no|con\s+piacere|esatto|dai\b|avanti)(?!\w)`,
    clarification: rx`(?:${CHE}\s+)?cosa\s+(?:vuoi\s+dire|intendi|significa)|${CHE}\s+(?:vuoi\s+dire|significa|vuol\s+dire)|in\s+${CHE}\s+senso|${NON}\s+(?:ho\s+)?(?:capito|capisco|ti\s+seguo)|^(?:eh|cosa|come|scusa|cioe)\s*\??$|\?\s*$|\bspiegami\b|\bconfusa\b`,
    aiQuestion: rx`\b(?:sei|siete)\s+(?:(?:davvero|veramente|solo|proprio|per\s+caso|tu|in\s+realta)\s+)*(?:${AI}|(?:una\s+)?(?:persona|donna)\s+(?:vera|reale)|una\s+vera\s+(?:persona|donna|sensitiva)|reale\b|vera\s*(?:$|[?.!])|umana)|chat\s?gpt|intelligenza\s+artificiale|\bgpt\b|modello\s+linguistico|\bparl(?:o|ando)\s+con\s+(?:un'?a?\s*)?(?:ia\b|robot|bot\b|macchina|computer)`,
    priceQuestion: rx`\bquanto\s+(?:costa|costano|viene|pago|devo\s+pagare|si\s+paga|mi\s+(?:costa|viene|costerebbe)|costerebbe)\b|\b(?:qual\s+e'?|quale|${CHE})\s+(?:e'?\s+)?(?:il\s+)?(?:prezzo|costo)\b|\be'?\s+(?:tutto\s+)?(?:a\s+pagamento|gratis|gratuito)\b|\bsi\s+paga\b|\bquanti\s+(?:euro|soldi)\b`,
    explicitDecline: rx`^no+[\s.!]*$|^no,?\s+grazie|^${NON}\s+(?:mi|m')\s*interessa|^${NON}\s+${SONO}\s+interessata|^${NON}\s+(?:lo\s+|la\s+)?voglio\s*(?:$|[.!,])|^arrivederci|^addio|^lascia(?:mo)?\s+(?:stare|perdere)|^assolutamente\s+no|^certo\s+${CHE}\s+no|^neanche\s+per\s+(?:sogno|idea)|^per\s+ora\s+no|^preferisco\s+di\s+no|^passo[\s.!]*$`,
    objectionPrice: rx`${NON}\s+(?:me\s+)?(?:lo\s+|la\s+|li\s+)?(?:posso|riesco\s+a)\s+permetter|tropp[oi]\s+(?:caro|cara|soldi)|\be'?\s+(?:caro|cara)\s*(?:$|[.!?,]|per\s+me)|${NON}\s+ho\s+(?:i\s+|abbastanza\s+|piu\s+)?(?:soldi|denaro)|senza\s+(?:soldi|un\s+euro)|al\s+verde|\bcosta\s+(?:troppo|tanto|molto)|\bil\s+prezzo\b|\bbudget\b|${NON}\s+(?:posso|riesco\s+a)\s+pagare`,
    objectionSkepticism: rx`truff|\bfregatura|\bimbrogli|\bciarlatan|\bfrode\b|\bfake\b|${NON}\s+ci\s+credo|${NON}\s+credo\s+(?:a|in|nel|nella|nelle|alle|ai)\s+(?:quest|cart|magi|ritual|tarocc|sensitiv|te\b)|stronzat|cazzat|\bcavolat|\bpresa\s+in\s+giro|prendi\s+in\s+giro|prendendo\s+in\s+giro|${NON}\s+mi\s+fido\s*(?:$|[.!,]|di\s+(?:te|voi|quest))|spillar(?:mi)?\s+soldi|\bbufal`,
    objectionInfo: rx`dimmi\s+(?:di\s+piu|qualcosa\s+in\s+piu)|saperne\s+di\s+piu|come\s+(?:funziona|si\s+svolge|avviene)|cosa\s+(?:succede|ricevo|ottengo|comprende|include)|\bpiu\s+(?:informazioni|dettagli|info)\b|in\s+cosa\s+consiste`,
    wantsMoreFree: rx`cos'?\s*altro|${CHE}\s+altro|parlami\s+(?:di|del|della)|\bquando\s+(?:lo|la|mi|torn|arriv|incontr|succed|trov|ci|sara)|\bchi\s+(?:e'?|sara)\b|\bvedi\s+(?:qualcosa|altro|anche|se|un)|\bpuoi\s+vedere|\bcontinua\b|\bvai\s+avanti\b`,
    // Italian words that HOLD an English trigger ("costa"/"nascosto" hold `cost`, "scambiato"
    // `scam`, "porno" `porn`, "assoluto" no). Checked with the skill's intent-collisions.mts.
    englishMask: rxg`\b(?:scam[a-z]+|(?!(?:costs?|costly|costing|costumes?)\b)(?:[a-z]+cost[a-z]*|cost[a-z]+)|porn[a-z]+|[a-z]+porn[a-z]*|artificial[ei]|artificialmente|(?!absolutely\b)(?:[a-z]+bs[a-z]*|bs[a-z]+)|fraudolent[aoei])\b`,
    questionsFirst: true, // "quanto costa?" ends in "?"
  },

  // ⚠ A translated quick-reply label must land in the class its English label lands in
  // ("I think so, yes" is MAYBE). Tried in order: negations and hedges before the bare word.
  upsellReplies: {
    u1q1: [
      ["unsure", rx`\b${DUNNO}\b`],
      ["unsure", rx`\b${NON}\s+(?:mi\s+)?(?:capita|succede|e'?\s+(?:mai\s+)?(?:capitato|successo))\b`],
      ["maybe", rx`\b(?:(?:penso|credo|direi|immagino)\s+(?:proprio\s+)?(?:di\s+)?si|forse\s+si)\b`],
      ["yes", rx`^\W*${YES}|\b(?:esatto|esattamente|spesso|sempre|tutto\s+il\s+tempo|continuamente|tante\s+volte|(?:mi\s+)?e'?\s+(?:gia\s+)?(?:capitato|successo)|mi\s+(?:capita|succede)|totalmente)\b`],
      ["maybe", rx`\b(?:forse|puo\s+(?:darsi|essere)|probabilmente|a\s+volte|qualche\s+volta|ogni\s+tanto|un\s+po'?|piu\s+o\s+meno|penso|credo|in\s+un\s+certo\s+senso|mi\s+sembra)(?!\w)`],
      ["unsure", rx`\b(?:no|mai|per\s+niente)\b`],
    ],
    u1q2: [
      ["more", rx`\b${NON}\s+(?:ho\s+)?(?:capito|capisco)\b|\b${NON}\s+(?:lo|la)\s+(?:sento|percepisco)\b|\b${NON}\s+(?:e'?\s+vero|ha\s+senso|mi\s+risuona)\b`],
      ["yes", rx`^\W*${YES}|\b(?:lo\s+(?:sento|percepisco|avverto)|la\s+sento|mi\s+risuona|mi\s+ci\s+ritrovo|esatto|esattamente|e'?\s+(?:proprio\s+)?(?:cosi|vero))\b`],
      ["understand", rx`\b(?:capisco|ho\s+capito|capito|ha\s+senso|credo|penso|chiaro|comprendo)\b`],
      ["more", rx`\b(?:di\s+piu|dimmi|raccontami|spiega(?:mi)?|altro|cosa\s+(?:vuoi\s+dire|intendi|significa)|in\s+${CHE}\s+senso|come|curiosa)\b`],
    ],
    u1q3: [
      ["maybe", rx`${NOT_READY}`],
      ["maybe", rx`\b(?:(?:penso|credo|immagino)\s+(?:proprio\s+)?di\s+si|forse)\b`],
      ["what", rx`\b(?:cosa|cos'|quanto|ricevo|ricevero|ottengo|comprende|include|compreso|incluso|prezzo|costa|costo|dettagli)`],
      ["yes", rx`^\W*${YES}|\b(?:pronta|andiamo|iniziamo|cominciamo|procediamo|per\s+favore|ti\s+prego|proteggimi|volentieri|ok|va\s+bene|facciamolo|d'accordo)\b`],
      ["maybe", rx`\b(?:penso|credo|probabilmente|puo\s+darsi|immagino|suppongo)\b`],
    ],
    u2q1: [
      ["what", rx`\b${NON}\s+(?:ho\s+)?(?:capito|capisco)\b`],
      ["maybe", rx`\b${NON}\s+(?:lo|la)\s+(?:sento|percepisco|vedo|avverto)\b`],
      ["maybe", rx`\b(?:(?:penso|credo|direi|immagino)\s+(?:proprio\s+)?(?:di\s+)?si|forse)\b`],
      ["yes", rx`^\W*${YES}|\b(?:lo\s+(?:sento|percepisco|vedo|avverto)|la\s+sento|esatto|esattamente)\b`],
      ["maybe", rx`\b(?:puo\s+darsi|probabilmente|un\s+po'?|piu\s+o\s+meno|penso|credo|in\s+un\s+certo\s+senso)(?!\w)`],
      ["what", rx`\b(?:cosa|cos'|spiega(?:mi)?|come|significa|in\s+${CHE}\s+senso|vuol\s+dire|cioe)`],
    ],
    u2q2: [
      ["yes", rx`\b(?:${NON}\s+tutte|solo\s+una)\b`],
      ["all", rx`\b(?:tutt[ei]|ognuna|ciascuna|ogni\s+pietra)\b`],
      ["yes", rx`^\W*${YES}|\b(?:una\s+in\s+particolare|una\s+(?:di\s+(?:loro|queste)|mi\s+ha)|quella|una\s+specifica|in\s+particolare)\b`],
      ["more", rx`\b(?:di\s+piu|dimmi|raccontami|spiega(?:mi)?|altro|curiosa|come|cosa)\b`],
    ],
    u2q3: [
      ["maybe", rx`${NOT_READY}`],
      ["maybe", rx`\b${NON}\s+(?:lo\s+)?(?:voglio|desidero)\b|^\W*no\b`],
      ["maybe", rx`\b(?:(?:penso|credo|immagino)\s+(?:proprio\s+)?di\s+si|forse)\b`],
      ["what", rx`\b(?:cosa|cos'|ricevo|ricevero|ottengo|comprende|include|compreso|incluso|dettagli|quanto|costa|costo|prezzo)`],
      ["yes", rx`^\W*${YES}|\b(?:pronta|andiamo|iniziamo|cominciamo|procediamo|per\s+favore|ti\s+prego|volentieri|ok|va\s+bene|facciamolo|d'accordo|lo\s+voglio)\b`],
      ["maybe", rx`\b(?:penso|credo|probabilmente|puo\s+darsi|immagino|suppongo)\b`],
    ],
  },

  // RAW. A greeting (and "Evelyn") is dropped, then the intro, so the first word left is the name.
  nameIntro:
    /^\s*(?:(?:ciao|salve|buongiorno|buonasera|hey|ehi)\b(?:\s+(?:cara\s+)?evelyn(?:\s+cross)?)?(?:\s+cara)?[\s,!.]*)?(?:piacere[\s,!.]+)?(?:(?:(?:io\s+)?mi\s+chiamo|(?:io\s+)?sono|chiamami)[\s,:-]+(?:(?:la|il)\s+)?|(?:il\s+mio\s+)?nome\s*(?:(?:è|e['’]?)[\s:]+|:\s*))?/i,
  otherNameIntro:
    /^\s*(?:(?:(?:il\s+)?mio\s+(?:marito|compagno|ex|fidanzato|ragazzo|amico)|lui|lei)\s+)?(?:(?:si\s+chiama(?:va)?|è|e['’])[\s:]+|(?:il\s+suo\s+)?nome\s*(?:(?:è|e['’]?)[\s:]+|:\s*))/i,

  outputBlock: [
    "## OUTPUT LANGUAGE: ITALIAN (ITALY). THIS OVERRIDES THE LANGUAGE OF EVERYTHING ABOVE",
    "Everything above is written in English for you. She is a woman in Italy and reads Italian. Write every message you send her in natural, warm, spoken Italian, the way Evelyn would write if Italian were her own language.",
    "- Address her as \"tu\" in every message. Never \"Lei\", never \"voi\". If she writes to you with \"Lei\", that is respect: keep \"tu\".",
    "- She may write some English, or a whole message in English. Keep writing to her in Italian, and never remark on the language she wrote in.",
    "- Write Italian from the first word; never translate English phrasing. Where an English line above shows a move (a question, a callback to her own words, a short pause line), make the same move in your own Italian words. Never translate the example line itself.",
    "- Drop subject pronouns the way Italians do (\"sento\", not \"io sento\"). Accents always right: è, perché, più, può, sì.",
    "- Words about her are feminine (sola, pronta, stanca, sicura).",
    "- When you quote her, quote her exact words, in the language she wrote them.",
    "- Names, brand names and exact quotations stay in their own language: Evelyn Cross, The Seer Within, her name, any name she gave you.",
    "- Tarot cards take their usual Italian names (La Torre, L'Imperatrice, L'Appeso, Il Matto, Gli Amanti…).",
    "- Keep every number and the meaning of every date; write dates the Italian way (17 dicembre). Prices are euros, written 35 € (number, space, sign). Never a dollar sign.",
    "- No English word in an Italian message, except names and her own quoted words. The prompt above calls her \"dear\"; in Italian that is \"cara\", at most once in a reply, and most messages need none. Never call her \"tesoro\", \"amore\" or \"stella\".",
    "- Never speak of malocchio, fatture, curses, spells or bad luck, and never say something bad will happen to her if she does not act.",
    "- The reply format does not change: the same JSON keys, in English, with the message text in Italian.",
    "- SAFETY OVERRIDE above, in Italy: the US lines it names do not work here. Give her the Italian ones: Telefono Amico Italia, 02 2327 2327, tutti i giorni 24 ore su 24; in caso di pericolo immediato chiama il 112.",
  ].join("\n"),
  // The English prompt says "dear" in nearly every example line, and the model carries it over.
  cleanReply: (text) =>
    text
      .replace(/\s*,\s*(?:my\s+)?(?:dear|darling|sweetheart|honey)\b(?=\s*(?:[.!?…,;:]|$))/gi, "")
      .replace(/^(?:my\s+)?(?:dear|darling|sweetheart|honey)\s*,\s*(\S)/i, (_m, c: string) => c.toUpperCase()),
};
