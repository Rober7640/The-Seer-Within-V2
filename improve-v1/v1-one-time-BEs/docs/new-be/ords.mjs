import fs from 'node:fs';
const {connectReadOnly,beginReads}=await import(process.cwd()+'/.claude/skills/v1-funnel-live-audit/scripts/lib/live-db.mjs');
const {client:c}=await connectReadOnly({live:true});await beginReads(c,40000);
const r=await c.query(`select o.offer,o.offer_number n,o.created_at at,o.amount_cents a,o.status,o.bump_purchased bump,(select coalesce(sum(u.amount_cents),0) from be_upsell_orders u where u.booking_session_id=o.stripe_session_id)::int ups from be_orders o order by 3`);
fs.writeFileSync('/private/tmp/claude-501/s/197694724116/scratchpad/ords.json',JSON.stringify(r.rows));console.log('orders',r.rows.length);await c.query('ROLLBACK');await c.end();
