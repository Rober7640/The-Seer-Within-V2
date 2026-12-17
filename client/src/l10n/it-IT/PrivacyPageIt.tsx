// it-IT PrivacyPage: a WHOLE-PAGE twin, registered under "legal.privacy" in the it-IT bundle and
// served via localizedPage (App.tsx). A FAITHFUL translation of client/src/pages/PrivacyPage.tsx, built from the English
// page + funnel-localize run run1. NOT adapted to this market's law
// (localize/locales/it-IT/legal.md). Not reviewed by a lawyer.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function PrivacyPageIt() {
  useEffect(() => {
    document.title = 'Informativa sulla privacy | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home"><ArrowLeft className="w-4 h-4" />Torna alle guide</button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-privacy">Informativa sulla privacy</h1>
        <p className="text-purple-300 mb-8">Ultimo aggiornamento: ottobre 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Introduzione</h2>
            <p>Cosmo Numerology Pte Ltd ("noi", "nostro", "ci") è il titolare del trattamento dei dati personali raccolti tramite la piattaforma The Seer Within. Ci impegniamo a proteggere i tuoi dati personali in conformità al Personal Data Protection Act 2012 di Singapore (PDPA), come modificato dal Personal Data Protection (Amendment) Act 2020.</p>
            <p className="mt-3">La presente informativa spiega quali dati personali raccogliamo, perché li raccogliamo, come li usiamo e li proteggiamo, e quali diritti hai secondo la legge di Singapore. Ti invitiamo a leggerla con attenzione prima di usare i nostri servizi.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Titolare del trattamento</h2>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapore 238102</p>
              <p className="mt-2">Richieste sulla protezione dei dati: <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a></p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Dati personali che raccogliamo</h2>
            <p className="mb-3">Raccogliamo dati personali nelle seguenti categorie:</p>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Dati dell'account</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Nome e indirizzo email (forniti al momento della registrazione)</li>
              <li>Password (conservata come hash crittografico unidirezionale: non conserviamo mai la password in chiaro)</li>
              <li>Data di creazione dell'account e informazioni sull'ultimo accesso</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Dati dei consulti e delle letture</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Messaggi che invii durante i consulti con la guida IA, comprese le informazioni personali che scegli di condividere</li>
              <li>Data e ora dei consulti, durata e minuti utilizzati</li>
              <li>Riepiloghi che il nostro sistema genera e memorizza per personalizzare i consulti futuri (puoi chiederne la cancellazione)</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Dati delle transazioni</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Storico e importi degli acquisti di minuti</li>
              <li>Stato dei pagamenti e identificativi delle transazioni Stripe (non conserviamo i numeri completi delle carte)</li>
              <li>Indirizzo di spedizione (solo per l'acquisto di prodotti fisici)</li>
              <li>Numero di cellulare (raccolto al momento del pagamento)</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Dati tecnici</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Indirizzo IP e posizione geografica approssimativa</li>
              <li>Tipo di browser, sistema operativo e identificativi del dispositivo</li>
              <li>Pagine visitate, durata della sessione di navigazione e provenienza della visita</li>
              <li>Cookie e tecnologie di tracciamento simili (vedi la sezione 11)</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Dati di marketing (se hai dato il consenso)</h3>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Preferenze per le email promozionali e stato dell'iscrizione</li>
              <li>Dati di tracciamento delle aperture e dei clic sulle email</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2 mt-4">Dati degli SMS (se hai dato il consenso)</h3>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Il tuo numero di cellulare e il tuo consenso a ricevere SMS, con la data e l'ora in cui l'hai dato, il testo del consenso che ti è stato mostrato e il tuo indirizzo IP</li>
              <li>Gli SMS che ti inviamo e le eventuali risposte che ci mandi (come STOP o HELP)</li>
              <li>Stato di consegna e dati relativi ai clic sui link degli SMS che inviamo</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Come usiamo i tuoi dati personali</h2>
            <p className="mb-3">Raccogliamo e usiamo i tuoi dati personali solo per le finalità per cui sono stati raccolti (l'obbligo di limitazione della finalità previsto dal PDPA), tra cui:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Fornire i nostri servizi</strong> — registrare il tuo account, consentire i consulti con la guida IA ed elaborare i pagamenti.</li>
              <li><strong>Personalizzare la tua esperienza</strong> — usare la memoria dei consulti per rendere quelli futuri più pertinenti a ciò che hai già condiviso.</li>
              <li><strong>Gestire le transazioni</strong> — gestire minuti, acquisti e rimborsi.</li>
              <li><strong>Comunicazioni</strong> — inviare email transazionali (ricevute, promemoria sulla scadenza dei minuti, avvisi sull'account) e, se hai dato il consenso, email e SMS promozionali.</li>
              <li><strong>Sicurezza e protezione</strong> — individuare e prevenire frodi, abusi e accessi non autorizzati agli account.</li>
              <li><strong>Miglioramento del servizio</strong> — analizzare dati di utilizzo aggregati per migliorare la nostra piattaforma.</li>
              <li><strong>Adempimenti di legge</strong> — rispettare le leggi di Singapore applicabili e rispondere alle richieste legittime delle autorità.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Comunicazione dei dati a terzi</h2>
            <p className="mb-3">Non vendiamo i tuoi dati personali. Li condividiamo solo con le seguenti categorie di fornitori di servizi, che li trattano esclusivamente per nostro conto e per le finalità descritte in questa informativa:</p>
            <div className="space-y-3">
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Anthropic PBC (San Francisco, USA)</p>
                <p className="text-sm mt-1">Tratta i messaggi delle conversazioni per generare le risposte della guida IA. A questo scopo, il contenuto dei messaggi viene trasmesso all'API di Anthropic. L'uso dei dati da parte di Anthropic è regolato dalla sua politica di utilizzo delle API.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Stripe, Inc. (USA / UE)</p>
                <p className="text-sm mt-1">Tratta i dati delle carte di pagamento per l'acquisto di minuti. Non conserviamo i dati completi della tua carta: sono gestiti esclusivamente da Stripe, nel rispetto dello standard PCI-DSS.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Supabase, Inc.</p>
                <p className="text-sm mt-1">Fornisce il nostro database PostgreSQL in hosting. I dati del tuo account, dei consulti e delle transazioni sono conservati su un'infrastruttura gestita da Supabase.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">AWeber Communications (Chalfont, Pennsylvania, USA)</p>
                <p className="text-sm mt-1">Gestisce la nostra lista email. Il tuo indirizzo email e, se l'hai fornito al momento del pagamento, il tuo numero di telefono vengono condivisi con AWeber per inviarti ciò che hai acquistato e, se hai dato il consenso, per inviarti comunicazioni di marketing.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Twilio Inc. (San Francisco, USA)</p>
                <p className="text-sm mt-1">Invia i nostri SMS. Se hai accettato di ricevere SMS, il tuo numero di cellulare e il contenuto dei messaggi che ci scambiamo vengono trattati da Twilio solo a questo scopo.</p>
              </div>
            </div>
            <p className="mt-4">Possiamo anche comunicare i tuoi dati quando lo richiedano la legge, un provvedimento dell'autorità giudiziaria o una disposizione legittima di un'autorità competente di Singapore.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Trasferimenti di dati all'estero</h2>
            <p className="mb-3">Alcuni dei nostri fornitori di servizi si trovano al di fuori di Singapore (in particolare negli Stati Uniti). Ai sensi della Sezione 26 del PDPA, adottiamo misure per garantire che i destinatari esteri dei tuoi dati personali offrano un livello di protezione almeno paragonabile a quello previsto dal PDPA. Tra queste misure:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>La stipula di accordi sul trattamento dei dati con i fornitori di servizi esteri;</li>
              <li>La scelta di fornitori in possesso di certificazioni di sicurezza riconosciute a livello internazionale (come SOC 2 e ISO 27001);</li>
              <li>La limitazione dei trasferimenti di dati solo a quanto necessario per la finalità dichiarata.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Sicurezza dei dati</h2>
            <p className="mb-3">Adottiamo misure tecniche e organizzative adeguate per proteggere i tuoi dati personali da accessi non autorizzati, perdita, distruzione o alterazione, tra cui:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Crittografia TLS per i dati in transito;</li>
              <li>Archiviazione crittografata dei dati sensibili a riposo;</li>
              <li>Hashing unidirezionale delle password (le password non vengono mai conservate in forma recuperabile);</li>
              <li>Controlli di accesso che consentono al personale di accedere ai dati personali solo quando è necessario per le proprie mansioni;</li>
              <li>Verifiche periodiche della sicurezza dei nostri sistemi.</li>
            </ul>
            <p className="mt-3">Nessun metodo di trasmissione via internet è completamente sicuro. In caso di violazione dei dati che verosimilmente comporti un danno significativo per le persone interessate, informeremo la Personal Data Protection Commission (PDPC) e gli utenti coinvolti, come previsto dalla legge.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Conservazione dei dati</h2>
            <p className="mb-3">Conserviamo i tuoi dati personali solo per il tempo necessario a perseguire le finalità per cui sono stati raccolti, o per il tempo richiesto dalla legge applicabile:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Dati dell'account attivo:</strong> conservati per tutta la durata del tuo account.</li>
              <li><strong>Cronologia dei consulti e delle letture:</strong> conservata per 24 mesi dalla data di ciascun consulto, per consentire al sistema di ricordare i consulti precedenti e per la risoluzione delle controversie.</li>
              <li><strong>Registrazioni delle transazioni:</strong> conservate per 7 anni dalla data della transazione, a fini contabili e di adempimento fiscale.</li>
              <li><strong>Preferenze di marketing:</strong> conservate finché non annulli l'iscrizione o revochi il consenso.</li>
              <li><strong>Registrazioni del consenso agli SMS:</strong> conservate per tutto il periodo in cui sei iscritta al servizio SMS e per 5 anni dopo la disiscrizione, così da poter dimostrare quando e come è stato dato il consenso.</li>
              <li><strong>Account chiusi:</strong> i dati dell'account vengono cancellati o resi anonimi entro 90 giorni dalla chiusura dell'account, fatti salvi i periodi di conservazione indicati sopra per le registrazioni delle transazioni.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. I tuoi diritti ai sensi del PDPA</h2>
            <p className="mb-3">Ai sensi del Personal Data Protection Act 2012 (e successive modifiche), hai i seguenti diritti sui tuoi dati personali:</p>
            <div className="space-y-3">
              <div>
                <p className="font-semibold text-white">Diritto di accesso</p>
                <p>Puoi chiedere una copia dei dati personali che conserviamo su di te e informazioni su come sono stati utilizzati o comunicati negli ultimi 12 mesi.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Diritto di rettifica</p>
                <p>Puoi chiederci di correggere i dati personali inesatti o incompleti che conserviamo su di te.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Diritto di revocare il consenso</p>
                <p>Puoi revocare in qualsiasi momento il consenso alla raccolta, all'uso o alla comunicazione dei tuoi dati personali. Se revochi il consenso, potremmo non essere più in grado di fornirti alcuni servizi.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Diritto alla portabilità dei dati</p>
                <p>Puoi chiederci di trasmettere i tuoi dati personali (in un formato di uso comune e leggibile da dispositivo automatico) a un'altra organizzazione, ove tecnicamente possibile, in conformità con l'obbligo di portabilità dei dati previsto dal PDPA.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Diritto alla cancellazione</p>
                <p>Puoi chiedere la cancellazione dei tuoi dati personali quando non abbiamo più una base legittima per conservarli, fatti salvi i nostri obblighi di legge (come la conservazione per 7 anni delle registrazioni delle transazioni).</p>
              </div>
            </div>
            <p className="mt-4">Per esercitare uno qualsiasi di questi diritti, scrivici a <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>. Risponderemo alle richieste verificabili entro 30 giorni. Prima di dare seguito alla tua richiesta potremmo dover verificare la tua identità.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">10. Privacy dei minori</h2>
            <p>I nostri servizi sono destinati a persone di almeno 18 anni. Non raccogliamo consapevolmente dati personali di persone con meno di 18 anni. Se veniamo a sapere di aver raccolto dati personali di una persona minorenne senza un consenso adeguato, li cancelleremo tempestivamente. Se pensi che possiamo aver raccolto per errore dati di un minore, contattaci.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">11. Cookie e tecnologie di tracciamento</h2>
            <p className="mb-3">Sul nostro sito web utilizziamo cookie e tecnologie simili, tra cui:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Cookie essenziali:</strong> necessari per le funzioni di base, come l'autenticazione della sessione. Non possono essere disattivati.</li>
              <li><strong>Cookie analitici:</strong> utilizzati per capire, in forma aggregata, come gli utenti interagiscono con la nostra piattaforma.</li>
              <li><strong>Pixel di marketing:</strong> utilizziamo il Facebook Pixel e la Facebook Conversions API per misurare l'efficacia della nostra pubblicità. Questi strumenti tracciano eventi specifici (visualizzazioni di pagina, acquisti) e possono trasmettere a Facebook indirizzi email in forma di hash a scopo di abbinamento.</li>
            </ul>
            <p className="mt-3">Puoi gestire la maggior parte dei cookie non essenziali dalle impostazioni del tuo browser. Tieni presente che disattivare i cookie potrebbe compromettere il funzionamento della nostra piattaforma.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">12. Comunicazioni di marketing</h2>
            <p>Ti invieremo comunicazioni di marketing solo se hai dato il tuo consenso (ad esempio fornendo il tuo indirizzo email durante il pagamento o iscrivendoti alla nostra mailing list). Puoi annullare l'iscrizione in qualsiasi momento cliccando sul link "annulla iscrizione" presente in ogni email di marketing oppure scrivendoci a <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>. La revoca del consenso al marketing non riguarda le email transazionali (come ricevute e notifiche relative all'account).</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">13. Messaggi di testo (SMS)</h2>
            <p className="mb-3">Se ci fornisci il tuo numero di cellulare e accetti di ricevere SMS, The Seer Within ti invierà messaggi di marketing automatici e ricorrenti, come inviti a proseguire i tuoi consulti con le nostre guide e offerte correlate. Il consenso a ricevere SMS non è una condizione per alcun acquisto. Fino a 3 messaggi a settimana. Il tuo operatore potrebbe applicare tariffe per gli SMS e il traffico dati.</p>
            <p className="mb-3">Puoi interrompere gli SMS in qualsiasi momento rispondendo <strong>STOP</strong> a qualsiasi messaggio. Riceverai un ultimo messaggio di conferma della disiscrizione. Rispondi <strong>HELP</strong> per ricevere assistenza, oppure scrivici a <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.</p>
            <p><strong>Non vendiamo né diamo in affitto a terzi o a società affiliate il tuo numero di cellulare o il tuo consenso alla ricezione di SMS, né li condividiamo con loro per finalità di marketing o promozionali proprie di tali soggetti.</strong> I dati di iscrizione al servizio SMS e il relativo consenso sono esclusi da tutte le altre categorie di condivisione descritte in questa Informativa sulla privacy e non saranno condivisi con terze parti, ad eccezione dei fornitori di servizi (come Twilio) che inviano i messaggi per nostro conto.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">14. Modifiche alla presente informativa</h2>
            <p>Di tanto in tanto potremmo aggiornare questa Informativa sulla privacy per riflettere cambiamenti nelle nostre pratiche o nella legge applicabile. Ti informeremo delle modifiche rilevanti via email (se hai un account) o pubblicando un avviso ben visibile sulla nostra piattaforma. L'Informativa aggiornata riporterà una nuova data di "Ultimo aggiornamento". Ti invitiamo a consultarla periodicamente.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">15. Reclami</h2>
            <p className="mb-3">Se hai dubbi su come trattiamo i tuoi dati personali e non sei soddisfatta della nostra risposta, puoi presentare un reclamo alla Personal Data Protection Commission (PDPC):</p>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Personal Data Protection Commission</p>
              <p>10 Pasir Panjang Road, #03-01 Mapletree Business City, Singapore 117438</p>
              <p className="mt-1">Sito web: <span className="text-purple-300">www.pdpc.gov.sg</span></p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">16. Contatti</h2>
            <p className="mb-3">Per qualsiasi domanda su questa Informativa sulla privacy o per esercitare i tuoi diritti sui dati, contattaci:</p>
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
