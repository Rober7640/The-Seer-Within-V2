/** Runs the BUILT flow's own code on this machine: single nodes for a buyer, or a whole flow with fake calls.
 *  Not n8n itself, and nothing leaves the machine. */
import fs from 'fs';
import path from 'path';
import { BUILD } from './lib-14.mjs';
export const LIVE = '14-delivery-LIVE.n8n.json', DRIVE = '14-delivery-TESTDRIVE.n8n.json';
export const load = (f) => JSON.parse(fs.readFileSync(path.join(BUILD, f), 'utf8'));
// n8n gives expressions luxon's DateTime; the flow only uses these three calls.
const DateTime = { fromISO: (s) => ({ plus: ({ minutes }) => ({ toISO: () => new Date(new Date(s).getTime() + minutes * 60000).toISOString() }) }) };
const evalIt = (expr, item, $) => new Function('$json', '$input', '$', 'DateTime', `return (${expr});`)(item.json, { item, first: () => item }, $, DateTime);
export const render = (v, item, $) => { if (typeof v !== 'string' || !v.startsWith('=')) return v;
  const body = v.slice(1), whole = body.match(/^\{\{([\s\S]*)\}\}$/);
  if (whole && !whole[1].includes('}}')) return evalIt(whole[1], item, $);
  return body.replace(/\{\{([\s\S]*?)\}\}/g, (_, x) => { const r = evalIt(x, item, $); return typeof r === 'string' ? r : JSON.stringify(r); }); };

/** Her details in, reading and HTML out, through the live flow's nodes 3, 4 and 5. */
export function pipeline(wf = load(LIVE)) {
  const fn = Object.fromEntries(['3 ·', '4 ·', '5 ·'].map((p) => [p, new Function('$input', wf.nodes.find((n) => n.name.startsWith(p)).parameters.jsCode)]));
  const go = (p, j) => fn[p]({ first: () => ({ json: j }), all: () => [{ json: j }] })[0].json;
  const details = (b) => go('3 ·', { earlier: b.earlier || [], order: { stripeSessionId: b.id || 'cs_test_14', email: 'made-up@example.com', bumpPurchased: !!b.bump, paidAt: '2026-12-26T12:00:00.000Z', firstName: b.orderFirst || null },
    intake: { fullBirthName: b.name, dateOfBirth: b.dob, firstName: b.first ?? null } });
  return { details, run: (b) => { const d = details(b), a = go('4 ·', d); return { d, a, html: go('5 ·', a).html }; } };
}

/** Walk the real connections from `start`. http({node, method, url, body, headers}) answers every outside call;
 *  it returns json, or throws { refuse: errorItem } for a refusal left after the retries. */
export function execute(wf, { start, seed, http }) {
  const by = Object.fromEntries(wf.nodes.map((n) => [n.name, n])), out = {}, trail = [];
  const $ = (name) => { if (!out[name]) throw new Error(`Referenced node "${name}" has not run`); return { first: () => out[name].flat()[0], all: () => out[name].flat() }; };
  const queue = [[start, seed]];
  while (queue.length) {
    const [name, items] = queue.shift(), n = by[name], p = n.parameters, t = n.type.split('.')[1]; trail.push(name);
    if (trail.length > 100) throw new Error('loop');
    let r;
    if (['webhook', 'executeWorkflowTrigger', 'manualTrigger', 'noOp'].includes(t)) r = [items];
    else if (t === 'wait') { r = [items]; out.waited_until = render(p.dateTime, items[0], $); }
    else if (t === 'if') { const ok = p.conditions.conditions.every((c) => { const l = render(c.leftValue, items[0], $); return c.operator.operation === 'true' ? l === true : l === c.rightValue; }); r = ok ? [items, []] : [[], items]; }
    else if (t === 'code') { const f = new Function('$input', '$', '$json', 'DateTime', p.jsCode);
      try { const got = p.mode === 'runOnceForEachItem' ? items.map((it) => f({ item: it, first: () => it }, $, it.json, DateTime)) : f({ first: () => items[0], all: () => items }, $, items[0]?.json, DateTime); r = [got]; }
      catch (e) { e.node = name; e.trail = trail; e.out = out; throw e; } }
    else if (t === 'httpRequest') {
      const it = items[0]; let body = null;
      if (p.specifyBody === 'json') body = JSON.parse(render(p.jsonBody, it, $));
      else if (p.specifyBody === 'keypair') body = Object.fromEntries(p.bodyParameters.parameters.map((x) => [x.name, render(x.value, it, $)]));
      else if (p.contentType === 'binaryData') body = it.binary?.[p.inputDataFieldName];
      try { r = [[http({ node: name, method: p.method || 'GET', url: render(p.url, it, $), body })]]; if (!('json' in r[0][0])) r = [[{ json: r[0][0] }]]; }
      catch (e) { if (!e.refuse || n.onError !== 'continueErrorOutput') { e.node = name; e.trail = trail; e.out = out; throw e; } r = [[], [{ json: e.refuse }]]; }
    } else throw new Error(`mini-runner: ${n.type}`);
    out[name] = r;
    r.forEach((branch, i) => { if (branch.length) for (const l of wf.connections[name]?.main?.[i] || []) queue.push([l.node, branch]); });
  }
  return { out, trail };
}
