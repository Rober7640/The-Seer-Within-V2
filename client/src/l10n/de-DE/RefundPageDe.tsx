// de-DE RefundPage: a WHOLE-PAGE twin, registered under "legal.refund" in the de-DE bundle and
// served via localizedPage (App.tsx). A FAITHFUL translation of client/src/pages/RefundPage.tsx, built from the English
// page + funnel-localize run run1. NOT adapted to this market's law
// (localize/locales/de-DE/legal.md). Not reviewed by a lawyer.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function RefundPageDe() {
  useEffect(() => {
    document.title = 'Rückerstattungsbedingungen | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home"><ArrowLeft className="w-4 h-4" />Zurück zu den Beratern</button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-refund">Rückerstattungsbedingungen</h1>
        <p className="text-purple-300 mb-8">Zuletzt aktualisiert: Februar 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Unser Anspruch</h2>
            <p>Bei The Seer Within, betrieben von der Cosmo Numerology Pte Ltd, möchten wir, dass du dich bei jedem Kauf sicher fühlst. Digitale Gesprächsminuten werden zwar sofort bei der Nutzung verbraucht, doch wir wissen, dass sich Umstände ändern können. Deshalb erstatten wir nicht genutzte Minuten aus Kulanz zu den Bedingungen, die in dieser Richtlinie festgelegt sind.</p>
            <p className="mt-3">Diese Richtlinie ist Teil unserer <Link href="/terms"><span className="text-purple-300 hover:text-white underline cursor-pointer">Nutzungsbedingungen</span></Link>. Begriffe, die dort definiert sind, haben hier dieselbe Bedeutung.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Gesprächsminuten – Kulanzerstattung</h2>
            <div className="bg-purple-900/60 border border-purple-500 rounded-lg p-4 mb-4">
              <p className="font-semibold text-white mb-1">Kurz gesagt: Für gekaufte, nicht genutzte Minuten kannst du innerhalb von 30 Tagen eine Kulanzerstattung beantragen.</p>
            </div>
            <p className="mb-3">Wir prüfen einen Antrag auf Erstattung gekaufter Gesprächsminuten, wenn folgende Bedingungen erfüllt sind:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
              <li>Der Antrag wird innerhalb von <strong>30 Kalendertagen</strong> nach dem ursprünglichen Kaufdatum gestellt und</li>
              <li>die Minuten aus diesem Kauf wurden in <strong>keinem Gespräch genutzt</strong>.</li>
            </ul>
            <p className="mb-3">Wurden aus einem Kauf bereits einige Minuten in Gesprächen verbraucht, kommt nur der nicht genutzte Teil für eine Kulanzerstattung infrage. Der Erstattungsbetrag wird anteilig auf Basis des ursprünglichen Kaufpreises berechnet.</p>
            <p className="mb-3">Folgende Minuten sind <strong>nicht</strong> erstattungsfähig:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Minuten, die in einem Gespräch ganz oder teilweise verbraucht wurden;</li>
              <li>Kostenlose Willkommensminuten (bei der Registrierung gewährte Gratisminuten haben keinen Geldwert);</li>
              <li>Minuten, die mehr als 30 Tage vor dem Erstattungsantrag gekauft wurden;</li>
              <li>Minuten, die bereits verfallen sind.</li>
            </ul>
            <p className="mt-4 text-purple-200 text-sm">Diese Kulanzerstattung gewähren wir nach unserem alleinigen Ermessen. Sie gilt zusätzlich zu etwaigen gesetzlichen Rechten, die dir nach singapurischem Recht zustehen, und lässt diese unberührt.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2A. Deutung der Seelenpartner-Initialen – 60 Tage Geld-zurück-Garantie</h2>
            <div className="bg-purple-900/60 border border-purple-500 rounded-lg p-4 mb-4">
              <p className="font-semibold text-white mb-1">Kurz gesagt: 60 Tage Geld-zurück-Garantie auf die Deutung der Seelenpartner-Initialen.</p>
            </div>
            <p className="mb-3">Die Deutung der Seelenpartner-Initialen ist eine einmalige digitale Deutung (keine Gesprächsminuten) und hat ihre eigene, separate Garantie: Wenn sie dich nicht anspricht, schreib uns innerhalb von <strong>60 Kalendertagen</strong> nach deinem Kaufdatum eine E-Mail, und du bekommst den vollen Betrag zurück.</p>
            <p className="mb-3">Diese 60-Tage-Garantie gilt nur für die Deutung der Seelenpartner-Initialen selbst. Sie gilt nicht für:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Zusatzleistungen, die du zusammen damit gekauft hast (z. B. das Aufladen des Steins) – für sie gelten ihre eigenen, bei der Bezahlung genannten Bedingungen;</li>
              <li>Spätere Zusatzkäufe (z. B. das Schutzritual oder das Manifestationsarmband), für die Abschnitt 4 (Physische Produkte) unten gilt;</li>
              <li>Gesprächsminuten, die an anderer Stelle auf der Plattform gekauft wurden; für sie kannst du weiterhin innerhalb von 30 Tagen eine Kulanzerstattung nach Abschnitt 2 beantragen.</li>
            </ul>
            <p className="mt-4 text-purple-200 text-sm">Diese Garantie gewähren wir nach unserem Ermessen. Sie gilt zusätzlich zu etwaigen gesetzlichen Rechten, die dir nach singapurischem Recht zustehen, und lässt diese unberührt.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Verfall der Minuten – keine Erstattung nach Ablauf</h2>
            <p className="mb-3">Wie in unseren Nutzungsbedingungen festgelegt, verfallen gekaufte Minuten <strong>6 Monate nach dem Kaufdatum</strong>. Verfallene Minuten gehen verloren und können weder erstattet noch verlängert oder reaktiviert werden.</p>
            <p>Wir bemühen uns (ohne Gewähr), dir etwa 14 Tage vor dem Verfall deiner Minuten eine Erinnerung per E-Mail zu schicken. Du bist jedoch selbst dafür verantwortlich, deine Minuten rechtzeitig zu nutzen. Auch wenn du die Erinnerung nicht erhältst oder übersiehst, hast du keinen Anspruch auf Erstattung oder Verlängerung verfallener Minuten.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Physische Produkte (Schutzsteine und Ritualgegenstände)</h2>
            <p className="mb-3">Für physische Produkte, die du über unsere Plattform bestellst:</p>
            <ul className="list-disc list-inside space-y-3 ml-4">
              <li><strong>Beschädigte oder mangelhafte Artikel:</strong> Kommt dein Artikel beschädigt oder mangelhaft an, melde dich innerhalb von 7 Tagen nach der Lieferung bei uns und schick deutliche Fotos des Schadens mit. Wir ersetzen den Artikel ohne zusätzliche Kosten oder erstatten nach unserem Ermessen den vollen Betrag.</li>
              <li><strong>Lieferung nicht erhalten:</strong> Kommt deine Bestellung nicht innerhalb von 30 Tagen nach dem voraussichtlichen Liefertermin an, melde dich bei uns. Wir klären die Sache mit dem Versanddienstleister und schicken die Bestellung entweder erneut oder erstatten den vollen Betrag.</li>
              <li><strong>Meinungsänderung:</strong> Da unsere Ritualgegenstände persönlich auf dich abgestimmt und energetisch vorbereitet werden, erstatten wir nichts, wenn du es dir anders überlegst. Jeder Artikel wird nach deiner Bestellung eigens für dich vorbereitet.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. So beantragst du eine Erstattung</h2>
            <p className="mb-3">Um eine Erstattung zu beantragen, geh bitte so vor:</p>
            <ol className="list-decimal list-inside space-y-2 ml-4">
              <li>Schreib uns eine E-Mail an <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a> mit dem Betreff „Erstattungsantrag“</li>
              <li>Gib die E-Mail-Adresse an, die mit deinem Konto verknüpft ist</li>
              <li>Gib das Kaufdatum und den bezahlten Betrag an</li>
              <li>Beschreib kurz den Grund für deinen Antrag</li>
              <li>Bei beschädigten physischen Artikeln: Füg deutliche Fotos des Schadens bei</li>
            </ol>
            <p className="mt-3">Wir möchten dir den Eingang jedes Erstattungsantrags innerhalb von 2 Arbeitstagen bestätigen und unsere Prüfung innerhalb von 5 Arbeitstagen nach Eingang abschließen.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Abwicklung der Erstattung</h2>
            <p>Genehmigte Erstattungen werden auf deine ursprüngliche Zahlungsmethode zurückgebucht. Wie lange das dauert, hängt vom Anbieter ab:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
              <li><strong>Erstattungen auf Kredit- oder Debitkarten:</strong> in der Regel 5–10 Arbeitstage nach der Genehmigung, je nach Kartenherausgeber.</li>
              <li><strong>Andere Zahlungsmethoden:</strong> Die Dauer teilen wir dir bei der Genehmigung mit.</li>
            </ul>
            <p className="mt-3">Auf die Buchungszeiten deiner Bank oder deines Kartenanbieters haben wir keinen Einfluss. Wenn deine Erstattung nach 15 Arbeitstagen noch nicht auf deinem Konto erscheint, wende dich bitte zuerst an deine Bank, bevor du uns kontaktierst.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Ausnahmen und Ablehnung von Erstattungen</h2>
            <p className="mb-3">Wir behalten uns vor, einen Erstattungsantrag in folgenden Fällen abzulehnen:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Verdacht auf Missbrauch unserer Rückerstattungsbedingungen (z. B. wenn jemand wiederholt kauft und gleich danach eine Erstattung beantragt);</li>
              <li>Betrügerische, irreführende oder in unredlicher Absicht gestellte Erstattungsanträge;</li>
              <li>Anträge, die außerhalb der in dieser Richtlinie genannten Fristen gestellt werden;</li>
              <li>Minuten, die in Gesprächen genutzt wurden, unabhängig davon, ob du mit dem Gespräch zufrieden warst.</li>
            </ul>
            <p className="mt-3">Wenn wir deinen Antrag ablehnen, nennen wir dir den Grund. Du kannst dich gern an uns wenden, um die Entscheidung weiter zu besprechen.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Deine gesetzlichen Rechte</h2>
            <p>Diese Rückerstattungsbedingungen schränken deine gesetzlichen Rechte als Verbraucherin nach dem Consumer Protection (Fair Trading) Act (Cap. 52A) von Singapur oder nach anderen anwendbaren Verbraucherschutzgesetzen Singapurs weder ein, noch berührt sie diese. Wenn du glaubst, dass du unlauteren Geschäftspraktiken ausgesetzt warst, kannst du dich auch an die Consumers Association of Singapore (CASE) unter <span className="text-purple-300">www.case.org.sg</span> wenden.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Kontakt</h2>
            <p className="mb-3">Bei Fragen zu diesen Rückerstattungsbedingungen:</p>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapore 238102</p>
              <p className="mt-2">E-Mail: <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a></p>
            </div>
          </section>

        </div>

        <div className="mt-12 pt-8 border-t border-purple-700 text-center text-purple-400 text-sm">
          <p>© {new Date().getFullYear()} Cosmo Numerology Pte Ltd. Alle Rechte vorbehalten.</p>
        </div>
      </div>
    </div>
  );
}
