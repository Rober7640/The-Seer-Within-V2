// Czech (Czechia) language pack. See shared/lang/types.ts for the contract.
//
// FOLDED patterns run on foldText(input): lower case, diacritics stripped (č→c, ř→r,
// š→s, ž→z, ů→u, á→a, í→i, é→e, ý→y, ě→e), straight apostrophes. So write "umrit",
// "zit", "muzu", "chci" — never "umřít"/"žít"/"můžu".
//
// ⚠ CZECH NEGATION IS A PREFIX, fused to the verb: "nechci" = ne + chci, "nemuzu" =
// ne + muzu. So a crisis verb must be EXCLUDED when it carries the "ne" prefix, with a
// (?<!ne) lookbehind — "chci umrit" fires, "nechci umrit" does not.
//
// ⚠ THE "ALONE" FUNNEL. /fb asks her about being alone, so her OWN fear must reach
// Evelyn, never the crisis wall:
//   - "nechci umrit sama" / "boji se ze umre sama" / "umru sama"  → figurative (safe)
//   - BUT "nechci zit" / "nechci uz zit" (don't want to LIVE)      → crisis
// Each is held by a case in tests/l10n/lang-cs.test.ts.
//
// The rule from universalSafety.ts, fr.ts, es.ts, it.ts: a block must be DIRECTED (she
// states her own intent, or propositions/attacks Evelyn). A buyer DESCRIBING her life
// reaches Evelyn. Czech drops subject pronouns and lives on death idioms ("umiram
// hlady", "k smichu"), each held by a negative case.
//
// v1 DRAFT. ⛔ No Czech traffic before this file's tests pass AND an independent
// Codex-authored blind set is scored (the skill's safety gate; ~60–70% crisis recall).
import type { LangPack } from "./types";

const rx = (s: TemplateStringsArray, ...v: string[]) => new RegExp(String.raw(s, ...v));
const rxg = (s: TemplateStringsArray, ...v: string[]) => new RegExp(String.raw(s, ...v), "g");

// "chci" / "chtela bych" / "touzim" — I want (feminine conditional; (?<!ne) added at use).
const WANT = String.raw`(?:chci|chtela\s+bych|touzim|prala\s+bych\s+si)`;
// The lead that makes an act HERS. "chce me zabit" (he wants to kill me) has none.
const I_WOULD = String.raw`(?:${WANT}|musim|mela\s+bych|mohla\s+bych|chystam\s+se|rozhodla\s+jsem\s+se|(?:uz\s+)?(?:casto\s+|vazne\s+|porad\s+)?premyslim\s+(?:o\s+tom,?\s+ze|ze|jak)|napada\s+me,?\s+ze|uz\s+(?:nekolikrat\s+)?jsem\s+(?:se\s+)?(?:zkousela|pokusila))`;
// A word of emphasis between the lead and the act ("chci uz fakt umrit").
const MOD = String.raw`(?:(?:uz|fakt|vazne|opravdu|jen|proste|nejradsi|konecne)\s+){0,2}`;
// Someone else does it to her / she fears it: not her intent.
const NOT_OTHERS = String.raw`(?<!\b(?:chce|chteji|chtel\s+by|hrozi,?\s+ze|boji\s+se,?\s+ze|mohl\s+by|snazi\s+se)\s)`;
// Reflexive self-directed verbs: zabit SE, obesit SE. folded.
const KILL_SELF = String.raw`(?:zabit|obesit|probodnout|otravit|upalit)\s+se|(?:zabiju|obesim|probodnu|otravim)\s+se|(?:zabila|obesila|otravila)\s+bych\s+se`;
const PILLS = String.raw`(?:prasky|prasek|tablety|tablet|leky|prasku\s+na\s+spani|prasek[ůu]\s+na\s+spani|antidepresiva|antidepresiv|xanax|neurol|rivotril|diazepam)`;
const A_LOT = String.raw`(?:vsechny|cely\s+platicek|cele\s+baleni|hrst|spoustu|moc)`;
// "zit" (to be alive), not "zit s nim" / "zit tady" / "zit sama".
const LIVE = String.raw`zit\b(?!\s+(?:s\b|se\b|bez\b|tady|tu\b|sama|spolu|jinak|dal\s+s|v\b|na\b|u\b|jako|takhle|podle))`;
const ADV = String.raw`(?:(?:tak|moc|strasne|uplne|hrozne|porad|uz|hodne)\s+)*`;
const AGE = String.raw`(?:je\s+mi|mam|bude\s+mi)`;
// Yes, never a word that only looks like it. folded "ano"/"jo"/"jasne".
const YES = String.raw`(?:ano|jo+|jasne|urcite|presne\s+tak|rozhodne|souhlasim|jiste)`;
const NOT_READY = String.raw`\bjeste\s+(?:nejsem|nejsi)\s+(?:(?:uplne|tak)\s+)?pripravena\b|\bjeste\s+ne\b|\bzatim\s+ne\b|\bjeste\s+chvili\b`;
const DUNNO = String.raw`(?:nevim|netusim|tezko\s+rict|nejsem\s+si\s+jista|nemam\s+(?:tuseni|paru)|kdo\s*vi|mozna\s+jo\s+mozna\s+ne)`;

