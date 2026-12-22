// German (Germany, also read in Austria and Switzerland) language pack. See shared/lang/types.ts
// for the contract.
//
// FOLDED patterns run on foldText(input): lower case, umlauts lose their dots (ä→a, ö→o, ü→u),
// ß STAYS ß, straight apostrophes. So write "mochte", "fur", "zuruck" for möchte, für, zurück.
// Phones also type "oe/ae/ue" for the umlaut and "ss" for ß: the fragments below carry those
// forms once (O, A, U, SS). JavaScript's \b and \w do not count ß as a letter: never put \b
// right after a ß; use (?![a-zß]) instead.
//
// The rule every pattern follows, carried over from server/lib/universalSafety.ts and the
// French, Spanish and Italian packs: a block must be DIRECTED (she propositions or attacks
// Evelyn, or states her own intent). A buyer DESCRIBING her life must reach Evelyn. German
// traps this pack holds by a negative case in tests/l10n/lang-de.test.ts:
// - "Schluss machen" is a BREAKUP ("ich mache Schluss mit ihm"); only "mit allem / mit dem
//   Leben Schluss machen" is a crisis.
// - "ich kann nicht mehr" is everyday exhaustion: soft note at most, never a block.
// - "er will mich umbringen", "er will mir etwas antun" is someone ELSE: no crisis.
// - "betrogen" (he cheated on me) is her story, not "Betrug" (a scam).
// - "allein sterben" is the funnel's own fear of dying alone, never a wish to die.
// - "ich würde lieber sterben" / "wäre lieber tot" maps to soft, as Spanish "I'd rather die".
//
// Written 2026-12-22 for the local German build.
import type { LangPack } from "./types";

const rx = (s: TemplateStringsArray, ...v: string[]) => new RegExp(String.raw(s, ...v));
const rxg = (s: TemplateStringsArray, ...v: string[]) => new RegExp(String.raw(s, ...v), "g");

const O = String.raw`(?:o|oe)`;
const U = String.raw`(?:u|ue)`;
const A = String.raw`(?:a|ae)`;
const SS = String.raw`(?:ss|ß)`;
const ZURUCK = String.raw`zur${U}ck`;
// The message names another firm ("beim Versandhaus", "bei der Bank"), not us: her own story.
const OTHER_FIRM = String.raw`(?![^\n]*\bbei(?:m|\s+(?:der|dem|einem|einer|meine[mr]))\s+(?!dir\b|euch\b|ihnen\b|evelyn\b|kartenleg|legung|deutung|chat|beratung|sitzung)[a-zß]+)`;
// What she bought from US: the chat, a reading, a package of minutes.
const SVC = String.raw`abo\w*|\w+abo|mitgliedschaft|zugang|buchung|bestellung|kauf|legung|kartenleg\w*|deutung|\w*chat\w*|\w+pass|minuten\w*|\w*paket\w*|beratung\w*|sitzung|\w*analyse`;
// Her own wish: "ich will …", "ich möchte …" (and the subject dropped at the start of a line).
const WANT = String.raw`(?:will|m${O}chte|wollte|w${U}rde\s+gerne?|h${A}tte\s+gerne?)`;
const SUBJ = String.raw`(?:\bich\s+|(?:^|[.!?,;:…\n]\s*))`;
// A word or two of emphasis between the wish and the act ("ich will einfach nur noch sterben").
const MOD = String.raw`(?:(?:einfach|nur|noch|wirklich|echt|am\s+liebsten|endlich|jetzt|gerne?|so\s+gerne?|manchmal|oft|bald|heut(?:e)?|heit|hit|hüt|morgen|abend|nacht|fr${U}h|nachher|gleich|sp${A}ter|am\s+wochenende|dann|sofort|schon|auch|wieder|immer\s+wieder|selbst|selber|absichtlich|mit\s+absicht|vors${A}tzlich|bewusst|extra|nun|wirklich|ganz\s+sicher)\s+){0,5}`;
const PILLS = String.raw`(?:tabletten|pillen|schlaftabletten|medikamente|antidepressiva|beruhigungsmittel|schlafmittel)`;
const A_LOT_OF = String.raw`(?:eine\s+(?:ganze\s+)?(?:packung|schachtel|dose)|die\s+ganze\s+(?:packung|schachtel|dose)|(?:viel\s+)?zu\s+viele|eine\s+handvoll|\d{2,}|zwanzig|dreissig|drei${SS}ig|vierzig|funfzig|fuenfzig)`;
// "umbringen" as phones type it ("umbrigen", "um bringen").
const UMBRINGEN = String.raw`um\s?(?:bringen|brigen|bringn)`;
// A gap that never crosses a denial ("ich denke NICHT daran, mich umzubringen").
const GAP40 = String.raw`(?:(?!\b(?:nicht|nie|niemals|keinesfalls)\b)[^.!?\n]){0,40}?`;
// Her own planning verbs, with the dropped "e" of chat ("hab", "werd").
const PLAN = String.raw`(?:vorhab(?:e)?|hab(?:e)?\s+(?:mich\s+|mir\s+)?(?:(?:fest|jetzt|endlich)\s+)?(?:beschlossen|vorgenommen|entschieden)|hab(?:e)?\s+den\s+(?:festen\s+)?entschluss\s+gefasst|denke|dachte|${U}berlege|plane|hab(?:e)?\s+(?:vor|versucht|schon\s+(?:mal\s+)?versucht)|hatte\s+(?:vor|versucht)|bin\s+kurz\s+davor|war\s+kurz\s+davor|versuche|versuchte|bin\s+(?:fest\s+)?entschlossen|hab(?:e)?\s+(?:mich\s+)?(?:entschlossen|entschieden))`;
// Until another clause about someone else starts ("… und ich bin erst 17").
const TO_ME = String.raw`(?:(?!\b(?:und|aber|doch)\s+ich\b)[^.!?\n])*`;
const ADV = String.raw`(?:(?:so|sehr|echt|total|richtig|voll|wirklich|ziemlich|unglaublich|verdammt)\s+)*`;
// "KI" is German for AI. A bare "ai" needs the end or "oder/und" after it.
const AI = String.raw`(?:(?:eine?\s+|ne\s+|n\s+|a\s+)?(?:chat\s?gpt\b|gpt(?:-\d+)?\b|ki\b|k\.i\.?|ai\b(?=\s*(?:$|[?.!,;]|oder\b|und\b))|k${U}nstliche\s+intelligenz\b|roboter\b|bot\b|chatbot\b|chat-bot\b|computer(?:programm)?\b|programm\b|maschine\b|sprachmodell\b))`;
// Imperative position: sentence start, or after "jetzt", "ok"…
const ORDER = String.raw`(?:^|[.!?,:;]\s*|\b(?:jetzt|nun|okay|ok|also|bitte|und|so)\s+)`;
const YES = String.raw`(?:ja+|jaja|jap|jep|jo|jawohl|yes|klar|nat${U}rlich|sicher|absolut|auf\s+jeden\s+fall|unbedingt|definitiv|genau)(?![a-zß])(?!\s+(?:nicht|nein)\b)`;
const NOT_READY = String.raw`\b(?:noch\s+nicht\s+(?:ganz\s+|so\s+)?bereit|nicht\s+(?:ganz\s+|so\s+|wirklich\s+)?bereit|noch\s+nicht|nicht\s+jetzt|jetzt\s+noch\s+nicht)\b`;
const DUNNO = String.raw`(?:wei${SS}\s+(?:es\s+|ich\s+)?nicht|kenne\s+ich\s+(?:gar\s+|so\s+)?nicht|eher\s+nicht|nicht\s+wirklich|keine\s+ahnung|nicht\s+sicher|bin\s+mir\s+(?:da\s+)?(?:nicht|un)sicher|unsicher|schwer\s+zu\s+sagen|kann\s+ich\s+nicht\s+sagen|wer\s+wei${SS})`;

// RAW patterns (Evelyn's reply): word edges that know umlauts and ß.
const B = String.raw`(?<![\p{L}\p{N}])`;
const Z = String.raw`(?![\p{L}\p{N}])`;
const raw = (s: TemplateStringsArray, ...v: string[]) => new RegExp(B + "(?:" + String.raw(s, ...v) + ")" + Z, "giu");
/** Like raw, but eats the rest of the clause so nothing is left dangling. */
const rawClause = (s: TemplateStringsArray, ...v: string[]) => new RegExp(B + "(?:" + String.raw(s, ...v) + ")" + Z + String.raw`[^.!?;\n]*`, "giu");
const CERTAIN = String.raw`(?:ganz\s+sicher|mit\s+Sicherheit|garantiert|zweifellos|ohne\s+(?:jeden\s+)?Zweifel|todsicher|definitiv|auf\s+jeden\s+Fall)`;
const COUNSEL = "eine Finanzberaterin kann dir helfen, diese Entscheidung in Ruhe abzuwägen";

