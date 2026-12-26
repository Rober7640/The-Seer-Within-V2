// The app's answer about this order. Both outputs of __ASK__ land here: the order (200), or the refusal
// left after the retries. Not paid any more (409: refunded or cancelled) and already delivered stop
// quietly; anything else is a fault and fails the run, which emails the team.
// ⛔ Only the message and the status code are read from an error: the whole object can carry the request.
// ⛔ No colon in a thrown message: n8n keeps only the text after the last colon, and that is what the team's email shows.
const WHEN = '__WHEN__';
const r = $input.first().json;
const hook = $('1 · Stripe webhook').first().json;
const sessionId = hook.body.data.object.id;
if (r.error !== undefined) {
  const e = r.error;
  const msg = String(typeof e === 'string' ? e : [e && e.message, e && e.description].filter(Boolean).join(' · ')).slice(0, 240);
  const code = String((e && typeof e === 'object' && (e.httpCode || e.status || e.statusCode)) || (msg.match(/\b([2-5]\d\d)\b/) || [])[1] || '');
  if (code === '409' || /not paid/i.test(msg))
    return [{ json: { go: false, order_id: sessionId, why: `${WHEN} — the app says this order isn't paid any more (refunded or cancelled). Nothing sent.` } }];
  const said = ((msg.match(/error\\*"\s*:\s*\\*"([^"\\]+)/) || [])[1] || msg).replace(/:/g, ' ').trim();
  throw new Error(`${WHEN} — the app wouldn't give order ${sessionId} (HTTP ${code || '?'}, it said ${said})`);
}
if (!r.order) throw new Error(`${WHEN} — the app answered without an order for ${sessionId}`);
if (r.order.deliveredAt)
  return [{ json: { go: false, order_id: sessionId, why: `${WHEN} — already delivered at ${r.order.deliveredAt}. Not sent again.` } }];
return [{ json: { go: true, body: hook.body, order: r.order, intake: r.intake || null, earlier: r.earlierOrders } }];
