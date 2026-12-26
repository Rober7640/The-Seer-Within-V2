#!/usr/bin/env node
/** Generate 14's delivery flow. No model at order time.
 *
 *    node scripts/build-14.mjs     → build/14-delivery-LIVE.n8n.json        (the live flow, inactive)
 *                                  → build/14-delivery-TESTDRIVE.n8n.json   (the live chain with stand-ins; delivers nothing)
 *
 * ⛔ EDIT THE READINGS, scripts/nodes/*.js AND THIS FILE. NEVER THE JSON.
 * Modeled node for node on 11's live flow (../../11/n8n/build/11-fulfilment-ASSEMBLY.n8n.json).
 */
import fs from 'fs';
import path from 'path';
import { SCRIPTS, BUILD, CARD_NAMES, againOpenings, readings, readingStatus, readyNumbers, NUMBERS, passages, answerPage, deliverySubject, fontFaces } from './lib-14.mjs';

// ─── the contract with the app (shared/backendOffers.ts, server/lib/backendCustomerList.ts) ───
export const C = {
  offer: 'twelve-words', product: 'be_twelve_words',
  buyTag: 'be-14-twelve-words', bumpTag: 'be-14-bump', deliveredTag: 'be-14-delivered',   // the app adds the first two at payment
  app: 'https://theseerwithin.com', webhook: 'twelve-words-delivery', folder: '14-twelve-words',
  field: '14_twelve_words_reading_url',          // 14's OWN AWeber field, never the shared reading_url
  waitMinutes: 23 * 60 + 30, signSeconds: 10 * 365 * 24 * 3600,
  aweberAccount: '442730', aweberList: '6972552',
  supabase: 'https://pqolqzddzxubquukxnhk.supabase.co', bucket: 'analysis_pdf',
  s3: 'https://luna-assets-tsw.s3.ap-southeast-2.amazonaws.com/evelyn/tarot-rws/',
  errorFlow: 'c8hLW9ACJi5f9g0r',
};
// The same saved n8n logins 11 uses. n8n matches on the id. ⛔ No token is ever in this repo.
export const CRED = {
  app: { id: '47WIHYBv4f0n4w8C', name: 'BE Fulfilment (dev)' }, pdfshift: { id: '8TelHH6oJEzYzw2r', name: 'pdfshift-header-auth' },
  supabase: { id: 'Xu3vjsJHaiLZ1ILQ', name: 'wealth-scriba-customer-report-generator' }, aweber: { id: 'InacwW76ep6ltnUU', name: 'Aweber for Heart Readr' },
};
/** ⛔ JOEL: the id of an empty, inactive n8n workflow to paste the test drive into. Only the test drive needs it. */
export const TEST_WF_ID = 'Ypcmg6TZrl7wKdsj';

const HOOK = '1 · Stripe webhook', HTML = '5 · Build the HTML';
const H = `$('${HTML}').first().json`, SESSION = `$('${HOOK}').first().json.body.data.object.id`;
// Shared by the live calls and the test drive's stand-ins, so a test proves the exact strings the live nodes send.
export const X = {
  order_url: `'${C.app}/api/be/${C.offer}/fulfilment/' + ${SESSION}`,
  pdf_path: `'${C.bucket}/${C.folder}/' + ${H}.order_id + '/' + ${H}.pdfFileName`,
};
Object.assign(X, {
  upload_url: `'${C.supabase}/storage/v1/object/' + ${X.pdf_path}`,
  sign_url: `'${C.supabase}/storage/v1/object/sign/' + ${X.pdf_path}`,
  wait_until: `DateTime.fromISO(${H}.paid_at).plus({ minutes: ${C.waitMinutes} }).toISO()`,
  find_url: `'https://api.aweber.com/1.0/accounts/${C.aweberAccount}/lists/${C.aweberList}/subscribers?ws.op=find&email=' + encodeURIComponent(${H}.email)`,
  reading_url: `'${C.supabase}/storage/v1' + $('8d · Get signed URL').first().json.signedURL`,
});
Object.assign(X, {
  // 🔴 custom_fields replaces her whole set: write back what the find returned, change only 14's own field.
  custom_fields: `{ ...($json.custom_fields || {}), '${C.field}': ${X.reading_url} }`,
  // Her second and third orders get their own tag: a Campaign on one she already has may not send again.
  tags: `{ add: ['${C.deliveredTag}' + (${H}.mail_nth > 1 ? '-' + ${H}.mail_nth : '')] }`,
  delivered_url: `'${C.app}/api/be/${C.offer}/delivered'`,
  delivered_body: `{ sessionId: ${H}.order_id, readingUrl: ${X.reading_url} }`,
});
const E = (k) => `={{ ${X[k]} }}`;
const js = (file, fills = {}) => { let s = fs.readFileSync(path.join(SCRIPTS, 'nodes', file), 'utf8');
  for (const [k, v] of Object.entries(fills)) { if (!s.includes(k)) throw new Error(`${file}: no ${k}`); s = s.split(k).join(v); }
  const left = s.match(/__[A-Z][A-Z0-9_]*__/); if (left) throw new Error(`${file}: ${left[0]} not filled`); return s; };

