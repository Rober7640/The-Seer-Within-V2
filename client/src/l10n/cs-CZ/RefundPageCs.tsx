// cs-CZ RefundPage: a WHOLE-PAGE twin, registered under "legal.refund" in the cs-CZ bundle and
// served via localizedPage (App.tsx). A FAITHFUL translation of client/src/pages/RefundPage.tsx, built from the English
// page + funnel-localize run legal. NOT adapted to this market's law
// (localize/locales/cs-CZ/legal.md). Not reviewed by a lawyer.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function RefundPageCs() {
  useEffect(() => {
    document.title = 'Zásady vrácení peněz | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home"><ArrowLeft className="w-4 h-4" />Zpět k průvodcům</button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-refund">Zásady vrácení peněz</h1>
        <p className="text-purple-300 mb-8">Poslední aktualizace: únor 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Náš závazek</h2>
            <p>Na platformě The Seer Within, kterou provozuje společnost Cosmo Numerology Pte Ltd, chceme, aby sis byla jistá každým nákupem. Minuty digitálního výkladu se sice spotřebovávají okamžitě při použití, ale víme, že se okolnosti mohou změnit — proto za podmínek uvedených v těchto zásadách dobrovolně vracíme peníze za nevyužité minuty.</p>
            <p className="mt-3">Tyto zásady jsou součástí našich <Link href="/terms"><span className="text-purple-300 hover:text-white underline cursor-pointer">Obchodních podmínek</span></Link>. Pojmy definované v těchto podmínkách mají i zde stejný význam.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Minuty výkladu — dobrovolné vrácení peněz</h2>
            <div className="bg-purple-900/60 border border-purple-500 rounded-lg p-4 mb-4">
              <p className="font-semibold text-white mb-1">Shrnutí: o dobrovolné vrácení peněz za nevyužité zakoupené minuty můžeš požádat do 30 dnů od nákupu.</p>
            </div>
            <p className="mb-3">Žádost o vrácení peněz za zakoupené minuty výkladu posoudíme, pokud:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
              <li>Žádost podáš do <strong>30 kalendářních dnů</strong> od data původního nákupu; a</li>
              <li>Minuty z tohoto nákupu <strong>nebyly využity</strong> v žádném rozhovoru s průvodcem.</li>
            </ul>
            <p className="mb-3">Pokud byl nákup využit jen zčásti (tj. některé minuty z něj byly spotřebovány v rozhovorech), lze dobrovolně vrátit peníze jen za nevyužitou část. Částka se vypočítá poměrně z původní kupní ceny.</p>
            <p className="mb-3">Vrácení peněz se <strong>nevztahuje</strong> na:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Minuty, které byly spotřebovány (využity) v jakémkoli rozhovoru s průvodcem, i jen zčásti;</li>
              <li>Uvítací minuty zdarma (bezplatné minuty přidělené při registraci nemají peněžní hodnotu);</li>
              <li>Minuty zakoupené více než 30 dní před podáním žádosti o vrácení peněz;</li>
              <li>Minuty, jejichž platnost už vypršela.</li>
            </ul>
            <p className="mt-4 text-purple-200 text-sm">O tomto dobrovolném vrácení peněz rozhodujeme výhradně podle vlastního uvážení. Nemá vliv na zákonná práva, která ti mohou náležet podle práva Singapuru, a platí vedle nich.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2A. Výklad iniciál spřízněné duše — 60denní záruka vrácení peněz</h2>
            <div className="bg-purple-900/60 border border-purple-500 rounded-lg p-4 mb-4">
              <p className="font-semibold text-white mb-1">Shrnutí: 60denní záruka vrácení peněz na výklad iniciál spřízněné duše.</p>
            </div>
            <p className="mb-3">Výklad iniciál spřízněné duše je jednorázový digitální výklad (nejde o minuty výkladu) a má vlastní, samostatnou záruku: pokud tě neosloví, napiš nám e-mail do <strong>60 kalendářních dnů</strong> od data nákupu a vrátíme ti celou částku.</p>
            <p className="mb-3">Tato 60denní záruka platí pouze pro samotný výklad iniciál spřízněné duše. Nevztahuje se na:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Doplňky zakoupené spolu s ním (např. doplněk s nabitím kamene energií), pro které platí jejich vlastní podmínky uvedené při platbě;</li>
              <li>Následné doplňkové nákupy (např. ochranný rituál nebo náramek pro manifestaci), na které se vztahuje oddíl 4 (Fyzické produkty) níže;</li>
              <li>Minuty výkladu zakoupené jinde na platformě, u nichž můžeš i nadále požádat o dobrovolné vrácení peněz do 30 dnů podle oddílu 2 výše.</li>
            </ul>
            <p className="mt-4 text-purple-200 text-sm">Tuto záruku poskytujeme podle vlastního uvážení. Nemá vliv na zákonná práva, která ti mohou náležet podle práva Singapuru, a platí vedle nich.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Platnost minut — po vypršení se peníze nevracejí</h2>
            <p className="mb-3">Jak uvádějí naše Obchodní podmínky, zakoupené minuty platí <strong>6 měsíců od data nákupu</strong>. Minuty, jejichž platnost vypršela, propadají a nelze za ně vrátit peníze, prodloužit je ani je znovu aktivovat.</p>
            <p>Zhruba 14 dní před vypršením tvých minut se ti pokusíme poslat e-mail s připomínkou (podle svých možností). Využít minuty včas je však na tobě. Pokud připomínka nepřijde, nevzniká ti nárok na vrácení peněz ani na prodloužení propadlých minut.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Fyzické produkty (ochranné kameny a rituální předměty)</h2>
            <p className="mb-3">U fyzických produktů objednaných přes naši platformu platí:</p>
            <ul className="list-disc list-inside space-y-3 ml-4">
              <li><strong>Poškozené nebo vadné zboží:</strong> Pokud ti zboží přijde poškozené nebo vadné, ozvi se nám do 7 dnů od doručení a přilož zřetelné fotografie poškození. Zboží ti bezplatně vyměníme, nebo ti podle našeho uvážení vrátíme celou částku.</li>
              <li><strong>Nedoručení:</strong> Pokud ti objednávka nepřijde do 30 dnů od předpokládaného data doručení, kontaktuj nás. Věc prověříme s dopravcem a objednávku ti buď pošleme znovu, nebo ti vrátíme celou částku.</li>
              <li><strong>Změna názoru:</strong> Protože jsou naše rituální předměty osobní a energeticky připravené, nevracíme peníze z důvodu změny názoru. Každý předmět připravujeme po objednání přímo pro tebe.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Jak požádat o vrácení peněz</h2>
            <p className="mb-3">Pokud chceš požádat o vrácení peněz, postupuj takto:</p>
            <ol className="list-decimal list-inside space-y-2 ml-4">
              <li>Napiš nám na <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a> s předmětem „Žádost o vrácení peněz“</li>
              <li>Uveď e-mailovou adresu, kterou máš u svého účtu</li>
              <li>Uveď datum nákupu a zaplacenou částku</li>
              <li>Stručně popiš důvod své žádosti</li>
              <li>U poškozeného zboží přilož zřetelné fotografie poškození</li>
            </ol>
            <p className="mt-3">Přijetí každé žádosti o vrácení peněz se snažíme potvrdit do 2 pracovních dnů a její posouzení dokončit do 5 pracovních dnů od přijetí.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Vyřízení vrácení peněz</h2>
            <p>Schválenou částku ti vrátíme stejným způsobem, jakým jsi platila. Doba zpracování se liší podle poskytovatele:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
              <li><strong>Vrácení na kreditní/debetní kartu:</strong> obvykle 5–10 pracovních dnů od schválení, podle vydavatele tvé karty.</li>
              <li><strong>Jiné platební metody:</strong> dobu vrácení ti sdělíme při schválení.</li>
            </ul>
            <p className="mt-3">Nemáme vliv na to, kdy tvoje banka nebo vydavatel karty platbu připíše. Pokud se ti peníze neobjeví ani po 15 pracovních dnech, obrať se nejdřív na svou banku a teprve potom na nás.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Výjimky a zamítnutí vrácení peněz</h2>
            <p className="mb-3">Vyhrazujeme si právo žádost o vrácení peněz zamítnout v těchto případech:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Podezření na zneužívání našich zásad vrácení peněz (např. opakované nakupování a okamžité žádosti o vrácení peněz);</li>
              <li>Podvodné, klamavé nebo nepoctivé nároky;</li>
              <li>Žádosti podané po uplynutí lhůt stanovených v těchto zásadách;</li>
              <li>Minuty, které byly využity v rozhovorech, bez ohledu na to, zda jsi s výkladem byla spokojená.</li>
            </ul>
            <p className="mt-3">Pokud tvou žádost zamítneme, vysvětlíme ti proč. Pokud budeš chtít rozhodnutí probrat, můžeš se nám ozvat.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Tvoje zákonná práva</h2>
            <p>Tyto zásady vrácení peněz neomezují ani jinak neovlivňují tvoje zákonná práva spotřebitelky podle singapurského zákona o ochraně spotřebitele (Consumer Protection (Fair Trading) Act, Cap. 52A) ani jiných platných singapurských předpisů na ochranu spotřebitele. Pokud máš za to, že ses setkala s nekalou obchodní praktikou, můžeš se obrátit také na singapurské Sdružení spotřebitelů (Consumers Association of Singapore, CASE) na <span className="text-purple-300">www.case.org.sg</span>.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Kontakt</h2>
            <p className="mb-3">S jakýmikoli dotazy k těmto zásadám vrácení peněz se obrať na:</p>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapur 238102</p>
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
