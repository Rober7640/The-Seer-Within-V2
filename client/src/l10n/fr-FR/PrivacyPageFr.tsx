// French (France) Politique de confidentialité — WHOLE-PAGE replacement (RGPD), not a
// translation. Registered under "legal.privacy" in the fr-FR bundle; served to fr-FR
// visitors via localizedPage.
//
// ⚠️ DRAFT — before French go-live, Joel/Mike fill the [À FOURNIR] items (DPO/contact
// RGPD, any EU representative, exact cookie/pixel consent wording) and ideally get a
// French legal review. Adapted per localize/locales/fr-FR/legal.md: US text-message
// (SMS/TCPA) data section removed; RGPD rights + CNIL + consent for e-mail/pixel added.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function PrivacyPageFr() {
  useEffect(() => {
    document.title = 'Politique de confidentialité | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home">
            <ArrowLeft className="w-4 h-4" />
            Retour aux guides
          </button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-privacy">Politique de confidentialité</h1>
        <p className="text-purple-300 mb-8">Dernière mise à jour : octobre 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Responsable du traitement</h2>
            <p>
              Le responsable du traitement de vos données est Cosmo Numerology Pte Ltd, 10 Saint Thomas
              Walk, Singapour 238102, e-mail{' '}
              <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.
              {' '}La présente politique décrit le traitement de vos données conformément au Règlement général
              sur la protection des données (RGPD).
            </p>
            <p className="mt-3 text-purple-200 text-sm">
              [À FOURNIR — contact du délégué à la protection des données (DPO) ou point de contact RGPD, et
              le cas échéant, représentant dans l'Union européenne.]
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Données que nous collectons</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Identité et contact : prénom, adresse e-mail ;</li>
              <li>Données de commande et de paiement (le paiement est traité par notre prestataire ; nous
                  ne stockons pas le numéro complet de carte) ;</li>
              <li>Adresse de livraison, pour les produits physiques ;</li>
              <li>Contenu que vous nous communiquez dans le chat (votre question, les éléments que vous
                  choisissez de partager) ;</li>
              <li>Données techniques et d'usage (appareil, pages vues, identifiants de mesure d'audience et
                  publicitaires), collectées via des cookies et traceurs soumis à votre consentement.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Finalités et bases légales</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Fournir l'étude et gérer votre commande — exécution du contrat ;</li>
              <li>Assistance et service client — exécution du contrat / intérêt légitime ;</li>
              <li>E-mails marketing — votre consentement, retirable à tout moment ;</li>
              <li>Cookies et pixel publicitaire (ex. Facebook) — votre consentement ;</li>
              <li>Respect de nos obligations légales et prévention de la fraude — obligation légale /
                  intérêt légitime.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Partage des données</h2>
            <p>
              Nous partageons vos données uniquement avec les prestataires qui nous permettent de fournir le
              service (paiement, e-mail, hébergement, livraison, mesure d'audience et publicité), tenus à la
              confidentialité, et lorsque la loi l'exige. Nous ne vendons pas vos données.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Transferts hors Union européenne</h2>
            <p>
              Certains prestataires peuvent traiter des données hors de l'Union européenne. Dans ce cas, ces
              transferts sont encadrés par des garanties appropriées (clauses contractuelles types ou
              mécanisme équivalent). [À CONFIRMER — liste des prestataires et garanties applicables.]
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Durée de conservation</h2>
            <p>
              Nous conservons vos données le temps nécessaire aux finalités ci-dessus et au respect de nos
              obligations légales (notamment comptables), puis les supprimons ou les anonymisons.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Vos droits</h2>
            <p className="mb-3">Conformément au RGPD, vous disposez des droits suivants :</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>accès, rectification et effacement de vos données ;</li>
              <li>limitation et opposition au traitement ;</li>
              <li>portabilité de vos données ;</li>
              <li>retrait de votre consentement à tout moment (sans effet rétroactif) ;</li>
              <li>réclamation auprès de la CNIL (<span className="text-purple-300">www.cnil.fr</span>).</li>
            </ul>
            <p className="mt-3">
              Pour exercer ces droits, écrivez-nous à{' '}
              <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Cookies et traceurs</h2>
            <p>
              Nous utilisons des cookies et traceurs de mesure d'audience et de publicité (dont le pixel
              Facebook) uniquement avec votre consentement, recueilli via notre bandeau. Refuser est aussi
              simple qu'accepter, et vous pouvez modifier votre choix à tout moment. [À FOURNIR — lien ou
              mécanisme de gestion des préférences cookies.]
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Nous contacter</h2>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapour 238102</p>
              <p className="mt-2">
                E-mail :{' '}
                <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>
              </p>
            </div>
          </section>

        </div>

        <div className="mt-12 pt-8 border-t border-purple-700 text-center text-purple-400 text-sm">
          <p>&copy; {new Date().getFullYear()} Cosmo Numerology Pte Ltd. Tous droits réservés.</p>
        </div>
      </div>
    </div>
  );
}
