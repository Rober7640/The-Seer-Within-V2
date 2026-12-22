// de-DE TermsPage: a WHOLE-PAGE twin, registered under "legal.terms" in the de-DE bundle and
// served via localizedPage (App.tsx). A FAITHFUL translation of client/src/pages/TermsPage.tsx, built from the English
// page + funnel-localize run run1. NOT adapted to this market's law
// (localize/locales/de-DE/legal.md). Not reviewed by a lawyer.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function TermsPageDe() {
  useEffect(() => {
    document.title = 'Nutzungsbedingungen | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home"><ArrowLeft className="w-4 h-4" />Zurück zu den Beratern</button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-terms">Nutzungsbedingungen</h1>
        <p className="text-purple-300 mb-8">Zuletzt aktualisiert: Oktober 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Zustimmung zu den Nutzungsbedingungen</h2>
            <p>Indem du die Website und die Dienste von The Seer Within aufrufst oder nutzt, die von der Cosmo Numerology Pte Ltd („Unternehmen“, „wir“, „unser“, „uns“) betrieben werden, erkennst du diese Nutzungsbedingungen und unsere Datenschutzerklärung als verbindlich an. Wenn du diesen Bedingungen nicht zustimmst, nutze unsere Dienste bitte nicht. Diese Bedingungen bilden eine rechtsverbindliche Vereinbarung zwischen dir und dem Unternehmen nach dem Recht der Republik Singapur.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Art der Dienste</h2>
            <p className="mb-3">The Seer Within bietet spirituelle Deutungen, numerologische Einsichten und intuitive Begleitung zur Unterhaltung, zur Selbstreflexion und als persönliche Inspiration. Unsere Berater schöpfen aus spirituellen und metaphysischen Traditionen und bieten Sichtweisen, die viele Menschen als anregend, tröstlich und bedeutsam empfinden.</p>
            <p className="mb-3">Mit der Nutzung unserer Dienste erkennst du Folgendes an:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
              <li>Die Deutungen dienen der Unterhaltung und der persönlichen Reflexion. Sie ersetzen keine professionelle medizinische, psychologische, rechtliche oder finanzielle Beratung.</li>
              <li>Spirituelle und intuitive Deutungen sind ihrem Wesen nach subjektiv. Deutungen können von Mensch zu Mensch unterschiedlich empfunden werden, und es wird weder ein bestimmtes Ergebnis noch ein bestimmtes zukünftiges Ereignis garantiert.</li>
              <li>Die angebotenen Einsichten sind eine Sichtweise unter vielen. Wie du sie verstehst und wie du danach handelst, entscheidest allein du. Für deine Entscheidungen und Handlungen bist du allein verantwortlich.</li>
              <li>Unsere Dienste sind nicht dazu bestimmt, körperliche oder psychische Erkrankungen zu diagnostizieren, zu behandeln, zu heilen oder ihnen vorzubeugen.</li>
            </ul>
            <p className="mb-3">Wir glauben an die Kraft der Selbsterkundung und an die Weisheit, die aus der Reflexion entstehen kann – und wir nehmen unsere Verantwortung ernst, dir diese Erfahrung mit Sorgfalt und Integrität zu bieten.</p>
            <p>Wenn du in einer persönlichen Krise steckst, mit psychischen Schwierigkeiten kämpfst oder in einer Lage bist, die dringend professionelle Hilfe erfordert, wende dich bitte an eine qualifizierte Fachperson oder an einen Notdienst in deinem Land.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Nutzungsberechtigung</h2>
            <p className="mb-3">Du musst mindestens 18 Jahre alt sein, um unsere Dienste zu nutzen. Mit der Nutzung unserer Dienste versicherst du verbindlich Folgendes:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Du bist mindestens 18 Jahre alt;</li>
              <li>Du bist geschäftsfähig und kannst einen verbindlichen Vertrag schließen;</li>
              <li>Deine Nutzung der Dienste verstößt gegen keine Gesetze oder Vorschriften, die in deinem Land für dich gelten.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Nutzerkonten</h2>
            <p className="mb-3">Für bestimmte Funktionen unseres Dienstes musst du ein Konto anlegen. Bei der Registrierung verpflichtest du dich zu Folgendem:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Du machst zutreffende, aktuelle und vollständige Angaben;</li>
              <li>Du hältst dein Passwort geheim und gibst es nicht an Dritte weiter;</li>
              <li>Du informierst uns sofort über jede unbefugte Nutzung deines Kontos;</li>
              <li>Du bist für alle Aktivitäten verantwortlich, die über dein Konto erfolgen.</li>
            </ul>
            <p className="mt-3">Du darfst nur ein Konto haben. Wir behalten uns vor, Konten zu sperren oder zu kündigen, bei denen wir begründet annehmen, dass es sich um Doppelkonten handelt oder dass sie zu missbräuchlichen Zwecken angelegt wurden.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Gesprächsminuten</h2>
            <p className="mb-3">Gespräche mit KI-Beratern werden im Voraus bezahlt und in Gesprächsminuten („Minuten“) abgerechnet. Der Preis pro Minute hängt vom gewählten Berater ab und wird beim Kauf angezeigt.</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Minuten müssen im Voraus über unseren Zahlungsdienstleister (Stripe) gekauft werden.</li>
              <li>Wer sich neu registriert, erhält bei der Kontoerstellung 3 kostenlose Willkommensminuten. Willkommensminuten sind eine freiwillige Leistung und haben keinen Geldwert.</li>
              <li>Minuten sind persönlich und nicht übertragbar; sie dürfen weder verschenkt noch verkauft noch einem anderen Konto zugewiesen werden.</li>
              <li>Das Unternehmen behält sich vor, die Minutenpreise jederzeit anzupassen. Preisänderungen gelten nur für künftige Käufe und betreffen bereits gekaufte Minuten nicht.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Verfall von Minuten</h2>
            <p className="mb-3"><strong>Gekaufte Minuten verfallen sechs (6) Monate nach dem Kaufdatum.</strong> Für die Minuten aus jedem Kauf gilt ein eigenes Verfallsdatum, das sich nach dem jeweiligen Kaufdatum richtet.</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Verfallene Minuten gehen automatisch verloren und können weder reaktiviert noch verlängert noch erstattet werden.</li>
              <li>Verfallene Minuten werden nicht auf einen späteren Zeitraum übertragen.</li>
              <li>Wir bemühen uns im Rahmen unserer Möglichkeiten, dir etwa 14 Tage vor dem Verfall deiner Minuten eine Erinnerung zu schicken. Erhältst du keine solche Erinnerung, ändert das nichts am Verfall deiner Minuten.</li>
              <li>Kostenlose Willkommensminuten verfallen 6 Monate nach der Kontoerstellung.</li>
            </ul>
            <p className="mt-3">Es liegt in deiner Verantwortung, deine Minuten vor ihrem Verfallsdatum zu nutzen.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Zahlungen</h2>
            <p className="mb-3">Alle Käufe werden sicher über Stripe, Inc. abgewickelt. Mit einem Kauf erklärst du dich mit Folgendem einverstanden:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Du bist berechtigt, das angegebene Zahlungsmittel zu verwenden;</li>
              <li>Alle Angaben, die du machst, sind zutreffend und vollständig;</li>
              <li>Du zahlst alle Beträge zu den Preisen, die zum Zeitpunkt des Kaufs gelten.</li>
            </ul>
            <p className="mt-3">Sofern nicht anders vermerkt, sind die Preise in US-Dollar (USD) angegeben. Für anfallende Steuern oder Umrechnungsgebühren deiner Bank, die von deinem Standort abhängen, bist allein du verantwortlich.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Rückerstattungen</h2>
            <p>Unsere Regeln für Rückerstattungen sind vollständig in unseren <Link href="/refund"><span className="text-purple-300 hover:text-white underline cursor-pointer">Rückerstattungsbedingungen</span></Link> festgelegt, die Bestandteil dieser Nutzungsbedingungen sind. Kurz zusammengefasst: Du hast nach dem Kauf 30 Tage Zeit, für gekaufte, noch nicht genutzte Minuten eine Rückerstattung aus Kulanz zu verlangen. Dafür gelten die in der Richtlinie beschriebenen Bedingungen. In Gesprächen verbrauchte Minuten werden nicht erstattet. Kostenlose Minuten haben keinen Geldwert und sind von der Erstattung ausgeschlossen.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Verhaltensregeln</h2>
            <p className="mb-3">Du verpflichtest dich, Folgendes zu unterlassen:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Unsere Dienste für rechtswidrige Zwecke oder unter Verstoß gegen geltendes Recht nutzen;</li>
              <li>Versuchen, das Minutensystem zu umgehen oder dir unbefugt Zugang zu Gesprächen zu verschaffen;</li>
              <li>Über unsere Plattform andere belästigen, beleidigen oder Inhalte mit Drohungen übermitteln;</li>
              <li>Versuchen, dir unbefugt Zugang zu unseren Systemen, Daten oder den Konten anderer Nutzer zu verschaffen;</li>
              <li>Ohne unsere schriftliche Erlaubnis automatisierte Bots oder Skripte einsetzen, um mit unseren Diensten zu interagieren;</li>
              <li>Unsere Inhalte, Prompts oder KI-Ausgaben ohne Genehmigung vervielfältigen, automatisiert auslesen oder weiterverbreiten;</li>
              <li>Dich als eine andere Person oder Organisation ausgeben oder deine Verbindung zu einer Person oder Organisation falsch darstellen.</li>
            </ul>
            <p className="mt-3">Wir behalten uns vor, Nutzern, die gegen diese Verhaltensregeln verstoßen, den Zugang ohne Rückerstattung vorübergehend zu sperren oder dauerhaft zu entziehen.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">10. Physische Produkte</h2>
            <p>Physische Produkte (etwa Schutzsteine und Ritualgegenstände) werden an die von dir angegebene Adresse versandt. Die Lieferzeiten hängen vom Zielort ab. Das Unternehmen haftet nicht für Verzögerungen durch Versanddienstleister, Zollbehörden oder Ereignisse, auf die wir mit zumutbaren Mitteln keinen Einfluss nehmen können. Bei physischen Waren geht die Gefahr mit dem Versand auf dich über.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">11. SMS-Programm</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Programm:</strong> SMS von The Seer Within, versendet von Cosmo Numerology Pte Ltd.</li>
              <li><strong>Was wir senden:</strong> Wiederkehrende, automatisierte Werbe-SMS, zum Beispiel Einladungen, deine Gespräche mit unseren Beratern fortzusetzen, sowie Angebote für weitere Gespräche und passende Produkte.</li>
              <li><strong>So meldest du dich an:</strong> Indem du bei der Bezahlung deine Handynummer angibst und bei der freiwilligen SMS-Frage „Ja, schreib mir per SMS“ auswählst. Deine Einwilligung ist keine Voraussetzung für einen Kauf.</li>
              <li><strong>Häufigkeit:</strong> Bis zu 3 Nachrichten pro Woche.</li>
              <li><strong>Kosten:</strong> Je nach deinem Mobilfunktarif können Kosten für Nachrichten und Daten anfallen.</li>
              <li><strong>Abmelden:</strong> Antworte auf eine beliebige Nachricht mit <strong>STOP</strong>. Du erhältst dann eine Nachricht, die deine Abmeldung bestätigt, und danach keine weiteren Nachrichten. Du kannst uns auch eine E-Mail an <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a> schreiben.</li>
              <li><strong>Hilfe:</strong> Antworte auf eine beliebige Nachricht mit <strong>HELP</strong> oder schreib eine E-Mail an <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.</li>
              <li><strong>Mobilfunkanbieter:</strong> Mobilfunkanbieter haften nicht für verspätete oder nicht zugestellte Nachrichten.</li>
              <li><strong>Voraussetzungen:</strong> Du musst mindestens 18 Jahre alt und Inhaberin des Mobilfunkanschlusses sein oder die Erlaubnis der Person haben, auf die der Anschluss läuft.</li>
              <li><strong>Datenschutz:</strong> Siehe Abschnitt 13 unserer <a href="/privacy" className="text-purple-300 hover:text-white underline">Datenschutzerklärung</a>. Wir geben deine Handynummer und deine SMS-Einwilligung niemals an Dritte für deren Werbezwecke weiter.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">12. Geistiges Eigentum</h2>
            <p>Alle Inhalte auf unserer Plattform – darunter Texte, Grafiken, Logos, die Gestaltung der KI-Personas, die Prompt-Architektur und die Software – sind Eigentum der Cosmo Numerology Pte Ltd oder ihrer Lizenzgeber und durch die geltenden Gesetze zum Schutz des geistigen Eigentums geschützt. Ohne unsere vorherige schriftliche Zustimmung darfst du unsere Inhalte weder vervielfältigen, verbreiten oder verändern noch abgeleitete Werke daraus erstellen. Die KI-generierten Inhalte, die während deines Gesprächs entstehen, sind ausschließlich für deinen persönlichen Gebrauch bestimmt.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">13. Verfügbarkeit des Dienstes</h2>
            <p>Wir bemühen uns, unsere Dienste durchgehend zugänglich zu halten, garantieren aber keine unterbrechungsfreie Verfügbarkeit. Wir können den Dienst (ganz oder teilweise) wegen Wartung, Aktualisierungen oder aus anderen betrieblichen Gründen aussetzen oder einstellen. Wir bemühen uns in angemessenem Umfang, geplante Ausfallzeiten nach Möglichkeit vorher anzukündigen. Das Unternehmen haftet nicht für Schäden, die dadurch entstehen, dass der Dienst nicht verfügbar ist.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">14. Gewährleistungsausschluss</h2>
            <p>Unsere Dienste werden „wie besehen“ und im Rahmen ihrer jeweiligen Verfügbarkeit bereitgestellt. Wir übernehmen keinerlei ausdrückliche oder stillschweigende Gewähr, insbesondere nicht für die Marktgängigkeit, die Eignung für einen bestimmten Zweck oder die Nichtverletzung von Rechten Dritter. Wir gewährleisten nicht, dass unsere Dienste deine konkreten Erwartungen erfüllen, fehlerfrei sind oder ein bestimmtes Ergebnis bewirken. KI-generierte Inhalte beruhen naturgemäß auf Wahrscheinlichkeiten und können ungenau, unvollständig oder für deine Situation ungeeignet sein.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">15. Haftungsbeschränkung</h2>
            <p className="mb-3">Soweit nach dem Recht von Singapur zulässig, haften die Cosmo Numerology Pte Ltd, ihre Geschäftsführer, Mitarbeiter und Beauftragten weder für indirekte Schäden, Neben- und Folgeschäden oder besondere Schäden noch für Schadensersatz mit Straf- oder Abschreckungscharakter, wenn der jeweilige Anspruch auf Folgendem beruht:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>deiner Nutzung unserer Dienste oder dem Umstand, dass du sie nicht nutzen kannst;</li>
              <li>Entscheidungen, die im Vertrauen auf KI-generierte Deutungen getroffen werden;</li>
              <li>unbefugtem Zugriff auf dein Konto oder deine Daten;</li>
              <li>Unterbrechungen des Dienstes oder technischen Störungen.</li>
            </ul>
            <p className="mt-3">In jedem Fall ist die gesamte Haftung des Unternehmens dir gegenüber auf den Gesamtbetrag begrenzt, den du in den 3 Monaten unmittelbar vor dem anspruchsbegründenden Ereignis an uns gezahlt hast.</p>
            <p className="mt-3">Diese Bedingungen beschränken weder die Haftung für Tod oder Körperverletzung infolge von Fahrlässigkeit noch die Haftung für Betrug oder eine sonstige Haftung, die nach dem Recht von Singapur nicht ausgeschlossen werden kann.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">16. Anwendbares Recht und Streitbeilegung</h2>
            <p className="mb-3">Diese Nutzungsbedingungen unterliegen dem Recht der Republik Singapur unter Ausschluss der kollisionsrechtlichen Bestimmungen und werden nach diesem Recht ausgelegt.</p>
            <p>Für alle Streitigkeiten, die sich aus diesen Bedingungen ergeben oder mit ihnen in Zusammenhang stehen, einschließlich Fragen zu ihrem Bestehen, ihrer Gültigkeit oder ihrer Beendigung, sind ausschließlich die Gerichte von Singapur zuständig. Du erklärst dich damit einverstanden, dich zu diesem Zweck der Zuständigkeit der Gerichte von Singapur zu unterwerfen.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">17. Änderungen der Bedingungen</h2>
            <p>Wir behalten uns vor, diese Nutzungsbedingungen jederzeit zu ändern. Bei wesentlichen Änderungen informieren wir registrierte Nutzerinnen und Nutzer mindestens 14 Tage vor Inkrafttreten per E-Mail oder durch einen gut sichtbaren Hinweis auf der Plattform. Wenn du unsere Dienste nach dem Inkrafttreten von Änderungen weiter nutzt, gilt das als Zustimmung zu den geänderten Bedingungen. Wenn du mit den geänderten Bedingungen nicht einverstanden bist, musst du die Nutzung unserer Dienste beenden.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">18. Salvatorische Klausel</h2>
            <p>Sollte eine Bestimmung dieser Bedingungen nach geltendem Recht nicht durchsetzbar oder unwirksam sein, wird sie nur im unbedingt erforderlichen Umfang eingeschränkt oder abgetrennt; die übrigen Bestimmungen bleiben uneingeschränkt wirksam.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">19. Kontakt</h2>
            <p className="mb-3">Bei Fragen zu diesen Nutzungsbedingungen erreichst du uns hier:</p>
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
