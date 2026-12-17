// it-IT TermsPage: a WHOLE-PAGE twin, registered under "legal.terms" in the it-IT bundle and
// served via localizedPage (App.tsx). A FAITHFUL translation of client/src/pages/TermsPage.tsx, built from the English
// page + funnel-localize run run1. NOT adapted to this market's law
// (localize/locales/it-IT/legal.md). Not reviewed by a lawyer.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function TermsPageIt() {
  useEffect(() => {
    document.title = 'Termini e condizioni | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home"><ArrowLeft className="w-4 h-4" />Torna alle guide</button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-terms">Termini e condizioni</h1>
        <p className="text-purple-300 mb-8">Ultimo aggiornamento: ottobre 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Accettazione dei termini</h2>
            <p>Accedendo al sito e ai servizi di The Seer Within, gestiti da Cosmo Numerology Pte Ltd (la "Società", "noi", "nostro", "ci"), o utilizzandoli, accetti di essere vincolata dai presenti Termini e condizioni e dalla nostra Informativa sulla privacy. Se non accetti questi termini, ti chiediamo di non utilizzare i nostri servizi. I presenti termini costituiscono un accordo giuridicamente vincolante tra te e la Società, regolato dalla legge della Repubblica di Singapore.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Natura dei servizi</h2>
            <p className="mb-3">The Seer Within offre consulti spirituali, spunti di numerologia e indicazioni intuitive a scopo di intrattenimento, riflessione personale e ispirazione. Le nostre guide attingono a tradizioni spirituali e metafisiche per offrire punti di vista che molte persone trovano stimolanti, confortanti e ricchi di significato.</p>
            <p className="mb-3">Utilizzando i nostri servizi, riconosci che:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
              <li>I consulti hanno scopo di intrattenimento e di riflessione personale. Non sostituiscono il parere di un professionista in ambito medico, psicologico, legale o finanziario.</li>
              <li>I consulti spirituali e intuitivi sono soggettivi per natura. Ogni persona può riconoscersi nelle interpretazioni in modo diverso, e nessun risultato o evento futuro specifico è garantito.</li>
              <li>Gli spunti offerti sono un punto di vista tra tanti. Come interpretarli e come agire di conseguenza è una scelta solo tua, e resti l'unica responsabile delle tue decisioni e delle tue azioni.</li>
              <li>I nostri servizi non sono destinati a diagnosticare, trattare, curare o prevenire alcun problema di salute fisica o mentale.</li>
            </ul>
            <p className="mb-3">Crediamo nel potere dell'esplorazione di sé e nella saggezza che può nascere dalla riflessione, e prendiamo sul serio la responsabilità di offrire questa esperienza con cura e integrità.</p>
            <p>Se stai attraversando una crisi personale, una difficoltà legata alla salute mentale o qualsiasi situazione che richieda un aiuto professionale urgente, ti invitiamo a rivolgerti a un professionista qualificato o a un servizio di emergenza del tuo Paese.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Requisiti</h2>
            <p className="mb-3">Per utilizzare i nostri servizi devi avere almeno 18 anni. Utilizzando i nostri servizi, dichiari e garantisci che:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Hai almeno 18 anni;</li>
              <li>Hai la capacità di agire necessaria per concludere un contratto vincolante;</li>
              <li>L'uso che fai dei servizi non viola alcuna legge o norma applicabile nella tua giurisdizione.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Account utente</h2>
            <p className="mb-3">Alcune funzioni del servizio richiedono la registrazione di un account. Registrandoti, ti impegni a:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Fornire informazioni accurate, aggiornate e complete;</li>
              <li>Mantenere riservata la tua password e non condividerla con terzi;</li>
              <li>Informarci immediatamente di qualsiasi uso non autorizzato del tuo account;</li>
              <li>Essere responsabile di tutte le attività svolte tramite il tuo account.</li>
            </ul>
            <p className="mt-3">Puoi avere un solo account. Ci riserviamo il diritto di sospendere o chiudere gli account che abbiamo ragione di ritenere duplicati o creati per scopi abusivi.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Minuti di consulto</h2>
            <p className="mb-3">L'accesso ai consulti con le guide basate sull'intelligenza artificiale avviene in modalità prepagata ed è misurato in minuti di consulto ("Minuti"). I Minuti vengono scalati in base alla tariffa al minuto prevista per la guida che scegli, come indicato al momento dell'acquisto.</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>I Minuti devono essere acquistati in anticipo tramite il nostro sistema di pagamento (Stripe).</li>
              <li>I nuovi utenti registrati ricevono 3 minuti di benvenuto gratuiti al momento della creazione dell'account. I minuti di benvenuto sono offerti come gesto di cortesia e non hanno alcun valore in denaro.</li>
              <li>I Minuti sono personali, non cedibili e non possono essere regalati, venduti o trasferiti a un altro account.</li>
              <li>La Società si riserva il diritto di modificare in qualsiasi momento il prezzo dei minuti. Le variazioni di prezzo valgono solo per gli acquisti futuri e non riguardano i minuti già acquistati.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Scadenza dei minuti</h2>
            <p className="mb-3"><strong>I minuti acquistati scadono sei (6) mesi dopo la data di acquisto.</strong> Ogni acquisto di minuti ha una propria data di scadenza, calcolata in base al momento in cui è stato effettuato.</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>I minuti scaduti vanno persi automaticamente e non possono essere riattivati, prorogati o rimborsati.</li>
              <li>I minuti residui non possono essere utilizzati dopo la scadenza.</li>
              <li>Faremo il possibile per inviarti un promemoria circa 14 giorni prima della scadenza dei tuoi minuti. Il mancato ricevimento del promemoria non incide sulla scadenza dei minuti.</li>
              <li>I minuti di benvenuto gratuiti scadono 6 mesi dopo la creazione dell'account.</li>
            </ul>
            <p className="mt-3">Spetta a te utilizzare i minuti prima della data di scadenza.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Pagamenti</h2>
            <p className="mb-3">Tutti gli acquisti vengono elaborati in modo sicuro tramite Stripe, Inc. Effettuando un acquisto, dichiari che:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Sei autorizzata a utilizzare il metodo di pagamento indicato;</li>
              <li>Tutte le informazioni che fornisci sono accurate e complete;</li>
              <li>Pagherai tutti gli importi ai prezzi in vigore al momento dell'acquisto.</li>
            </ul>
            <p className="mt-3">Salvo diversa indicazione, i prezzi sono espressi in dollari statunitensi (USD). Eventuali imposte applicabili o commissioni bancarie di conversione legate al tuo Paese sono interamente a tuo carico.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Rimborsi</h2>
            <p>La nostra politica sui rimborsi è descritta per intero nella <Link href="/refund"><span className="text-purple-300 hover:text-white underline cursor-pointer">Politica di rimborso</span></Link>, che fa parte dei presenti Termini e condizioni. In sintesi, offriamo rimborsi di cortesia sui minuti acquistati e non utilizzati, se richiesti entro 30 giorni dall'acquisto, alle condizioni indicate in tale politica. I minuti consumati durante i consulti non sono rimborsabili. I minuti gratuiti non hanno alcun valore in denaro e non danno diritto a rimborso.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Comportamento dell'utente</h2>
            <p className="mb-3">Ti impegni a non:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Utilizzare i nostri servizi per scopi illeciti o in violazione di qualsiasi legge applicabile;</li>
              <li>Tentare di aggirare il sistema dei minuti o di accedere ai consulti senza autorizzazione;</li>
              <li>Molestare, insultare o trasmettere contenuti minacciosi attraverso la nostra piattaforma;</li>
              <li>Tentare di accedere senza autorizzazione ai nostri sistemi, ai nostri dati o agli account di altri utenti;</li>
              <li>Utilizzare bot o script automatici per interagire con i nostri servizi senza la nostra autorizzazione scritta;</li>
              <li>Riprodurre, estrarre in modo automatico o ridistribuire senza autorizzazione i nostri contenuti, i nostri prompt o i risultati generati dalla nostra intelligenza artificiale;</li>
              <li>Spacciarti per un'altra persona o entità, o dichiarare il falso sul tuo legame con qualsiasi persona o entità.</li>
            </ul>
            <p className="mt-3">Ci riserviamo il diritto di sospendere o revocare definitivamente, senza rimborso, l'accesso ai servizi a chi viola queste regole di comportamento.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">10. Prodotti fisici</h2>
            <p>I prodotti fisici (come le pietre di protezione e gli oggetti rituali) vengono spediti all'indirizzo che indichi. I tempi di spedizione variano in base alla località. La Società non è responsabile dei ritardi causati dai corrieri, dalle autorità doganali o da eventi al di fuori del suo ragionevole controllo. Il rischio relativo ai beni fisici passa a te al momento della spedizione.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">11. Programma di messaggi SMS</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Programma:</strong> messaggi SMS di The Seer Within, inviati da Cosmo Numerology Pte Ltd.</li>
              <li><strong>Cosa inviamo:</strong> SMS promozionali automatici e ricorrenti, come inviti a proseguire i tuoi consulti con le nostre guide e offerte per nuovi consulti e prodotti correlati.</li>
              <li><strong>Come aderire:</strong> inserendo il tuo numero di cellulare al momento del pagamento e scegliendo "Sì, mandami un SMS" nella domanda facoltativa sugli SMS. Il consenso non è una condizione per l'acquisto.</li>
              <li><strong>Frequenza:</strong> fino a 3 messaggi a settimana.</li>
              <li><strong>Costi:</strong> potrebbero essere applicati costi per messaggi e traffico dati, in base al tuo piano tariffario.</li>
              <li><strong>Per non ricevere più messaggi:</strong> rispondi <strong>STOP</strong> a qualsiasi messaggio. Riceverai un solo messaggio di conferma della cancellazione, poi non ne riceverai più. Puoi anche scrivere a <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.</li>
              <li><strong>Per assistenza:</strong> rispondi <strong>HELP</strong> a qualsiasi messaggio oppure scrivi a <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.</li>
              <li><strong>Operatori:</strong> gli operatori di telefonia mobile non sono responsabili di messaggi in ritardo o non consegnati.</li>
              <li><strong>Requisiti:</strong> devi avere almeno 18 anni ed essere titolare del numero di cellulare, oppure avere il permesso del titolare.</li>
              <li><strong>Privacy:</strong> consulta la sezione 13 della nostra <a href="/privacy" className="text-purple-300 hover:text-white underline">Informativa sulla privacy</a>. Non condividiamo mai il tuo numero di cellulare né il tuo consenso agli SMS con terze parti per i loro fini di marketing.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">12. Proprietà intellettuale</h2>
            <p>Tutti i contenuti della nostra piattaforma, inclusi testi, grafiche, loghi, design dei personaggi IA, architettura dei prompt e software, sono di proprietà di Cosmo Numerology Pte Ltd o dei suoi licenzianti e sono tutelati dalle leggi applicabili in materia di proprietà intellettuale. Senza il nostro previo consenso scritto, non puoi riprodurre, distribuire o modificare alcuno dei nostri contenuti né crearne opere derivate. I contenuti generati dall'IA durante il tuo consulto sono forniti esclusivamente per uso personale.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">13. Disponibilità del servizio</h2>
            <p>Il nostro obiettivo è offrire un accesso continuo ai nostri servizi, ma non ne garantiamo la disponibilità ininterrotta. Possiamo sospendere o interrompere il servizio (in tutto o in parte) per manutenzione, aggiornamenti o altri motivi operativi. Quando possibile, faremo ogni ragionevole sforzo per avvisare in anticipo gli utenti delle interruzioni programmate. La Società non sarà responsabile per eventuali perdite derivanti dall'indisponibilità del servizio.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">14. Esclusione di garanzie</h2>
            <p>I nostri servizi sono forniti "così come sono" e "secondo disponibilità", senza garanzie di alcun tipo, espresse o implicite, incluse, a titolo esemplificativo e non esaustivo, le garanzie di commerciabilità, di idoneità a uno scopo specifico o di non violazione di diritti di terzi. Non garantiamo che i nostri servizi soddisfino le tue aspettative specifiche, siano privi di errori o producano un determinato risultato. I contenuti generati dall'IA sono per loro natura probabilistici e possono essere inesatti, incompleti o non adatti alla tua situazione.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">15. Limitazione di responsabilità</h2>
            <p className="mb-3">Nella misura massima consentita dalle leggi di Singapore, Cosmo Numerology Pte Ltd, i suoi amministratori, dipendenti e agenti non saranno responsabili di danni indiretti, incidentali, speciali, consequenziali, esemplari o punitivi derivanti da:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>l'uso dei nostri servizi o l'impossibilità di utilizzarli;</li>
              <li>qualsiasi decisione presa sulla base di letture generate dall'IA;</li>
              <li>accessi non autorizzati al tuo account o ai tuoi dati;</li>
              <li>eventuali interruzioni del servizio o guasti tecnici.</li>
            </ul>
            <p className="mt-3">In ogni caso, la responsabilità complessiva della Società nei tuoi confronti non supererà l'importo totale che ci hai pagato nei 3 mesi immediatamente precedenti l'evento che ha dato origine alla richiesta di risarcimento.</p>
            <p className="mt-3">Nulla nei presenti Termini limita la responsabilità per morte o lesioni personali causate da negligenza, la responsabilità per frode o qualsiasi altra responsabilità che non possa essere esclusa ai sensi della legge di Singapore.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">16. Legge applicabile e risoluzione delle controversie</h2>
            <p className="mb-3">I presenti Termini e condizioni sono disciplinati dalle leggi della Repubblica di Singapore e interpretati in conformità a esse, con esclusione delle relative norme di conflitto.</p>
            <p>Qualsiasi controversia derivante dai presenti Termini o a essi connessa, comprese le questioni relative alla loro esistenza, validità o cessazione, sarà soggetta alla giurisdizione esclusiva dei tribunali di Singapore. A tal fine accetti di sottoporti alla giurisdizione dei tribunali di Singapore.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">17. Modifiche ai Termini</h2>
            <p>Ci riserviamo il diritto di modificare i presenti Termini e condizioni in qualsiasi momento. In caso di modifiche sostanziali, avviseremo gli utenti registrati via email o con un avviso ben visibile sulla piattaforma almeno 14 giorni prima che le modifiche entrino in vigore. Se continui a usare i nostri servizi dopo la data di entrata in vigore delle modifiche, accetti i termini aggiornati. Se non accetti i termini aggiornati, devi smettere di usare i nostri servizi.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">18. Nullità parziale</h2>
            <p>Se una disposizione dei presenti Termini risulta inapplicabile o non valida ai sensi della legge applicabile, tale disposizione sarà limitata o eliminata nella misura minima necessaria e le altre disposizioni resteranno pienamente valide ed efficaci.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">19. Contatti</h2>
            <p className="mb-3">Per domande sui presenti Termini e condizioni, contattaci:</p>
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
