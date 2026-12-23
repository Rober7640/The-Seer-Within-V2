// cs-CZ PrivacyPage: a WHOLE-PAGE twin, registered under "legal.privacy" in the cs-CZ bundle and
// served via localizedPage (App.tsx). A FAITHFUL translation of client/src/pages/PrivacyPage.tsx, built from the English
// page + funnel-localize run legal. NOT adapted to this market's law
// (localize/locales/cs-CZ/legal.md). Not reviewed by a lawyer.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function PrivacyPageCs() {
  useEffect(() => {
    document.title = 'Zásady ochrany osobních údajů | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home"><ArrowLeft className="w-4 h-4" />Zpět k průvodcům</button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-privacy">Zásady ochrany osobních údajů</h1>
        <p className="text-purple-300 mb-8">Poslední aktualizace: říjen 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Úvod</h2>
            <p>Správcem osobních údajů shromažďovaných prostřednictvím platformy The Seer Within je společnost Cosmo Numerology Pte Ltd („my“, „náš“, „nás“). Zavazujeme se chránit tvoje osobní údaje v souladu se singapurským zákonem o ochraně osobních údajů z roku 2012 (Personal Data Protection Act 2012, PDPA), ve znění zákona Personal Data Protection (Amendment) Act 2020.</p>
            <p className="mt-3">Tyto zásady vysvětlují, jaké osobní údaje shromažďujeme, proč je shromažďujeme, jak je používáme a chráníme a jaká práva ti podle singapurského práva náležejí. Před použitím našich služeb si je prosím pozorně přečti.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Správce údajů</h2>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapore 238102</p>
              <p className="mt-2">Dotazy k ochraně osobních údajů: <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a></p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Osobní údaje, které shromažďujeme</h2>
            <p className="mb-3">Shromažďujeme osobní údaje v těchto kategoriích:</p>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Údaje o účtu</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Jméno a e-mailová adresa (uvedené při registraci)</li>
              <li>Heslo (uložené jako jednosměrný kryptografický hash – tvoje heslo v původní podobě nikdy neukládáme)</li>
              <li>Datum vytvoření účtu a údaje o posledním přihlášení</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Údaje o rozhovorech a výkladech</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Zprávy, které posíláš během rozhovorů s AI průvodcem, včetně osobních informací, které se rozhodneš sdílet</li>
              <li>Časové údaje rozhovorů, jejich délka a čerpání minut</li>
              <li>Souhrny, které náš systém vytváří a ukládá do paměti, aby mohl další rozhovory přizpůsobit tobě (můžeš požádat o jejich smazání)</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Údaje o transakcích</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Historie nákupů minut a zaplacené částky</li>
              <li>Stav platby a identifikátory transakcí Stripe (úplná čísla karet neukládáme)</li>
              <li>Doručovací adresa (pouze při nákupu fyzických produktů)</li>
              <li>Číslo mobilního telefonu (uvedené při objednávce)</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Technické údaje</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>IP adresa a přibližná zeměpisná poloha</li>
              <li>Typ prohlížeče, operační systém a identifikátory zařízení</li>
              <li>Navštívené stránky, délka návštěvy a zdroj, odkud jsi na web přišla</li>
              <li>Soubory cookie a podobné sledovací technologie (viz oddíl 11)</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Marketingové údaje (pokud jsi k tomu dala souhlas)</h3>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Nastavení marketingových e-mailů a stav odběru</li>
              <li>Údaje o otevření e-mailů a kliknutí na odkazy v nich</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2 mt-4">Údaje o textových zprávách (SMS) (pokud jsi k tomu dala souhlas)</h3>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Číslo tvého mobilního telefonu a tvůj souhlas se zasíláním textových zpráv, včetně data a času, kdy jsi ho udělila, znění souhlasu, které se ti zobrazilo, a tvé IP adresy</li>
              <li>Textové zprávy, které ti posíláme, a všechny tvoje odpovědi (například STOP nebo HELP)</li>
              <li>Stav doručení textových zpráv, které posíláme, a údaje o kliknutí na odkazy v nich</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Jak používáme tvoje osobní údaje</h2>
            <p className="mb-3">Tvoje osobní údaje shromažďujeme a používáme jen k účelům, ke kterým byly shromážděny (povinnost omezení účelu podle PDPA), mimo jiné k těmto:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Poskytování našich služeb</strong> – registrace tvého účtu, umožnění rozhovorů s AI průvodcem a zpracování plateb.</li>
              <li><strong>Přizpůsobení služby tobě</strong> – využití paměti z rozhovorů, aby výklady v dalších rozhovorech navazovaly na to, co už jsi sdílela.</li>
              <li><strong>Zpracování transakcí</strong> – správa minut, nákupů a vrácení peněz.</li>
              <li><strong>Komunikace</strong> – zasílání transakčních e-mailů (potvrzení plateb, upozornění na vypršení minut, oznámení k účtu) a, pokud jsi s tím souhlasila, také propagačních e-mailů a textových zpráv.</li>
              <li><strong>Bezpečnost a ochrana</strong> – odhalování podvodů, zneužití a neoprávněného přístupu k účtu a předcházení jim.</li>
              <li><strong>Zlepšování služby</strong> – analýza souhrnných údajů o používání, abychom mohli naši platformu zlepšovat.</li>
              <li><strong>Plnění právních povinností</strong> – dodržování platných singapurských zákonů a vyřizování oprávněných žádostí úřadů.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Předávání údajů třetím stranám</h2>
            <p className="mb-3">Tvoje osobní údaje neprodáváme. Sdílíme je pouze s těmito kategoriemi poskytovatelů služeb, kteří je zpracovávají výhradně naším jménem a k účelům popsaným v těchto zásadách:</p>
            <div className="space-y-3">
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Anthropic PBC (San Francisco, USA)</p>
                <p className="text-sm mt-1">Zpracovává zprávy z rozhovorů, aby mohla vytvářet odpovědi AI průvodce. Obsah zpráv se za tímto účelem předává do API společnosti Anthropic. Na to, jak Anthropic s údaji nakládá, se vztahují její zásady používání API.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Stripe, Inc. (USA / EU)</p>
                <p className="text-sm mt-1">Zpracovává údaje platebních karet při nákupu minut. Úplné údaje o tvé kartě neukládáme – zpracovává je výhradně Stripe v souladu se standardem PCI-DSS.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Supabase, Inc.</p>
                <p className="text-sm mt-1">Poskytuje naši hostovanou databázi PostgreSQL. Údaje o tvém účtu, rozhovorech a transakcích jsou uloženy na infrastruktuře spravované společností Supabase.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">AWeber Communications (Chalfont, Pensylvánie, USA)</p>
                <p className="text-sm mt-1">Spravuje náš e-mailový seznam. Tvoje e-mailová adresa, a pokud jsi ho uvedla při objednávce, i tvoje telefonní číslo se předávají společnosti AWeber, abychom ti mohli doručit, co sis koupila, a pokud jsi k tomu dala souhlas, také marketingová sdělení.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Twilio Inc. (San Francisco, USA)</p>
                <p className="text-sm mt-1">Odesílá naše textové zprávy. Pokud jsi souhlasila se zasíláním SMS, zpracovává společnost Twilio tvoje mobilní číslo a obsah zpráv, které si s tebou vyměňujeme, výhradně za tímto účelem.</p>
              </div>
            </div>
            <p className="mt-4">Tvé údaje můžeme zpřístupnit také tehdy, pokud to vyžaduje zákon, soudní příkaz nebo zákonný pokyn příslušného singapurského orgánu.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Předávání údajů do zahraničí</h2>
            <p className="mb-3">Někteří z našich poskytovatelů služeb sídlí mimo Singapur (zejména ve Spojených státech). V souladu s oddílem 26 zákona PDPA podnikáme kroky k tomu, aby zahraniční příjemci tvých osobních údajů zajistili úroveň ochrany přinejmenším srovnatelnou s ochranou podle PDPA. Mezi tyto kroky patří:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Uzavírání smluv o zpracování osobních údajů se zahraničními poskytovateli služeb;</li>
              <li>Výběr poskytovatelů, kteří mají mezinárodně uznávané bezpečnostní certifikace (například SOC 2 a ISO 27001);</li>
              <li>Omezení předávání údajů jen na to, co je nezbytné pro uvedený účel.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Zabezpečení údajů</h2>
            <p className="mb-3">Přijímáme vhodná technická a organizační opatření, která chrání tvé osobní údaje před neoprávněným přístupem, ztrátou, zničením nebo pozměněním, mimo jiné:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Šifrování TLS u přenášených údajů;</li>
              <li>Uchovávání citlivých údajů v šifrované podobě;</li>
              <li>Jednosměrné hashování hesel (hesla nikdy neukládáme v podobě, ze které by se dala obnovit);</li>
              <li>Řízení přístupu, díky kterému mají k osobním údajům přístup jen ti zaměstnanci, kteří je ke své práci skutečně potřebují;</li>
              <li>Pravidelné bezpečnostní kontroly našich systémů.</li>
            </ul>
            <p className="mt-3">Žádný způsob přenosu přes internet není zcela bezpečný. Pokud dojde k porušení zabezpečení údajů, které pravděpodobně způsobí dotčeným osobám závažnou újmu, oznámíme to Komisi pro ochranu osobních údajů (PDPC) a dotčeným uživatelům, jak vyžaduje zákon.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Doba uchovávání údajů</h2>
            <p className="mb-3">Tvé osobní údaje uchováváme jen po dobu nezbytnou ke splnění účelů, pro které byly shromážděny, nebo po dobu, kterou vyžadují platné právní předpisy:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Údaje aktivního účtu:</strong> Uchováváme po celou dobu existence tvého účtu.</li>
              <li><strong>Historie rozhovorů a výkladů:</strong> Uchováváme 24 měsíců ode dne každého rozhovoru, aby mohla fungovat paměť předchozích rozhovorů a bylo možné řešit případné spory.</li>
              <li><strong>Záznamy o transakcích:</strong> Uchováváme 7 let ode dne transakce pro účely účetnictví a plnění daňových povinností.</li>
              <li><strong>Marketingové preference:</strong> Uchováváme, dokud se neodhlásíš nebo neodvoláš svůj souhlas.</li>
              <li><strong>Záznamy o souhlasu se zasíláním SMS:</strong> Uchováváme po celou dobu, kdy jsi přihlášená k odběru SMS, a ještě 5 let po odhlášení, abychom mohli doložit, kdy a jak byl souhlas udělen.</li>
              <li><strong>Zrušené účty:</strong> Údaje účtu smažeme nebo anonymizujeme do 90 dnů od zrušení účtu, s výhradou výše uvedených lhůt pro uchovávání záznamů o transakcích.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Tvoje práva podle PDPA</h2>
            <p className="mb-3">Podle singapurského zákona o ochraně osobních údajů z roku 2012 (Personal Data Protection Act 2012, ve znění pozdějších předpisů) máš v souvislosti se svými osobními údaji tato práva:</p>
            <div className="space-y-3">
              <div>
                <p className="font-semibold text-white">Právo na přístup</p>
                <p>Můžeš požádat o kopii osobních údajů, které o tobě uchováváme, a o informace o tom, jak byly za posledních 12 měsíců použity nebo zpřístupněny.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Právo na opravu</p>
                <p>Můžeš nás požádat, abychom opravili jakékoli nepřesné nebo neúplné osobní údaje, které o tobě uchováváme.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Právo odvolat souhlas</p>
                <p>Souhlas se shromažďováním, používáním nebo zpřístupňováním tvých osobních údajů můžeš kdykoli odvolat. Po odvolání souhlasu ti možná už nebudeme moci poskytovat některé služby.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Právo na přenositelnost údajů</p>
                <p>Můžeš nás požádat, abychom tvé osobní údaje (v běžně používaném, strojově čitelném formátu) předali jiné organizaci, pokud je to technicky proveditelné, v souladu s povinností přenositelnosti údajů podle PDPA.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Právo na výmaz</p>
                <p>Můžeš požádat o výmaz svých osobních údajů, pokud už nemáme oprávněný důvod je uchovávat, s výhradou našich zákonných povinností (například sedmiletého uchovávání záznamů o transakcích).</p>
              </div>
            </div>
            <p className="mt-4">Pokud chceš kterékoli z těchto práv uplatnit, napiš nám na <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>. Na ověřitelné žádosti odpovíme do 30 dnů. Před vyřízením tvé žádosti možná budeme muset ověřit tvou totožnost.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">10. Ochrana soukromí dětí</h2>
            <p>Naše služby jsou určeny osobám od 18 let. Vědomě neshromažďujeme osobní údaje osob mladších 18 let. Pokud zjistíme, že jsme bez náležitého souhlasu shromáždili osobní údaje osoby mladší 18 let, neprodleně je smažeme. Pokud máš podezření, že jsme mohli nedopatřením shromáždit údaje nezletilé osoby, kontaktuj nás.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">11. Soubory cookie a sledovací technologie</h2>
            <p className="mb-3">Na našem webu používáme soubory cookie a podobné technologie. Patří mezi ně:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Nezbytné soubory cookie:</strong> Jsou potřeba pro základní funkce, například ověření přihlášení. Nelze je vypnout.</li>
              <li><strong>Analytické soubory cookie:</strong> Pomáhají nám v souhrnu pochopit, jak uživatelé naši platformu používají.</li>
              <li><strong>Marketingové pixely:</strong> Používáme Facebook Pixel a Facebook Conversions API, abychom mohli měřit účinnost naší reklamy. Sledují konkrétní události (zobrazení stránek, nákupy) a mohou Facebooku předávat hashované e-mailové adresy pro účely párování.</li>
            </ul>
            <p className="mt-3">Většinu volitelných souborů cookie můžeš ovládat v nastavení svého prohlížeče. Vypnutí souborů cookie však může ovlivnit fungování naší platformy.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">12. Marketingová sdělení</h2>
            <p>Marketingová sdělení ti budeme posílat jen tehdy, pokud jsi k tomu dala souhlas (například tím, že jsi při platbě zadala svůj e-mail nebo ses přihlásila k odběru našeho newsletteru). Odhlásit se můžeš kdykoli kliknutím na odkaz „odhlásit se“ v kterémkoli marketingovém e-mailu nebo e-mailem na <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>. Na transakční e-maily (například potvrzení o platbě a oznámení k účtu) se odhlášení z marketingu nevztahuje.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">13. Textové zprávy (SMS)</h2>
            <p className="mb-3">Pokud nám dáš své číslo mobilu a souhlasíš se zasíláním SMS, bude ti The Seer Within posílat opakované automatické marketingové SMS, například pozvánky k pokračování výkladů s našimi průvodci a související nabídky. Souhlas se zasíláním SMS není podmínkou žádného nákupu. Nejvýše 3 zprávy týdně. Za zprávy a data ti mohou být účtovány poplatky podle tvého tarifu.</p>
            <p className="mb-3">SMS můžeš kdykoli zastavit tak, že na kteroukoli zprávu odpovíš <strong>STOP</strong>. Pak dostaneš ještě jednu poslední zprávu s potvrzením, že jsi byla odhlášena. Pro nápovědu odpověz <strong>HELP</strong> nebo nám napiš na <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.</p>
            <p><strong>Tvé číslo mobilu ani tvůj souhlas se zasíláním SMS neprodáváme, nepronajímáme ani nesdílíme s žádnou třetí stranou ani přidruženou společností pro jejich marketingové či propagační účely.</strong> Údaje o přihlášení k odběru SMS a o souhlasu jsou vyloučeny ze všech ostatních kategorií sdílení popsaných v těchto Zásadách ochrany osobních údajů a nebudou sdíleny s žádnou třetí stranou, s výjimkou poskytovatelů služeb (například Twilio), kteří zprávy odesílají naším jménem.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">14. Změny těchto zásad</h2>
            <p>Tyto Zásady ochrany osobních údajů můžeme čas od času aktualizovat, aby odpovídaly změnám v našich postupech nebo v platných předpisech. O podstatných změnách tě budeme informovat e-mailem (pokud máš účet) nebo výrazným oznámením na naší platformě. U aktualizovaných zásad bude uvedeno nové datum „Poslední aktualizace“. Doporučujeme ti tyto zásady čas od času projít.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">15. Stížnosti</h2>
            <p className="mb-3">Pokud máš obavy ohledně toho, jak nakládáme s tvými osobními údaji, a nejsi spokojená s naší odpovědí, můžeš podat stížnost u singapurské Komise pro ochranu osobních údajů (PDPC):</p>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Personal Data Protection Commission</p>
              <p>10 Pasir Panjang Road, #03-01 Mapletree Business City, Singapore 117438</p>
              <p className="mt-1">Web: <span className="text-purple-300">www.pdpc.gov.sg</span></p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">16. Kontakt</h2>
            <p className="mb-3">Máš-li jakékoli dotazy k těmto Zásadám ochrany osobních údajů nebo chceš-li uplatnit svá práva týkající se údajů, kontaktuj nás:</p>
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
