// Mexican Spanish (es-US) RefundPage — a WHOLE-PAGE twin, registered under "legal.refund" in the
// es-US bundle and served to /fb?lang=es visitors via localizedPage (App.tsx).
// A FAITHFUL translation of client/src/pages/RefundPage.tsx: same US market, same law, same terms
// (localize/locales/es-US/legal.md: translate, never change the law). Built from the
// English page + funnel-localize run run3-legal; when the English page
// changes, re-run and rebuild. Not reviewed by a lawyer.
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

export default function RefundPageEs() {
  useEffect(() => {
    document.title = 'Política de reembolso | The Seer Within';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-950 via-purple-900 to-indigo-950 text-white">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/personas">
          <button className="flex items-center gap-2 text-purple-300 hover:text-white mb-8 transition-colors" data-testid="button-back-home"><ArrowLeft className="w-4 h-4" />Volver a las guías</button>
        </Link>

        <h1 className="font-serif text-3xl font-bold mb-2" data-testid="heading-refund">Política de reembolso</h1>
        <p className="text-purple-300 mb-8">Última actualización: febrero de 2026</p>

        <div className="space-y-6 text-purple-100 leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">1. Nuestro compromiso</h2>
            <p>En The Seer Within, operado por Cosmo Numerology Pte Ltd, queremos que te sientas segura en cada compra. Aunque los minutos de consulta digital se consumen en el momento en que los usas, sabemos que las circunstancias cambian, y por eso ofrecemos un reembolso de cortesía por los minutos no usados, en las condiciones que establece esta Política.</p>
            <p className="mt-3">Esta Política forma parte de nuestros <Link href="/terms"><span className="text-purple-300 hover:text-white underline cursor-pointer">Términos del Servicio</span></Link>. Los términos definidos que se usan aquí tienen el mismo significado que en esos Términos.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2. Minutos de consulta: reembolso de cortesía</h2>
            <div className="bg-purple-900/60 border border-purple-500 rounded-lg p-4 mb-4">
              <p className="font-semibold text-white mb-1">Resumen: reembolso de cortesía de 30 días por los minutos comprados que no hayas usado.</p>
            </div>
            <p className="mb-3">Consideraremos una solicitud de reembolso de minutos de consulta comprados cuando:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 mb-4">
              <li>La solicitud se haga dentro de los <strong>30 días naturales</strong> siguientes a la fecha de la compra original; y</li>
              <li>Los minutos de esa compra <strong>no se hayan usado</strong> en ninguna sesión con una guía.</li>
            </ul>
            <p className="mb-3">Si una compra se usó en parte (es decir, algunos minutos de esa compra se consumieron en sesiones), solo la parte no usada puede recibir un reembolso de cortesía. El monto del reembolso se calculará de forma proporcional sobre el precio de la compra original.</p>
            <p className="mb-3">Los siguientes minutos <strong>no</strong> son reembolsables:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Los minutos consumidos (usados) en cualquier sesión con una guía, aunque sea en parte;</li>
              <li>Los minutos de bienvenida de cortesía (los minutos gratis que se otorgan al registrarte no tienen valor en efectivo);</li>
              <li>Los minutos comprados más de 30 días antes de la solicitud de reembolso;</li>
              <li>Los minutos que ya vencieron.</li>
            </ul>
            <p className="mt-4 text-purple-200 text-sm">Este reembolso de cortesía se ofrece a nuestra entera discreción. No afecta los derechos legales que puedas tener conforme a la legislación de Singapur y es adicional a ellos.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">2A. Lectura de las iniciales de tu alma gemela: garantía de reembolso de 60 días</h2>
            <div className="bg-purple-900/60 border border-purple-500 rounded-lg p-4 mb-4">
              <p className="font-semibold text-white mb-1">Resumen: garantía de reembolso de 60 días en la Lectura de las iniciales de tu alma gemela.</p>
            </div>
            <p className="mb-3">La Lectura de las iniciales de tu alma gemela es una lectura digital de pago único (no son minutos de consulta) y tiene su propia garantía, independiente: si no resuena contigo, escríbenos por correo electrónico dentro de los <strong>60 días naturales</strong> siguientes a la fecha de tu compra para recibir un reembolso completo.</p>
            <p className="mb-3">Esta garantía de 60 días aplica solo a la Lectura de las iniciales de tu alma gemela. No se extiende a:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Ningún complemento comprado junto con ella (por ejemplo, el complemento para cargar de energía la piedra), que se rige por sus propios términos, informados al momento de pagar;</li>
              <li>Ninguna compra adicional posterior (por ejemplo, el ritual de protección o la pulsera de manifestación), que se rige por la Sección 4 (Productos físicos) más abajo;</li>
              <li>Los minutos de consulta comprados en otra parte de la plataforma, que siguen cubiertos por el reembolso de cortesía de 30 días de la Sección 2.</li>
            </ul>
            <p className="mt-4 text-purple-200 text-sm">Esta garantía se ofrece a nuestra discreción. No afecta los derechos legales que puedas tener conforme a la legislación de Singapur y es adicional a ellos.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">3. Vencimiento de los minutos: sin reembolso después del vencimiento</h2>
            <p className="mb-3">Como se establece en nuestros Términos del Servicio, los minutos comprados vencen <strong>a los 6 meses de la fecha de compra</strong>. Los minutos vencidos se pierden y no tienen derecho a reembolso, extensión ni reactivación.</p>
            <p>Haremos todo lo posible por enviarte un correo electrónico de recordatorio aproximadamente 14 días antes de que venzan tus minutos. Sin embargo, sigue siendo tu responsabilidad usar los minutos antes de que venzan. No recibir el recordatorio no te da derecho a un reembolso ni a una extensión de los minutos vencidos.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">4. Productos físicos (piedras de protección y artículos para rituales)</h2>
            <p className="mb-3">Para los productos físicos pedidos a través de nuestra plataforma:</p>
            <ul className="list-disc list-inside space-y-3 ml-4">
              <li><strong>Artículos dañados o defectuosos:</strong> Si tu artículo llega dañado o defectuoso, contáctanos dentro de los 7 días siguientes a la entrega con fotos claras del daño. Reemplazaremos el artículo sin costo adicional o, a nuestra discreción, te haremos un reembolso completo.</li>
              <li><strong>Pedido no entregado:</strong> Si tu pedido no llega dentro de los 30 días siguientes a la fecha estimada de entrega, contáctanos. Investigaremos con la paquetería y volveremos a enviar el pedido o te haremos un reembolso completo.</li>
              <li><strong>Cambio de opinión:</strong> Como nuestros artículos para rituales son personalizados y se preparan energéticamente, no ofrecemos reembolsos por cambio de opinión. Cada artículo se prepara especialmente para ti al hacer tu pedido.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">5. Cómo solicitar un reembolso</h2>
            <p className="mb-3">Para solicitar un reembolso, sigue estos pasos:</p>
            <ol className="list-decimal list-inside space-y-2 ml-4">
              <li>Escríbenos a <a href="mailto:hi@theseerwithin.com" className="text-purple-300 hover:text-white underline">hi@theseerwithin.com</a> con el asunto "Solicitud de reembolso"</li>
              <li>Incluye el correo electrónico asociado a tu cuenta</li>
              <li>Incluye la fecha de compra y el monto pagado</li>
              <li>Describe brevemente el motivo de tu solicitud</li>
              <li>Si se trata de artículos físicos dañados, adjunta fotos claras del daño</li>
            </ol>
            <p className="mt-3">Procuramos confirmar la recepción de todas las solicitudes de reembolso en un plazo de 2 días hábiles y terminar nuestra revisión en un plazo de 5 días hábiles a partir de que recibimos tu solicitud.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">6. Procesamiento de reembolsos</h2>
            <p>Los reembolsos aprobados se abonarán a tu método de pago original. Los tiempos de procesamiento varían según el proveedor:</p>
            <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
              <li><strong>Reembolsos a tarjeta de crédito o débito:</strong> normalmente de 5 a 10 días hábiles después de la aprobación, según el banco emisor de tu tarjeta.</li>
              <li><strong>Otros métodos de pago:</strong> te informaremos los plazos al momento de la aprobación.</li>
            </ul>
            <p className="mt-3">No tenemos control sobre los tiempos en que tu banco o el emisor de tu tarjeta reflejan el reembolso. Si tu reembolso no aparece después de 15 días hábiles, comunícate con tu banco antes de contactarnos.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">7. Excepciones y rechazo de reembolsos</h2>
            <p className="mb-3">Nos reservamos el derecho de rechazar una solicitud de reembolso en casos de:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Sospecha de abuso de nuestra política de reembolso (por ejemplo, un patrón de comprar y pedir el reembolso de inmediato);</li>
              <li>Reclamos fraudulentos, engañosos o de mala fe;</li>
              <li>Solicitudes hechas fuera de los plazos aplicables que establece esta Política;</li>
              <li>Minutos que se usaron en sesiones, sin importar si quedaste satisfecha o no con la consulta.</li>
            </ul>
            <p className="mt-3">Si rechazamos tu solicitud, te explicaremos el motivo. Puedes contactarnos para hablar más sobre la decisión.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">8. Tus derechos legales</h2>
            <p>Esta Política de reembolso no limita ni afecta tus derechos legales como consumidora conforme a la Ley de Protección al Consumidor (Comercio Justo) de Singapur (Consumer Protection (Fair Trading) Act, Cap. 52A) ni a cualquier otra legislación de protección al consumidor de Singapur que aplique. Si crees que fuiste víctima de una práctica comercial injusta, también puedes pedir ayuda a la Asociación de Consumidores de Singapur (Consumers Association of Singapore, CASE) en <span className="text-purple-300">www.case.org.sg</span>.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-3">9. Contáctanos</h2>
            <p className="mb-3">Si tienes cualquier pregunta sobre esta Política de reembolso:</p>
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
