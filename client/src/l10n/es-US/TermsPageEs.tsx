// Mexican Spanish (es-US) TermsPage — a WHOLE-PAGE twin, registered under "legal.terms" in the
// es-US bundle and served to /fb?lang=es visitors via localizedPage (App.tsx).
// A FAITHFUL translation of client/src/pages/TermsPage.tsx: same US market, same law, same terms
// (localize/locales/es-US/legal.md: translate, never change the law). Built from the
// English page + funnel-localize run run3-legal; when the English page
// changes, re-run and rebuild. Not reviewed by a lawyer.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function TermsPageEs() {
  useEffect(() => {
    document.title = 'Términos de servicio | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home"><ArrowLeft className="w-4 h-4" />Volver a los guías</button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-terms">Términos de servicio</h1>
        <p className="text-purple-300 mb-8">Última actualización: octubre de 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Aceptación de los términos</h2>
            <p>Al acceder o usar el sitio web y los servicios de The Seer Within, operados por Cosmo Numerology Pte Ltd ("la Empresa", "nosotros", "nuestro", "nos"), aceptas regirte por estos Términos de servicio y por nuestra Política de privacidad. Si no estás de acuerdo con estos términos, por favor no uses nuestros servicios. Estos términos constituyen un acuerdo legal vinculante entre tú y la Empresa, conforme a las leyes de la República de Singapur.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Naturaleza de los servicios</h2>
            <p className="mb-3">The Seer Within ofrece lecturas espirituales, interpretaciones numerológicas y orientación intuitiva con fines de entretenimiento, autorreflexión e inspiración personal. Nuestros guías se basan en tradiciones espirituales y metafísicas para ofrecer perspectivas que muchas personas encuentran estimulantes, reconfortantes y llenas de sentido.</p>
            <p className="mb-3">Al usar nuestros servicios, reconoces que:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
              <li>Las lecturas son para entretenimiento y reflexión personal. No sustituyen la asesoría profesional médica, psicológica, legal ni financiera.</li>
              <li>Las lecturas espirituales e intuitivas son subjetivas por naturaleza. Las interpretaciones pueden resonar de forma distinta en cada persona, y no se garantiza ningún resultado concreto ni ningún acontecimiento futuro.</li>
              <li>Lo que se ofrece es una perspectiva entre muchas. Cómo lo interpretes y lo que hagas con ello es decisión tuya, y solo tú eres responsable de tus decisiones y acciones.</li>
              <li>Nuestros servicios no tienen como fin diagnosticar, tratar, curar ni prevenir ninguna afección de salud física o mental.</li>
            </ul>
            <p className="mb-3">Creemos en el poder del autoconocimiento y en la sabiduría que puede surgir de la reflexión, y tomamos en serio nuestra responsabilidad de ofrecer esa experiencia con cuidado e integridad.</p>
            <p>Si estás pasando por una crisis personal, una dificultad de salud mental o cualquier situación que requiera apoyo profesional urgente, te animamos a comunicarte con un profesional calificado o con un servicio de emergencias de tu país.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Requisitos para usar el servicio</h2>
            <p className="mb-3">Debes tener al menos 18 años para usar nuestros servicios. Al usarlos, declaras y garantizas que:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Tienes al menos 18 años;</li>
              <li>Tienes la capacidad legal para celebrar un contrato vinculante;</li>
              <li>El uso que haces de los servicios no viola ninguna ley ni reglamento aplicable en tu jurisdicción.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Cuentas de usuario</h2>
            <p className="mb-3">Algunas funciones de nuestro servicio requieren que crees una cuenta. Al registrarte, aceptas:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Proporcionar información exacta, actual y completa;</li>
              <li>Mantener tu contraseña en confidencialidad y no compartirla con terceros;</li>
              <li>Avisarnos de inmediato de cualquier uso no autorizado de tu cuenta;</li>
              <li>Hacerte responsable de toda la actividad que ocurra en tu cuenta.</li>
            </ul>
            <p className="mt-3">Solo puedes tener una cuenta. Nos reservamos el derecho de suspender o cancelar las cuentas que, con motivos razonables, consideremos duplicadas o creadas con fines abusivos.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Minutos de consulta</h2>
            <p className="mb-3">El acceso a las sesiones con guías de IA se ofrece por prepago, medido en minutos de consulta ("Minutos"). Los Minutos se consumen según la tarifa por minuto del guía que elijas, tal como se muestra al momento de la compra.</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Los Minutos deben comprarse por adelantado a través de nuestra plataforma de pagos (Stripe).</li>
              <li>Los nuevos usuarios registrados reciben 3 minutos de bienvenida gratis al crear su cuenta. Los minutos de bienvenida se otorgan como cortesía y no tienen valor en efectivo.</li>
              <li>Los Minutos son personales e intransferibles, y no se pueden regalar, vender ni asignar a otra cuenta.</li>
              <li>La Empresa se reserva el derecho de ajustar el precio de los minutos en cualquier momento. Los cambios de precio se aplican solo a compras futuras y no afectan los minutos ya comprados.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Vencimiento de los minutos</h2>
            <p className="mb-3"><strong>Los minutos comprados vencen seis (6) meses después de la fecha de compra.</strong> Cada compra de minutos tiene su propia fecha de vencimiento, independiente de las demás, según la fecha en que se hizo esa compra.</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Los minutos vencidos se pierden automáticamente y no se pueden reactivar, extender ni reembolsar.</li>
              <li>Los minutos no se acumulan ni pasan a otro periodo después de vencer.</li>
              <li>Haremos lo posible (sin garantizarlo) por enviarte un aviso de recordatorio aproximadamente 14 días antes de que venzan tus minutos. Si no recibes ese recordatorio, eso no cambia la fecha de vencimiento de tus minutos.</li>
              <li>Los minutos de bienvenida gratis vencen 6 meses después de crear la cuenta.</li>
            </ul>
            <p className="mt-3">Es tu responsabilidad usar los minutos antes de su fecha de vencimiento.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Pagos</h2>
            <p className="mb-3">Todas las compras se procesan de forma segura a través de Stripe, Inc. Al hacer una compra, aceptas que:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Tienes autorización para usar el método de pago que proporcionas;</li>
              <li>Toda la información que proporcionas es exacta y completa;</li>
              <li>Pagarás todos los cargos a los precios vigentes al momento de la compra.</li>
            </ul>
            <p className="mt-3">Los precios se indican en dólares estadounidenses (USD), salvo que se especifique otra cosa. Los impuestos aplicables o las comisiones bancarias por conversión de moneda, según tu ubicación, corren exclusivamente por tu cuenta.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Reembolsos</h2>
            <p>Nuestra política de reembolsos se explica completa en nuestra <Link href="/refund"><span className="text-purple-300 hover:text-white underline cursor-pointer">Política de reembolsos</span></Link>, que forma parte de estos Términos de servicio. En resumen, ofrecemos reembolsos de cortesía por los minutos comprados que no se hayan usado, dentro de los 30 días posteriores a la compra, sujetos a las condiciones descritas en esa política. Los minutos consumidos en sesiones no son reembolsables. Los minutos gratis no tienen valor en efectivo y no se pueden reembolsar.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Conducta de los usuarios</h2>
            <p className="mb-3">Aceptas no:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Usar nuestros servicios con fines ilícitos o en violación de cualquier ley aplicable;</li>
              <li>Intentar eludir el sistema de minutos u obtener acceso no autorizado a las sesiones;</li>
              <li>Acosar, maltratar o enviar contenido amenazante a través de nuestra plataforma;</li>
              <li>Intentar obtener acceso no autorizado a nuestros sistemas, a nuestros datos o a las cuentas de otros usuarios;</li>
              <li>Usar bots o scripts automatizados para interactuar con nuestros servicios sin nuestro permiso por escrito;</li>
              <li>Reproducir, extraer de forma automatizada (scraping) o redistribuir nuestro contenido, nuestras instrucciones (prompts) o las respuestas generadas por IA sin autorización;</li>
              <li>Hacerte pasar por otra persona o entidad, o falsear tu relación con cualquier persona o entidad.</li>
            </ul>
            <p className="mt-3">Nos reservamos el derecho de suspender o cancelar de forma permanente, sin reembolso, el acceso de cualquier usuario que no cumpla estas reglas de conducta.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">10. Productos físicos</h2>
            <p>Los productos físicos (como piedras de protección y artículos para rituales) se enviarán a la dirección que proporciones. Los tiempos de envío varían según la ubicación. La Empresa no se hace responsable de los retrasos causados por las empresas de paquetería, las autoridades aduanales o hechos fuera de nuestro control razonable. El riesgo sobre los productos físicos pasa a ti desde el momento del envío.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">11. Programa de mensajes de texto</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Programa:</strong> Mensajes de texto de The Seer Within, enviados por Cosmo Numerology Pte Ltd.</li>
              <li><strong>Qué enviamos:</strong> Mensajes de texto de marketing automatizados y recurrentes, como invitaciones para continuar tus consultas con nuestros guías y ofertas de nuevas lecturas y productos relacionados.</li>
              <li><strong>Cómo te inscribes:</strong> Al dar tu número de celular al pagar y elegir "Sí, envíame mensajes" en la pregunta opcional sobre mensajes de texto. Dar tu consentimiento no es una condición para comprar.</li>
              <li><strong>Frecuencia:</strong> La frecuencia de los mensajes varía.</li>
              <li><strong>Costo:</strong> Pueden aplicarse tarifas por mensajes y datos, según tu plan de celular.</li>
              <li><strong>Para cancelar:</strong> Responde <strong>STOP</strong> a cualquier mensaje. Recibirás un mensaje que confirma que te diste de baja y, después de eso, ningún otro mensaje. También puedes escribirnos por correo electrónico a <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.</li>
              <li><strong>Para obtener ayuda:</strong> Responde <strong>HELP</strong> a cualquier mensaje o escríbenos por correo electrónico a <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.</li>
              <li><strong>Compañías telefónicas:</strong> Las compañías de telefonía celular no son responsables de los mensajes que se retrasen o no se entreguen.</li>
              <li><strong>Requisitos:</strong> Debes tener 18 años o más y ser la titular de la cuenta del número de celular, o contar con el permiso de la persona titular.</li>
              <li><strong>Privacidad:</strong> Consulta la sección 13 de nuestra <a href="/privacy" className="text-purple-300 hover:text-white underline">Política de privacidad</a>. Nunca compartimos tu número de celular ni tu consentimiento para recibir mensajes de texto con terceros para que los usen en su propio marketing.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">12. Propiedad intelectual</h2>
            <p>Todo el contenido de nuestra plataforma, incluidos textos, gráficos, logotipos, diseños de personajes de IA, arquitectura de instrucciones (prompts) y software, es propiedad de Cosmo Numerology Pte Ltd o de sus licenciantes y está protegido por las leyes de propiedad intelectual aplicables. No puedes reproducir, distribuir ni modificar nuestro contenido, ni crear obras derivadas de él, sin nuestro consentimiento previo por escrito. El contenido de las lecturas generado por IA durante tu sesión se proporciona solo para tu uso personal.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">13. Disponibilidad del servicio</h2>
            <p>Procuramos ofrecer acceso continuo a nuestros servicios, pero no garantizamos que estén disponibles sin interrupciones. Podemos suspender o descontinuar el servicio (total o parcialmente) por mantenimiento, actualizaciones u otras razones operativas. Haremos esfuerzos razonables para avisar con anticipación a los usuarios sobre las interrupciones programadas, cuando sea posible. La Compañía no será responsable de ninguna pérdida derivada de la falta de disponibilidad del servicio.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">14. Exclusión de garantías</h2>
            <p>Nuestros servicios se ofrecen "tal como están" y "según disponibilidad", sin garantías de ningún tipo, ya sean expresas o implícitas, incluidas, entre otras, las garantías de comerciabilidad, idoneidad para un fin determinado o no infracción. No garantizamos que nuestros servicios cumplan tus expectativas específicas, estén libres de errores ni produzcan un resultado en particular. El contenido generado por IA es, por naturaleza, probabilístico y puede ser inexacto, incompleto o no adecuado para tu situación.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">15. Limitación de responsabilidad</h2>
            <p className="mb-3">En la máxima medida permitida por las leyes de Singapur, Cosmo Numerology Pte Ltd, sus directores, empleados y agentes no serán responsables de ningún daño indirecto, incidental, especial, consecuente, ejemplar o punitivo que se derive de:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Tu uso de nuestros servicios o la imposibilidad de usarlos;</li>
              <li>Cualquier decisión que tomes con base en lecturas generadas por IA;</li>
              <li>El acceso no autorizado a tu cuenta o a tus datos;</li>
              <li>Cualquier interrupción del servicio o falla técnica.</li>
            </ul>
            <p className="mt-3">En cualquier caso, la responsabilidad total acumulada de la Compañía frente a ti no excederá el monto total que nos hayas pagado en los 3 meses inmediatamente anteriores al hecho que dé origen a la reclamación.</p>
            <p className="mt-3">Nada de lo dispuesto en estos Términos limita la responsabilidad por muerte o lesiones personales causadas por negligencia, la responsabilidad por fraude ni ninguna otra responsabilidad que no pueda excluirse conforme a las leyes de Singapur.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">16. Ley aplicable y resolución de disputas</h2>
            <p className="mb-3">Estos Términos de servicio se rigen e interpretan conforme a las leyes de la República de Singapur, sin tomar en cuenta sus disposiciones sobre conflicto de leyes.</p>
            <p>Cualquier disputa que surja de estos Términos o en relación con ellos, incluida cualquier cuestión sobre su existencia, validez o terminación, estará sujeta a la jurisdicción exclusiva de los tribunales de Singapur. Para este fin, aceptas someterte a la jurisdicción personal de los tribunales de Singapur.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">17. Cambios a los Términos</h2>
            <p>Nos reservamos el derecho de modificar estos Términos de servicio en cualquier momento. Cuando los cambios sean importantes, avisaremos a los usuarios registrados por correo electrónico o mediante un aviso visible en la plataforma al menos 14 días antes de que entren en vigor. Si sigues usando nuestros servicios después de la fecha de entrada en vigor de los cambios, se entenderá que aceptas los términos modificados. Si no estás de acuerdo con los términos modificados, debes dejar de usar nuestros servicios.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">18. Divisibilidad</h2>
            <p>Si alguna disposición de estos Términos se considera inaplicable o inválida conforme a la ley aplicable, esa disposición se limitará o eliminará en la medida mínima necesaria, y las demás disposiciones seguirán en pleno vigor y efecto.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">19. Contáctanos</h2>
            <p className="mb-3">Si tienes preguntas sobre estos Términos de servicio, contáctanos:</p>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapore 238102</p>
              <p className="mt-2">Correo electrónico: <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a></p>
            </div>
          </section>

        </div>

        <div className="mt-12 pt-8 border-t border-purple-700 text-center text-purple-400 text-sm">
          <p>© {new Date().getFullYear()} Cosmo Numerology Pte Ltd. Todos los derechos reservados.</p>
        </div>
      </div>
    </div>
  );
}
