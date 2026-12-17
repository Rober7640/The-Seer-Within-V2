// it-IT RefundPage: a WHOLE-PAGE twin, registered under "legal.refund" in the it-IT bundle and
// served via localizedPage (App.tsx). A FAITHFUL translation of client/src/pages/RefundPage.tsx, built from the English
// page + funnel-localize run run1. NOT adapted to this market's law
// (localize/locales/it-IT/legal.md). Not reviewed by a lawyer.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function RefundPageIt() {
  useEffect(() => {
    document.title = 'Politica di rimborso | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home"><ArrowLeft className="w-4 h-4" />Torna alle guide</button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-refund">Politica di rimborso</h1>
        <p className="text-purple-300 mb-8">Ultimo aggiornamento: febbraio 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Il nostro impegno</h2>
            <p>The Seer Within, gestito da Cosmo Numerology Pte Ltd, vuole che tu ti senta sicura di ogni acquisto. Anche se i minuti di consulto digitale si consumano nel momento in cui li usi, sappiamo che le circostanze possono cambiare: per questo offriamo un rimborso di cortesia sui minuti non utilizzati, alle condizioni indicate in questa Politica.</p>
            <p className="mt-3">Questa Politica fa parte dei nostri <Link href="/terms"><span className="text-purple-300 hover:text-white underline cursor-pointer">Termini e condizioni</span></Link>. Le espressioni definite nei Termini e condizioni mantengono lo stesso significato anche in questa Politica.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Minuti di consulto: rimborso di cortesia</h2>
            <div className="bg-purple-900/60 border border-purple-500 rounded-lg p-4 mb-4">
              <p className="font-semibold text-white mb-1">In sintesi: puoi chiedere un rimborso di cortesia entro 30 giorni per i minuti acquistati e non utilizzati.</p>
            </div>
            <p className="mb-3">Valuteremo una richiesta di rimborso per i minuti di consulto acquistati se:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
              <li>La richiesta viene fatta entro <strong>30 giorni di calendario</strong> dalla data di acquisto originale; e</li>
              <li>I minuti di quell'acquisto <strong>non sono stati usati</strong> in nessun consulto con una guida.</li>
            </ul>
            <p className="mb-3">Se hai usato solo una parte dei minuti acquistati (cioè ne hai consumati alcuni durante i consulti), il rimborso di cortesia può riguardare solo i minuti non utilizzati. L'importo del rimborso sarà calcolato in base al prezzo di acquisto originario, in proporzione ai minuti non utilizzati.</p>
            <p className="mb-3">I seguenti minuti <strong>non</strong> sono rimborsabili:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Minuti consumati (usati) in un consulto con una guida, anche solo in parte;</li>
              <li>Minuti di benvenuto in omaggio (i minuti gratuiti concessi alla registrazione non hanno valore in denaro);</li>
              <li>Minuti acquistati più di 30 giorni prima della richiesta di rimborso;</li>
              <li>Minuti già scaduti.</li>
            </ul>
            <p className="mt-4 text-purple-200 text-sm">Questo rimborso di cortesia è concesso a nostra esclusiva discrezione. Si aggiunge agli eventuali diritti previsti dalla legge di Singapore e non li pregiudica.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2A. Lettura delle iniziali dell'anima gemella: garanzia di rimborso di 60 giorni</h2>
            <div className="bg-purple-900/60 border border-purple-500 rounded-lg p-4 mb-4">
              <p className="font-semibold text-white mb-1">In sintesi: per la Lettura delle iniziali dell'anima gemella hai una garanzia di rimborso e puoi chiedere il rimborso entro 60 giorni.</p>
            </div>
            <p className="mb-3">La Lettura delle iniziali dell'anima gemella è una singola lettura digitale (non si tratta di minuti di consulto) e ha una sua garanzia, distinta dalle altre: se non ti ci ritrovi, scrivici un'email entro <strong>60 giorni di calendario</strong> dalla data di acquisto e ti rimborseremo l'intero importo.</p>
            <p className="mb-3">Questa garanzia di 60 giorni vale solo per la Lettura delle iniziali dell'anima gemella. Non copre:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Eventuali extra acquistati insieme alla lettura (per esempio l'extra per caricare di energia la pietra), ai quali si applicano le rispettive condizioni indicate al momento del pagamento;</li>
              <li>Eventuali acquisti successivi proposti dopo l'ordine (per esempio il rituale di protezione o il bracciale per la manifestazione), coperti dalla Sezione 4 (Prodotti fisici) qui sotto;</li>
              <li>I minuti di consulto acquistati altrove sulla piattaforma, per i quali puoi comunque chiedere un rimborso di cortesia entro 30 giorni, come previsto nella Sezione 2 qui sopra.</li>
            </ul>
            <p className="mt-4 text-purple-200 text-sm">Questa garanzia è concessa a nostra discrezione; si aggiunge agli eventuali diritti previsti dalla legge di Singapore e non li pregiudica.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Scadenza dei minuti: nessun rimborso dopo la scadenza</h2>
            <p className="mb-3">Come indicato nei nostri Termini e condizioni, i minuti acquistati scadono <strong>6 mesi dopo la data di acquisto</strong>. I minuti scaduti vanno persi e non possono essere rimborsati, prorogati né riattivati.</p>
            <p>Faremo il possibile per inviarti un'email di promemoria circa 14 giorni prima che i tuoi minuti scadano. Resta comunque tua responsabilità usare i minuti prima della scadenza. Il mancato ricevimento del promemoria non ti dà diritto al rimborso né alla proroga dei minuti scaduti.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Prodotti fisici (pietre di protezione e oggetti rituali)</h2>
            <p className="mb-3">Per i prodotti fisici ordinati tramite la nostra piattaforma:</p>
            <ul className="list-disc list-inside space-y-3 ml-4">
              <li><strong>Articoli danneggiati o difettosi:</strong> se il tuo articolo arriva danneggiato o difettoso, contattaci entro 7 giorni dalla consegna con foto chiare del danno. Sostituiremo l'articolo senza costi aggiuntivi oppure, a nostra discrezione, ti rimborseremo l'intero importo.</li>
              <li><strong>Mancata consegna:</strong> se il tuo ordine non arriva entro 30 giorni dalla data di consegna prevista, contattaci. Verificheremo con il corriere e ti spediremo di nuovo l'ordine oppure ti rimborseremo l'intero importo.</li>
              <li><strong>Ripensamento:</strong> poiché i nostri oggetti rituali sono personalizzati e preparati energeticamente, non offriamo rimborsi per ripensamento. Ogni oggetto viene preparato apposta per te al momento dell'ordine.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Come chiedere un rimborso</h2>
            <p className="mb-3">Per chiedere un rimborso, segui questi passaggi:</p>
            <ol className="list-decimal list-inside space-y-2 ml-4">
              <li>Scrivici a <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a> con oggetto "Richiesta di rimborso"</li>
              <li>Indica l'indirizzo email associato al tuo account</li>
              <li>Indica la data di acquisto e l'importo pagato</li>
              <li>Descrivi in breve il motivo della richiesta</li>
              <li>Per gli articoli fisici danneggiati, allega foto chiare del danno</li>
            </ol>
            <p className="mt-3">Cerchiamo di confermare la ricezione di ogni richiesta di rimborso entro 2 giorni lavorativi e di completare la verifica entro 5 giorni lavorativi dal ricevimento.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Elaborazione del rimborso</h2>
            <p>I rimborsi approvati vengono accreditati sul metodo di pagamento usato per l'acquisto. I tempi variano a seconda del fornitore:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
              <li><strong>Rimborsi su carta di credito o di debito:</strong> di solito da 5 a 10 giorni lavorativi dopo l'approvazione, a seconda dell'emittente della carta.</li>
              <li><strong>Altri metodi di pagamento:</strong> ti comunicheremo i tempi al momento dell'approvazione.</li>
            </ul>
            <p className="mt-3">Non abbiamo alcun controllo sui tempi di accredito della tua banca o dell'emittente della carta. Se dopo 15 giorni lavorativi il rimborso non compare, contatta la tua banca prima di scriverci.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Eccezioni e rifiuto del rimborso</h2>
            <p className="mb-3">Ci riserviamo il diritto di rifiutare una richiesta di rimborso in caso di:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Sospetto abuso della nostra politica di rimborso (per esempio acquisti seguiti ripetutamente da richieste di rimborso immediate);</li>
              <li>Richieste fraudolente, ingannevoli o in malafede;</li>
              <li>Richieste fatte oltre i termini previsti da questa Politica;</li>
              <li>Minuti già usati nei consulti, che tu sia rimasta soddisfatta o meno del consulto.</li>
            </ul>
            <p className="mt-3">Se rifiutiamo la tua richiesta, te ne spiegheremo il motivo. Puoi contattarci per parlarne ancora.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. I tuoi diritti previsti dalla legge</h2>
            <p>Questa Politica di rimborso non limita né pregiudica i diritti che hai come consumatrice in base al Consumer Protection (Fair Trading) Act (Cap. 52A) di Singapore o ad altre leggi di Singapore applicabili a tutela dei consumatori. Se ritieni di aver subito una pratica commerciale scorretta, puoi anche rivolgerti alla Consumers Association of Singapore (CASE) su <span className="text-purple-300">www.case.org.sg</span>.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Contattaci</h2>
            <p className="mb-3">Per qualsiasi domanda su questa Politica di rimborso:</p>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapore 238102</p>
              <p className="mt-2">Email: <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a></p>
            </div>
          </section>

        </div>

        <div className="mt-12 pt-8 border-t border-purple-700 text-center text-purple-400 text-sm">
          <p>© {new Date().getFullYear()} Cosmo Numerology Pte Ltd. Tutti i diritti riservati.</p>
        </div>
      </div>
    </div>
  );
}
