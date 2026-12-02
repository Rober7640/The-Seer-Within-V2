// Mexican Spanish (es-US) PrivacyPage — a WHOLE-PAGE twin, registered under "legal.privacy" in the
// es-US bundle and served to /fb?lang=es visitors via localizedPage (App.tsx).
// A FAITHFUL translation of client/src/pages/PrivacyPage.tsx: same US market, same law, same terms
// (localize/locales/es-US/legal.md: translate, never change the law). Built from the
// English page + funnel-localize run run3-legal; when the English page
// changes, re-run and rebuild. Not reviewed by a lawyer.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function PrivacyPageEs() {
  useEffect(() => {
    document.title = 'Política de privacidad | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home"><ArrowLeft className="w-4 h-4" />Volver a las guías</button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-privacy">Política de privacidad</h1>
        <p className="text-purple-300 mb-8">Última actualización: octubre de 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Introducción</h2>
            <p>Cosmo Numerology Pte Ltd ("nosotros", "nuestro", "nos") es el responsable del tratamiento de los datos personales que se recopilan a través de la plataforma The Seer Within. Nos comprometemos a proteger tus datos personales de acuerdo con la Ley de Protección de Datos Personales de 2012 de Singapur (Personal Data Protection Act 2012, PDPA), modificada por la Personal Data Protection (Amendment) Act 2020.</p>
            <p className="mt-3">Esta política de privacidad explica qué datos personales recopilamos, por qué los recopilamos, cómo los usamos y protegemos, y cuáles son tus derechos según las leyes de Singapur. Léela con atención antes de usar nuestros servicios.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Responsable del tratamiento de los datos</h2>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapur 238102</p>
              <p className="mt-2">Consultas sobre protección de datos: <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a></p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Datos personales que recopilamos</h2>
            <p className="mb-3">Recopilamos datos personales de las siguientes categorías:</p>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Datos de la cuenta</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Nombre y dirección de correo electrónico (los proporcionas al registrarte)</li>
              <li>Contraseña (guardada como hash criptográfico unidireccional — nunca guardamos tu contraseña tal como la escribes)</li>
              <li>Fecha de creación de la cuenta e información de tu último inicio de sesión</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Datos de las consultas y lecturas</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Mensajes que envías durante tus consultas con la guía de IA, incluida la información personal que decidas compartir</li>
              <li>Fecha y hora de las consultas, su duración y los minutos usados</li>
              <li>Resúmenes de memoria que genera nuestro sistema para personalizar tus próximas consultas (puedes pedir que se eliminen)</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Datos de transacciones</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Historial y montos de compra de minutos</li>
              <li>Estado del pago e identificadores de transacción de Stripe (no guardamos los números completos de tarjeta)</li>
              <li>Dirección de envío (solo para compras de productos físicos)</li>
              <li>Número de celular (se recopila al momento de pagar)</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Datos técnicos</h3>
            <ul className="list-disc list-inside space-y-1 ml-4 mb-4">
              <li>Dirección IP y ubicación geográfica aproximada</li>
              <li>Tipo de navegador, sistema operativo e identificadores del dispositivo</li>
              <li>Páginas visitadas, duración de la visita y fuente de referencia</li>
              <li>Cookies y tecnologías de seguimiento similares (consulta la sección 11)</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2">Datos de marketing (si diste tu consentimiento)</h3>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Preferencias de correos de marketing y estado de tu suscripción</li>
              <li>Datos de seguimiento de aperturas y clics en los correos electrónicos</li>
            </ul>

            <h3 className="text-base font-semibold text-purple-200 mb-2 mt-4">Datos de mensajes de texto (SMS) (si aceptaste recibirlos)</h3>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Tu número de celular y tu consentimiento para recibir mensajes de texto, incluidos la fecha y la hora en que lo diste, el texto de consentimiento que se te mostró y tu dirección IP</li>
              <li>Los mensajes de texto que te enviamos y las respuestas que nos mandes (como STOP o HELP)</li>
              <li>Estado de entrega y datos de clics en enlaces de los mensajes de texto que enviamos</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Cómo usamos tus datos personales</h2>
            <p className="mb-3">Recopilamos y usamos tus datos personales solo para los fines con los que se recopilaron (la Obligación de Limitación de Propósito del PDPA, o Purpose Limitation Obligation), entre ellos:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Prestar nuestros servicios</strong> — registrar tu cuenta, permitir las consultas con la guía de IA y procesar los pagos.</li>
              <li><strong>Personalizar tu experiencia</strong> — usar la memoria de tus consultas para darte lecturas acordes con tu situación en consultas futuras.</li>
              <li><strong>Procesar transacciones</strong> — administrar minutos, compras y reembolsos.</li>
              <li><strong>Comunicaciones</strong> — enviar correos sobre tus operaciones (recibos, avisos de vencimiento de minutos, avisos de la cuenta) y, si diste tu consentimiento, correos y mensajes de texto promocionales.</li>
              <li><strong>Seguridad</strong> — detectar y prevenir fraudes, abusos y accesos no autorizados a las cuentas.</li>
              <li><strong>Mejora del servicio</strong> — analizar patrones de uso agregados para mejorar nuestra plataforma.</li>
              <li><strong>Cumplimiento legal</strong> — cumplir con las leyes aplicables de Singapur y responder a las solicitudes legales de las autoridades.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Divulgación a terceros</h2>
            <p className="mb-3">No vendemos tus datos personales. Solo los compartimos con las siguientes categorías de proveedores de servicios, que los procesan estrictamente en nuestro nombre y para los fines que se describen en esta política:</p>
            <div className="space-y-3">
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Anthropic PBC (San Francisco, EE. UU.)</p>
                <p className="text-sm mt-1">Procesa los mensajes de la conversación para generar las respuestas de la guía de IA. Con este fin, el contenido de los mensajes se envía a la API de Anthropic. El uso que Anthropic hace de los datos se rige por su política de uso de la API.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Stripe, Inc. (EE. UU. / UE)</p>
                <p className="text-sm mt-1">Procesa los datos de la tarjeta de pago para las compras de minutos. No guardamos los datos completos de tu tarjeta — los maneja exclusivamente Stripe, de acuerdo con la norma PCI-DSS.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Supabase, Inc.</p>
                <p className="text-sm mt-1">Nos proporciona la base de datos PostgreSQL alojada. Los datos de tu cuenta, de tus consultas y de tus transacciones se guardan en la infraestructura administrada por Supabase.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">AWeber Communications (Chalfont, Pensilvania, EE. UU.)</p>
                <p className="text-sm mt-1">Administra nuestra lista de correo. Tu dirección de correo electrónico y, si lo diste al pagar, tu número de teléfono se comparten con AWeber para entregarte tu compra y, si aceptaste recibirlas, enviarte comunicaciones de marketing.</p>
              </div>
              <div className="bg-purple-900/40 rounded-lg p-3 border border-purple-800">
                <p className="font-semibold text-white">Twilio Inc. (San Francisco, EE. UU.)</p>
                <p className="text-sm mt-1">Envía nuestros mensajes de texto. Si aceptaste recibir mensajes de texto, Twilio procesa tu número de celular y el contenido de los mensajes que intercambiamos contigo solo con este fin.</p>
              </div>
            </div>
            <p className="mt-4">También podemos divulgar tus datos cuando así lo exija la ley, una orden judicial o una instrucción legítima de una autoridad competente de Singapur.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Transferencias internacionales de datos</h2>
            <p className="mb-3">Algunos de nuestros proveedores de servicios se encuentran fuera de Singapur (en particular, en los Estados Unidos). Conforme a la Sección 26 de la PDPA, tomamos medidas para asegurar que quienes reciban tus datos personales en el extranjero ofrezcan un nivel de protección al menos comparable al que establece la PDPA. Estas medidas incluyen:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Celebrar acuerdos de tratamiento de datos con los proveedores de servicios en el extranjero;</li>
              <li>Elegir proveedores que cuenten con certificaciones de seguridad reconocidas internacionalmente (como SOC 2 e ISO 27001);</li>
              <li>Limitar las transferencias de datos únicamente a lo necesario para el fin indicado.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Seguridad de los datos</h2>
            <p className="mb-3">Aplicamos medidas técnicas y organizativas adecuadas para proteger tus datos personales contra el acceso no autorizado, la pérdida, la destrucción o la alteración, entre ellas:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Cifrado TLS para los datos en tránsito;</li>
              <li>Almacenamiento cifrado para los datos sensibles en reposo;</li>
              <li>Cifrado unidireccional (hash) de contraseñas (las contraseñas nunca se guardan de forma recuperable);</li>
              <li>Controles de acceso que limitan el acceso del personal a los datos personales solo cuando necesita conocerlos;</li>
              <li>Revisiones periódicas de seguridad de nuestros sistemas.</li>
            </ul>
            <p className="mt-3">Ningún método de transmisión por internet es completamente seguro. Si ocurre una filtración de datos que probablemente cause un daño significativo a las personas afectadas, lo notificaremos a la Comisión de Protección de Datos Personales (PDPC) y a los usuarios afectados, según lo exija la ley.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Conservación de datos</h2>
            <p className="mb-3">Conservamos tus datos personales solo durante el tiempo necesario para cumplir los fines para los que se recopilaron o según lo exija la ley aplicable:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Datos de cuenta activa:</strong> Se conservan mientras tu cuenta siga vigente.</li>
              <li><strong>Historial de consultas y lecturas:</strong> Se conserva durante 24 meses a partir de la fecha de cada consulta, para las funciones de memoria de las consultas y la resolución de disputas.</li>
              <li><strong>Registros de transacciones:</strong> Se conservan durante 7 años a partir de la fecha de la transacción, para fines contables y de cumplimiento fiscal.</li>
              <li><strong>Preferencias de marketing:</strong> Se conservan hasta que canceles tu suscripción o retires tu consentimiento.</li>
              <li><strong>Registros de consentimiento para mensajes de texto:</strong> Se conservan mientras estés suscrita a los mensajes de texto y durante 5 años después de que te des de baja, para poder demostrar cuándo y cómo diste tu consentimiento.</li>
              <li><strong>Cuentas cerradas:</strong> Los datos de la cuenta se eliminan o se anonimizan en un plazo de 90 días a partir del cierre de la cuenta, sujeto a los plazos de conservación de los registros de transacciones indicados arriba.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Tus derechos conforme a la PDPA</h2>
            <p className="mb-3">Conforme a la Ley de Protección de Datos Personales de 2012 (Personal Data Protection Act 2012), con sus reformas, tienes los siguientes derechos sobre tus datos personales:</p>
            <div className="space-y-3">
              <div>
                <p className="font-semibold text-white">Derecho de acceso</p>
                <p>Puedes solicitar una copia de los datos personales que tenemos sobre ti e información sobre cómo se usaron o divulgaron en los últimos 12 meses.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Derecho de corrección</p>
                <p>Puedes solicitar que corrijamos cualquier dato personal inexacto o incompleto que tengamos sobre ti.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Derecho a retirar el consentimiento</p>
                <p>Puedes retirar en cualquier momento tu consentimiento para que recopilemos, usemos o divulguemos tus datos personales. Retirar el consentimiento puede significar que ya no podamos ofrecerte ciertos servicios.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Derecho a la portabilidad de los datos</p>
                <p>Puedes solicitar que transmitamos tus datos personales (en un formato de uso común y legible por máquina) a otra organización, cuando sea técnicamente posible, de acuerdo con la obligación de portabilidad de datos de la PDPA.</p>
              </div>
              <div>
                <p className="font-semibold text-white">Derecho de eliminación</p>
                <p>Puedes solicitar que eliminemos tus datos personales cuando ya no tengamos una base legítima para conservarlos, sujeto a nuestras obligaciones legales (como la conservación de los registros de transacciones durante 7 años).</p>
              </div>
            </div>
            <p className="mt-4">Para ejercer cualquiera de estos derechos, escríbenos por correo electrónico a <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>. Responderemos a las solicitudes verificables en un plazo de 30 días. Es posible que necesitemos verificar tu identidad antes de procesar tu solicitud.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">10. Privacidad de menores</h2>
            <p>Nuestros servicios están dirigidos a personas de 18 años o más. No recopilamos a sabiendas datos personales de menores de 18 años. Si nos enteramos de que recopilamos datos personales de una persona menor de 18 años sin el consentimiento adecuado, los eliminaremos sin demora. Si crees que pudimos haber recopilado sin querer datos de un menor, comunícate con nosotros.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">11. Cookies y tecnologías de seguimiento</h2>
            <p className="mb-3">Usamos cookies y tecnologías similares en nuestro sitio web. Entre ellas:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Cookies esenciales:</strong> Son necesarias para funciones básicas, como la autenticación de la sesión. No se pueden desactivar.</li>
              <li><strong>Cookies analíticas:</strong> Se usan para entender, de forma agregada, cómo interactúan los usuarios con nuestra plataforma.</li>
              <li><strong>Píxeles de marketing:</strong> Usamos el Píxel de Facebook y la API de Conversiones de Facebook para medir la eficacia de nuestra publicidad. Estas herramientas registran eventos específicos (visitas a páginas, compras) y pueden enviar a Facebook direcciones de correo electrónico en formato hash para fines de coincidencia.</li>
            </ul>
            <p className="mt-3">Puedes controlar la mayoría de las cookies no esenciales desde la configuración de tu navegador. Ten en cuenta que desactivar las cookies puede afectar el funcionamiento de nuestra plataforma.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">12. Comunicaciones de marketing</h2>
            <p>Solo te enviaremos comunicaciones de marketing si diste tu consentimiento (por ejemplo, al darnos tu correo electrónico durante el pago o al suscribirte a nuestra lista de correo). Puedes darte de baja en cualquier momento haciendo clic en el enlace "cancelar suscripción" de cualquier correo de marketing o escribiéndonos a <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>. Los correos transaccionales (como recibos y avisos de la cuenta) no se ven afectados por la baja de marketing.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">13. Mensajes de texto (SMS)</h2>
            <p className="mb-3">Si nos das tu número de celular y aceptas recibir mensajes de texto, The Seer Within te enviará mensajes de texto de marketing automatizados y recurrentes, como invitaciones para continuar tus consultas con nuestros guías y ofertas relacionadas. Dar tu consentimiento para recibir mensajes de texto no es condición para ninguna compra. La frecuencia de los mensajes varía. Pueden aplicarse tarifas por mensajes y datos.</p>
            <p className="mb-3">Puedes dejar de recibir mensajes de texto en cualquier momento respondiendo <strong>STOP</strong> a cualquier mensaje. Recibirás un último mensaje que confirma que cancelaste tu suscripción. Responde <strong>HELP</strong> para obtener ayuda, o escríbenos a <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a>.</p>
            <p><strong>No vendemos, rentamos ni compartimos tu número de celular ni tu consentimiento para mensajes de texto con terceros ni afiliados para sus fines de marketing o promoción.</strong> Los datos de suscripción y el consentimiento para mensajes de texto quedan excluidos de todas las demás categorías de intercambio de datos descritas en esta Política de Privacidad y no se compartirán con ningún tercero, excepto con los proveedores de servicios (como Twilio) que envían los mensajes en nuestro nombre.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">14. Cambios a esta política</h2>
            <p>Podemos actualizar esta Política de Privacidad de vez en cuando para reflejar cambios en nuestras prácticas o en la ley aplicable. Te avisaremos de los cambios importantes por correo electrónico (si tienes una cuenta) o mediante un aviso visible en nuestra plataforma. La Política actualizada mostrará una nueva fecha de "Última actualización". Te recomendamos revisar esta Política periódicamente.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">15. Quejas</h2>
            <p className="mb-3">Si te preocupa la forma en que manejamos tus datos personales y no quedas satisfecha con nuestra respuesta, puedes presentar una queja ante la Comisión de Protección de Datos Personales (PDPC):</p>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Personal Data Protection Commission</p>
              <p>10 Pasir Panjang Road, #03-01 Mapletree Business City, Singapore 117438</p>
              <p className="mt-1">Sitio web: <span className="text-purple-300">www.pdpc.gov.sg</span></p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">16. Contáctanos</h2>
            <p className="mb-3">Si tienes preguntas sobre esta Política de Privacidad o quieres ejercer tus derechos sobre tus datos, comunícate con nosotros:</p>
            <div className="bg-purple-900/50 rounded-lg p-4 border border-purple-700">
              <p className="font-semibold text-white">Cosmo Numerology Pte Ltd</p>
              <p>10 Saint Thomas Walk</p>
              <p>Singapur 238102</p>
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
