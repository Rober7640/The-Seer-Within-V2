# 02-E1 — Banco de líneas de asunto *(tarot de Llama Gemela)* — ES

Primera traducción, punto de partida para que la operadora la pula. Conserva la forma probada: un
emoji al frente, `%FIRSTNAME%` como segundo elemento, la curiosidad sin la revelación. Ninguna
fecha límite. El preencabezado continúa el asunto, no lo repite.

⚠ `%FIRSTNAME%` es el token de combinación de AWeber — no lo traduzcas ni lo modifiques. En
AWeber se arma como `{{ subscriber.first_name | capitalize }}` al compilar.

⚠ Longitud: el español corre un poco más largo que el inglés. La operadora debe volver a medir
cada asunto en bytes, con el tag expandido, antes de enviar.

---

## Para `02-E2` — la primera carta

| # | Asunto | Preencabezado |
|---|---|---|
| **1 ★** | 🔮 %FIRSTNAME%, tres cartas salieron solas | Estaba guardando el mazo cuando pasó. |
| 2 | 🔮 %FIRSTNAME%, anoche tiré tres cartas para ti | Nadie me lo pidió. Ese es justo el punto. |
| 3 | 🕯️ %FIRSTNAME%, dos cartas buenas y una que no me gusta | Toma las dos primeras. Luego lee la tercera dos veces. |
| 4 | ⚡ %FIRSTNAME%, la Torre no llega como un suceso | Llega como una persona. Casi siempre una que ya está. |
| 5 | 🌙 %FIRSTNAME%, un cuarto de respuesta no es una respuesta | Tres cartas te dicen el clima. Doce te dicen el día. |
| 6 | 🕯️ %FIRSTNAME%, yo no hago esto de una en una | Lo que escribo casi siempre es para todas. Esto no. |
| 7 | 🔮 %FIRSTNAME%, lee la tercera dos veces | Las dos primeras son suerte. La tercera es un aviso. |
| 8 | 🔮 %FIRSTNAME%, tus tres cartas están sobre el paño | Y una de ellas sostiene a las otras dos. |

★ = la principal. Lleva el gesto que nadie pidió, el motor de la carta, y calla cuáles fueron las
cartas.

**Opciones sin nombre** — el patrón de la fuente, conservado para probar el cambio. A lo más una
por envío, contra la principal.

- `Dos cartas buenas y una que no lo es`
- `La tercera carta es la que hay que leer dos veces`

## Para `02-E3` — la segunda carta

La palabra **MÁS** hace el trabajo en el título; al menos un asunto debe llevarla también.

| # | Asunto | Preencabezado |
|---|---|---|
| **1 ★** | 🌙 %FIRSTNAME%, tiré tres cartas MÁS para ti | Otras tres. Una de ellas ya va corriendo. |
| 2 | 🌙 %FIRSTNAME%, lo has estado leyendo a oscuras | La luz de la luna es la única que nunca debes creer. |
| 3 | 🌙 %FIRSTNAME%, la mitad de lo que sabes es luz de luna | Tu mente llena lo que tus ojos no alcanzan a ver. |
| 4 | ⭐ %FIRSTNAME%, el cielo sobre los escombros es tuyo | La Estrella está pintada para llegar después del desastre. |
| 5 | 🌙 %FIRSTNAME%, respondes a cosas que él no dijo | Y él recibe respuestas a cosas que no dijo. |
| 6 | 🔮 %FIRSTNAME%, tres cartas nuevas, y una no esperará | No viene. Corre. |

## Para `02-E6` — los recordatorios de abandono

| Recordatorio | Asunto | Preencabezado |
|---|---|---|
| +1 h | 🕯️ %FIRSTNAME%, te detuviste en la puerta | Tus doce siguen boca abajo sobre el paño. |
| +1 h alt | 🔮 %FIRSTNAME%, siguen boca abajo | No se ha puesto nada. Solo hace falta que lo digas. |
| +24 h | ⚡ %FIRSTNAME%, una última palabra sobre la Torre | Luego lo dejo en paz, te lo prometo. |
| +24 h alt | 🌙 %FIRSTNAME%, te lo pido una vez más y luego paro | Hay algo que no mencioné y que viene con todo esto. |

---

## Notas de traducción

- `%FIRSTNAME%` conservado en todo (token de combinación). Un solo emoji al frente, como la fuente.
- Mayúscula de oración en español (primera palabra y nombres propios), nunca el Title Case inglés.
  **MÁS** en mayúsculas igual que el inglés resalta **MORE**; el acento en MÁS es obligatorio.
- ¿ y ¡ no aparecen en estos asuntos porque ninguno es pregunta ni exclamación.
- Acentos revisados (tiré, Torre, día, último, él, está).
- **Riesgo operadora:** ninguna fecha límite añadida. Los asuntos 02-E3 #1/#6 («ya va corriendo»,
  «no esperará») llevan urgencia, fieles al inglés — urgencia de *percepción* de una carta, no una
  falsa escasez comercial; la operadora confirma que no se lea como un plazo (FTC §5).
- Ningún precio aparece en los asuntos.