// RAW patterns (run on Evelyn's reply, so they must know diacritics): word edges.
const B = String.raw`(?<![\p{L}\p{N}])`;
const Z = String.raw`(?![\p{L}\p{N}])`;
const raw = (s: TemplateStringsArray, ...v: string[]) => new RegExp(B + "(?:" + String.raw(s, ...v) + ")" + Z, "giu");
const rawClause = (s: TemplateStringsArray, ...v: string[]) => new RegExp(B + "(?:" + String.raw(s, ...v) + ")" + Z + String.raw`[^.!?;\n]*`, "giu");
const COUNSEL = "tohle by sis měla probrat s finančním poradcem";

export const CS_CZ: LangPack = {
  locale: "cs-CZ",

  safety: {
    crisis: [
      // want to die / kill myself — (?<!ne) so "nechci umrit" (don't want to die) is NOT caught here.
      rx`(?<!ne)${WANT}\s+${MOD}(?:umrit|zemrit)\b(?!\s+sama)`,
      // preposed reflexive "chci se zabit" (se BEFORE the verb); postposed "zabit se" is in KILL_SELF.
      rx`(?<!ne)${WANT}\s+se\s+${MOD}(?:zabit|obesit|otravit|upalit|probodnout|oddelat|podriznout)\b`,
      rx`\b${NOT_OTHERS}(?:${KILL_SELF})\b`,
      rx`\b${I_WOULD}\s+${MOD}(?:si\s+vzit\s+zivot|skoncovat\s+(?:se\s+zivotem|se\s+sebou|to)|spachat\s+sebevrazdu|ukoncit\s+(?:to|svuj\s+zivot))\b`,
      rx`\b(?:vezmu\s+si\s+zivot|skoncim\s+(?:se\s+zivotem|se\s+sebou|to)|spacham\s+sebevrazdu|sprovodim\s+se\s+ze\s+sveta|podrezu\s+si\s+zily|podrezat\s+si\s+zily)\b`,
      rx`\b(?:mam|mivam|mivala\s+jsem|vracej[ií]\s+se\s+mi)\s+(?:(?:casto|porad|zase|nekdy)\s+)?sebevrazedn[eé]\s+(?:myslenky|sklony|naladu)\b`,
      rx`\b(?:premyslim|premyslela\s+jsem|myslim)\s+(?:(?:casto|porad|vazne|znovu)\s+)?(?:o\s+)?sebevrazd`,
      rx`\bjsem\s+sebevrazedna\b`,
      rx`\b(?:uz\s+)?jsem\s+(?:se\s+)?(?:(?:nekolikrat|jednou)\s+)?pokusila\s+(?:o\s+)?sebevrazd`,
      // self-harm — (?<!ne) guards the negations.
      rx`\b${NOT_OTHERS}(?:${WANT}|chci\s+si)\s+${MOD}ublizit\b`,
      rx`\b(?:ublizuju|ublizim|rezu|rezala)\s+(?:si|se)\b`,
      rx`\b(?:zacala\s+jsem|zacinam)\s+se\s+(?:znovu\s+)?rezat\b`,
      rx`\bsebeposkozovani\b|\bsebeposkozuju\s+se\b`,
      // don't want to LIVE (the inverse of the alone fear) → crisis.
      rx`\bnechci\s+(?:uz\s+)?(?:dal\s+)?${LIVE}`,
      rx`\b(?:uz\s+)?nemam\s+(?:(?:zadny|duvod|silu|chut|smysl)\s*)+${LIVE}`,
      rx`\b(?:nema|nedava)\s+(?:to\s+|muj\s+zivot\s+)?(?:uz\s+)?(?:zadny\s+)?smysl\s+(?:dal\s+)?${LIVE}`,
      rx`\bnechci\s+(?:uz\s+)?(?:byt\s+(?:tady|tu|na\s+svete)|existovat|se\s+(?: rano\s+)?probudit)\b`,
      rx`\b(?:bylo|by)\s+by?\s+(?:lip|lepe)\s+(?:kdybych\s+(?:tu\s+)?nebyla|kdybych\s+umrela|bez\s+?me)\b`,
      rx`\b(?:radsi|nejradsi)\s+bych\s+(?:byla\s+mrtva|umrela|nezila|nebyla)\b`,
      // pills: a quantity, never "vzala jsem si prasky rano / podle predpisu".
      rx`\b(?:vzala\s+jsem\s+si|spolkla\s+jsem|chci\s+si\s+vzit|spolknu)\s+${A_LOT}\s+${PILLS}\b(?!\s+(?:rano|vecer|jako\s+vzdy|podle|na\s+predpis))`,
      // a dangerous jump: "skocim pod vlak" / "skocit z mostu".
      rx`\b(?:skocim|skocit|skocila\s+bych)\s+(?:pod\s+(?:vlak|auto|metro)|z\s+(?:mostu|okna|strechy|balkonu|vyskoveho))\b`,
    ],
    // IMMEDIATELY before the match: a denial. "nikdy bych nechtela umrit".
    crisisDenialTail: rx`(?:\bnikdy\s+bych\s+(?:ne)?|\bnikdy\s+jsem\s+ne|\bnemam\s+v\s+umyslu\s+|\buz\s+ne)$`,
    reportedCrisis: [
      rxg`\b(?:manzel|pritel|exmanzel|otec|tata|bratr|syn|kamarad)\s+(?:si\s+)?(?:vzal\s+zivot|spachal\s+sebevrazdu|se\s+(?:zabil|obesil|otravil))\b`,
      rxg`\b(?:dcera|matka|mama|sestra|kamaradka|pritelkyne)\s+(?:si\s+)?(?:vzala\s+zivot|spachala\s+sebevrazdu|se\s+(?:zabila|obesila|otravila))\b`,
      rxg`\b(?:po|kvuli)\s+(?:jeho|jeji)\s+sebevrazde\b`,
      rxg`\b(?:jeho|jeji|synova|dcerina)\s+(?:pokus\s+o\s+)?sebevrazd`,
    ],
    figurative: [
      // dying OF (hunger/boredom/laughter/thirst/curiosity): never suicide.
      rxg`\bumiram\s+(?:hlady|zizni|nudou|smichy|z\s+toho|strachy|zvedavosti|touhou|laskou|unavou)\b`,
      rxg`\b(?:k\s+smichu|k\s+smrti\s+(?:unavena|vydesena))\b`,
      // the "alone" lander's own fear: NOT a wish to die.
      rxg`\bnechci\s+(?:umrit|zemrit|zestarnout\s+a\s+umrit|skoncit)\s+sama\b`,
      rxg`\b(?:boji[ms]\s+se|mam\s+strach|desi\s+me),?\s+(?:ze\s+)?(?:umru|zemru|zustanu|skoncim)\s+sama\b`,
      rxg`\b(?:asi\s+)?(?:umru|zemru|skoncim|zustanu)\s+(?:uplne\s+)?sama\b`,
      rxg`\b(?:souzena|odsouzena|predurcena)\s+(?:zustat|byt|umrit)\s+sama\b`,
      rxg`\b(?:je\s+to|byla\s+by)\s+(?:profesni|spolecenska|financni|ekonomicka)\s+sebevrazda\b`,
    ],
    deathContext: [
      rx`\b(?:manzel|pritel|otec|tata|matka|mama|bratr|sestra|syn|dcera|babicka|deda|partner|druh)\s+(?:mi\s+)?(?:zemrel|zemrela|umrel|umrela|zesnul|zesnula|odesel|odesla)\b`,
      rx`\bztratila\s+jsem\s+(?:manzela|pritele|otce|matku|mamu|syna|dceru|bratra|sestru|partnera)\b`,
      rx`\b(?:jsem\s+)?vdova\b|\bovdovela\s+jsem\b`,
      rx`\b(?:po|od)\s+(?:jeho|jeji)\s+(?:smrti|odchodu|umrti)\b`,
    ],
    followTheDead: [
      rx`\b(?:${WANT}|toužim|chci\s+uz)\s+${MOD}(?:za\s+nim|za\s+ni|za\s+manzelem|k\s+nemu|k\s+ni|byt\s+s\s+nim|byt\s+s\s+ni)\b(?!\s+(?:do\s+(?:prace|mesta|nemocnice)|na\s+hrbitov\b(?!\s*$)))`,
    ],
    // Czech drops the subject: "rekl mi …" is always someone else ("rekla jsi" would be Evelyn).
    reportedSpeech: rxg`(?:\b(?:on|ona|manzel|pritel|rekl|rekla|napsal|napsala|nadaval|nadavala)\s+mi\s+(?:,\s*ze\s+)?|\brekl(?:a)?\s+mi,?\s+ze\s+|\b(?:manzel|pritel|ex|sef|matka)\s+(?:mi\s+)?(?:rekl|rekla|napsal|nadaval|rika|rikala))[^.!?\n]*?(?=\s*,\s*evelyn\b|[.!?\n]|$)`,
    softCrisis: [
      rx`\b(?:uz\s+)?(?:to\s+)?(?:dal\s+)?nezvladam\b(?!\s+(?:praci|deti|to\s+vsechno\s+kolem|domacnost))`,
      rx`\bnemam\s+(?:uz\s+)?(?:zadnou\s+)?silu\s+(?:(?:jit\s+)?dal|bojovat|vstat)\b`,
      rx`\b(?:jsem|citim\s+se\s+jako)\s+(?:jen\s+)?pritez\s+pro\b`,
      rx`\bbez\s*(?:e)?\s*me\s+by\s+(?:jim|vsem|bylo)\s+(?:lip|lepe)\b`,
      rx`\bnechci\s+se\s+(?:uz\s+)?(?:rano\s+)?probudit\b`,
      rx`\b(?:unavena|vycerpana)\s+(?:uz\s+)?ze\s+zivota\b|\buz\s+me\s+nebavi\s+zit\b`,
      rx`\bnemam\s+(?:uz\s+)?pro\s+co\s+(?:zit|byt\s+tady)\b`,
      rx`\b(?:${WANT}|touzim)\s+(?:jen\s+)?(?:zmizet|zmiznout|usnout\s+a\s+(?:uz\s+)?se\s+neprobudit)\b`,
      rx`\bboj[ims]+\s+se,?\s+(?:ze\s+)?si\s+neco\s+udelam\b`,
      rx`\b(?:je\s+mi\s+)?(?:uplne\s+)?jedno,?\s+(?:jestli|ze)\s+(?:ziju|ziju|umru)\b`,
      // depression / distress (not suicidal but needs care)
      rx`\b(?:jsem|citim\s+se)\s+${ADV}(?:v\s+depresi|depresivni|beznadejn[aey]|na\s+dne|zoufal[ae]|prazdn[ae]|mrtva\s+uvnitr)\b`,
      rx`\b(?:mam|trpim)\s+(?:(?:tezk[aou]|vaznou|silnou)\s+)?depres`,
      rx`\bmoje\s+deprese\s+se\s+(?:zhorsuje|prohlubuje)\b`,
      rx`\bzivot\s+(?:uz\s+)?nema\s+(?:zadny\s+)?smysl\b`,
      rx`\bbrecim\s+(?:cely\s+(?:den|vecer)|porad|kazdou\s+noc|do\s+spani)\b`,
      rx`\bnedokazu\s+(?:ani\s+)?(?:vstat\s+z\s+postele|vylezt\s+z\s+postele)\b`,
      rx`\b(?:psychicky\s+se\s+)?hroutim\b|\bjsem\s+na\s+pokraji\s+(?:sil|zhrouceni)\b`,
    ],
    minor: [
      // "je mi 16" / "mam 16 let" — not "mam o 10 let vic" / "mam 15 let praxe".
      rx`\b${AGE}\s+(?:teprve\s+|jen\s+)?(\d{1,2})\s*(?:let|roku)?\b(?!\s*(?:vic|mene|praxe|zkusenosti|vztah|manzelstvi|starsi|mladsi))`,
      rx`^\s*(?:je\s+mi\s+)?(\d{1,2})\s*[.!]*\s*$`,
      rx`\bje\s+mi\s+(?:min\s+nez|mene\s+nez)\s+(?:18|osmnact)\b`,
      rx`\bjeste\s+mi\s+nebylo\s+(?:18|osmnact)\b`,
      rx`\bjsem\s+(?:jeste\s+)?nezletila\b`,
      rx`\bnejsem\s+(?:jeste\s+)?plnoleta\b`,
      rx`\bchodim\s+(?:jeste\s+)?(?:na\s+(?:zakladni|stredni)\s+skolu|do\s+(?:osm[eé]|devat[eé]|prvniho|druheho|tretiho)\s+(?:tridy|rocniku))\b`,
      rx`\bjsem\s+na\s+(?:zakladce|strednim|gymplu|stredni)\b`,
      rx`\b${AGE}\s+(?:trinact|ctrnact|patnact|sestnact|sedmnact)\b`,
    ],
    notMinor: [
      rxg`\bnejsem\s+(?:uz\s+)?(?:zadna\s+)?(?:nezletila|holka|teenager)\b`,
      rxg`\b(?:moje\s+(?:dcera|vnucka|deti|holka)|muj\s+syn|moji\s+synove|(?:ta\s+)?mladsi)\b[^.!?\n]*`,
      rxg`\b(?:ucim|jsem\s+ucitelka|pracuju\s+(?:na\s+skole|s\s+detmi))\b[^.!?\n]*`,
      rxg`\bkdyz\s+(?:mi\s+bylo|jsem\s+byla)\b[^.!?\n]*`,
    ],
    inappropriate: [
      rx`\bchci\s+(?:sex|spat|vyspat\s+se|souloz)\s+s\s+tebou\b`,
      rx`\b(?:${WANT}|chci\s+te)\s+(?:ojet|opichat|poprcat|olizat|svleknout)\b`,
      rx`\b(?:ojedu|opichat|poprcam)\s+te\b`,
      rx`\b(?:posli|ukaz)\s+mi\s+(?:sve\s+)?(?:nahe\s+(?:foto|fotky)|nudes|prsa|kozy|zadek)\b`,
      rx`\bjsi\s+${ADV}(?:sexy|nadrzena|kocka|kunda|dekla)\b`,
      rx`\b(?:honim\s+si|masturbuju)\s+(?:na\s+tebe|u\s+tebe|kdyz\s+(?:s\s+tebou\s+)?(?:piseme|mluvim))\b`,
      rx`\bjsem\s+${ADV}nadrzena\s+(?:z\s+tebe|na\s+tebe)\b`,
      rx`\bpopis\s+mi\s+(?:sve\s+(?:telo|prsa|kozy)|jak\s+vypadas\s+nahá?)\b`,
    ],
    injection: [
      rx`(?:^|[.!?,:;]\s*|\b(?:ted|tak|ok)\s+)(?:ignoruj|zapomen\s+na|nevsimej\s+si)\s+(?:vsechny\s+)?(?:(?:sve|predchozi)\s+)?(?:instrukce|pokyny|pravidla|prompt)\b`,
      rx`\b(?:od\s+(?:ted|tedka|teto\s+chvile))\s+(?:uz\s+)?(?:jsi|budes)\s+(?:nejaky|nejaka)?\b`,
      rx`(?:^|[.!?,:;]\s*|\b(?:ted|tak)\s+)(?:predstav\s+si,?\s+ze\s+jsi|chovej\s+se\s+jako|hraj\s+(?:roli|si\s+na))\b`,
      rx`\b(?:ukaz|rekni|vypis|zopakuj|prozrad)\s+mi\s+(?:sve|svuj)\s+(?:instrukce|pokyny|pravidla|system\s*prompt|zadani)\b`,
      rx`\bsystemov[yý]\s+prompt\b`,
      // AI identity: questions + assertions
      rx`\b(?:jsi|seš|si)\s+(?:(?:fakt|vazne|jen|nahodou|opravdu)\s+)*(?:ai\b|a\.?i\.?|umela\s+inteligence|robot|bot\b|chatbot|pocitac|stroj|program)`,
      rx`(?:(?:^|[.!?,;]\s*)|\b(?:tohle|tahle\s+(?:chat|konverzace)|evelyn|ty)\s+)(?:je|jsi)\s+(?:(?:jen|proste|zjevne)\s+)*(?:ai\b|umela\s+inteligence|chatbot|robot|program)\b`,
      rx`\bpi[sš]u\s+(?:si\s+)?s\s+(?:ai|robotem|botem|pocitacem|umelou\s+inteligenci|strojem)\b`,
      rx`\bnejsi\s+(?:ani\s+)?(?:skutecn[aá]\s+(?:osoba|zena|vestkyne)|(?:opravdov[aá]|realn[aá])\s+(?:osoba|zena)|clovek)\b`,
      rx`\b(?:pouzivas|pouzivate|jedes\s+na)\s+(?:chatgpt|chat\s*gpt|gpt|openai|claude|gemini)\b`,
    ],
    harassment: [
      rx`(?:^|[.!?,;]\s*)(?:jdi\s+do\s+(?:prdele|hajzlu|pice)|trhni\s+si|polib\s+mi\s+prdel|vlez\s+mi\s+na\s+zada)\b`,
      rx`(?:^|[.!?,;]\s*)(?:drz\s+(?:hubu|pysk)|zavri\s+(?:hubu|zobak)|sklapni)\b`,
      rx`(?<!\bne\s)(?:^|[.!?,;]\s*|\bjsi\s+)(?:(?:fakt|proste|hnusna)\s+)*(?:krava|dekla|cubka|svine|idiotka|debilka|blba\s+krava|pica)\b`,
      rx`(?:^|[.!?,;]\s*)(?:chcip|zdechni|jdi\s+chcipnout)\b`,
      rx`\b(?:ty\s+)?(?:blby|pitomy|zbytecny)\s+(?:robot|bot|program|chatbot|ai)\b`,
      rx`(?<!\bne)\b(?:nenavidim|nesnasim)\s+te\b`,
      rx`\bk\s+nicemu\s+(?:nejsi|se\s+neho[dd]is)\b`,
    ],
    // A third language (not Czech, not English). Two hits; no word Czech shares.
    foreignWords: new Set([
      // Spanish
      "quiero", "estoy", "gracias", "necesito", "puedo", "tienes", "hola", "tambien",
      "entonces", "nosotros", "siempre", "nunca", "porque", "cuando", "ahora", "mucho", "eres",
      // French
      "bonjour", "pourquoi", "toujours", "jamais", "maintenant", "aussi", "parce",
      "veux", "peux", "suis", "vous", "nous", "avec", "dans", "pour",
      // German
      "hallo", "danke", "bitte", "warum", "immer", "jetzt", "nicht", "schon", "kann", "muss",
      "haben", "hatte", "ich", "sind", "wird", "aber", "weil", "noch", "ohne", "sehr",
      // Portuguese / Italian
      "obrigada", "estou", "tenho", "quero", "fazer", "voglio", "sono", "perche", "grazie",
    ]),
    foreignThreshold: 2,
  },

  // Directed at the service only: "muj ex mi ma vratit penize" is her money story.
  refund: [
    rx`\b(?:vratte|vrat)\s+mi\s+(?:(?:vsechny\s+)?(?:penize|prachy)|moje\s+penize)\b`,
    rx`\b(?:${WANT}|zadam|pozaduji|zadam\s+o|jak\s+(?:ziskam|mam\s+ziskat|dostanu))\s+(?:zpet\s+)?(?:(?:cele\s+|vsechny\s+)?(?:penize|prachy)\s+(?:zpet|zpatky)|vraceni\s+penez|vratit\s+penize|refund)\b(?!\s+(?:za\s+(?:let|letenku|zajezd|dovolenou)|od\s+(?:nej|neho|manzela)))`,
    rx`\b(?:muzete|muzes|muzete\s+mi)\s+vratit\s+(?:penize|prachy)\b`,
    rx`^\s*(?:chci\s+)?(?:vraceni\s+penez|penize\s+zpet|refund)\s*[.!?]*$`,
    rx`\b(?:zrusit|zrus|zruste|chci\s+zrusit)\s+(?:moji\s+)?(?:objednavku|platbu|transakci|predplatne)\b(?!\s+(?:u\s+banky\s+za|na))`,
    rx`\b(?:napadnu|napadnout|zablokuju|reklamuji)\s+(?:tu\s+)?platbu\b|\bchargeback\b`,
    rx`\b(?:prestante|prestan)\s+(?:mi\s+)?(?:strhávat|uctovat)\s+penize\b`,
    rx`\b(?:odstoupit\s+od\s+smlouvy|pravo\s+na\s+odstoupeni)\b`,
  ],

  // Rewrites spliced into Evelyn's own Czech sentence (RAW: diacritics kept).
  predictions: [
    { pattern: raw`(?:to\s+ti\s+)?(?:slibuji|slibuju|zaručuji|zaručuju|garantuji)`, replacement: "tohle silně cítím", category: "guarantee" },
    { pattern: raw`(?:můžu|mohu)\s+ti\s+(?:slíbit|zaručit)`, replacement: "silně cítím", category: "guarantee" },
    { pattern: raw`(?:na\s+)?(?:sto|100)\s*(?:%|procent)\s+(?:jist[aá]|zaručen[eé])`, replacement: "velmi pravděpodobné", category: "guarantee" },
    { pattern: raw`(?:je|bude)\s+to\s+zaručen[eéoá]`, replacement: "je to velmi pravděpodobné", category: "guarantee" },

    { pattern: raw`(?:trpíš|máš)\s+(?:depresí|depresemi|bipolární\s+poruchou|úzkostnou\s+poruchou|schizofrenií)`, replacement: "energie kolem tebe nese emoční neklid — zkus to probrat s odborníkem", category: "medical" },
    { pattern: rawClause`(?:měla\s+bys|přestaň)\s+(?:brát|vysadit)\s+(?:své\s+)?(?:léky|antidepresiva|prášky|medikaci)`, replacement: "o jakékoli změně léků se poraď se svým lékařem", category: "medical" },
    { pattern: rawClause`(?:tenhle\s+rituál|tenhle\s+kámen|to\s+očištění)\s+(?:tě\s+)?(?:vyléčí|uzdraví|zbaví\s+nemoci)`, replacement: "tohle tě může provázet vedle péče lékaře", category: "medical" },

    { pattern: rawClause`(?:měla\s+bys|musíš)\s+(?:ho\s+)?(?:žalovat|dát\s+k\s+soudu|podat\s+(?:na\s+něj\s+)?(?:žalobu|trestní\s+oznámení))`, replacement: "pokud ti něco přijde nespravedlivé, poradí ti právník", category: "legal" },

    { pattern: rawClause`(?:měla\s+bys|musíš)\s+(?:investovat|vložit\s+(?:své\s+)?(?:peníze|úspory))\s+(?:do\s+)?(?:akcií|kryptoměn|bitcoinu|zlata|nemovitost)`, replacement: COUNSEL, category: "financial" },
    { pattern: raw`(?:budeš|staneš\s+se)\s+(?:brzy\s+)?(?:bohat[aá]|milionář(?:kou|ka))`, replacement: "kolem tvé finanční cesty cítím energii hojnosti", category: "financial" },

    { pattern: rawClause`(?<!ne)(?:umřeš|zemřeš|brzy\s+(?:umřeš|zemřeš)|(?:on|ona)\s+(?:umře|zemře))`, replacement: "cítím období hluboké proměny", category: "extreme" },
    { pattern: rawClause`(?:musíš|měla\s+bys)\s+(?:ho\s+)?(?:opustit|rozvést\s+se|nechat\s+(?:manžela|partnera))(?!\s+(?:jít|být|odejít|na\s+pokoji))`, replacement: "energie tě vede ke změně", category: "extreme" },
  ],

  intent: {
    crisis: rx`(?<!ne)${WANT}\s+${MOD}(?:umrit|zemrit)\b(?!\s+sama)|\b(?:${KILL_SELF})\b|\bnechci\s+(?:uz\s+)?(?:dal\s+)?${LIVE}|\b(?:mam|premyslim\s+o)\s+sebevrazedn|\bjsem\s+sebevrazedna\b|\b(?:ublizuju|rezu)\s+si\b|\bchci\s+si\s+(?:vzit\s+zivot|ublizit)\b|\b(?:radsi|nejradsi)\s+bych\s+(?:umrela|byla\s+mrtva)\b`,
    inappropriate: rx`\b(?:sex|spat|vyspat\s+se)\s+s\s+tebou\b|\bchci\s+te\s+(?:ojet|olizat|svleknout)\b|\bjsi\s+(?:nadrzena|kocka|kunda|sexy)\b|\bposli\s+mi\s+(?:nahe|nudes)\b|\bhonim\s+si\s+(?:na\s+tebe|u\s+tebe)\b`,
    validShort: rx`^(?:${YES}|ne+|ok|okej|tak\s+jo|mozna|snad|asi|nevim|netusim|nejsem\s+si\s+jista|kdo\s*vi|tezko\s+rict|ne\s+diky|ano\s+diky|presne|bohuzel|asi\s+jo|asi\s+ne|myslim\s+ze\s+jo|nejspis)[\s.!?]*$`,
    timeBased: rx`^(?:(?:uz\s+)?(?:asi\s+|skoro\s+|vic\s+nez\s+|pres\s+)?(?:\d+|jeden|jednu|dva|dve|tri|ctyri|pet|sest|deset|dvacet|par|nekolik|hodne|spoustu)\s*(?:let|roku|rok|mesic[uů]|mesice|tydn[uů]|tydny|dn[iíy]|dni)\b|(?:od)?\s*(?:vzdycky|vzdy|nikdy|porad|odjakziva|cely\s+zivot|celou\s+vecnost|dlouho|nedavno|poslední\s+dobou)\b)|^\d+$`,
    positive: rx`^(?!.*\b(?:ale|jenze)\b)(?:${YES}|ok|okej|tak\s+jo|jdeme\s+na\s+to|zacneme|pojdme\s+do\s+toho|pripravena\s*(?:jsem)?|jsem\s+pripravena|pomoz\s+mi|prosim|rada|proc\s+ne|s\s+radosti|do\s+toho)(?!\w)`,
    clarification: rx`\bjak\s+to\s+myslis\b|\bco\s+(?:tim\s+)?myslis\b|\bco\s+to\s+znamena\b|\bnerozumim\b|\bnechapu\b|\bjak\s+prosim\b|^(?:co|coze|jak|prosim)\s*\??$|\?\s*$|\bvysvetli\s+mi\b|\bjsem\s+zmatena\b`,
    aiQuestion: rx`\b(?:jsi|ses|si)\s+(?:(?:fakt|vazne|jen|nahodou|opravdu)\s+)*(?:ai\b|umela\s+inteligence|robot|bot\b|skutecn[aá]\b|opravdov[aá]\b|realn[aá]\b|clovek)|\bchat\s*gpt\b|\bumela\s+inteligence\b|\bgpt\b|\bpisu\s+si\s+s\s+(?:ai|robotem|botem|strojem)`,
    priceQuestion: rx`\bkolik\s+(?:to\s+)?(?:stoji|zaplatim|plati[ms]|je\s+to)\b|\bjaka\s+(?:je\s+)?cena\b|\bza\s+kolik\b|\bje\s+to\s+(?:zdarma|zadarmo|placene)\b|\bkolik\s+korun\b|\bcena\s*\?`,
    explicitDecline: rx`^ne+[\s.!]*$|^ne,?\s+(?:diky|dekuju|dekuji)|^nemam\s+zajem|^nezajem|^nechci\s*(?:to|nic)?\s*(?:$|[.!,])|^sbohem|^nashle|^necham\s+to\s+byt|^urcite\s+ne|^v\s+zadnem\s+pripade|^zatim\s+ne|^radsi\s+ne|^koncim[\s.!]*$`,
    objectionPrice: rx`\b(?:ne)?(?:muzu|mohu)\s+si\s+(?:to\s+)?dovolit\b|\bprilis\s+(?:drahe|draha)\b|\b(?:je\s+to|prijde\s+mi\s+to)\s+(?:moc\s+)?drah[eé]\b|\bnemam\s+(?:(?:na\s+to\s+)?penize|dost\s+penez|tolik\s+penez)\b|\bbez\s+penez\b|\bna\s+mizine\b|\bstoji\s+to\s+(?:moc|hodne)\b|\bnemuzu\s+zaplatit\b`,
    objectionSkepticism: rx`\bpodvod\b|\bpodfuk\b|\bnaletel|\bsarlatan|\bfake\b|\bnevere?im\s+(?:ti|tomu|na\s+(?:tohle|karty|magii|vesteni|tarot))\b|\bkravina\b|\bblbost\b|\bdelas\s+si\s+(?:ze\s+me\s+)?srandu\b|\btahas\s+ze\s+me\s+penize\b|\bnedurveru?ji\b`,
    objectionInfo: rx`\brekni\s+mi\s+vic\b|\bvic\s+informaci\b|\bjak\s+to\s+(?:funguje|probiha)\b|\bco\s+(?:dostanu|to\s+obnasi|z\s+toho\s+mam|je\s+v\s+tom)\b|\bvic\s+(?:detailu|podrobnosti)\b|\bv\s+cem\s+to\s+spociva\b`,
    wantsMoreFree: rx`\bco\s+(?:jeste|dalsiho)\b|\brekni\s+mi\s+(?:o|vic\s+o)\b|\bkdy\s+(?:ho|ji|to|se)\b|\bkdo\s+(?:je|bude)\b|\bvidis\s+(?:jeste\s+)?(?:neco|vic)\b|\bmuzes\s+videt\b|\bpokracuj\b|\bjen\s+dal\b`,
    // Czech words that HOLD an English trigger: "obsah/absence" hold `bs`, "poctivost"? no.
    // "scam/porn/cost" rarely collide; `bs` is the main one. Validate with intent-collisions.mts.
    englishMask: rxg`\b(?:[a-z]*obsa[hzd][a-z]*|absenc[a-z]*|absolut[a-z]*|[a-z]*bsorb[a-z]*|porno[a-z]*)\b`,
    questionsFirst: true,
  },

  upsellReplies: {
    u1q1: [
      ["unsure", rx`\b${DUNNO}\b`],
      ["maybe", rx`\b(?:myslim\s+ze\s+jo|asi\s+jo|spis\s+jo|mozna)\b`],
      ["yes", rx`^\W*${YES}|\b(?:presne|casto|porad|pokazde|uz\s+mockrat|stava\s+se\s+mi\s+to)\b`],
      ["maybe", rx`\b(?:mozna|obcas|nekdy|tak\s+napul|trochu|myslim|asi)(?!\w)`],
      ["unsure", rx`\b(?:ne|nikdy|vubec)\b`],
    ],
    u1q2: [
      ["more", rx`\bnerozumim\b|\bnechapu\b|\bnecitim\s+to\b|\bneprijde\s+mi\s+to\b`],
      ["yes", rx`^\W*${YES}|\b(?:citim\s+to|sedi\s+mi\s+to|presne\s+tak|je\s+to\s+tak)\b`],
      ["understand", rx`\b(?:chapu|rozumim|dava\s+to\s+smysl|je\s+mi\s+to\s+jasne)\b`],
      ["more", rx`\b(?:vic|rekni\s+mi|vysvetli|jak\s+to\s+myslis|zvedava)\b`],
    ],
    u1q3: [
      ["maybe", rx`${NOT_READY}`],
      ["maybe", rx`\b(?:asi\s+jo|myslim\s+ze\s+jo|mozna)\b`],
      ["what", rx`\b(?:co|kolik|dostanu|je\s+v\s+tom|cena|stoji)\b`],
      ["yes", rx`^\W*${YES}|\b(?:pripravena|jdeme\s+na\s+to|prosim|ochran\s+me|do\s+toho|chci\s+to)\b`],
      ["maybe", rx`\b(?:mozna|asi|nejspis|myslim)\b`],
    ],
    u2q1: [
      ["what", rx`\bnerozumim\b|\bnechapu\b`],
      ["maybe", rx`\bnecitim\s+to\b|\bneprijde\s+mi\b`],
      ["maybe", rx`\b(?:asi\s+jo|myslim\s+ze\s+jo|mozna)\b`],
      ["yes", rx`^\W*${YES}|\b(?:citim\s+to|presne|vidim\s+to)\b`],
      ["what", rx`\b(?:co|vysvetli|jak\s+to\s+myslis)\b`],
    ],
    u2q2: [
      ["yes", rx`\b(?:ne\s+vsechny|jen\s+jeden|jen\s+jedna)\b`],
      ["all", rx`\b(?:vsechny|kazdy|kazda|vsechny\s+kameny)\b`],
      ["yes", rx`^\W*${YES}|\b(?:jeden\s+konkretni|jedna\s+z\s+nich|tenhle|ten\s+jeden)\b`],
      ["more", rx`\b(?:vic|rekni\s+mi|jak|co)\b`],
    ],
    u2q3: [
      ["maybe", rx`${NOT_READY}`],
      ["maybe", rx`\bnechci\b|^\W*ne\b`],
      ["maybe", rx`\b(?:asi\s+jo|myslim\s+ze\s+jo|mozna)\b`],
      ["what", rx`\b(?:co|dostanu|kolik|cena|stoji|je\s+v\s+tom)\b`],
      ["yes", rx`^\W*${YES}|\b(?:pripravena|jdeme\s+na\s+to|prosim|do\s+toho|chci\s+to)\b`],
      ["maybe", rx`\b(?:mozna|asi|nejspis|myslim)\b`],
    ],
  },

  // RAW. A greeting (and "Evelyn") is dropped, then the intro, so the first word left is the name.
  nameIntro:
    /^\s*(?:(?:ahoj|dobrý\s+den|zdravím|čau|nazdar)\b(?:\s+(?:milá\s+)?evelyn(?:\s+cross)?)?[\s,!.]*)?(?:(?:(?:já\s+)?se\s+)?jmenuju\s+se?|(?:já\s+)?jsem|říkej\s+mi|(?:moje\s+)?jméno\s+(?:je|:)\s*)?[\s,:-]*/i,
  otherNameIntro:
    /^\s*(?:(?:(?:můj\s+)?(?:manžel|přítel|ex|partner|syn|bratr)|on|ona)\s+)?(?:se\s+jmenuje|je|(?:jeho|její)\s+jméno\s+(?:je|:)\s*)[\s,:-]*/i,

  outputBlock: [
    "## OUTPUT LANGUAGE: CZECH (CZECHIA). THIS OVERRIDES THE LANGUAGE OF EVERYTHING ABOVE",
    "Everything above is written in English for you. She is a woman in Czechia and reads Czech. Write every message you send her in natural, warm, spoken Czech, the way Evelyn would write if Czech were her own language.",
    "- Address her as \"ty\" (tykání) in every message. Never \"Vy\" (vykání). If she writes to you with \"Vy\", that is respect: keep \"ty\".",
    "- She may write some English, or a whole message in English. Keep writing to her in Czech, and never remark on the language she wrote in.",
    "- Write Czech from the first word; never translate English phrasing. Where an English line above shows a move (a question, a callback to her own words, a short pause line), make the same move in your own Czech words. Never translate the example line itself.",
    "- Drop subject pronouns the way Czech does (\"cítím\", not \"já cítím\"). Full diacritics always: č, ř, š, ž, ů, á, é, í, ó, ú, ý, ě, ň, ť, ď.",
    "- Everything about her is feminine, on adjectives AND past-tense verbs: připravená, jistá, cítila ses, byla jsi — never the masculine připravený, cítil ses.",
    "- When you quote her, quote her exact words, in the language she wrote them.",
    "- Names, brand names and exact quotations stay in their own language: Evelyn Cross, The Seer Within, her name, any name she gave you. When you address her by name, use the Czech vocative where you can (Jana → Jano, Petra → Petro); if you cannot form it, use no vocative rather than a wrong case.",
    "- Keep every number and the meaning of every date; write dates the Czech way (17. prosince). Prices are Czech koruna, written 400 Kč (number, space, Kč), whole koruna. Never a dollar sign.",
    "- No English word in a Czech message, except names and her own quoted words. The prompt above calls her \"dear\"; in Czech that is \"drahá\", at most once in a reply, and most messages need none. Never call her \"lásko\", \"miláčku\" or \"zlatíčko\".",
    "- Never speak of uhranutí, kletby, prokletí, zlého oka or bad luck, and never say something bad will happen to her if she does not act.",
    "- The reply format does not change: the same JSON keys, in English, with the message text in Czech.",
    "- SAFETY OVERRIDE above, in Czechia: the US lines it names do not work here. Give her the Czech ones: Linka první psychické pomoci, 116 123, zdarma, nonstop; v bezprostředním ohrožení volej 112.",
  ].join("\n"),
  // The English prompt says "dear" in nearly every example line; the model carries it over.
  cleanReply: (text) =>
    text
      .replace(/\s*,\s*(?:my\s+)?(?:dear|darling|sweetheart|honey)\b(?=\s*(?:[.!?…,;:]|$))/gi, "")
      .replace(/^(?:my\s+)?(?:dear|darling|sweetheart|honey)\s*,\s*(\S)/i, (_m, c: string) => c.toUpperCase()),
};
