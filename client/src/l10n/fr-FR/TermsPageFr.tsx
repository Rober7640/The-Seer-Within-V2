// French (France) Conditions générales de vente — WHOLE-PAGE replacement (not a
// translation). Registered under "legal.terms" in the fr-FR bundle; served to fr-FR
// visitors via localizedPage.
//
// ⚠️ DRAFT — before French go-live, Joel/Mike fill the [À FOURNIR]/[À CONFIRMER] items
// (mediator, withdrawal classification, any French legal representative) and ideally
// get a French legal review. Adapted per localize/locales/fr-FR/legal.md: Singapore
// law → Code de la consommation; the US Text-Message (TCPA) section is removed; the
// AI-persona disclosure and the obligation-to-pay button are called out.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function TermsPageFr() {
  useEffect(() => {
    document.title = 'Conditions générales de vente | The Seer Within';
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

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-terms">Conditions générales de vente</h1>
        <p className="text-purple-300 mb-8">Dernière mise à jour : octobre 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Identité du vendeur</h2>
            <p>
              Le site The Seer Within et ses services sont exploités par Cosmo Numerology Pte Ltd
              (« la Société », « nous »), 10 Saint Thomas Walk, Singapour 238102, e-mail{' '}
              <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.
              {' '}En accédant au site ou en l'utilisant, vous acceptez les présentes Conditions générales de
              vente et notre{' '}
              <Link href="/privacy"><span className="text-purple-300 hover:text-white underline cursor-pointer">Politique de confidentialité</span></Link>.
            </p>
            <p className="mt-3 text-purple-200 text-sm">
              [À FOURNIR — le cas échéant, représentant légal ou point de contact dans l'Union européenne.]
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Nature des services</h2>
            <p className="mb-3">
              The Seer Within propose des lectures spirituelles, des éclairages numérologiques et une
              guidance intuitive, à des fins de <strong>divertissement</strong>, de réflexion personnelle et
              d'inspiration. En utilisant nos services, vous reconnaissez que :
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
              <li>les lectures sont destinées au divertissement et à la réflexion personnelle ; elles ne
                  remplacent pas un avis médical, psychologique, juridique ou financier professionnel ;</li>
              <li>les lectures intuitives sont subjectives par nature ; aucune issue ni aucun événement
                  futur n'est garanti ;</li>
              <li>la manière dont vous interprétez ces éclairages et agissez relève de votre seule
                  décision, dont vous restez seule responsable ;</li>
              <li>nos services ne visent pas à diagnostiquer, traiter, guérir ni prévenir une quelconque
                  affection physique ou mentale.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Information sur l'intelligence artificielle</h2>
            <p>
              Dans la conversation, « Evelyn Cross » est un personnage animé par un système d'intelligence
              artificielle. Vous échangez avec une IA, et non avec une personne physique.
              {' '}[À CONFIRMER — emplacement exact de cette information dans le parcours, conformément à
              l'article 50 du règlement européen sur l'IA.]
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Produits, prix et commande</h2>
            <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
              <li>Les prix sont indiqués en euros, <strong>toutes taxes comprises (TTC)</strong>.</li>
              <li>Avant le paiement, le détail de la prestation, le prix total et les modalités de
                  livraison vous sont récapitulés.</li>
              <li>Toute option supplémentaire (ex. offre complémentaire en caisse) est présentée{' '}
                  <strong>non cochée par défaut</strong> ; vous l'ajoutez volontairement.</li>
              <li>Le bouton de paiement indique clairement l'obligation de payer (« commande avec
                  obligation de paiement » ou équivalent).</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Paiement</h2>
            <p>
              Les paiements sont traités de manière sécurisée par nos prestataires (Stripe, et le cas
              échéant Apple Pay, Google Pay, PayPal). Nous ne stockons pas les numéros complets de carte
              bancaire.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Livraison</h2>
            <p>
              Les études écrites et contenus numériques sont délivrés par voie électronique (e-mail ou
              compte). Les produits physiques (pierre, bracelet) sont expédiés à l'adresse indiquée ; les
              délais sont ceux communiqués lors de la commande. Nous ne sommes pas responsables des retards
              imputables au transporteur, aux douanes ou à des événements échappant à notre contrôle
              raisonnable.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Droit de rétractation, garanties et remboursement</h2>
            <p>
              Votre droit de rétractation (14 jours), les garanties légales et notre garantie commerciale
              de 30 jours sont décrits dans notre{' '}
              <Link href="/refund"><span className="text-purple-300 hover:text-white underline cursor-pointer">Politique de remboursement</span></Link>,
              qui fait partie des présentes conditions.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Limitation de responsabilité</h2>
            <p>
              Nos services étant fournis à des fins de divertissement et de réflexion personnelle, notre
              responsabilité ne saurait être engagée pour les décisions que vous prenez à la suite d'une
              lecture. La présente clause ne limite pas notre responsabilité dans les cas où la loi ne le
              permet pas.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Données personnelles</h2>
            <p>
              Le traitement de vos données est décrit dans notre{' '}
              <Link href="/privacy"><span className="text-purple-300 hover:text-white underline cursor-pointer">Politique de confidentialité</span></Link>{' '}
              (RGPD). Les e-mails marketing et les cookies/traceurs publicitaires ne sont utilisés qu'avec
              votre consentement.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">10. Droit applicable et médiation</h2>
            <p>
              En tant que consommatrice, vous bénéficiez des dispositions impératives du Code de la
              consommation français. En cas de litige non résolu avec notre service client, vous pouvez
              recourir gratuitement à un médiateur de la consommation :{' '}
              <strong>[À FOURNIR — nom et coordonnées du médiateur]</strong>, ou à la plateforme européenne
              de règlement en ligne des litiges.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">11. Nous contacter</h2>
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
