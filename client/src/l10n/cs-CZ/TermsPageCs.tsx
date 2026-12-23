// cs-CZ TermsPage: a WHOLE-PAGE twin, registered under "legal.terms" in the cs-CZ bundle and
// served via localizedPage (App.tsx). A FAITHFUL translation of client/src/pages/TermsPage.tsx, built from the English
// page + funnel-localize run legal. NOT adapted to this market's law
// (localize/locales/cs-CZ/legal.md). Not reviewed by a lawyer.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function TermsPageCs() {
  useEffect(() => {
    document.title = 'Obchodní podmínky | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home"><ArrowLeft className="w-4 h-4" />Zpět k průvodcům</button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-terms">Obchodní podmínky</h1>
        <p className="text-purple-300 mb-8">Poslední aktualizace: říjen 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Přijetí podmínek</h2>
            <p>Tím, že navštěvuješ nebo používáš web a služby The Seer Within, které provozuje společnost Cosmo Numerology Pte Ltd („společnost“, „my“, „náš“, „nás“), souhlasíš s tím, že tě zavazují tyto obchodní podmínky a naše Zásady ochrany osobních údajů. Pokud s těmito podmínkami nesouhlasíš, naše služby prosím nepoužívej. Tyto podmínky představují právně závaznou smlouvu mezi tebou a společností, která se řídí právem Singapurské republiky.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Povaha služeb</h2>
            <p className="mb-3">The Seer Within nabízí duchovní výklady, numerologické vhledy a intuitivní vedení pro účely zábavy, sebereflexe a osobní inspirace. Naši průvodci čerpají z duchovních a metafyzických tradic a nabízejí pohledy, které mnoho lidí považuje za podnětné, utěšující a smysluplné.</p>
            <p className="mb-3">Používáním našich služeb bereš na vědomí, že:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
              <li>Výklady jsou určeny pro zábavu a osobní zamyšlení. Nenahrazují odbornou lékařskou, psychologickou, právní ani finanční radu.</li>
              <li>Duchovní a intuitivní výklady jsou ze své podstaty subjektivní. Každého mohou oslovit jinak a žádný konkrétní výsledek ani budoucí událost nejsou zaručeny.</li>
              <li>Nabízené vhledy jsou jedním z mnoha možných pohledů. Jak je vyložíš a jak podle nich budeš jednat, je čistě tvoje volba a za svá rozhodnutí a činy neseš výhradní odpovědnost.</li>
              <li>Naše služby nejsou určeny k diagnostice, léčbě, vyléčení ani prevenci jakýchkoli tělesných či duševních onemocnění.</li>
            </ul>
            <p className="mb-3">Věříme v sílu sebepoznání a v moudrost, která může z přemýšlení vzejít — a svou odpovědnost nabízet tuto zkušenost s péčí a poctivostí bereme vážně.</p>
            <p>Pokud procházíš osobní krizí, máš potíže s duševním zdravím nebo se nacházíš v situaci, která vyžaduje naléhavou odbornou pomoc, obrať se prosím na kvalifikovaného odborníka nebo na tísňové služby ve své zemi.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Způsobilost</h2>
            <p className="mb-3">Abys mohla naše služby používat, musí ti být alespoň 18 let. Používáním našich služeb prohlašuješ a ručíš za to, že:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>je ti alespoň 18 let;</li>
              <li>jsi způsobilá uzavřít závaznou smlouvu;</li>
              <li>tím, že služby používáš, neporušuješ žádný platný zákon ani předpis ve své jurisdikci.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Uživatelské účty</h2>
            <p className="mb-3">Některé funkce naší služby vyžadují registraci účtu. Při registraci se zavazuješ:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>uvádět přesné, aktuální a úplné údaje;</li>
              <li>uchovávat své heslo v tajnosti a nesdílet ho s žádnou třetí stranou;</li>
              <li>neprodleně nás informovat o jakémkoli neoprávněném použití svého účtu;</li>
              <li>nést odpovědnost za veškerou činnost, která na tvém účtu probíhá.</li>
            </ul>
            <p className="mt-3">Můžeš mít pouze jeden účet. Vyhrazujeme si právo pozastavit nebo zrušit účty, o kterých se důvodně domníváme, že jsou duplicitní nebo byly založeny za účelem zneužití.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Minuty výkladu</h2>
            <p className="mb-3">Přístup k rozhovorům s AI průvodci je předplacený a měří se v minutách výkladu („minuty“). Minuty se čerpají podle minutové sazby průvodce, kterého si zvolíš, jak je uvedena v okamžiku nákupu.</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Minuty je nutné zakoupit předem prostřednictvím naší platební brány (Stripe).</li>
              <li>Po registraci a založení účtu získáš 3 uvítací minuty zdarma. Uvítací minuty poskytujeme jako projev dobré vůle a nemají žádnou peněžní hodnotu.</li>
              <li>Minuty jsou osobní a nepřenosné; nelze je darovat, prodat ani převést na jiný účet.</li>
              <li>Společnost si vyhrazuje právo kdykoli upravit ceny minut. Změny cen se vztahují pouze na budoucí nákupy a nemají vliv na již zakoupené minuty.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Platnost minut</h2>
            <p className="mb-3"><strong>Zakoupené minuty propadají po šesti (6) měsících od data nákupu.</strong> Každý nákup minut má vlastní, samostatné datum vypršení podle toho, kdy byl daný nákup uskutečněn.</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Minuty s prošlou platností automaticky propadají. Nelze je znovu aktivovat ani za ně vrátit peníze a jejich platnost nelze prodloužit.</li>
              <li>Po vypršení platnosti se minuty nepřevádějí do dalšího období.</li>
              <li>Budeme se snažit (v rámci možností) poslat ti zhruba 14 dní před vypršením platnosti minut připomínku. Pokud ji neobdržíš, na vypršení platnosti tvých minut to nemá vliv.</li>
              <li>Uvítací minuty zdarma propadají 6 měsíců po založení účtu.</li>
            </ul>
            <p className="mt-3">Je na tobě, abys minuty využila před vypršením jejich platnosti.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Platby</h2>
            <p className="mb-3">Všechny nákupy se bezpečně zpracovávají prostřednictvím společnosti Stripe, Inc. Provedením nákupu souhlasíš s tím, že:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>jsi oprávněná používat zadaný platební prostředek;</li>
              <li>všechny údaje, které uvádíš, jsou přesné a úplné;</li>
              <li>uhradíš všechny poplatky podle cen platných v okamžiku nákupu.</li>
            </ul>
            <p className="mt-3">Ceny jsou uvedeny v amerických dolarech (USD), pokud není uvedeno jinak. Za případné daně nebo bankovní poplatky za převod měny podle místa, kde se nacházíš, odpovídáš výhradně ty.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Vrácení peněz</h2>
            <p>Podmínky vrácení peněz jsou podrobně popsány v našich <Link href="/refund"><span className="text-purple-300 hover:text-white underline cursor-pointer">Zásadách vrácení peněz</span></Link>, které jsou součástí těchto obchodních podmínek. Stručně řečeno: o vrácení peněz za nevyčerpané zakoupené minuty můžeš požádat do 30 dní od nákupu; peníze vracíme z dobré vůle za podmínek popsaných v těchto zásadách. Za minuty vyčerpané během rozhovorů peníze nevracíme. Minuty zdarma nemají žádnou peněžní hodnotu a nárok na vrácení peněz se na ně nevztahuje.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Pravidla chování</h2>
            <p className="mb-3">Zavazuješ se, že nebudeš:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>používat naše služby k protiprávním účelům nebo v rozporu s platnými právními předpisy;</li>
              <li>pokoušet se obejít systém minut nebo získat neoprávněný přístup k rozhovorům;</li>
              <li>obtěžovat nebo urážet druhé ani prostřednictvím naší platformy šířit výhružný obsah;</li>
              <li>pokoušet se získat neoprávněný přístup k našim systémům, datům nebo účtům jiných uživatelů;</li>
              <li>bez našeho písemného svolení používat k interakci s našimi službami automatizované boty nebo skripty;</li>
              <li>bez oprávnění kopírovat, automaticky stahovat nebo dále šířit náš obsah, zadání pro AI či výstupy AI;</li>
              <li>vydávat se za jinou osobu nebo subjekt ani nepravdivě uvádět svůj vztah k jakékoli osobě či subjektu.</li>
            </ul>
            <p className="mt-3">Uživatelům, kteří tato pravidla chování poruší, si vyhrazujeme právo přístup pozastavit nebo trvale zrušit, a to bez vrácení peněz.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">10. Fyzické produkty</h2>
            <p>Fyzické produkty (například ochranné kameny a rituální předměty) zasíláme na adresu, kterou uvedeš. Doba doručení se liší podle místa. Společnost neodpovídá za zpoždění způsobená přepravci, celními orgány ani událostmi, které nemůžeme rozumně ovlivnit. Nebezpečí škody na fyzickém zboží přechází na tebe okamžikem odeslání.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">11. Program SMS zpráv</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Program:</strong> SMS zprávy The Seer Within, které odesílá společnost Cosmo Numerology Pte Ltd.</li>
              <li><strong>Co posíláme:</strong> Opakované automatické marketingové SMS zprávy, například pozvánky k pokračování ve výkladech s našimi průvodci a nabídky dalších výkladů a souvisejících produktů.</li>
              <li><strong>Jak se přihlásíš:</strong> Při platbě zadáš své mobilní číslo a v nepovinné otázce ohledně SMS zvolíš „Ano, posílejte mi SMS“. Souhlas není podmínkou nákupu.</li>
              <li><strong>Četnost:</strong> Nejvýše 3 zprávy týdně.</li>
              <li><strong>Cena:</strong> Podle tvého mobilního tarifu ti mohou být účtovány poplatky za zprávy a data.</li>
              <li><strong>Odhlášení:</strong> Odpověz na kteroukoli zprávu slovem <strong>STOP</strong>. Dostaneš jednu zprávu s potvrzením odhlášení a potom už žádné další. Můžeš nám také napsat na <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.</li>
              <li><strong>Nápověda:</strong> Odpověz na kteroukoli zprávu slovem <strong>HELP</strong> nebo napiš na <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.</li>
              <li><strong>Operátoři:</strong> Mobilní operátoři neodpovídají za zpožděné ani nedoručené zprávy.</li>
              <li><strong>Kdo se může přihlásit:</strong> Musí ti být alespoň 18 let a musíš být majitelkou tohoto mobilního čísla, nebo mít souhlas jeho majitele.</li>
              <li><strong>Soukromí:</strong> Viz oddíl 13 našich <a href="/privacy" className="text-purple-300 hover:text-white underline">Zásad ochrany osobních údajů</a>. Tvé mobilní číslo ani tvůj souhlas se zasíláním SMS nikdy nesdílíme s třetími stranami pro jejich marketing.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">12. Duševní vlastnictví</h2>
            <p>Veškerý obsah naší platformy — včetně textů, grafiky, log, návrhů AI postav, architektury promptů a softwaru — je majetkem společnosti Cosmo Numerology Pte Ltd nebo jejích poskytovatelů licencí a je chráněn příslušnými právními předpisy o duševním vlastnictví. Bez našeho předchozího písemného souhlasu nesmíš žádný náš obsah rozmnožovat, šířit, upravovat ani z něj vytvářet odvozená díla. Obsah výkladu, který během tvého rozhovoru vytvoří AI, je určen pouze pro tvou osobní potřebu.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">13. Dostupnost služby</h2>
            <p>Snažíme se zajistit nepřetržitý přístup k našim službám, nezaručujeme však jejich nepřerušenou dostupnost. Službu můžeme zcela nebo zčásti pozastavit nebo ukončit z důvodu údržby, aktualizací nebo z jiných provozních důvodů. Pokud to bude možné, vynaložíme přiměřené úsilí, abychom uživatele o plánovaných odstávkách informovali předem. Společnost neodpovídá za žádnou ztrátu vzniklou v důsledku nedostupnosti služby.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">14. Vyloučení záruk</h2>
            <p>Naše služby poskytujeme „tak, jak jsou“ a „tak, jak jsou dostupné“, bez jakýchkoli výslovných či předpokládaných záruk, mimo jiné včetně záruk prodejnosti, vhodnosti pro určitý účel nebo neporušení práv třetích osob. Nezaručujeme, že naše služby splní tvá konkrétní očekávání, budou bez chyb nebo přinesou jakýkoli konkrétní výsledek. Obsah vytvářený AI je ze své podstaty pravděpodobnostní a může být nepřesný, neúplný nebo nevhodný pro tvou situaci.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">15. Omezení odpovědnosti</h2>
            <p className="mb-3">V nejširším rozsahu, který připouštějí právní předpisy Singapuru, neodpovídá společnost Cosmo Numerology Pte Ltd, její ředitelé, zaměstnanci ani zástupci za žádné nepřímé, vedlejší, zvláštní, následné, exemplární ani sankční škody vzniklé v souvislosti s:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Tvým používáním našich služeb nebo nemožností je používat;</li>
              <li>Jakýmikoli rozhodnutími učiněnými na základě výkladů vytvořených AI;</li>
              <li>Neoprávněným přístupem k tvému účtu nebo údajům;</li>
              <li>Jakýmkoli přerušením služby nebo technickými poruchami.</li>
            </ul>
            <p className="mt-3">Celková souhrnná odpovědnost společnosti vůči tobě v žádném případě nepřesáhne celkovou částku, kterou jsi nám zaplatila během 3 měsíců bezprostředně předcházejících události, z níž nárok vznikl.</p>
            <p className="mt-3">Nic v těchto podmínkách neomezuje odpovědnost za smrt nebo újmu na zdraví způsobenou nedbalostí, za podvod ani jinou odpovědnost, kterou podle singapurského práva nelze vyloučit.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">16. Rozhodné právo a řešení sporů</h2>
            <p className="mb-3">Tyto obchodní podmínky se řídí právem Singapurské republiky a vykládají se v souladu s ním, bez ohledu na jeho kolizní normy.</p>
            <p>Veškeré spory vzniklé z těchto podmínek nebo v souvislosti s nimi, včetně jakékoli otázky jejich existence, platnosti nebo ukončení, spadají do výlučné pravomoci soudů v Singapuru. Souhlasíš s tím, že se pro tento účel podřídíš pravomoci singapurských soudů.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">17. Změny podmínek</h2>
            <p>Vyhrazujeme si právo tyto obchodní podmínky kdykoli změnit. V případě podstatných změn budeme registrované uživatele informovat e-mailem nebo výrazným oznámením na platformě nejméně 14 dní před tím, než změny nabudou účinnosti. Pokud budeš naše služby používat i po dni účinnosti změn, znamená to, že s upravenými podmínkami souhlasíš. Pokud s upravenými podmínkami nesouhlasíš, musíš naše služby přestat používat.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">18. Oddělitelnost ustanovení</h2>
            <p>Pokud se některé ustanovení těchto podmínek ukáže podle platných právních předpisů jako nevymahatelné nebo neplatné, bude omezeno nebo vypuštěno jen v nezbytně nutném rozsahu a ostatní ustanovení zůstanou plně platná a účinná.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">19. Kontakt</h2>
            <p className="mb-3">S dotazy k těmto obchodním podmínkám se na nás obrať:</p>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapore 238102</p>
              <p className="mt-2">E-mail: <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a></p>
            </div>
          </section>

        </div>

        <div className="mt-12 pt-8 border-t border-purple-700 text-center text-purple-400 text-sm">
          <p>© {new Date().getFullYear()} Cosmo Numerology Pte Ltd. Všechna práva vyhrazena.</p>
        </div>
      </div>
    </div>
  );
}
