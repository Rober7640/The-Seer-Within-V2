// de-DE PrivacyPage: a WHOLE-PAGE twin, registered under "legal.privacy" in the de-DE bundle and
// served via localizedPage (App.tsx). A FAITHFUL translation of client/src/pages/PrivacyPage.tsx, built from the English
// page + funnel-localize run run1. NOT adapted to this market's law
// (localize/locales/de-DE/legal.md). Not reviewed by a lawyer.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function PrivacyPageDe() {
  useEffect(() => {
    document.title = 'Datenschutzerklärung | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home"><ArrowLeft className="w-4 h-4" />Zurück zu den Beratern</button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-privacy">Datenschutzerklärung</h1>
        <p className="text-purple-300 mb-8">Zuletzt aktualisiert: Oktober 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Einleitung</h2>
            <p>Die Cosmo Numerology Pte Ltd („wir“, „unser“, „uns“) ist die Verantwortliche für die personenbezogenen Daten, die über die Plattform The Seer Within erhoben werden. Wir verpflichten uns, deine personenbezogenen Daten gemäß dem Personal Data Protection Act 2012 von Singapur (PDPA) in der durch den Personal Data Protection (Amendment) Act 2020 geänderten Fassung zu schützen.</p>
            <p className="mt-3">Diese Datenschutzerklärung erklärt, welche personenbezogenen Daten wir erheben, warum wir sie erheben, wie wir sie verwenden und schützen und welche Rechte du nach singapurischem Recht hast. Bitte lies sie sorgfältig, bevor du unsere Dienste nutzt.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Verantwortliche Stelle</h2>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapore 238102</p>
              <p className="mt-2">Anfragen zum Datenschutz: <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a></p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Welche personenbezogenen Daten wir erheben</h2>
            <p className="mb-3">Wir erheben personenbezogene Daten in den folgenden Kategorien:</p>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Kontodaten</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Name und E-Mail-Adresse (bei der Registrierung angegeben)</li>
              <li>Passwort (als kryptografischer Einweg-Hash gespeichert – dein Passwort speichern wir nie im Klartext)</li>
              <li>Datum der Kontoerstellung und Angaben zur letzten Anmeldung</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Sitzungs- und Gesprächsdaten</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Nachrichten, die du in Gesprächen mit KI-Beratern sendest, einschließlich persönlicher Informationen, die du von dir aus teilst</li>
              <li>Zeitpunkt und Dauer der Gespräche sowie verbrauchte Minuten</li>
              <li>Zusammenfassungen, die unser System aus früheren Gesprächen erstellt, um künftige Gespräche auf dich abzustimmen (du kannst ihre Löschung verlangen)</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Transaktionsdaten</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Übersicht über deine bisherigen Minutenkäufe und die jeweiligen Beträge</li>
              <li>Zahlungsstatus und Stripe-Transaktionskennungen (vollständige Kartennummern speichern wir nicht)</li>
              <li>Lieferadresse (nur beim Kauf physischer Produkte)</li>
              <li>Handynummer (bei der Bezahlung erhoben)</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Technische Daten</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>IP-Adresse und ungefährer Standort</li>
              <li>Browsertyp, Betriebssystem und Gerätekennungen</li>
              <li>Besuchte Seiten, Sitzungsdauer und die Quelle, über die du auf unsere Website gelangt bist</li>
              <li>Cookies und ähnliche Tracking-Technologien (siehe Abschnitt 11)</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Marketingdaten (sofern du eingewilligt hast)</h3>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Einstellungen zum E-Mail-Marketing und Abonnementstatus</li>
              <li>Daten dazu, ob du E-Mails öffnest und Links darin anklickst</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2 mt-4">Daten zu Textnachrichten (SMS) (sofern du eingewilligt hast)</h3>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Deine Handynummer und deine Einwilligung in den Empfang von SMS, einschließlich Datum und Uhrzeit der Einwilligung, des dir angezeigten Einwilligungstextes und deiner IP-Adresse</li>
              <li>SMS, die wir dir senden, und deine Antworten darauf (etwa STOP oder HELP)</li>
              <li>Zustellstatus der SMS, die wir senden, und Daten zu Klicks auf die darin enthaltenen Links</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Wie wir deine personenbezogenen Daten verwenden</h2>
            <p className="mb-3">Wir erheben und verwenden deine personenbezogenen Daten nur für die Zwecke, für die sie erhoben wurden (Zweckbindungspflicht nach dem PDPA), unter anderem:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Bereitstellung unserer Dienste</strong> – Registrierung deines Kontos, Ermöglichen von Gesprächen mit KI-Beratern und Abwicklung von Zahlungen.</li>
              <li><strong>Personalisierung deiner Gespräche</strong> – Wir nutzen gespeicherte Zusammenfassungen früherer Gespräche, damit wir in künftigen Gesprächen an das Bisherige anknüpfen können.</li>
              <li><strong>Abwicklung von Transaktionen</strong> – Verwaltung von Minuten, Käufen und Rückerstattungen.</li>
              <li><strong>Kommunikation</strong> – Versand transaktionsbezogener E-Mails (Belege, Erinnerungen an ablaufende Minuten, Kontohinweise) und, sofern du eingewilligt hast, von Werbe-E-Mails und Werbe-SMS.</li>
              <li><strong>Schutz und Sicherheit</strong> – Erkennung und Verhinderung von Betrug, Missbrauch und unbefugtem Zugriff auf Konten.</li>
              <li><strong>Verbesserung des Dienstes</strong> – Analyse zusammengefasster Nutzungsmuster, um unsere Plattform zu verbessern.</li>
              <li><strong>Einhaltung gesetzlicher Vorgaben</strong> – Einhaltung der geltenden Gesetze Singapurs und Beantwortung rechtmäßiger Anfragen von Behörden.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Weitergabe an Dritte</h2>
            <p className="mb-3">Wir verkaufen deine personenbezogenen Daten nicht. Wir geben sie nur an die folgenden Kategorien von Dienstleistern weiter, die sie ausschließlich in unserem Auftrag und für die in dieser Erklärung beschriebenen Zwecke verarbeiten:</p>
            <div className="space-y-3">
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Anthropic PBC (San Francisco, USA)</p>
                <p className="text-sm mt-1">Verarbeitet Nachrichten aus den Gesprächen, um die Antworten der KI-Berater zu erzeugen. Dazu werden die Nachrichteninhalte an die API von Anthropic übermittelt. Für die Datennutzung durch Anthropic gelten dessen API-Nutzungsrichtlinien.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Stripe, Inc. (USA / EU)</p>
                <p className="text-sm mt-1">Verarbeitet Zahlungskartendaten für Minutenkäufe. Deine vollständigen Kartendaten speichern wir nicht – sie werden ausschließlich von Stripe gemäß PCI-DSS verarbeitet.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Supabase, Inc.</p>
                <p className="text-sm mt-1">Stellt unsere gehostete PostgreSQL-Datenbank bereit. Deine Konto-, Sitzungs- und Transaktionsdaten werden auf einer von Supabase verwalteten Infrastruktur gespeichert.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">AWeber Communications (Chalfont, Pennsylvania, USA)</p>
                <p className="text-sm mt-1">Verwaltet unsere E-Mail-Liste. Deine E-Mail-Adresse und, falls du sie bei der Bezahlung angegeben hast, deine Telefonnummer werden an AWeber weitergegeben, damit du deine Bestellung erhältst und, sofern du eingewilligt hast, Werbung von uns bekommst.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Twilio Inc. (San Francisco, USA)</p>
                <p className="text-sm mt-1">Versendet unsere SMS. Wenn du dem Empfang von SMS zugestimmt hast, verarbeitet Twilio deine Handynummer und den Inhalt der Nachrichten, die wir mit dir austauschen, ausschließlich zu diesem Zweck.</p>
              </div>
            </div>
            <p className="mt-4">Wir können deine Daten außerdem offenlegen, wenn das Gesetz, eine gerichtliche Anordnung oder eine rechtmäßige Anweisung einer zuständigen Behörde in Singapur dies verlangt.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Datenübermittlung ins Ausland</h2>
            <p className="mb-3">Einige unserer Dienstleister haben ihren Sitz außerhalb Singapurs (insbesondere in den USA). Nach Abschnitt 26 des PDPA treffen wir Maßnahmen, damit Empfänger deiner personenbezogenen Daten im Ausland ein Schutzniveau bieten, das mindestens mit dem des PDPA vergleichbar ist. Dazu gehören:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Abschluss von Verträgen zur Auftragsverarbeitung mit Dienstleistern im Ausland;</li>
              <li>Auswahl von Anbietern, die international anerkannte Sicherheitszertifizierungen (etwa SOC 2 und ISO 27001) aufrechterhalten;</li>
              <li>Beschränkung der Datenübermittlung auf das, was für den angegebenen Zweck erforderlich ist.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Datensicherheit</h2>
            <p className="mb-3">Wir treffen angemessene technische und organisatorische Maßnahmen, um deine personenbezogenen Daten vor unbefugtem Zugriff, Verlust, Zerstörung oder Veränderung zu schützen, darunter:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>TLS-Verschlüsselung bei der Übertragung von Daten;</li>
              <li>Verschlüsselte Speicherung sensibler Daten;</li>
              <li>Einweg-Hashing von Passwörtern (Passwörter werden niemals in wiederherstellbarer Form gespeichert);</li>
              <li>Zugriffskontrollen, die den Zugriff unserer Mitarbeitenden auf personenbezogene Daten auf das beschränken, was sie für ihre Aufgaben tatsächlich benötigen;</li>
              <li>Regelmäßige Sicherheitsüberprüfungen unserer Systeme.</li>
            </ul>
            <p className="mt-3">Keine Methode der Datenübertragung im Internet ist vollkommen sicher. Kommt es zu einer Datenschutzverletzung, die voraussichtlich erheblichen Schaden für die betroffenen Personen verursacht, benachrichtigen wir die Personal Data Protection Commission (PDPC) und die betroffenen Nutzerinnen und Nutzer, wie es das Gesetz vorschreibt.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Speicherdauer</h2>
            <p className="mb-3">Wir speichern deine personenbezogenen Daten nur so lange, wie es für die Zwecke erforderlich ist, zu denen sie erhoben wurden, oder wie es geltendes Recht vorschreibt:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Daten aktiver Konten:</strong> Werden gespeichert, solange dein Konto besteht.</li>
              <li><strong>Verlauf deiner Gespräche und Deutungen:</strong> Wird ab dem Datum des jeweiligen Gesprächs 24 Monate lang gespeichert, damit unsere Plattform bei späteren Gesprächen auf frühere Inhalte zurückgreifen kann und Streitfälle geklärt werden können.</li>
              <li><strong>Transaktionsdaten:</strong> Werden ab dem Datum der Transaktion 7 Jahre lang für die Buchhaltung und zur Erfüllung steuerlicher Pflichten aufbewahrt.</li>
              <li><strong>Marketing-Einstellungen:</strong> Werden gespeichert, bis du dich abmeldest oder deine Einwilligung widerrufst.</li>
              <li><strong>Nachweise über deine Einwilligung in den Empfang von SMS:</strong> Werden gespeichert, solange du SMS abonniert hast, und noch 5 Jahre nach deiner Abmeldung, damit wir nachweisen können, wann und wie die Einwilligung erteilt wurde.</li>
              <li><strong>Geschlossene Konten:</strong> Kontodaten werden innerhalb von 90 Tagen nach Schließung des Kontos gelöscht oder anonymisiert; für Transaktionsdaten gelten weiterhin die oben genannten Aufbewahrungsfristen.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Deine Rechte nach dem PDPA</h2>
            <p className="mb-3">Nach dem Personal Data Protection Act 2012 (in der jeweils geltenden Fassung) hast du in Bezug auf deine personenbezogenen Daten folgende Rechte:</p>
            <div className="space-y-3">
              <div>
                <p className="font-semibold text-white">Auskunftsrecht</p>
                <p>Du kannst eine Kopie der personenbezogenen Daten verlangen, die wir über dich gespeichert haben, sowie Informationen darüber, wie sie in den vergangenen 12 Monaten verwendet oder offengelegt wurden.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Recht auf Berichtigung</p>
                <p>Du kannst verlangen, dass wir unrichtige oder unvollständige personenbezogene Daten über dich berichtigen.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Recht auf Widerruf der Einwilligung</p>
                <p>Du kannst deine Einwilligung in die Erhebung, Verwendung oder Offenlegung deiner personenbezogenen Daten jederzeit widerrufen. Ein Widerruf kann dazu führen, dass wir dir bestimmte Leistungen nicht mehr anbieten können.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Recht auf Datenübertragbarkeit</p>
                <p>Du kannst gemäß der Pflicht zur Datenübertragbarkeit nach dem PDPA verlangen, dass wir deine personenbezogenen Daten (in einem gängigen maschinenlesbaren Format) an eine andere Organisation übermitteln, soweit das technisch machbar ist.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Recht auf Löschung</p>
                <p>Du kannst die Löschung deiner personenbezogenen Daten verlangen, wenn wir keine berechtigte Grundlage mehr haben, sie zu speichern. Davon unberührt bleiben unsere gesetzlichen Pflichten (etwa die 7-jährige Aufbewahrung von Transaktionsdaten).</p>
              </div>
            </div>
            <p className="mt-4">Um eines dieser Rechte auszuüben, schreib uns bitte eine E-Mail an <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>. Wir beantworten überprüfbare Anfragen innerhalb von 30 Tagen. Gegebenenfalls müssen wir deine Identität überprüfen, bevor wir deine Anfrage bearbeiten.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">10. Datenschutz bei Kindern</h2>
            <p>Unsere Leistungen richten sich an Personen ab 18 Jahren. Wir erheben nicht wissentlich personenbezogene Daten von Personen unter 18 Jahren. Erfahren wir, dass wir ohne entsprechende Einwilligung personenbezogene Daten einer Person unter 18 Jahren erhoben haben, löschen wir sie umgehend. Wenn du glaubst, dass wir versehentlich Daten einer minderjährigen Person erhoben haben, melde dich bitte bei uns.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">11. Cookies und Tracking-Technologien</h2>
            <p className="mb-3">Wir verwenden auf unserer Website Cookies und ähnliche Technologien. Dazu gehören:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Notwendige Cookies:</strong> Sie sind für grundlegende Funktionen erforderlich, etwa um zu überprüfen, ob du angemeldet bist. Sie können nicht deaktiviert werden.</li>
              <li><strong>Analyse-Cookies:</strong> Sie helfen uns, anhand zusammengefasster Daten zu verstehen, wie Nutzerinnen und Nutzer unsere Plattform verwenden.</li>
              <li><strong>Marketing-Pixel:</strong> Wir verwenden das Facebook-Pixel und die Facebook Conversions API, um die Wirksamkeit unserer Werbung zu messen. Sie erfassen bestimmte Ereignisse (Seitenaufrufe, Käufe) und können gehashte E-Mail-Adressen zum Abgleich an Facebook übermitteln.</li>
            </ul>
            <p className="mt-3">Die meisten nicht notwendigen Cookies kannst du über die Einstellungen deines Browsers steuern. Bitte beachte, dass das Deaktivieren von Cookies die Funktionen unserer Plattform beeinträchtigen kann.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">12. Marketing-Mitteilungen</h2>
            <p>Wir senden dir Marketing-Mitteilungen nur, wenn du eingewilligt hast (zum Beispiel, indem du bei der Bestellung deine E-Mail-Adresse angibst oder dich für unseren E-Mail-Verteiler anmeldest). Du kannst dich jederzeit abmelden, indem du in einer unserer Marketing-E-Mails auf den Link „Abmelden“ klickst oder uns eine E-Mail an <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a> schreibst. Auch nach der Abmeldung erhältst du weiterhin transaktionsbezogene E-Mails (etwa Zahlungsbelege und Benachrichtigungen zu deinem Konto).</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">13. Textnachrichten (SMS)</h2>
            <p className="mb-3">Wenn du uns deine Handynummer gibst und dem Empfang von SMS zustimmst, sendet dir The Seer Within regelmäßig automatisierte Marketing-SMS, etwa Einladungen, deine Gespräche mit unseren Beraterinnen und Beratern fortzusetzen, und passende Angebote. Die Einwilligung in den Empfang von SMS ist keine Voraussetzung für einen Kauf. Bis zu 3 Nachrichten pro Woche. Es können Gebühren für Nachrichten und Datenverbindungen anfallen.</p>
            <p className="mb-3">Du kannst SMS jederzeit abbestellen, indem du auf eine beliebige Nachricht mit <strong>STOP</strong> antwortest. Du erhältst dann eine letzte Nachricht, die deine Abmeldung bestätigt. Antworte mit <strong>HELP</strong>, wenn du Hilfe brauchst, oder schreib uns eine E-Mail an <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.</p>
            <p><strong>Wir verkaufen, vermieten oder übermitteln weder deine Handynummer noch deine Einwilligung in den Empfang von SMS an Dritte oder verbundene Unternehmen zu deren Marketing- oder Werbezwecken.</strong> Daten zur SMS-Anmeldung und zur entsprechenden Einwilligung sind von allen anderen in dieser Datenschutzerklärung beschriebenen Arten der Weitergabe ausgenommen. Wir geben sie ausschließlich an Dienstleister (etwa Twilio) weiter, die die Nachrichten in unserem Auftrag versenden.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">14. Änderungen dieser Datenschutzerklärung</h2>
            <p>Wir können diese Datenschutzerklärung von Zeit zu Zeit aktualisieren, um Änderungen unserer Abläufe oder des geltenden Rechts zu berücksichtigen. Über wesentliche Änderungen informieren wir dich per E-Mail (wenn du ein Konto hast) oder durch einen gut sichtbaren Hinweis auf unserer Plattform. Die aktualisierte Fassung trägt ein neues Datum unter „Zuletzt aktualisiert“. Wir empfehlen dir, diese Datenschutzerklärung regelmäßig zu lesen.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">15. Beschwerden</h2>
            <p className="mb-3">Wenn du Bedenken hinsichtlich unseres Umgangs mit deinen personenbezogenen Daten hast und mit unserer Antwort nicht zufrieden bist, kannst du bei der Personal Data Protection Commission (PDPC) Beschwerde einlegen:</p>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Personal Data Protection Commission</p>
              <p>10 Pasir Panjang Road, #03-01 Mapletree Business City, Singapore 117438</p>
              <p className="mt-1">Website: <span className="text-purple-300">www.pdpc.gov.sg</span></p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">16. Kontakt</h2>
            <p className="mb-3">Wenn du Fragen zu dieser Datenschutzerklärung hast oder deine Datenschutzrechte ausüben möchtest, wende dich bitte an uns:</p>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapur 238102</p>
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