export function buildLive() {
  const nodes = [], connections = {};
  const node = (name, type, typeVersion, position, parameters, extra = {}) => { nodes.push({ parameters, id: name.split(' ')[0], name, type: `n8n-nodes-base.${type}`, typeVersion, position, ...extra }); return name; };
  const link = (a, b, out = 0) => { const m = (connections[a] ||= { main: [] }).main; while (m.length <= out) m.push([]); m[out].push({ node: b, type: 'main', index: 0 }); };
  const RETRY = { retryOnFail: true, maxTries: 4, waitBetweenTries: 5000 };
  const y = 300, dy = 200;
  const code = (name, x, jsCode, notes) => node(name, 'code', 2, [x, y], { jsCode }, { notes });
  const auth = { authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth' };
  const oauth = { authentication: 'genericCredentialType', genericAuthType: 'oAuth2Api' };
  const askApp = (name, x) => node(name, 'httpRequest', 4.2, [x, y], { url: E('order_url'), ...auth, options: { timeout: 30000 } },
    { credentials: { httpHeaderAuth: CRED.app }, ...RETRY, onError: 'continueErrorOutput', notes: "The app's order: email, bump, paid time, delivered, refunded. Retries 4×; a refusal goes to the check." });
  const ifTrue = (name, x) => node(name, 'if', 2.2, [x, y], { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 },
    conditions: [{ id: 't', leftValue: '={{ $json.go }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {} });
  const stop = (name, x) => node(name, 'noOp', 1, [x, y + dy], {});
  const subject = deliverySubject();

  node('READ ME · what Joel supplies', 'stickyNote', 1, [-1000, -260], { width: 1120, height: 500, content: [
    '## 14 · The Twelve Words: before this is turned on', '',
    `1. **AWeber custom field** \`${C.field}\` on list ${C.aweberList}. Make it by hand. The send fails without it.`,
    `2. **AWeber email "delivery"** (14-T4), started by the tag \`${C.deliveredTag}\`, linking to that field. Subject, word for word: **${subject}**`,
    `3. **AWeber email "confirmation"** (14-T3), started by the tag \`${C.buyTag}\`.`,
    `   **Copies of both for customers who order again:** the same emails started by \`${C.deliveredTag}-2\` and \`-3\`, and \`${C.buyTag}-2\` and \`-3\`.`,
    `4. **Stripe webhook** for \`checkout.session.completed\`, pointing at this flow's Production URL (path \`${C.webhook}\`).`,
    '5. **Logins**: the same four 11 uses (app, PDFShift, Supabase, AWeber). Open each red node and check the login is there.',
    `6. **Settings → Error workflow** = the team's error email (\`${C.errorFlow}\`, 11's).`,
    '7. The app must know offer 14 on Production, or step 2a gets "Unknown offer".', '',
    'Turn it on in the editor, not by the API. ⛔ Generated by build-14.mjs: change that, never this.'].join('\n') });
  node(HOOK, 'webhook', 2, [-1000, y], { httpMethod: 'POST', path: C.webhook, responseMode: 'onReceived', options: {} },
    { notes: 'Stripe checkout.session.completed. ⛔ Not signature-checked, so it only routes: her details come from the app (2a).' });
  const eq = (id, leftValue, rightValue) => ({ id, leftValue, rightValue, operator: { type: 'string', operation: 'equals' } });
  // `?? ''` because every checkout on the account lands here, and most carry no product.
  node('2 · Is this a paid 14 order?', 'if', 2.2, [-800, y], { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 }, conditions: [
    eq('a', "={{ $json.body?.type ?? '' }}", 'checkout.session.completed'), eq('b', "={{ $json.body?.data?.object?.metadata?.product ?? '' }}", C.product),
    eq('c', "={{ $json.body?.data?.object?.payment_status ?? '' }}", 'paid')], combinator: 'and' }, options: {} });
  stop('Not 14 — ignore', -600);
  askApp('2a · Load the order', -600);
  code('2b · Check the order', -400, js('check-order.js', { __WHEN__: 'Before starting', __ASK__: '2a' }), 'Already delivered, or refunded before we started: stop quietly. Any other refusal fails the run (the team is emailed).');
  ifTrue('2c · Anything to do?', -200);
  stop('Stop — already delivered or not paid', 0);
  code('3 · Her details', 0, js('details.js'), 'Email, bump, paid time and name come from the app. The birth date picks the reading, the birth name picks the passages. A name with no a, e, i, o or u counts its Y. HOLDs if anything is missing or the name gives nothing.');
  const { bank, match } = passages();
  code('4 · Assemble the reading', 200, js('assemble.js', { __READINGS__: JSON.stringify(readings()), __BANK__: JSON.stringify(bank), __MATCH__: JSON.stringify(match), __AGAIN__: JSON.stringify(againOpenings()) }), `No model. The fixed reading, her four passages, her name and date.${readyNumbers().length < 12 ? ` ⛔ Only ${readyNumbers().length} of 12 readings are in this build; everyone else HOLDs.` : ''}`);
  code(HTML, 400, js('html.js', { __S3__: C.s3, __CARD_NAMES__: JSON.stringify(CARD_NAMES), __ANSWER__: JSON.stringify(answerPage()), __FONTS__: fontFaces() }), "The PDF page. A bump buyer's ends with The Answer (14-C4).");
  node('6 · PDFShift → PDF', 'httpRequest', 4.2, [600, y], { method: 'POST', url: 'https://api.pdfshift.io/v3/convert/pdf', ...auth,
    sendHeaders: true, headerParameters: { parameters: [{ name: 'Content-Type', value: 'application/json' }] }, sendBody: true, specifyBody: 'json',
    jsonBody: '={\n  "source": {{ JSON.stringify($json.html) }},\n  "format": "Letter",\n  "margin": "0",\n  "use_print": true,\n  "sandbox": false\n}',
    options: { response: { response: { responseFormat: 'file' } }, timeout: 120000 } },
    { credentials: { httpHeaderAuth: CRED.pdfshift }, ...RETRY, notes: '⚠ PDFShift fetches the card pictures itself. A failed fetch leaves a gap with no error.' });
  node('7 · Upload to Supabase Storage', 'httpRequest', 4.2, [800, y], { method: 'POST', url: E('upload_url'), ...auth,
    sendHeaders: true, headerParameters: { parameters: [{ name: 'Content-Type', value: 'application/pdf' }, { name: 'x-upsert', value: 'true' }] },
    sendBody: true, contentType: 'binaryData', inputDataFieldName: 'data', options: { timeout: 60000 } },
    { credentials: { httpHeaderAuth: CRED.supabase }, ...RETRY, notes: `Private bucket ${C.bucket}/${C.folder}/<session>/.` });
  node('8 · Hold to the 24h mark', 'wait', 1.1, [1000, y], { resume: 'specificTime', dateTime: E('wait_until') },
    { notes: "Paid (the app's paidAt) + 23h30m. ⛔ A waiting run keeps the version it started on; a fix only reaches new orders." });
  askApp('8a · Re-check the order', 1200);
  code('8b · Still owed?', 1400, js('check-order.js', { __WHEN__: 'After the wait', __ASK__: '8a' }), 'Refunded or delivered during the wait: stop, nothing sent.');
  ifTrue('8c · Still to deliver?', 1600);
  stop('Stop — refunded or delivered during the wait', 1800);
  node('8d · Get signed URL', 'httpRequest', 4.2, [1800, y], { method: 'POST', url: E('sign_url'), ...auth,
    sendHeaders: true, headerParameters: { parameters: [{ name: 'Content-Type', value: 'application/json' }] }, sendBody: true, specifyBody: 'json',
    jsonBody: `{ "expiresIn": ${C.signSeconds} }`, options: { timeout: 30000 } }, { credentials: { httpHeaderAuth: CRED.supabase }, ...RETRY, notes: 'Her link works for 10 years.' });
  node('9 · Find her on AWeber', 'httpRequest', 4.2, [2000, y], { url: E('find_url'), ...oauth, options: { timeout: 30000 } },
    { credentials: { oAuth2Api: CRED.aweber }, ...RETRY, notes: `Customer list ${C.aweberList}. ⛔ FIND, NEVER CREATE.` });
  code('9a · Can we email her?', 2200, js('can-email.js', { __LIST__: C.aweberList }), 'Not on the list, or unsubscribed: HOLD (the team is emailed), reading uploaded but not sent.');
  node('9b · Tag + 14 reading link (the send)', 'httpRequest', 4.2, [2400, y], { method: 'PATCH', url: '={{ $json.self_link }}', ...oauth,
    sendBody: true, specifyBody: 'keypair', contentType: 'json', bodyParameters: { parameters: [{ name: 'custom_fields', value: E('custom_fields') }, { name: 'tags', value: E('tags') }] }, options: { timeout: 30000 } },
    { credentials: { oAuth2Api: CRED.aweber }, ...RETRY, notes: `⭐ THIS IS THE SEND: tag ${C.deliveredTag} fires the 14-T4 email, which links to ${C.field}. Its subject: ${subject}` });
  node('10 · Mark delivered', 'httpRequest', 4.2, [2600, y], { method: 'POST', url: E('delivered_url'), ...auth, sendBody: true, specifyBody: 'json',
    jsonBody: `={{ JSON.stringify(${X.delivered_body}) }}`, options: { timeout: 30000 } }, { credentials: { httpHeaderAuth: CRED.app }, ...RETRY, notes: 'The app keeps the first delivered time, so a retry never moves it.' });
  node('Done — delivered', 'noOp', 1, [2800, y], {});

  link(HOOK, '2 · Is this a paid 14 order?');
  link('2 · Is this a paid 14 order?', '2a · Load the order'); link('2 · Is this a paid 14 order?', 'Not 14 — ignore', 1);
  link('2a · Load the order', '2b · Check the order'); link('2a · Load the order', '2b · Check the order', 1);
  link('2b · Check the order', '2c · Anything to do?');
  link('2c · Anything to do?', '3 · Her details'); link('2c · Anything to do?', 'Stop — already delivered or not paid', 1);
  const line = (...n) => n.slice(1).forEach((b, i) => link(n[i], b));
  line('3 · Her details', '4 · Assemble the reading', HTML, '6 · PDFShift → PDF', '7 · Upload to Supabase Storage', '8 · Hold to the 24h mark', '8a · Re-check the order', '8b · Still owed?', '8c · Still to deliver?', '8d · Get signed URL', '9 · Find her on AWeber', '9a · Can we email her?', '9b · Tag + 14 reading link (the send)', '10 · Mark delivered', 'Done — delivered');
  link('8a · Re-check the order', '8b · Still owed?', 1); link('8c · Still to deliver?', 'Stop — refunded or delivered during the wait', 1);

  const names = new Set(nodes.map((n) => n.name));
  if (names.size !== nodes.length) throw new Error('two nodes share a name');
  for (const m of JSON.stringify(nodes).matchAll(/\$\('([^']+)'\)/g)) if (!names.has(m[1])) throw new Error(`reference to a missing node ${m[1]}`);
  return { name: '14 · The Twelve Words — delivery (fixed readings; no model) [LIVE BUILD]', nodes, connections, active: false,
    settings: { executionOrder: 'v1', saveManualExecutions: true, callerPolicy: 'workflowsFromSameOwner', saveDataErrorExecution: 'all', saveDataSuccessExecution: 'none', errorWorkflow: C.errorFlow },
    pinData: {}, tags: [] };
}

// ─── the test drive: the live chain, with a stand-in for every call but PDFShift ───
const refused = (code, body) => ({ error: { message: `${code} - ${JSON.stringify(JSON.stringify(body))}`, name: 'AxiosError', code: code < 500 ? 'ERR_BAD_REQUEST' : 'ERR_BAD_RESPONSE', status: code } });
/** A made-up birth date for each reading, so the test orders use whichever readings are ready. */
export const DOB_OF = { 1: '1950-07-15', 2: '1950-03-11', 3: '1950-04-29', 4: '1950-03-04', 5: '1950-04-22', 6: '1950-05-13', 7: '1950-03-25', 8: '1950-05-06', 9: '1950-03-18', 11: '1950-04-01', 22: '1950-08-26', 33: '1952-03-22' };
/** One invented order per path. ⛔ Invented names, example.com emails, cs_test_ ids. */
export function scenarios() {
  const order = (label, name, dob, expect, o = {}) => {
    const sid = `cs_test_14_drive_${label}`, email = `dryrun-14-${label}@example.com`, f = o.first === undefined ? name.split(' ')[0] : o.first;
    const ok = { offer: C.offer, offerNumber: '14', ...(o.oldApp ? {} : { earlierOrders: o.earlier || [] }), order: { id: 0, stripeSessionId: sid, email, firstName: f, displayFirstName: f, amountCents: 0, bumpPurchased: !!o.bump, bumpProductKey: o.bump ? 'the_answer' : null,
      paidAt: o.soon ? '__DUE_SOON__' : '__DUE_NOW__', deliveredAt: o.delivered ? '2026-12-27T09:00:00.000Z' : null, readingUrl: null },
      intake: o.noIntake ? null : { fullBirthName: name, dateOfBirth: dob, firstName: f, email, speedBump: null, stone: null }, draw: null, edition: null };
    const status = o.aweber === undefined ? 'subscribed' : o.aweber;
    const entries = status ? [{ self_link: `https://api.aweber.com/1.0/accounts/${C.aweberAccount}/lists/${C.aweberList}/subscribers/9${String(label.length).padStart(8, '0')}`, status,
      custom_fields: { reading_url: "another offer's link: must come back untouched", '11_unsent_letter_reading_url': "11's link: must come back untouched", [C.field]: '' } }] : [];
    return { body: { type: 'checkout.session.completed', data: { object: { id: sid, payment_status: o.unpaid ? 'unpaid' : 'paid', metadata: o.noProduct ? {} : { app: 'the-seer-within', product: o.product || C.product, offer: C.offer, bump: o.bump ? '1' : '0' } } } },
      _script: { label, expect, app_start: o.start || ok, app_recheck: o.recheck || ok, aweber: { entries, total_size: entries.length } } };
  };
  const past = (fullBirthName, dateOfBirth, deliveredAt = '2026-12-02T12:00:00.000Z') => ({ paidAt: '2026-12-01T12:30:00.000Z', deliveredAt, fullBirthName, dateOfBirth });
  // Turn by turn through the readings that are ready.
  const ready = readyNumbers(), waiting = NUMBERS.filter((n) => !ready.includes(n)); let turn = 0;
  const dob = () => DOB_OF[ready[turn++ % ready.length]];
  const paid409 = refused(409, { error: 'Order is not paid', status: 'refunded' });
  return [
    order('normal', 'Carol Mae Testerly', dob(), '^delivered', { soon: true }),
    order('bump', 'Peggy Ann Testerly', dob(), '^delivered', { bump: true }),
    order('no-first-name', 'J. Testerly', dob(), '^delivered', { first: null }),
    order('long-name', "Maria-Guadalupe Concepción O'Shaughnessy de la Fuente Testerly", dob(), '^delivered', { first: 'MARIA' }),
    order('refunded-in-wait', 'Testina Rose Testerly', dob(), "After the wait — .*isn't paid", { recheck: paid409 }),
    order('refunded-before', 'Vicki Beth Testerly', dob(), "Before starting — .*isn't paid", { start: paid409 }),
    order('already-delivered', 'Debra Mae Testerly', dob(), 'already delivered', { delivered: true }),
    order('no-intake', 'Karen Mae Testerly', dob(), 'no intake row', { noIntake: true }),
    order('no-birth-name', ' ', dob(), 'no full_birth_name', { first: 'Karen' }),
    order('bad-date', 'Karen Mae Testerly', '1961-02-30', 'no valid date_of_birth'),
    order('y-is-the-vowel', 'Lynn Byrd', dob(), '^delivered'),
    order('no-vowels', 'Ng Brt', dob(), 'no a, e, i, o, u or y'),
    order('not-on-aweber', 'Sharon Lynn Testerly', dob(), "isn't on the customer list", { aweber: null }),
    order('unsubscribed', 'Joyce Sue Testerly', dob(), 'status is "unsubscribed"', { aweber: 'unsubscribed' }),
    order('not-14', 'Diane Sue Testerly', dob(), '^ignored', { product: 'be_unsent_letter' }),
    order('no-product', 'Diane Sue Testerly', dob(), '^ignored', { noProduct: true }),
    order('unpaid', 'Diane Sue Testerly', dob(), '^ignored', { unpaid: true }),
    // She orders again. Each earlier order is listed as the app lists it, oldest first.
    order('second-order', 'Brenda Lynn Testerly', DOB_OF[5], '^delivered', { earlier: [past('Brenda Lynn Testerly', DOB_OF[5])] }),
    order('third-order', 'Brenda Lynn Testerly', DOB_OF[5], '^delivered', { earlier: [past('Brenda Lynn Testerly', DOB_OF[5]), past('Brenda Lynn Mockford', DOB_OF[5])] }),
    order('for-somebody-else', 'Wanda Fay Mockford', DOB_OF[9], '^delivered', { first: 'Brenda', earlier: [past('Brenda Lynn Testerly', DOB_OF[5])] }),
    order('ordered-twice', 'Brenda Lynn Testerly', DOB_OF[5], 'before her last reading had gone out', { earlier: [past('Brenda Lynn Testerly', DOB_OF[5], null)] }),
    order('fourth-order', 'Brenda Lynn Testerly', DOB_OF[5], 'send this one by hand', { earlier: [1, 2, 3].map(() => past('Brenda Lynn Testerly', DOB_OF[5])) }),
    order('app-too-old', 'Brenda Lynn Testerly', DOB_OF[5], "didn't say whether she has ordered before", { oldApp: true }),
    order('app-down', 'Judith Mae Testerly', dob(), 'HTTP 500, it said Internal Server Error', { start: refused(500, { error: 'Internal Server Error' }) }),
    ...(waiting.length ? [order('reading-not-ready', 'Carol Mae Testerly', DOB_OF[waiting[0]], 'not in this build yet')] : []),
  ];
}
export const STAND_IN = {
  '2a · Load the order': `({ ...$('${HOOK}').first().json._script.app_start, _would_get: ${X.order_url} })`,
  '8a · Re-check the order': `({ ...$('${HOOK}').first().json._script.app_recheck, _would_get: ${X.order_url} })`,
  '7 · Upload to Supabase Storage': `({ Key: ${X.pdf_path}, _would_post_pdf_to: ${X.upload_url}, _pdf_bytes: (($input.item.binary || {}).data || {}).fileSize || null })`,
  '8d · Get signed URL': `({ signedURL: '/object/sign/' + ${X.pdf_path} + '?token=TEST-DRIVE', _would_sign: ${X.sign_url}, _expires_in: ${C.signSeconds} })`,
  '9 · Find her on AWeber': `({ ...$('${HOOK}').first().json._script.aweber, _would_get: ${X.find_url} })`,
  '9b · Tag + 14 reading link (the send)': `({ _would_patch: $json.self_link, custom_fields: ${X.custom_fields}, tags: ${X.tags} })`,
  '10 · Mark delivered': `({ ok: true, _would_post_to: ${X.delivered_url}, _body: ${X.delivered_body} })`,
};
export function buildDrive(live) {
  const wf = JSON.parse(JSON.stringify(live));
  wf.nodes = wf.nodes.filter((n) => !n.type.endsWith('.stickyNote'));
  const by = Object.fromEntries(wf.nodes.map((n) => [n.name, n]));
  Object.assign(by[HOOK], { type: 'n8n-nodes-base.executeWorkflowTrigger', typeVersion: 1, parameters: {}, notes: 'TEST DRIVE: T2 starts each invented order here.' });
  for (const [name, ret] of Object.entries(STAND_IN)) { const n = by[name];
    for (const k of ['credentials', 'retryOnFail', 'maxTries', 'waitBetweenTries', 'onError']) delete n[k];
    Object.assign(n, { type: 'n8n-nodes-base.code', typeVersion: 2, notes: 'TEST DRIVE stand-in: prints what the live node would send.',
      parameters: { mode: 'runOnceForEachItem', jsCode: `// ⛔ TEST DRIVE STAND-IN for the live node of this name. Nothing leaves n8n.\nreturn { json: ${ret} };` } });
    wf.connections[name].main = wf.connections[name].main.slice(0, 1); }
  const S = scenarios(), T1 = `T1 · ${S.length} invented orders`, T0 = 'T0 · press Execute (manual test)', T2 = 'T2 · Run each through the live chain';
  wf.nodes.unshift(
    { parameters: {}, id: 'T0', name: T0, type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: [-1000, -100] },
    { parameters: { jsCode: `// ⛔ TEST ONLY. Invented orders, one per path through the live chain.\nconst due = (sec) => new Date(Date.now() - (${C.waitMinutes} * 60 - sec) * 1000).toISOString();\nconst S = ${JSON.stringify(S, null, 1)};\n// The first order waits about 25 seconds; the rest are already due.\nreturn S.map((s) => ({ json: JSON.parse(JSON.stringify(s).split('__DUE_SOON__').join(due(25)).split('__DUE_NOW__').join(due(-60))) }));` },
      id: 'T1', name: T1, type: 'n8n-nodes-base.code', typeVersion: 2, position: [-800, -100], notes: `One per path: ${S.map((s) => s._script.label).join(' · ')}` },
    { parameters: { source: 'database', workflowId: { __rl: true, value: TEST_WF_ID, mode: 'id' }, mode: 'each', options: { waitForSubWorkflow: false } }, id: 'T2', name: T2,
      type: 'n8n-nodes-base.executeWorkflow', typeVersion: 1.1, position: [-600, -100], onError: 'continueRegularOutput',
      notes: '⛔ JOEL SUPPLIES THIS ID: the id of the n8n workflow this file is pasted into. Put it here (or in TEST_WF_ID in build-14.mjs), SAVE, then Execute. It runs the saved version once per order.' });
  wf.connections[T0] = { main: [[{ node: T1, type: 'main', index: 0 }]] };
  wf.connections[T1] = { main: [[{ node: T2, type: 'main', index: 0 }]] };
  wf.name = `14 · Twelve Words — LIVE CHAIN TEST DRIVE (${S.length} orders; never delivers)`;
  // ⛔ No errorWorkflow: a test order that HOLDs must not email the team.
  wf.settings = { executionOrder: 'v1', saveManualExecutions: true, callerPolicy: 'workflowsFromSameOwner', saveDataErrorExecution: 'all', saveDataSuccessExecution: 'all' };
  return wf;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(SCRIPTS, 'build-14.mjs')) {
  fs.mkdirSync(BUILD, { recursive: true });
  const live = buildLive(), drive = buildDrive(live);
  for (const [wf, f] of [[live, '14-delivery-LIVE.n8n.json'], [drive, '14-delivery-TESTDRIVE.n8n.json']]) {
    if (wf.name.length > 128) throw new Error('name over 128 characters; n8n refuses it');
    fs.writeFileSync(path.join(BUILD, f), JSON.stringify(wf, null, 2) + '\n');
    console.log(`  ${wf.nodes.length} nodes, inactive → build/${f}`);
  }
  const st = readingStatus(), waiting = NUMBERS.filter((n) => !st[n].ready);
  console.log(`  readings in this build: ${readyNumbers().join(', ') || 'none'} (${12 - waiting.length} of 12)`);
  for (const n of waiting) console.log(`  ⛔ ${n} HOLDs: ${st[n].why}`);
  console.log(`  delivery subject (T1 = T3 = T4): ${deliverySubject()}`);
}
