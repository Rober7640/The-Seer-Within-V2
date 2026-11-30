// French (France) Politique de remboursement — a WHOLE-PAGE replacement (not a
// translation) because French law changes what it must say. Registered under
// "legal.refund" in the fr-FR bundle; served to fr-FR visitors via localizedPage.
//
// ⚠️ DRAFT — before French go-live, Joel/Mike must fill the [À FOURNIR] / [À CONFIRMER]
// items (consumer mediator, withdrawal-right classification) and ideally get a French
// legal review. Adapted from the English page per localize/locales/fr-FR/legal.md:
// Singapore law → Code de la consommation; US SMS/TCPA removed; 14-day withdrawal added.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function RefundPageFr() {
  useEffect(() => {
    document.title = 'Politique de remboursement | The Seer Within';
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

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-refund">Politique de remboursement</h1>
        <p className="text-purple-300 mb-8">Dernière mise à jour : février 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Notre engagement</h2>
            <p>
              The Seer Within, exploité par Cosmo Numerology Pte Ltd, souhaite que vous achetiez en
              toute confiance. La présente politique décrit vos droits légaux en France (droit de
              rétractation, garanties) ainsi que notre garantie commerciale de satisfaction, qui
              s'ajoute à vos droits et ne les remplace pas.
            </p>
            <p className="mt-3">
              Cette politique fait partie de nos{' '}
              <Link href="/terms">
                <span className="text-purple-300 hover:text-white underline cursor-pointer">Conditions générales de vente</span>
              </Link>
              . Les termes définis y ont le même sens.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Droit de rétractation (14 jours)</h2>
            <p className="mb-3">
              Pour un achat à distance, vous disposez en principe d'un délai de <strong>14 jours</strong>{' '}
              pour vous rétracter, sans avoir à motiver votre décision.
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
              <li>
                <strong>Produits physiques</strong> (pierre, bracelet) : le délai court à compter de la
                réception. Renvoyez l'article dans son état d'origine pour un remboursement.
              </li>
              <li>
                <strong>Étude / prestation numérique</strong> : {'['}À CONFIRMER — classification service
                ou contenu numérique, et renonciation au droit de rétractation après exécution immédiate
                avec votre consentement exprès au moment du paiement (art. L221-25 / L221-28 du Code de la
                consommation){']'}. Vous êtes informée au moment de l'achat de la nature du produit et, le
                cas échéant, de la perte de ce droit une fois l'étude commencée à votre demande.
              </li>
            </ul>
            <p className="text-purple-200 text-sm">
              {'['}À FOURNIR — formulaire type de rétractation à insérer ici, conformément au Code de la
              consommation.{']'}
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Garantie « satisfaite ou remboursée » (30 jours)</h2>
            <div className="bg-purple-900/60 border border-purple-500 rounded-lg p-4 mb-4">
              <p className="font-semibold text-white mb-1">En résumé : garantie commerciale de remboursement de 30 jours, distincte de vos droits légaux.</p>
            </div>
            <p className="mb-3">
              En plus de vos droits légaux ci-dessus, nous offrons une garantie commerciale : si l'étude
              ne résonne pas en vous, écrivez-nous dans les <strong>30 jours calendaires</strong> suivant
              votre achat et nous vous rembourserons. Cette garantie est accordée à notre discrétion et
              s'ajoute, sans les restreindre, à vos droits légaux de consommatrice.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Produits physiques (pierres et objets de rituel)</h2>
            <p className="mb-3">Pour les produits physiques commandés sur notre plateforme :</p>
            <ul className="list-disc list-inside space-y-3 ml-4">
              <li>
                <strong>Article endommagé ou défectueux :</strong> s'il arrive endommagé ou défectueux,
                contactez-nous dans les 7 jours suivant la livraison, avec des photos nettes. Nous le
                remplaçons sans frais ou, à notre discrétion, vous remboursons intégralement. Vos garanties
                légales de conformité et contre les vices cachés s'appliquent par ailleurs.
              </li>
              <li>
                <strong>Non-livraison :</strong> si votre commande n'arrive pas dans les 30 jours suivant la
                date de livraison estimée, contactez-nous. Nous enquêtons auprès du transporteur et vous
                réexpédions la commande ou vous remboursons intégralement.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Comment demander un remboursement</h2>
            <p className="mb-3">Pour demander un remboursement, suivez ces étapes :</p>
            <ol className="list-decimal list-inside space-y-2 ml-4">
              <li>
                Écrivez-nous à{' '}
                <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">
                  hi@theseerwithin.com
                </a>{' '}
                avec pour objet « Demande de remboursement »
              </li>
              <li>Indiquez l'adresse e-mail associée à votre compte</li>
              <li>Indiquez la date d'achat et le montant payé</li>
              <li>Décrivez brièvement le motif de votre demande</li>
              <li>Pour un article physique endommagé, joignez des photos nettes</li>
            </ol>
            <p className="mt-3">
              Nous accusons réception de toute demande sous 2 jours ouvrés et finalisons notre examen sous
              5 jours ouvrés après réception de votre demande.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Traitement du remboursement</h2>
            <p>
              Les remboursements approuvés sont crédités sur votre moyen de paiement d'origine, en euros.
              Les délais varient selon le prestataire :
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
              <li><strong>Carte bancaire :</strong> en général 5 à 10 jours ouvrés après l'approbation, selon votre banque.</li>
              <li><strong>Autres moyens de paiement :</strong> le délai vous est communiqué lors de l'approbation.</li>
            </ul>
            <p className="mt-3">
              Nous n'avons aucune prise sur les délais de votre banque. Si le remboursement n'apparaît pas
              après 15 jours ouvrés, contactez votre banque avant de nous écrire.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Exceptions et refus de remboursement</h2>
            <p className="mb-3">Nous pouvons refuser une demande en cas de :</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Abus suspecté de notre politique (par exemple, des achats suivis de demandes de remboursement immédiates et répétées) ;</li>
              <li>Demande frauduleuse, trompeuse ou de mauvaise foi ;</li>
              <li>Demande formulée hors des délais applicables indiqués dans la présente politique.</li>
            </ul>
            <p className="mt-3">
              En cas de refus, nous vous en expliquons le motif. Vous pouvez nous contacter pour en discuter.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Vos droits légaux et médiation</h2>
            <p className="mb-3">
              La présente politique ne limite pas vos droits légaux de consommatrice au titre du Code de la
              consommation français (notamment le droit de rétractation, la garantie légale de conformité et
              la garantie contre les vices cachés).
            </p>
            <p>
              En cas de litige non résolu avec notre service client, vous pouvez recourir gratuitement à un
              médiateur de la consommation :{' '}
              <strong>[À FOURNIR — nom et coordonnées du médiateur de la consommation auprès duquel la
              société est enregistrée]</strong>. Vous pouvez également utiliser la plateforme européenne de
              règlement en ligne des litiges.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Nous contacter</h2>
            <p className="mb-3">Pour toute question sur cette politique de remboursement :</p>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapour 238102</p>
              <p className="mt-2">
                E-mail :{' '}
                <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">
                  hi@theseerwithin.com
                </a>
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
