// AWeber's find, checked before the send. ⛔ Never create her here: every buyer is put on the customer list
// at checkout, so not finding her is a fault. Either HOLD leaves her reading uploaded and unsent.
const f = $input.first().json;
const order = $('5 · Build the HTML').first().json.order_id;
const entries = Array.isArray(f.entries) ? f.entries : [];
if (!entries.length)
  throw new Error(`HOLD ${order} — she isn't on the customer list (AWeber __LIST__). Her reading is uploaded but NOT sent. Add her, then start her order again from the beginning (Retry reuses the old lookup and fails again), or email her the link by hand.`);
const sub = entries[0];
if (sub.status !== 'subscribed')
  throw new Error(`HOLD ${order} — her AWeber status is "${sub.status}", so the delivery email can't reach her. Her reading is uploaded but NOT sent. Email her the link by hand.`);
return [{ json: { self_link: sub.self_link, custom_fields: sub.custom_fields || {} } }];