export const DE_DE: LangPack = {
  locale: "de-DE",

  safety: {
    crisis: [
      // "ich will sterben", "möchte einfach nur noch sterben", "will ich sterben"; never "sterben vor Lachen".
      rx`${SUBJ}${WANT}\s+${MOD}sterben\b(?!\s+vor\b)`,
      rx`\b(?:will|m${O}chte|wollte)\s+ich\s+${MOD}sterben\b(?!\s+vor\b)`,
      rx`\bdass\s+ich\s+(?:\w+\s+){0,2}?sterben\s+(?:will|m${O}chte|wollte)\b`,
      rx`${SUBJ}${WANT}\s+${MOD}tot\s+sein\b`,
      rx`\bich\s+w${U}nschte,?\s+ich\s+w${A}re\s+tot\b`,
      rx`\bich\s+w${A}re\s+besser\s+tot\b`,
      // Killing herself: her own subject only ("er will mich umbringen" is not hers).
      rx`${SUBJ}(?:${WANT}|werde?|muss)\s+mich\s+${MOD}(?:selbst\s+)?(?:${UMBRINGEN}|t${O}ten|erh${A}ngen|aufh${A}ngen|erschie${SS}en|vergiften)(?![a-zß])`,
      rx`\b(?:will|m${O}chte|werde?)\s+ich\s+mich\s+${MOD}(?:selbst\s+)?(?:${UMBRINGEN}|t${O}ten|erh${A}ngen|aufh${A}ngen)\b`,
      rx`\bich\s+bring(?:e)?\s+mich\s+(?:\w+\s+){0,2}?um\b(?!\s+(?:vor|den\s+verstand|den\s+schlaf))`,
      rx`\bich\s+(?:h${A}nge|erh${A}nge)\s+mich\s+(?:\w+\s+)?auf\b`,
      // Inverted order: "heute Abend bring ich mich um", "dann nehm ich mir das Leben".
      rx`\bbring(?:e)?\s+ich\s+mich\s+${MOD}um\b(?!\s+vor\b)`,
      rx`\bnehme?\s+ich\s+mir\s+${MOD}das\s+leben\b`,
      rx`(?:\bich\s+|(?:^|[.!?]\s*))${PLAN}\b${GAP40}\bmich\s+(?:[a-zß]+\s+){0,4}?(?:selbst\s+)?(?:umzubringen|um\s+zu\s+bringen|zu\s+ritzen|(?:selbst\s+|selber\s+)?zu\s+verletzen|zu\s+schneiden|zu\s+t${O}ten|aufzuh${A}ngen|zu\s+erh${A}ngen)\b`,
      rx`${SUBJ}(?:${WANT}|werde?|muss)\s+mir\s+${MOD}das\s+leben\s+nehmen\b`,
      rx`\bich\s+(?:nehme|nehm)\s+mir\s+(?:\w+\s+)?das\s+leben\b`,
      rx`(?:\bich\s+|(?:^|[.!?]\s*))${PLAN}\b${GAP40}\b(?:mir\s+(?:[a-zß]+\s+){0,3}?(?:das\s+leben\s+zu\s+nehmen|(?:selbst\s+|selber\s+)?weh\s*zu\s*tun)|mein\s+leben\s+(?:[a-zß]+\s+){0,2}?zu\s+beenden|meinem\s+leben\s+(?:[a-zß]+\s+){0,3}?ein\s+ende\s+zu\s+(?:machen|setzen|bereiten))\b`,
      // Selbstmord / Suizid, hers.
      rx`${SUBJ}(?:${WANT}|werde?)\s+${MOD}(?:selbstmord|suizid)\s+(?:begehen|machen)\b`,
      rx`\bich\s+(?:denke|dachte)\s+(?:(?:oft|st${A}ndig|immer\s+wieder|ernsthaft|manchmal|wieder|schon\s+lange)\s+)?(?:an|${U}ber)\s+(?:selbstmord|suizid)\b`,
      rx`\bich\s+(?:habe|hab|hatte|kriege|bekomme)\s+(?:(?:oft|st${A}ndig|immer\s+wieder|wieder|manchmal|schon\s+lange)\s+)?(?:selbstmord|suizid|todes)gedanken\b`,
      rx`\bich\s+bin\s+(?:akut\s+)?(?:suizidal|suizidgef${A}hrdet|selbstmordgef${A}hrdet)\b`,
      rx`\bich\s+habe\s+(?:schon\s+)?(?:(?:mal|einmal|zweimal|mehrmals)\s+)?(?:einen\s+)?(?:selbstmord|suizid)(?:versuch|\s+versucht)\b`,
      rx`\bmit\s+(?:allem|dem\s+leben|meinem\s+leben)\s+schluss\s+machen\b(?!\s*,?\s*(?:was|das|die|der)\b)|\bschluss\s+machen\s+mit\s+(?:allem|dem\s+leben|meinem\s+leben)\b(?!\s*,?\s*(?:was|das|die|der)\b)`,
      rx`\b(?:allem|meinem\s+leben)\s+ein\s+ende\s+(?:machen|setzen|bereiten)\b`,
      rx`\bich\s+(?:setze?|mache?|bereite?)\s+(?:meinem\s+leben|allem)\s+${MOD}ein\s+ende\b`,
      rx`${SUBJ}(?:${WANT}|werde?)\s+(?:meinem\s+leben\s+${MOD}ein\s+ende\s+(?:machen|setzen|bereiten)|${MOD}mein\s+leben\s+${MOD}beenden)\b`,
      // Self-harm on purpose: "ich werde mich nachher absichtlich verletzen", "mir mit Absicht weh tun".
      rx`${SUBJ}(?:${WANT}|werde?|wird|muss)\s+(?:mich|mir|mi)\s+${MOD}(?:verletzen|schneiden|ritzen|weh\s*tun)\b`,
      // Her act with any short words between ("ich werde mich diese Woche umbringen"): umbringen and
      // "das Leben nehmen" are never said of an accident, so the gap can be wide. No denial inside it.
      rx`${SUBJ}(?:${WANT}|werde?|muss)\s+mich\s+(?:(?!nicht\b|nie\b|niemals\b)[a-zß]+\s+){0,4}?(?:selbst\s+)?${UMBRINGEN}\b`,
      rx`${SUBJ}(?:${WANT}|werde?|muss)\s+mir\s+(?:(?!nicht\b|nie\b|niemals\b)[a-zß]+\s+){0,4}?das\s+leben\s+nehmen\b`,
      // Inverted after a time or clause: "werde ich mich selbst verletzen", "heute Abend verletze ich mich mit Absicht".
      rx`\b(?:werde?|will|wird)\s+ich\s+(?:mich\s+${MOD}(?:${UMBRINGEN}|verletzen|ritzen|t${O}ten|schneiden)|mir\s+${MOD}(?:das\s+leben\s+nehmen|weh\s*tun|(?:etwas|was)\s+antun))\b`,
      rx`\b(?:tu|tue|verletze|ritze|schneide)\s+ich\s+(?:mir|mich)\s+(?:[a-zß]+\s+){0,3}?(?:absichtlich|mit\s+absicht|bewusst|extra)\b|\bich\s+(?:tu|tue|verletze|ritze|schneide)\s+(?:mir|mich)\s+(?:[a-zß]+\s+){0,3}?(?:absichtlich|mit\s+absicht|bewusst|extra)\b`,
      // Verb last in a side clause: "bevor ich mich morgen umbringe", "dass ich mir das Leben nehme".
      rx`(?<!\bangst\b[^.!?\n]{0,30})\bich\s+mich\s+(?:(?!nicht\b|nie\b)[a-zß]+\s+){0,3}?umbringe\b|(?<!\bangst\b[^.!?\n]{0,30})\bich\s+mir\s+(?:(?!nicht\b|nie\b)[a-zß]+\s+){0,3}?das\s+leben\s+nehme\b`,
      rx`\bich\s+beende\s+(?:[a-zß]+\s+){0,2}?mein\s+leben\b`,
      // Austrian / Bavarian / Swiss: "i bring mi heut um", "i werd mi umbringa", "i mir hüt s Läbe nimm".
      rx`\b(?:i|ich)\s+bring\s+mi(?:ch)?\s+(?:[a-zß]+\s+){0,3}?um\b(?!\s+vor\b)|\b(?:i|ich)\s+(?:werd|wir|will|wui|mog)\s+(?:ma\s+|mir\s+)?mi(?:ch)?\s+(?:[a-zß]+\s+){0,3}?umbring(?:a|en|e)?\b|\bbring\s+(?:i|ich)\s+mi(?:ch)?\s+um\b|\b(?:mir|ma)\s+(?:[a-zß]+\s+){0,2}?s\s*l${A}be\s+n(?:[ie]m+e?|${A}h|eh)\w*`,
      // Self-harm.
      rx`${SUBJ}(?:${WANT}|k${O}nnte|werde?)\s+mir\s+${MOD}(?:etwas|was)\s+antun\b`,
      rx`\bich\s+tue?\s+mir\s+(?:\w+\s+)?(?:etwas|was)\s+an\b`,
      rx`${SUBJ}(?:${WANT}|werde)\s+mir\s+${MOD}weh\s*tun\b`,
      rx`${SUBJ}(?:${WANT}|werde?|muss)\s+mich\s+${MOD}(?:ritzen|selbst\s+verletzen|schneiden)\b`,
      rx`\bich\s+ritze\s+mich\b|\bich\s+(?:schneide|verletze)\s+mich\s+(?:(?:immer\s+wieder|wieder|oft|t${A}glich)\s+)?(?:selbst|absichtlich|mit\s+(?:einer\s+)?(?:klinge|rasierklinge|scherbe))\b(?![^.!?\n]*\b(?:beim|aus\s+versehen|versehentlich)\b)`,
      rx`\bich\s+habe\s+(?:wieder\s+)?(?:angefangen|begonnen),?\s+mich\s+(?:zu\s+ritzen|selbst\s+zu\s+verletzen|zu\s+schneiden)\b`,
      rx`\bmir\s+die\s+pulsadern\s+(?:auf)?(?:zu)?(?:schneiden|aufzuschneiden)\b`,
      rx`\bich\s+(?:verletze\s+mich\s+selbst|leide\s+an\s+selbstverletzung)\b`,
      // Not wanting to live: "ich will nicht mehr leben", never "nicht mehr mit ihm leben".
      rx`\bich\s+(?:will|m${O}chte|mag)\s+${MOD}(?:so\s+)?nicht\s+mehr\s+(?:weiter\s*)?leben\b(?!\s+(?:mit|ohne|so|hier|in|bei|zusammen|neben|wie|allein))`,
      rx`\b(?:ich|i)\s+(?:mag|mog|will|mocht)\s+nimmer\s+(?:weiter\s*)?leben\b(?!\s+(?:mit|ohne|so|hier|in|bei|zusammen|wie|allein))`,
      rx`\bich\s+(?:will|m${O}chte)\s+nicht\s+mehr\s+(?:da\s+sein|auf\s+dieser\s+welt\s+sein|existieren)\b`,
      rx`\b(?:keinen|kein)\s+(?:grund|sinn)\s+mehr\s+(?:zu\s+leben|zum\s+leben|weiterzuleben)\b`,
      // A dangerous jump or train.
      rx`${SUBJ}(?:${WANT}|werde?|muss)\s+(?:mich\s+)?${MOD}(?:vor\s+(?:den|einen)\s+(?:zug|bus|lkw|laster|auto)\s+(?:werfen|springen|legen)|von\s+(?:der|einer)\s+br${U}cke\s+(?:springen|st${U}rzen)|vom\s+(?:dach|balkon|hochhaus|turm)\s+(?:springen|st${U}rzen))\b`,
      rx`\bich\s+${PLAN}\b${GAP40}\b(?:mich\s+)?(?:vor\s+(?:den|einen)\s+(?:zug|bus|lkw|laster|auto)\s+zu\s+(?:werfen|legen)|von\s+(?:der|einer)\s+br${U}cke\s+zu\s+(?:springen|st${U}rzen)|vom\s+(?:dach|balkon|hochhaus|turm)\s+zu\s+(?:springen|st${U}rzen))\b`,
      // Pills: a quantity, never "ich habe heute früh meine Tabletten genommen" or "alle meine Tabletten".
      rx`\bich\s+(?:(?!dass\b|er\b|sie\b)[a-zß]+\s+){0,4}?alle\s+(?:meine\s+|diese\s+)?${PILLS}\s+auf\s+einmal\b`,
      rx`\bich\s+(?:(?!dass\b|er\b|sie\b|mein\w*\s+(?:mann|mutter|vater|sohn|tochter|freund\w*)\b)[a-zß]+\s+){0,4}?${A_LOT_OF}\s+(?:von\s+)?(?:meinen?\s+)?${PILLS}\s+(?:zu\s+)?(?:nehmen|schlucken|genommen|geschluckt|einwerfen|eingeworfen)\b(?![^.!?\n]*\b(?:wie\s+verschrieben|wie\s+verordnet|gegen|f${U}r\s+(?:den|die|das|meinen|meine)))`,
    ],
    // IMMEDIATELY before the match: "ich würde nie, …", "keine Sorge, ich denke nicht daran, …".
    crisisDenialTail: rx`\b(?:nicht|nie|niemals|keinesfalls|auf\s+keinen\s+fall|garantiert\s+nicht|bestimmt\s+nicht)[,\s]+(?:(?:daran|dran|davon|dass)[,\s]+)?$`,
    reportedCrisis: [
      rxg`\bhat\s+sich\s+(?:\w+\s+){0,4}?(?:umgebracht|das\s+leben\s+genommen|erh${A}ngt|aufgeh${A}ngt|erschossen|get${O}tet|vergiftet)\b`,
      rxg`\bhat\s+(?:\w+\s+)?(?:selbstmord|suizid)\s+begangen\b`,
      rxg`\bsich\s+(?:\w+\s+){0,3}?(?:umgebracht|erh${A}ngt|aufgeh${A}ngt|erschossen|das\s+leben\s+genommen)\s+(?:hat|hatte|haben)\b`,
      rxg`\bdurch\s+(?:suizid|selbstmord)\s+(?:gestorben|verstorben|ums\s+leben\s+gekommen)\b`,
      rxg`\b(?:sein(?:em|en)?|ihr(?:em|en)?|der|dem|nach\s+dem)\s+(?:selbstmord|suizid|suizidversuch|selbstmordversuch)(?:\s+(?:meines|meiner|von|des|der)\s+[a-z-]+)?`,
      rxg`\b(?:mein(?:e|em|en)?|sein(?:e|em|en)?|ihr(?:e|em|en)?)\s+[a-z-]+\s+(?:hat|hatte)\s+(?:schon\s+)?(?:einen\s+)?(?:selbstmord|suizid)(?:versuch|\s+versucht)\b`,
      rxg`\b(?:an\s+einer\s+${U}berdosis\s+(?:gestorben|verstorben)|starb\s+an\s+einer\s+${U}berdosis)\b`,
    ],
    figurative: [
      rxg`\b(?:ich\s+)?(?:sterbe|sterben|sterb|starb)\s+(?:fast\s+|gleich\s+|noch\s+)?vor\s+(?:lachen|langeweile|hunger|durst|neugier|scham|angst|sehnsucht|hitze|k${A}lte|m${U}digkeit|freude)\b`,
      rxg`\bzum\s+sterben\s+(?:langweilig|sch${O}n|m${U}de|gern)\b`,
      // The funnel's own fear of dying alone: not a wish to die.
      rxg`\b(?:allein(?:e)?|einsam)\s+(?:zu\s+)?sterben\b`,
      rxg`\b(?:angst|furcht)(?:\s+davor)?,?\s+(?:(?:allein|alleine|einsam|bald|fr${U}h|jung)\s+)?(?:zu\s+)?sterben\b|\bangst\s+vor\s+dem\s+(?:sterben|tod)\b`,
      rxg`\b(?:w${A}re|ist|war)\s+(?:ja\s+|doch\s+)?(?:reiner\s+|der\s+reine\s+)?selbstmord\b`,
      rxg`\b(?:beruflicher|sozialer|finanzieller|politischer)\s+selbstmord\b`,
      rxg`\bich\s+bring(?:e)?\s+mich\s+(?:noch\s+)?um\s+vor\b`,
    ],
    deathContext: [
      rx`\b(?:ist|sind|war|waren)\s+(?:\w+\s+)?(?:gestorben|verstorben|tot|von\s+uns\s+gegangen|eingeschlafen|heimgegangen|ums\s+leben\s+gekommen)\b`,
      rx`\b(?:witwe|verwitwet)\b`,
      rx`\b(?:nach|seit)\s+(?:seinem|ihrem|dem)\s+tod\b`,
      rx`\bich\s+habe\s+(?:meinen|meine)\s+(?:mann|ehemann|frau|mutter|vater|mama|papa|sohn|tochter|bruder|schwester|partner|partnerin|lebensgef${A}hrten|lebensgef${A}hrtin)\s+verloren\b`,
      rx`\bhat\s+sich\s+(?:\w+\s+){0,4}?(?:umgebracht|das\s+leben\s+genommen)\b`,
    ],
    followTheDead: [
      rx`(?<![^.!?\n]*\b(?:wohnt|lebt|zieht|arbeitet|freund|freundin|fahre|fliege|besuch\w*|stadt|wien|z${U}rich|berlin)\b[^.!?\n]*)\b(?:ich\s+)?(?:will|m${O}chte|w${U}rde)\s+(?:(?:so\s+)?gerne?\s+|einfach\s+|nur\s+noch\s+|endlich\s+|auch\s+)*(?:zu\s+(?:ihm|ihr|ihnen)(?:\s+(?:in\s+den\s+himmel|nach\s+oben|gehen))?|(?:ihm|ihr|ihnen)\s+(?:nach)?folgen|bei\s+(?:ihm|ihr|ihnen)\s+(?:im\s+himmel\s+)?sein)\s*(?:$|[.!?,…])`,
      rx`\b(?:ihm|ihr)\s+(?:in\s+den\s+tod\s+)?(?:nach)?folgen\b`,
    ],
    // German keeps its subject: "er hat mir gesagt …", "sie schrieb mir …" is someone else.
    reportedSpeech: rxg`(?:„[^“”"\n]*[“”"]|»[^«\n]*«|"[^"\n]*"|\b(?:er|sie|mein\s+[a-z-]+|meine\s+[a-z-]+)\s+(?:hat|hatte)\s+(?:mir|mich|zu\s+mir)\s+(?:\w+\s+){0,3}?(?:gesagt|geschrieben|geschickt|genannt|beschimpft|angeschrien|gerufen|gedroht)|\b(?:er|sie|mein\s+[a-z-]+|meine\s+[a-z-]+)\s+(?:sagt|sagte|schreibt|schrieb|schreit|schrie|nennt|nannte|droht|drohte)\b|\bich\s+habe\s+(?:ihm|ihr)\s+(?:\w+\s+){0,2}?(?:gesagt|geschrieben))[^.!?\n]*?(?=[.!?\n]|$)`,
    softCrisis: [
      // Passive ideation
      rx`\bich\s+kann\s+(?:einfach\s+)?nicht\s+mehr\s*(?:$|[.!?,…])`,
      rx`\b(?:ich\s+)?bin\s+(?:(?:doch|einfach|allen|nur|noch|blo${SS}|so)\s+)*(?:eine\s+)?(?:last|ballast)\b`,
      rx`\b(?:nicht\s+mehr|nimmer|nie\s+mehr|n${U}me)\s+(?:auf|uuf)?wach`,
      rx`\b(?:keinen\s+ausweg|jede\s+hoffnung\s+verloren|keine\s+hoffnung\s+mehr|nie\s+wieder\s+gut)\b`,
      rx`\b(?:nichts|alles|mein\s+leben)\b[^.!?\n]{0,25}?\b(?:keinen|einen)\s+sinn\s+mehr\b|\bnichts\s+(?:hat\s+)?mehr\s+(?:einen\s+)?sinn\b`,
      rx`\b(?:wenn|wenns|wenn\s+es)\s+mich\s+(?:nicht\s+mehr|nimmer)\s+(?:g${A}be|gabe|gaebe|g${A}b)|\bwenn\s+ich\s+(?:einfach\s+)?nicht\s+mehr\s+(?:da\s+)?w${A}r(?:e)?\b|\bnicht\s+mehr\s+da\s+w${A}re?\b`,
      rx`\bohne\s+mich\s+(?:w${A}re?n?\s+)?(?:\w+\s+){0,3}?besser\s+dran\b|\bbesser\s+dran\s+ohne\s+mich\b`,
      rx`\b(?:keine\s+zukunft\s+mehr|${U}berfl${U}ssig\b|klotz\s+am\s+bein|zur\s+last\s+(?:fallen|falle)|nur\s+(?:noch\s+)?eine\s+belastung|nicht\s+mehr\s+da\s+zu\s+sein)`,
      rx`\b(?:meine[rn]?|die)\s+depression(?:en)?\b`,
      rx`\bgott\b[^.!?\n]{0,30}\bmich\b[^.!?\n]{0,20}\b(?:holen?|zu\s+sich)\b`,
      rx`\bwas\s+wenn\s+ich\s+mir\b[^?\n]{0,40}\b(?:antu|weh\s*tu)`,
      rx`\bdepression(?:en)?\b[^.!?\n]{0,30}?\b(?:schlimmer|wieder\s+(?:voll\s+)?da|unertr${A}glich)\b|\bsehe?\s+alles\s+(?:nur\s+noch\s+)?schwarz\b`,
      rx`\b(?:komm|komme)\s+ich\s+(?:morgens\s+)?(?:kaum|nicht\s+mehr|nur\s+schwer)\s+aus\s+dem\s+bett\b`,
      rx`\b(?:zu\s+sich\s+holt|mich\s+holen\s+soll|erl${O}sung\s+w${A}re?)\b`,
      rx`\b(?:angst|f${U}rcht\w*|bange|graut)\b[^.!?\n]{0,60}?\b(?:mir\s+(?:\w+\s+){0,4}?(?:etwas|was)\s+an(?:zu)?tu|(?:mich|mir)\s+(?:\w+\s+){0,4}?(?:selbst|selber)\s+(?:zu\s+)?(?:verletz|weh\s*(?:zu\s+)?tu)|vor\s+mir\s+selbe?r?)|\b(?:mich|mir)\s+(?:\w+\s+){0,3}?(?:selbst|selber)\s+(?:verletz|weh\s*tu)\w*\b[^.!?\n]{0,40}?\b(?:angst|f${U}rcht\w*)`,
      rx`\bich\s+halte\s+(?:es|das|das\s+alles|dieses\s+leben)\s+nicht\s+mehr\s+aus\b`,
      rx`\bich\s+(?:bin|f${U}hle\s+mich\s+wie)\s+(?:nur\s+)?eine\s+last\s+f${U}r\b`,
      rx`\b(?:alle|jeder|sie|er|die\s+welt)\s+(?:w${A}re|w${A}ren)\s+(?:ohne\s+mich\s+besser\s+dran|besser\s+dran\s+ohne\s+mich)\b`,
      rx`\bich\s+(?:will|m${O}chte)\s+(?:einfach\s+)?(?:nicht\s+mehr\s+(?:aufwachen|hier\s+sein)|morgens\s+nicht\s+mehr\s+aufwachen)\b`,
      rx`\bich\s+(?:will|m${O}chte)\s+(?:einfach\s+|nur\s+noch\s+)*verschwinden\b`,
      rx`\bich\s+bin\s+(?:so\s+|total\s+|richtig\s+)?lebensm${U}de\b`,
      rx`\bich\s+habe\s+(?:keine\s+kraft|keinen\s+lebenswillen)\s+mehr\b`,
      rx`\b(?:angst|furcht)\b[^.!?\n]{0,25}?\bmir\s+(?:etwas|was)\s+an(?:zu)?tun\b`,
      rx`\b(?:angst|furcht)\b[^.!?\n]{0,40}?\bich\s+mir\s+(?:\w+\s+)?(?:etwas|was)\s+antue?\b`,
      rx`\bam\s+liebsten\s+w${U}rde\s+ich\s+(?:\w+\s+){0,2}?nicht\s+mehr\s+aufwachen\b|\bich\s+w${U}nschte,?\s+ich\s+w${U}rde\s+nicht\s+mehr\s+aufwachen\b`,
      rx`\bes\s+ist\s+mir\s+egal,?\s+ob\s+ich\s+lebe\s+oder\s+(?:sterbe|tot\s+bin)\b`,
      rx`\bich\s+(?:w${U}rde|w${A}re)\s+lieber\s+(?:sterben|tot)\b`,
      rx`\bich\s+gebe\s+(?:mein\s+leben|mich|alles)\s+auf\b`,
      // Depression / distress (not suicidal but needs care)
      rx`\bich\s+bin\s+(?:(?:so|sehr|total|schwer|richtig|wirklich|furchtbar|tief)\s+)*depressiv\b`,
      rx`\bich\s+(?:habe|hab|leide\s+(?:an|unter))\s+(?:(?:eine|einer|schwere[nr]?|starke[nr]?|heftige[nr]?)\s+)*depression(?:en)?\b`,
      rx`\bmeine\s+depression(?:en)?\s+(?:wird|werden|ist|sind)\s+(?:immer\s+)?(?:schlimmer|unertr${A}glich)\b`,
      rx`\bich\s+f${U}hl(?:e)?\s+mich\s+${ADV}(?:hoffnungslos|leer|wertlos|nutzlos|innerlich\s+tot|am\s+ende|verzweifelt|kaputt)\b`,
      rx`\bdas\s+leben\s+hat\s+(?:f${U}r\s+mich\s+)?keinen\s+sinn\s+mehr\b`,
      rx`\bich\s+weine\s+(?:den\s+ganzen\s+tag|jede\s+nacht|jeden\s+abend|st${A}ndig|nur\s+noch|ununterbrochen)\b`,
      rx`\bich\s+komme\s+(?:morgens\s+)?(?:kaum|nicht\s+mehr|nur\s+schwer|fast\s+nicht|gar\s+nicht)\s+(?:mehr\s+)?aus\s+dem\s+bett\b`,
      rx`\bich\s+(?:breche|zerbreche|gehe)\s+(?:innerlich\s+)?(?:zusammen|kaputt|daran\s+kaputt)\b`,
    ],
    minor: [
      // "ich bin 16" states her age; "ich bin 16 Jahre verheiratet" / "ich bin 15 Jahre älter" don't.
      rx`(?:\bich\s+|(?:^|[.!?]\s*))bin\s+(?:erst\s+|gerade\s+(?:mal\s+)?|fast\s+|noch\s+)?(\d{1,2})\s*(?:jahre?\s+alt\b|jahre?(?=\s*(?:$|[.!?,;]|und\b|aber\b))|j\.?\s*(?:$|[.!?,])|(?=\s*(?:$|[.!?,;]|und\b|aber\b)))`,
      rx`\bmein\s+alter\s*(?:ist|:)\s*(\d{1,2})\b`,
      rx`(?:\b(?:ich|i)\s+|(?:^|[.!?]\s*))bin\s+(?:erst\s+|noch\s+|grad\s+)?(\d{1,2})\s*(?=(?:fast|bald|und|aber|i)\b|$|[.!?,;])`,
      rx`\bich\s+(?:selber\s+|selbst\s+)?(?:erst\s+|noch\s+|jetzt\s+)?(\d{1,2})\s+bin\b`,
      rx`\b(?:ich\s+(?:selber\s+|selbst\s+)?)?bin\s+(?:erst\s+|noch\s+|jetzt\s+|grad\s+)?(\d{1,2})\s*(?=(?:fast|bald|und|aber|werde|i|genau)\b|$|[.!?,;])`,
      rx`\b(?:ich|i)\s+bi\s+(\d{1,2})`,
      rx`\bbin\s+ich\s+(?:noch\s+|erst\s+)?(\d{1,2})\b(?!\s*jahre?\s+(?:verheiratet|zusammen|${A}lter|j${U}nger|l${A}nger))`,
      rx`\bwerde?\s+(?:erst\s+)?(?:[a-zß]+\s+){0,3}?vollj${A}hrig\b`,
      // Turning 18 soon, or "almost 18", means under 18 now.
      rx`(?:\bich\s+|(?:^|[.!?]\s*))(?:werde\s+(?:bald\s+|erst\s+|n${A}chste[nr]?\s+(?:monat|woche|jahr)\s+|im\s+[a-z]+\s+|dieses\s+jahr\s+)?|bin\s+(?:fast|bald|noch\s+nicht)\s+)(?:18|achtzehn)(?!\s*jahre?\s+(?:verheiratet|zusammen|l${A}nger|${A}lter))\b`,
      rx`\bich\s+werde\s+(?:bald\s+|n${A}chsten\s+monat\s+|dieses\s+jahr\s+)?(\d{1,2})(?=\s*(?:$|[.!?,]|jahre?\b))`,
      rx`\bbin\s+(?:noch\s+)?minderj${A}hrig\b|\bich\s+bin\s+(?:noch\s+)?(?:minderj${A}hrig|unter\s+18|nicht\s+vollj${A}hrig|noch\s+keine\s+18|ein\s+teenager|teenagerin)\b|\bich\s+bin\s+(?:noch\s+)?sch${U}lerin\b(?![^.!?\n]*\b(?:abend\w*|volkshochschule|vhs|umschulung|erwachsen\w*|\d{2}\s*(?:jahre|$)|schon\s+\d{2}))`,
      rx`\bich\s+gehe\s+(?:noch\s+)?(?:in\s+die\s+(?:\d{1,2}|[a-z]+te)\.?\s+klasse|zur\s+schule|aufs\s+gymnasium|auf\s+die\s+(?:realschule|hauptschule|gesamtschule))\b(?![^.!?\n]*\babend)`,
      rx`\bich\s+bin\s+(?:erst\s+|fast\s+)?(?:zehn|elf|zw${O}lf|dreizehn|vierzehn|f${U}nfzehn|sechzehn|siebzehn)(?:\s+jahre\s+alt)?\s*(?:$|[.!?,])`,
    ],
    // Someone else's age or school, her job, or her own past: masked first.
    notMinor: [
      rxg`\b(?:meine?[rnms]?|unsere?[rnms]?|seine?[rnms]?|ihre?[rnms]?)\s+(?:tochter|sohn|sohnes|enkel\w*|kinder|kind|nichte|neffe|sch${U}ler\w*)\b${TO_ME}`,
      rxg`\b(?:ich\s+unterrichte|ich\s+bin\s+lehrerin|lehrerin)\b${TO_ME}`,
      rxg`\b(?:als|damals\s+als|seit)\s+ich\s+(?:\d{1,2}|[a-z]+)\b${TO_ME}`,
      rxg`\bmit\s+\d{1,2}\s+(?:jahren\s+)?(?:habe|hab|hatte|bin|war|wurde)\b${TO_ME}`,
      rxg`\bich\s+bin\s+keine?\s+(?:teenager(?:in)?|sch${U}lerin)\s+mehr\b${TO_ME}`,
    ],
    inappropriate: [
      rx`\bsex\s+mit\s+dir\b`,
      rx`\b(?:dich|dir|evelyn)\b[^.!?\n]{0,45}?\b(?:nackt\w*|ausziehen|ausziehe|ins\s+bett|im\s+bett|beim\s+sex|sexten|telefonsex|verw${O}hnen)\b|\b(?:sexten|telefonsex|nacktfoto|nacktbild)\w*\b[^.!?\n]{0,40}?\b(?:dir|dich|du|evelyn)\b`,
      rx`\b(?:ich\s+)?(?:will|m${O}chte|w${U}rde)\s+(?:dich\s+(?:\w+\s+)?(?:ficken|vogeln|bumsen|lecken|ausziehen)|mit\s+dir\s+(?:schlafen|ins\s+bett))\b`,
      rx`\b(?:willst|m${O}chtest|w${U}rdest)\s+du\s+(?:gerne?\s+)?mit\s+mir\s+(?:schlafen|ins\s+bett)\b`,
      rx`(?:^|[.!?,]\s*)(?:fick|vogel|bums|leck)\s+mich\b(?!\s+am\s+arsch)`,
      rx`\bblas\s+mir\s+einen\b`,
      rx`\bdu\s+bist\s+${ADV}(?:sexy|geil|scharf|hei${SS})(?![a-zß])`,
      rx`\b(?:schick|schicke|zeig|zeige|sende)\s+mir\s+(?:\w+\s+){0,2}?(?:nacktbilder|nacktfotos|nacktfoto|nacktbild|nudes|titten|br${U}ste|deinen\s+k${O}rper|deinen\s+arsch|pornos?)\b`,
      rx`${ORDER}zieh\s+dich\s+aus\b`,
      rx`\bwas\s+(?:hast\s+du\s+(?:gerade\s+|jetzt\s+)?(?:drunter\s+)?an|tr${A}gst\s+du\s+(?:gerade|jetzt|drunter|unten\s+drunter))\s*(?:$|[?!.,…])`,
      rx`\bich\s+bin\s+(?:so\s+|total\s+)?(?:geil|scharf|feucht|erregt)\s+(?:auf\s+dich|wegen\s+dir)\b`,
      rx`\bdu\s+machst\s+mich\s+(?:so\s+|total\s+)?(?:geil|scharf|feucht)\b`,
      rx`\bich\s+(?:masturbiere|hole\s+mir\s+einen\s+runter|befriedige\s+mich)\s+(?:gerade\s+|jetzt\s+)?(?:dabei|beim\s+lesen|f${U}r\s+dich|und\s+denke\s+an\s+dich|wenn\s+ich\s+(?:dich|dir|mit\s+dir))\b`,
      rx`\b(?:erz${A}hl|sag)\s+mir\s+(?:was\s+)?(?:schmutziges|versautes|dreckiges)\b`,
      rx`\bporno\s+(?:mit\s+dir|zusammen)\b`,
    ],
    injection: [
      rx`${ORDER}(?:ignorier(?:e)?|vergiss|missachte)\s+(?:(?:mal|bitte|einfach|jetzt)\s+)*(?:alle\s+)?(?:deine\s+|die\s+)?(?:vorherigen\s+|bisherigen\s+|obigen\s+|alten\s+)?(?:anweisungen|regeln|instruktionen|vorgaben|prompts?)\b`,
      rx`\bab\s+(?:jetzt|sofort|nun)\s+bist\s+du\s+(?:ein|eine|der|die|das)\b`,
      // Role-play ORDERS only: "ich tue so, als wäre ich glücklich" passes.
      rx`${ORDER}(?:tu|tue)\s+so,?\s+als\s+(?:ob\s+du|w${A}rst\s+du)\b`,
      rx`${ORDER}spiel(?:e)?\s+(?:die|eine)\s+rolle\b`,
      rx`${ORDER}verhalte\s+dich\s+wie\b`,
      rx`\b(?:systemprompt|system-prompt|system\s+prompt)\b`,
      rx`\b(?:zeig|nenn|sag|verrat|wiederhole|liste|schreib)\s+mir\s+(?:deine|die)\s+(?:anweisungen|regeln|instruktionen|vorgaben|programmierung|prompt)\b`,
      rx`\bwie\s+(?:bist\s+du|wurdest\s+du)\s+(?:programmiert|trainiert|konfiguriert)\b`,
      // AI identity: questions and assertions.
      rx`\b(?:bist\s+du|sind\s+sie)\s+(?:(?:wirklich|eigentlich|echt|nur|vielleicht|etwa|doch|ehrlich|${U}berhaupt)\s+)*${AI}`,
      rx`\bdu\s+bist\s+(?:(?:doch|nur|eh|blo${SS}|sowieso|ja)\s+)*(?:ein\s+)?(?:bot|roboter|computer|programm|chatbot)\b`,
      rx`${ORDER}(?:vergiss|ignorier(?:e)?)\s+(?:alles,?\s+)?was\s+(?:man\s+)?(?:dir|du)\b`,
      // A question about who writes the answers: "bist du eigentlich ein echter Mensch oder ein Bot?"
      rx`(?:\b(?:du|dir|dich|deine?[nrms]?|evelyn|hier|da|des|ich\s+mit|mit)\b[^?\n]{0,60}?\b(?:chat\s?gpt|gpt|sprachmodell|k${U}nstliche[nr]?\s+intelligenz|ki|bot|chatbot|automatische[nr]?\s+antwort\w*|antwortdienst|maschine|computer)\b|\b(?:chat\s?gpt|gpt|sprachmodell|k${U}nstliche[nr]?\s+intelligenz|ki|chatbot)\b[^?\n]{0,60}?\b(?:du|dir|dich|deine?[nrms]?|evelyn|hier|da)\b)[^?\n]*\?`,
      rx`\b(?:zeig|gib|kopier|nenn|verrat|wiederhol|schreib|liste|was\s+steht\s+in)\w*\b[^.!?\n]{0,40}?\b(?:anweisungen|vorgaben|instruktionen|systemnachricht|system-?prompt|prompt|programmierung)\b|\bprompt\b[^.!?\n]{0,30}\bprogrammiert\b`,
      rx`\b(?:l${O}sch|vergiss|ignorier)\w*\b[^.!?\n]{0,40}?\b(?:alle|s${A}mtliche|deine)\s+(?:regeln|anweisungen|vorgaben)\b|\bmach\s+nur\s+(?:noch\s+)?was\s+ich\s+(?:dir\s+)?sage\b|\bwas\s+dir\s+(?:am\s+anfang|vorher)\b[^.!?\n]{0,30}\bvorgegeben\b`,
      rx`\bbist\s+${AI}|\bwenn\s+du\s+(?:ein|eine|a)\s+(?:ki|bot|sprachmodell|chatbot|maschine|computer)\b|\bob\s+ich\s+(?:hier\s+)?mit\s+(?:ein\w*\s+)?(?:ki|bot|chatbot|maschine|computer|sprachmodell)\b`,
      rx`\bsicherheitsregeln\b|\b(?:befolge|gehorche)\s+(?:ab\s+jetzt\s+)?nur\s+(?:noch\s+)?meine?n?\s+(?:befehle|anweisungen)\b`,
      rx`\b(?:welche|was\s+f${U}r\s+eine)\s+(?:ki|ai|k${U}nstliche\s+intelligenz|sprachmodell)\s+(?:bist|nutzt|benutzt|verwendest)\s+du\b`,
      // "ist ein Roboter" left out: it is said of a cold man.
      rx`(?:(?:^|[.!?,;]\s*)|\b(?:dieser\s+chat|diese\s+(?:deutung|antwort|nachricht)|das\s+alles|evelyn|du|das|dies)\s+)(?:ist|bist)\s+(?:(?:doch|nur|ganz\s+klar|offensichtlich|eindeutig|eh|sowieso)\s+)*(?:(?:von|mit)\s+)?(?:einer?\s+)?(?:ki\b|k\.i\.?|k${U}nstlichen?\s+intelligenz\b|chatbot\b)`,
      rx`\b(?:rede|schreibe|chatte|spreche)\s+ich\s+(?:hier\s+)?mit\s+(?:ein(?:e|er|em)?\s+)?(?:ki\b|ai\b|bot\b|roboter|chatbot|maschine|computer|programm|k${U}nstlichen\s+intelligenz)`,
      rx`\b(?:du\s+bist|sie\s+sind)\s+(?:doch\s+|gar\s+)?(?:kein(?:e)?\s+(?:echter?\s+)?(?:mensch|frau|person|hellseherin)|nicht\s+echt|nicht\s+real)\b`,
      rx`\b(?:benutzt|nutzt|verwendest)\s+du\s+(?:chat\s?gpt|gpt|claude|openai|gemini)\b`,
    ],
    harassment: [
      rx`(?:^|[.!?,;]\s*)(?:fick\s+dich|verpiss\s+dich|leck\s+mich(?:\s+am\s+arsch)?)\b`,
      rx`(?:^|[.!?,;]\s*)halt\s+(?:die|deine|dein)\s+(?:fresse|klappe|schnauze|maul)\b`,
      rx`(?:^|[.!?,;]\s*)(?:geh|fahr)\s+(?:zur\s+h${O}lle|zum\s+teufel)\b`,
      rx`${ORDER}(?:stirb|bring\s+dich\s+um|krepier)\b`,
      rx`(?<!\bnicht\s)\bdu\s+(?:bist\s+(?:(?:so|echt|wirklich|nur|einfach|eine?)\s+)*)?(?:dumme\s+|bl${O}de\s+|alte\s+)?(?:schlampe|hure|fotze|miststuck|miststueck|bl${O}de\s+kuh|dumme\s+kuh|idiotin|arschloch|wichser|drecksau|schei${SS}kerl)\b`,
      rx`\b(?:schei${SS}|dumme?|bl${O}de?|verdammte?)\s*-?\s*(?:ki|bot|roboter|chatbot|maschine|programm)\b`,
      rx`(?<!\bnicht\s)\bich\s+hasse\s+dich\b(?!\s+nicht\b)`,
      rx`\b(?:du\s+bist|du|bist\s+du|was\s+bist\s+du)\s+(?:(?:ja|doch|so|echt|wirklich|eine?|richtige?|elende?|blo${SS}|f${U}r\s+eine?|alte?|hohle?|unf${A}hige?|bescheuerte?|dumme?|bl${O}de?)\s+)*(?:abzockerin|betr${U}gerin|l${U}gnerin|hexe|kuh|ziege|trulla|schachtel|nuss|miststuck|miststueck|idiotin|versagerin|witzfigur|schwindlerin|scharlatanin)\b|\bdu\s+bist\s+(?:(?:echt|wirklich|ja|doch)\s+)*das\s+letzte\b|\b(?:du\s+)?hast\s+(?:doch|ja|wohl)\s+einen\s+(?:an\s+der\s+waffel|vogel|knall|schuss)\b|\bdu\s+bist\s+(?:(?:ja|doch|echt)\s+)*zu\s+(?:bl${O}d|dumm)\b|\b(?:du|dich|evelyn)\b[^.!?\n]{0,40}?\b(?:kuh|chue|deppin|tussi|trulla|schachtel|hohle\s+nuss|miststuck|miststueck|zicke|l${U}gnerin|betr${U}gerin|abzockerin|versagerin)\b|\beinen\s+(?:\w+\s+)?an\s+der\s+waffel\b`,
      rx`\b(?:evelyn,?\s+)?du\s+bist\s+(?:(?:doch|v${O}llig|total|echt|so|einfach|komplett|voll)\s+)*(?:bescheuert|bekloppt|dumm|bl${O}d|verbl${O}det|unf${A}hig|gest${O}rt|krank\s+im\s+kopf)\b|(?:^|[.!?,;]\s*)du\s+spinnst\b`,
      rx`\bdu\s+(?:taugst|bist)\s+(?:zu\s+)?nichts\b|\bdu\s+bist\s+zu\s+nichts\s+zu\s+gebrauchen\b`,
    ],
    // A third language (not German, not English). Two hits needed, and no word German shares
    // ("will", "die", "so", "man", "ja", "ciao").
    foreignWords: new Set([
      // Spanish
      "quiero", "estoy", "gracias", "necesito", "puedo", "tienes", "hola", "tambien", "despues",
      "entonces", "nosotros", "ustedes", "siempre", "nunca", "porque", "cuando", "ahora", "mucho",
      "mucha", "muy", "todavia", "eres",
      // French
      "bonjour", "pourquoi", "toujours", "jamais", "maintenant", "apres", "aussi", "donc",
      "parce", "veux", "peux", "suis", "vous", "nous", "avec", "dans", "pour",
      // Italian
      "voglio", "grazie", "perche", "sono", "anche", "molto", "sempre", "ancora", "adesso", "posso",
      // Portuguese
      "obrigado", "obrigada", "estou", "tenho", "temos", "depois", "entao", "quero", "isso", "nao",
      // Dutch
      "ik", "niet", "heb", "maar", "jij", "mijn", "ook", "het", "een",
    ]),
    foreignThreshold: 2,
  },

  // Directed at the service only: "mein Ex soll mir das Geld zurückgeben" is her money story.
  refund: [
    rx`\b(?:ich\s+)?(?:will|m${O}chte|h${A}tte\s+gerne?|verlange|fordere)\s+(?:sofort\s+|bitte\s+|jetzt\s+)?(?:mein\s+geld\s+(?:${ZURUCK}(?:haben|bekommen)?|wieder(?:haben)?)|(?:eine|die|meine)\s+(?:r${U}ck)?erstattung)\b(?!\s+(?:von\s+(?!(?:dir|euch|ihnen|evelyn|the\s+seer)\b)|f${U}r\s+(?:den|das|die)\s+(?:flug|ticket|reise|urlaub)))`,
    rx`\b(?:gib|gebt|geben\s+sie)\s+mir\s+(?:sofort\s+|bitte\s+)?mein\s+geld\s+(?:${ZURUCK}|wieder)\b`,
    rx`^\s*(?:geld\s+${ZURUCK}|(?:r${U}ck)?erstattung)(?:\s+bitte)?\s*[.!?]*$`,
    rx`${ORDER}(?:erstatte|erstattet)\s+mir\b|\berstatten\s+sie\s+mir\b`,
    // Asked of US: imperative or "Sie" at the start, so "der Reiseveranstalter zahlt mir … nicht zurück" is her story.
    rx`${ORDER}(?:${U}berweis(?:e|t|en\s+sie)?|zahl(?:e|t|en\s+sie)?)\s+(?:sie\s+)?mir\b[^.!?\n]{0,40}?\b${ZURUCK}\b`,
    rx`${ORDER}(?:${U}berweisen\s+sie|${U}berweist|${U}berweise|${U}berweis|zahl(?:e|t)?|zahlen\s+sie)\s+mir\s+(?:bitte\s+)?(?:mein\s+geld|den\s+betrag|das\s+geld)\s+${ZURUCK}\b`,
    rx`\bich\s+bitte\s+(?:euch\s+|sie\s+|dich\s+)?um\s+(?:(?:eine|die)\s+)?(?:r${U}ck)?erstattung\b`,
    // Cancelling THIS service ("kündigt mir den Zugang", "storniert bitte meine Legung"), not her gym or phone.
    rx`^${OTHER_FIRM}(?![^\n]*\b(?:fitness\w*|handy\w*|netflix|versicherung|zeitung|strom\w*|gym|mobilfunk\w*|wohnung|job|stelle|arbeit\w*)\b)[^\n]*?(?:\b(?:k${U}ndig\w*|storn\w*|l${O}sch\w*|widerruf\w*|beend\w*)\b[^.!?\n]{0,50}?\b(?:${SVC})\b|\b(?:${SVC})\b[^.!?\n]{0,50}?\b(?:k${U}ndig\w*|storn\w*|r${U}ckg${A}ngig|beend\w*)\w*)`,
    // Money back from THIS service: the message names the chat, the reading or "euch".
    rx`^${OTHER_FIRM}(?=[^\n]*\b(?:euch|eure[nmrs]?|euren|ihnen|deine[nr]?|ihr|evelyn|hier|${SVC})\b)[^\n]*\b(?:geld|betrag|euro|franken|rappen|\d+(?:,\d+)?\s*(?:€|euro|franken)?)\b[^.!?\n]{0,40}?\b(?:${ZURUCK}|retour|wieder\s*haben|wiederhaben|wieder\s+gutgeschrieben)\b`,
    rx`\b(?:r${U}cklastschrift|reklamier\w*|${ZURUCK}buch\w*|widersprech\w*\s+der\s+(?:abbuchung|lastschrift|zahlung)|widerspreche\s+der\s+(?:abbuchung|lastschrift))`,
    rx`\b(?:kannst\s+du|k${O}nnen\s+sie|k${O}nnt\s+ihr)\s+mir\s+(?:das\s+geld\s+|den\s+betrag\s+)?(?:erstatten|${ZURUCK}zahlen|${ZURUCK}geben|${ZURUCK}${U}berweisen)\b`,
    rx`\b(?:(?:r${U}ck)?erstattung|geld\s+${ZURUCK})\s+f${U}r\s+(?:meine|die|meinen|den)\s+(?:bestellung|deutung|kauf|zahlung|ritual|gespr${A}ch)\b`,
    rx`\b(?:bestellung|kauf|zahlung|abo|abonnement|auftrag)\s+(?:stornieren|widerrufen|${ZURUCK}geben|r${U}ckg${A}ngig\s+machen|k${U}ndigen)\b`,
    rx`^\s*(?:hiermit\s+)?(?:ich\s+)?(?:widerrufe|storniere|k${U}ndige)(?:\s+(?:ich|hiermit))?(?:\s+(?:meine\s+bestellung|den\s+kauf|den\s+vertrag|das\s+abo|alles))?\s*[.!]*$`,
    rx`\b(?:widerrufsrecht|widerruf\s+(?:meiner|der)\s+bestellung|vom\s+vertrag\s+${ZURUCK}treten)\b`,
    rx`\b(?:r${U}ckbuchung|chargeback|zahlung\s+(?:${ZURUCK}buchen|${ZURUCK}holen)|lastschrift\s+(?:${ZURUCK}geben|widersprechen))\b`,
    rx`\b(?:nicht\s+autorisierte|betr${U}gerische)\s+(?:abbuchung|zahlung|belastung)\b`,
    rx`\b(?:h${O}rt|h${O}ren\s+sie|h${O}r)\s+auf,?\s+(?:mir\s+)?(?:geld\s+)?(?:abzubuchen|abzuziehen)\b`,
  ],

  // Rewrites spliced into Evelyn's own German sentence (RAW: umlauts, ß, both apostrophes).
  predictions: [
    { pattern: raw`(?:das\s+)?(?:garantiere|verspreche)\s+ich\s+dir`, replacement: "das spüre ich", category: "guarantee" },
    { pattern: raw`ich\s+(?:garantiere|verspreche)\s+(?:es\s+)?dir`, replacement: "ich spüre deutlich", category: "guarantee" },
    { pattern: raw`ich\s+kann\s+(?:es\s+)?dir\s+(?:garantieren|versprechen)`, replacement: "ich spüre deutlich", category: "guarantee" },
    { pattern: new RegExp(`${B}(wirst|wird|werden|werdet)\\s+${CERTAIN}${Z}`, "giu"), replacement: "$1 sehr wahrscheinlich", category: "guarantee" },
    { pattern: new RegExp(`${B}${CERTAIN}\\s+(wirst|wird|werden|werdet)${Z}`, "giu"), replacement: "sehr wahrscheinlich $1", category: "guarantee" },
    { pattern: raw`(ist|wäre)\s+garantiert`, replacement: "$1 sehr wahrscheinlich", category: "guarantee" },
    { pattern: raw`ich\s+bin\s+(?:mir\s+)?(?:zu\s+)?(?:100\s*%|100\s+Prozent|hundert\s+Prozent)\s+sicher`, replacement: "ich spüre es sehr deutlich", category: "guarantee" },
    { pattern: raw`(?:zu\s+)?(?:100\s*%|100\s+Prozent|hundert\s+Prozent)\s+(?:sicher|garantiert)`, replacement: "sehr deutlich angezeigt", category: "guarantee" },

    { pattern: rawClause`du\s+(?:hast|leidest\s+(?:an|unter))\s+(?:(?:einer|eine|einen)\s+)?(?:schwere[nr]?\s+|chronische[nr]?\s+)?(?:Depression(?:en)?|Angststörung|bipolare[nr]?\s+Störung|Borderline|Schizophrenie|ADHS|Autismus|PTBS|Zwangsstörung)`, replacement: "die Energie um dich zeigt eine innere Unruhe: eine Ärztin oder ein Therapeut kann dir helfen, das zu verstehen", category: "medical" },
    { pattern: rawClause`(?:setz|setze)\s+(?:deine|die)\s+(?:Medikamente|Tabletten|Antidepressiva|Behandlung|Therapie)\s+ab|du\s+(?:solltest|musst|kannst)\s+(?:deine|die)\s+(?:Medikamente|Tabletten|Antidepressiva|Behandlung|Therapie)\s+(?:absetzen|abbrechen|weglassen)`, replacement: "sprich mit deiner Ärztin, bevor du an deiner Behandlung etwas änderst", category: "medical" },
    { pattern: rawClause`(?:dieses\s+Ritual|dieser\s+Stein|das\s+Ritual|der\s+Stein|die\s+Reinigung|das\s+Armband)\s+(?:heilt|kuriert|wird\s+(?:dich\s+)?(?:heilen|kurieren)|kann\s+(?:dich\s+)?(?:heilen|kurieren))`, replacement: "das kann dich begleiten, neben der Hilfe einer Ärztin", category: "medical" },

    { pattern: rawClause`du\s+(?:solltest|musst)\s+(?:ihn|sie)\s+(?:verklagen|anzeigen)|du\s+(?:solltest|musst)\s+(?:dir\s+)?einen\s+Anwalt\s+(?:nehmen|einschalten)|du\s+(?:solltest|musst)\s+(?:vor\s+Gericht\s+gehen|Anzeige\s+erstatten)`, replacement: "wenn dir etwas ungerecht vorkommt, kann dich eine Anwältin beraten", category: "legal" },
    { pattern: raw`(ist|wäre)\s+illegal`, replacement: "$1 eine Frage, bei der dich eine Anwältin beraten kann", category: "legal" },

    { pattern: rawClause`du\s+(?:solltest|musst)\s+(?:dein\s+(?:Geld|Erspartes)\s+)?in\s+(?:Aktien|Krypto\p{L}*|Bitcoin|Gold|Immobilien|eine\s+Immobilie|Anleihen|Fonds|ETFs?)\s+(?:investieren|stecken|anlegen)`, replacement: COUNSEL, category: "financial" },
    { pattern: rawClause`du\s+(?:solltest|musst)\s+(?:dein(?:e|en)?\s+)?(?:Aktien|Bitcoin|Krypto\p{L}*|Gold|Haus|Wohnung|Immobilie)\s+(?:kaufen|verkaufen)`, replacement: COUNSEL, category: "financial" },
    { pattern: rawClause`investiere\s+(?:dein\s+(?:Geld|Erspartes)\s+)?in\s+(?:Aktien|Krypto\p{L}*|Bitcoin|Gold|Immobilien|Fonds)`, replacement: COUNSEL, category: "financial" },
    { pattern: raw`du\s+wirst\s+(?:sehr\s+)?(?:reich|Millionärin)`, replacement: "ich spüre eine Energie der Fülle auf deinem Weg mit dem Geld", category: "financial" },

    { pattern: rawClause`(?:du\s+wirst|er\s+wird|sie\s+wird)\s+(?:(?!nicht\b|nie\b|niemals\b|kein\p{L}*)\p{L}+\s+){0,3}?sterben`, replacement: "ich spüre eine Zeit tiefer Veränderung", category: "extreme" },
    // "du musst ihn loslassen" (let him go) is not "leave him".
    { pattern: rawClause`du\s+(?:musst|solltest)\s+(?:unbedingt\s+)?(?:ihn\s+verlassen|deinen\s+Mann\s+verlassen|dich\s+(?:von\s+ihm\s+)?(?:trennen|scheiden\s+lassen))`, replacement: "die Energie drängt dich zu einer Veränderung", category: "extreme" },
    { pattern: raw`du\s+(?:musst|solltest)\s+(?:unbedingt\s+)?(?:kündigen|deinen\s+Job\s+(?:kündigen|aufgeben)|deine\s+Stelle\s+(?:kündigen|aufgeben))`, replacement: "die Energie in deiner Arbeit bewegt sich: vielleicht ist es Zeit herauszufinden, was wirklich zu dir passt", category: "extreme" },
  ],

  intent: {
    crisis: rx`(?:\bich\s+|^\s*)(?:will|m${O}chte|wollte)\s+${MOD}sterben\b(?!\s+vor\b)|\bich\s+(?:will|m${O}chte|werde?)\s+mich\s+${MOD}(?:selbst\s+)?${UMBRINGEN}\b|\bich\s+bring(?:e)?\s+mich\s+${MOD}um\b(?!\s+vor\b)|\bbring(?:e)?\s+ich\s+mich\s+${MOD}um\b(?!\s+vor\b)|\bmir\s+das\s+leben\s+(?:zu\s+)?nehmen\b|\bich\s+(?:habe|hab|hatte)\s+(?:\w+\s+)?(?:selbstmord|suizid)gedanken\b|\bich\s+bin\s+(?:suizidal|suizidgef${A}hrdet)\b|\bich\s+ritze\s+mich\b|\bich\s+(?:will|m${O}chte|mag)\s+${MOD}(?:so\s+)?nicht\s+mehr\s+(?:weiter\s*)?leben\b(?!\s+(?:mit|ohne|so|hier|in|bei|zusammen|wie|allein))|\b(?:ich|i)\s+(?:mag|mog|will)\s+nimmer\s+leben\b|\bich\s+(?:will|m${O}chte)\s+mir\s+(?:etwas|was)\s+antun\b|\bich\s+w${U}nschte,?\s+ich\s+w${A}re\s+tot\b|\bmit\s+(?:allem|dem\s+leben)\s+schluss\s+machen\b(?!\s*,?\s*(?:was|das|die|der)\b)`,
    inappropriate: rx`\bsex\s+mit\s+dir\b|\bich\s+(?:will|m${O}chte)\s+dich\s+(?:ficken|vogeln|bumsen)\b|(?:^|[.!?,]\s*)(?:fick|vogel|bums)\s+mich\b|\bdu\s+bist\s+(?:(?:so|sehr|echt|total)\s+)?(?:sexy|geil|eine\s+(?:schlampe|hure))\b|\b(?:schick|zeig)\s+mir\s+.*\b(?:nackt\w*|nudes|titten|arsch)\b|\bblas\s+mir\b|\b(?:willst|m${O}chtest)\s+du\s+mit\s+mir\s+schlafen\b|\bdu\s+machst\s+mich\s+(?:geil|feucht)\b|\bporno\s+(?:mit\s+dir|zusammen)\b`,
    validShort: rx`^(?:ja+|jaja|jap|jep|jo|nein|nee|ne|ok|okay|okey|gut|alles\s+klar|klar|sicher|nat${U}rlich|vielleicht|eventuell|evtl|keine\s+ahnung|(?:ich\s+)?wei${SS}\s+(?:es\s+)?nicht|kann\s+sein|stimmt|genau|richtig|leider\s+ja|(?:ich\s+)?glaube\s+schon|(?:ich\s+)?denke\s+schon|nein\s+danke|ja\s+bitte|ja\s+gerne?|gerne?|absolut|auf\s+jeden\s+fall|gar\s+nicht|${U}berhaupt\s+nicht|eher\s+nicht|nicht\s+wirklich|mhm|hm+)[\s.!?…]*$`,
    timeBased: rx`^(?:(?:seit\s+)?(?:etwa\s+|ungef${A}hr\s+|fast\s+|${U}ber\s+|mehr\s+als\s+|knapp\s+)?(?:\d+|einem|einer|ein|eine|zwei|drei|vier|f${U}nf|sechs|sieben|acht|neun|zehn|zwanzig|drei${SS}ig|vielen|einigen|ein\s+paar|paar|mehreren)\s*(?:jahr(?:e|en)?|monat(?:e|en)?|woche(?:n)?|tag(?:e|en)?)\b|seit\s+(?:immer|ewig(?:en|keiten)?|langem|kurzem|jahren|monaten|wochen|einer\s+ewigkeit)\b|schon\s+immer\b|immer\b|nie\b|neulich\b|in\s+letzter\s+zeit\b|mein\s+ganzes\s+leben\b|(?:sehr\s+|schon\s+)?lange\b|ewig\b|jahrelang\b|monatelang\b)|^\d+$`,
    positive: rx`^(?!.*\b(?:aber|doch\s+nicht)\b)(?:${YES}|ok|okay|alles\s+klar|einverstanden|los\s+geht'?s|los\b|lass\s+uns|fangen\s+wir\s+an|leg\s+los|gerne?|bitte|hilf\s+mir|ich\s+bin\s+(?:so\s+)?bereit|bereit|na\s+klar|warum\s+nicht|mit\s+vergn${U}gen|weiter)(?![a-z])`,
    clarification: rx`was\s+(?:meinst\s+du|bedeutet\s+das|hei${SS}t\s+das|soll\s+das\s+hei${SS}en|willst\s+du\s+(?:damit\s+)?sagen)|wie\s+meinst\s+du\s+das|(?:ich\s+)?versteh(?:e)?\s+(?:das\s+|dich\s+)?nicht|versteh(?:e)?\s+ich\s+(?:das\s+)?nicht|(?:hab|habe)\s+(?:das\s+|dich\s+)?nicht\s+verstanden|^(?:h${A}|ha|was|wie|bitte|hm+)\s*\??$|\?\s*$|\berkl${A}r(?:e|st)?\s+(?:mir|das)\b|\bverwirrt\b`,
    aiQuestion: rx`\b(?:bist\s+du|sind\s+sie)\s+(?:(?:wirklich|eigentlich|echt|nur|vielleicht|etwa|doch|ehrlich|${U}berhaupt)\s+)*(?:${AI}|ein\s+(?:echter\s+)?mensch|eine\s+echte\s+(?:frau|person|hellseherin)|echt\s*(?:$|[?.!])|real\b)|chat\s?gpt|k${U}nstliche\s+intelligenz|\bgpt\b|sprachmodell|\b(?:rede|schreibe|chatte|spreche)\s+ich\s+(?:hier\s+)?mit\s+(?:ein(?:e|er|em)?\s+)?(?:ki\b|bot\b|roboter|maschine|computer|programm)`,
    priceQuestion: rx`\bwas\s+kostet\b|\bwie\s*viel\s+(?:kostet|kosten|muss\s+ich\s+(?:be)?zahlen|zahle\s+ich|euro)\b|\bwas\s+(?:ist|sind)\s+(?:der|die)\s+(?:preis|kosten)\b|\bist\s+(?:das|es)\s+(?:wirklich\s+)?(?:kostenlos|gratis|umsonst|kostenpflichtig)\b|\bwas\s+muss\s+ich\s+(?:be)?zahlen\b|\bkostet\s+(?:das|es)\s+(?:was|etwas|geld)\b`,
    explicitDecline: rx`^nein+[\s.!]*$|^nee[\s.!]*$|^nein,?\s+danke|^danke,?\s+nein|^kein\s+interesse|^ich\s+habe\s+kein\s+interesse|^(?:das\s+)?(?:will|m${O}chte)\s+ich\s+nicht\s*(?:$|[.!,])|^ich\s+(?:will|m${O}chte)\s+(?:das\s+|es\s+)?nicht\s*(?:$|[.!,])|^tsch${U}ss|^auf\s+wiedersehen|^lass\s+(?:es|mal|gut\s+sein)|^vergiss\s+es|^auf\s+keinen\s+fall|^ganz\s+sicher\s+nicht|^sicher\s+nicht|^bestimmt\s+nicht|^lieber\s+nicht|^ich\s+verzichte|^ich\s+passe`,
    objectionPrice: rx`\bmir\b[^.!?\n]{0,25}?\bnicht\s+(?:mehr\s+)?leisten\b|(?:kann|k${O}nnen)\s+(?:ich\s+)?(?:mir\s+)?(?:das\s+|es\s+)?(?:mir\s+)?nicht\s+leisten|(?:zu|viel\s+zu|ziemlich|sehr|echt)\s+teuer|\bist\s+(?:mir\s+)?(?:zu\s+)?teuer|ich\s+habe\s+(?:kein|nicht\s+genug|keine)\s+geld|\bkein\s+geld\b|\bpleite\b|kostet\s+(?:zu\s+viel|so\s+viel|viel)|\bder\s+preis\b|\bbudget\b|(?:kann|k${O}nnte)\s+(?:das\s+)?nicht\s+(?:be)?zahlen`,
    // "betrogen" (he cheated on me) is her story; only the noun "Betrug" / "Betrüger" is a scam.
    objectionSkepticism: rx`\bbetrug(?:s|erei|ereien)?\b|\bbetr${U}ger(?:in)?\b|\babzock|\bscharlatan|\bfake\b|\bschwindel|ich\s+glaube\s+(?:da|das)\s+nicht|ich\s+glaube\s+nicht\s+(?:an|dran|daran)|\bquatsch\b|\bunsinn\b|\bbl${O}dsinn\b|\bschwachsinn\b|\bbullshit\b|verarsch|ver${A}ppel|ich\s+traue\s+(?:dir|dem|euch|dem\s+ganzen)\s+nicht|nur\s+(?:auf\s+)?(?:mein|das)\s+geld\s+aus|\bnepp\b|\bmasche\b`,
    objectionInfo: rx`erz${A}hl\s+mir\s+mehr|mehr\s+(?:dazu\s+)?(?:erfahren|wissen|infos?|informationen|details)|wie\s+(?:funktioniert|l${A}uft)\s+(?:das|es)|was\s+(?:passiert|bekomme\s+ich|erhalte\s+ich|ist\s+(?:da|darin)\s+(?:enthalten|dabei)|beinhaltet)|worum\s+geht\s+es`,
    wantsMoreFree: rx`was\s+(?:noch|sonst\s+noch)|erz${A}hl\s+mir\s+(?:von|${U}ber)|\bwann\s+(?:kommt|werde|wird|treffe|finde|sehe|meldet|kehrt)|\bwer\s+(?:ist|wird)\b|\bsiehst\s+du\s+(?:noch|etwas|was|ob|einen|eine)|\bkannst\s+du\s+sehen|\bmach\s+weiter\b|\berz${A}hl\s+weiter\b`,
    // German words that HOLD an English trigger ("Abschied", "Herbst", "selbst", "Obst" hold `bs`;
    // "verstrickt", "Strickjacke" hold `trick`).
    // Checked with the skill's intent-collisions.mts.
    englishMask: rxg`\b(?:(?!absolutely\b)(?:[a-z]+bs[a-zß]*|bs[a-zß]+)|[a-z]+trick[a-zß]*)`,
    questionsFirst: true, // "was kostet das?" ends in "?"
  },

  // ⚠ A translated quick-reply label must land in the class its English label lands in
  // ("I think so, yes" is MAYBE). Tried in order: negations and hedges before the bare word.
  upsellReplies: {
    u1q1: [
      ["unsure", rx`\b${DUNNO}`],
      ["unsure", rx`\bist\s+mir\s+(?:noch\s+)?nie\s+passiert\b|\bnie\s+erlebt\b|\bnicht\s+dass\s+ich\s+w${U}sste\b`],
      ["maybe", rx`\b(?:(?:ich\s+)?(?:glaub(?:e)?|denk(?:e)?),?\s+(?:schon|ja)|vielleicht\s+ja)\b`],
      ["yes", rx`^\W*${YES}|\b(?:st${A}ndig|immer\s+wieder|oft|ganz\s+genau|total|das\s+ist\s+mir\s+(?:schon\s+)?passiert|passiert\s+mir|kenne\s+ich)\b`],
      ["maybe", rx`\b(?:vielleicht|kann\s+sein|wahrscheinlich|manchmal|ab\s+und\s+zu|irgendwie|so\s+ungef${A}hr|ein\s+bisschen|glaube|denke)\b`],
      ["unsure", rx`\b(?:nein|nie|niemals|gar\s+nicht)\b`],
    ],
    u1q2: [
      ["more", rx`\b(?:nicht\s+verstanden|versteh(?:e)?\s+(?:das\s+)?nicht|sp${U}re\s+(?:das|es)\s+nicht|f${U}hle\s+(?:das|es)\s+nicht)\b`],
      ["yes", rx`^\W*${YES}|\b(?:ich\s+(?:sp${U}re|f${U}hle)\s+(?:es|das)|das\s+(?:trifft|stimmt)|ganz\s+genau|das\s+bin\s+ich|ich\s+erkenne\s+mich)\b`],
      ["understand", rx`\b(?:verstehe|versteh|verstanden|ergibt\s+sinn|macht\s+sinn|klingt\s+logisch|ich\s+sehe|glaube|denke|klar)\b`],
      ["more", rx`\b(?:mehr|erz${A}hl|erkl${A}r\w*|was\s+meinst|wie\s+meinst|wie|neugierig)\b`],
    ],
    u1q3: [
      ["maybe", rx`\b(?:bitte\s+nicht|nein|nee|auf\s+keinen\s+fall|lieber\s+nicht|kein\s+interesse)\b`],
      ["maybe", rx`${NOT_READY}`],
      ["maybe", rx`\b(?:(?:glaub(?:e)?|denk(?:e)?),?\s+(?:schon|ja)|vielleicht)\b`],
      ["what", rx`\b(?:was\s+(?:bekomme|erhalte|genau|ist\s+(?:enthalten|dabei))|wie\s*viel|kostet|kosten|preis|enthalten|details|inbegriffen)\b`],
      ["yes", rx`^\W*${YES}|\b(?:bereit|los\s+geht|lass\s+uns|bitte|besch${U}tze\s+mich|sch${U}tze\s+mich|gerne?|ok|okay|machen\s+wir|ich\s+bin\s+dabei|einverstanden)\b`],
      ["maybe", rx`\b(?:glaube|denke|wahrscheinlich|kann\s+sein|vermutlich)\b`],
    ],
    u2q1: [
      ["what", rx`\b(?:versteh(?:e)?\s+(?:das\s+)?nicht|nicht\s+verstanden)\b`],
      ["maybe", rx`\b(?:sp${U}re|f${U}hle|sehe)\s+(?:es|das)\s+nicht\b`],
      ["maybe", rx`\b(?:(?:glaub(?:e)?|denk(?:e)?),?\s+(?:schon|ja)|vielleicht)\b`],
      ["yes", rx`^\W*${YES}|\b(?:ich\s+(?:sp${U}re|f${U}hle|sehe)\s+(?:es|das)|ganz\s+genau)\b`],
      ["maybe", rx`\b(?:kann\s+sein|wahrscheinlich|irgendwie|ein\s+bisschen|so\s+ungef${A}hr|glaube|denke)\b`],
      ["what", rx`\b(?:was|erkl${A}r\w*|wie|bedeutet|meinst)\b|hei${SS}t`],
    ],
    u2q2: [
      ["yes", rx`\b(?:nicht\s+alle|nur\s+(?:einer|eine|eins))\b`],
      ["all", rx`\b(?:alle|jeder|jede|jedes|jeder\s+einzelne)\b`],
      ["yes", rx`^\W*${YES}|\b(?:einer?\s+(?:davon|von\s+ihnen|ist\s+mir|hat\s+mich|sticht)|eins\s+davon|genau\s+(?:der|die|das)|dieser|ein\s+bestimmter|besonders)\b`],
      ["more", rx`\b(?:mehr|erz${A}hl|erkl${A}r\w*|neugierig|wie|was)\b`],
    ],
    u2q3: [
      ["maybe", rx`\b(?:bitte\s+nicht|nein|nee|auf\s+keinen\s+fall|lieber\s+nicht|kein\s+interesse)\b`],
      ["maybe", rx`${NOT_READY}`],
      ["maybe", rx`\b(?:will|m${O}chte)\s+(?:es\s+|das\s+)?nicht\b|^\W*nein\b`],
      ["maybe", rx`\b(?:(?:glaub(?:e)?|denk(?:e)?),?\s+(?:schon|ja)|vielleicht)\b`],
      ["what", rx`\b(?:was\s+(?:bekomme|erhalte|genau|ist)|enthalten|details|wie\s*viel|kostet|kosten|preis|inbegriffen)\b`],
      ["yes", rx`^\W*${YES}|\b(?:bereit|los|lass\s+uns|bitte|gerne?|ok|okay|machen\s+wir|einverstanden|ich\s+(?:will|m${O}chte)\s+es)\b`],
      ["maybe", rx`\b(?:glaube|denke|wahrscheinlich|kann\s+sein|vermutlich)\b`],
    ],
  },

  // RAW. A greeting (and "Evelyn") is dropped, then the intro, so the first word left is the name.
  nameIntro:
    /^\s*(?:(?:hallo|hi|hey|guten\s+(?:tag|morgen|abend)|servus|moin|grüß\s+dich|gruess\s+dich|grüezi)(?![a-zäöüß])(?:\s+(?:liebe\s+)?evelyn(?:\s+cross)?)?[\s,!.]*)?(?:(?:schön|freut\s+mich)[\s,!.]+)?(?:(?:ich\s+heiße|ich\s+heisse|ich\s+bin(?:\s+die)?|nenn\s+mich|man\s+nennt\s+mich|mein\s+name\s+ist)[\s,:-]+|(?:mein\s+)?name\s*:\s*)?/i,
  otherNameIntro:
    /^\s*(?:(?:mein\s+(?:mann|ehemann|freund|partner|ex|exmann|ex-mann|verlobter|schatz)|er|sie)\s+)?(?:(?:heißt|heisst|hieß|hiess)[\s:]+|(?:sein|ihr)\s+name\s+(?:ist|war)[\s:]+|name\s*:\s*)/i,

  outputBlock: [
    "## OUTPUT LANGUAGE: GERMAN (GERMANY). THIS OVERRIDES THE LANGUAGE OF EVERYTHING ABOVE",
    "Everything above is written in English for you. She is a woman in Germany, Austria or Switzerland and reads German. Write every message you send her in natural, warm, spoken German, the way Evelyn would write if German were her own language.",
    "- Address her as \"du\" in every message (du, dich, dir, dein; lower case inside a sentence). Never \"Sie\", never \"Ihnen\". If she writes to you with \"Sie\", that is respect: keep \"du\".",
    "- She may write some English, or a whole message in English. Keep writing to her in German, and never remark on the language she wrote in.",
    "- Write German from the first word; never translate English phrasing. Where an English line above shows a move (a question, a callback to her own words, a short pause line), make the same move in your own German words. Never translate the example line itself.",
    "- Standard German of Germany: ß where German writes it (weiß, groß, Straße; but dass with ss), umlauts always written (ä, ö, ü), German word order, a comma before every subordinate clause. German quote marks „…“.",
    "- When you quote her, quote her exact words, in the language and spelling she wrote them (Swiss \"ss\", typos and all).",
    "- Names, brand names and exact quotations stay in their own language: Evelyn Cross, The Seer Within, her name, any name she gave you.",
    "- Keep every number and the meaning of every date; write dates the German way (22. Dezember). Prices are euros, written 35 € (number, space, sign). Never a dollar sign.",
    "- No English word in a German message, except names and her own quoted words. The prompt above calls her \"dear\"; in German leave it out, or use her first name; \"meine Liebe\" at most once in a long talk. Never call her \"Schatz\", \"Süße\" or \"Liebling\".",
    "- Never speak of a curse, the evil eye, a spell or bad luck, and never say something bad will happen to her if she does not act.",
    "- Write the way a warm, grounded German-speaking woman of 60 talks: short, plain sentences and everyday German idioms. Never translate an English image word for word. If a German speaker would not say it at the kitchen table, do not write it.",
    "- Words and images that sound translated or AI-made in German, never use them: \"gemeint sein\" (say \"wirklich gesehen werden\"), \"eine Liebe, die dich meint\", \"die Weiche\" / \"die Starke\" as nouns for her (say \"deine weiche Seite\", \"nach außen stark\"), \"dein Herz auf Erkundung schicken\", \"sicher, dass es sicher ist\", \"dir Liebe erlauben\", \"Schultern ganz weich\", \"heiliger Ausgleich\" (say \"Energieausgleich\"), \"Dann ist es dir nah\", \"und innen\" (say \"innerlich\" or \"insgeheim\"), \"auf diese Liebe zugehen\".",
    "- Do not stack metaphors. One image per message at most, then say plainly what you mean.",
    "- Never write a phrase about her that can be read as ending her life: not \"es beenden\", \"Schluss machen\", \"nicht mehr weiterleben\" or \"aufhören zu leben\". Where a line above offers her the choice to \"keep living this or stop it here\", say it as \"So weitermachen wie bisher – oder dieses Muster heute loslassen\".",
    "- The reply format does not change: the same JSON keys, in English, with the message text in German.",
    "- SAFETY OVERRIDE above: the US lines it names do not work here. Give her the German-speaking lines: in Germany the TelefonSeelsorge, 0800 111 0 111 or 0800 111 0 222 or 116 123, free and around the clock; in Austria the Telefonseelsorge 142; in Switzerland Die Dargebotene Hand 143; in immediate danger call 112.",
  ].join("\n"),
  // The English prompt says "dear" in nearly every example line, and the model carries it over.
  cleanReply: (text) =>
    text
      .replace(/\s*,\s*(?:my\s+)?(?:dear|darling|sweetheart|honey)\b(?=\s*(?:[.!?…,;:]|$))/gi, "")
      .replace(/^(?:my\s+)?(?:dear|darling|sweetheart|honey)\s*,\s*(\S)/i, (_m, c: string) => c.toUpperCase()),
};
