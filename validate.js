// Checks signals.json against the rules the website enforces. Run: node validate.js
// Exit code 0 = safe to publish. Anything else = do not push.
const fs = require('fs');
const FORCES = ['economy', 'geopolitics', 'climate', 'technology', 'regulations'];
const LABELS = { economy: 'The economy', geopolitics: 'Geopolitics', climate: 'Climate change', technology: 'Technology and cyber risk', regulations: 'Regulations and trade' };
const errors = [];
let d;
try { d = JSON.parse(fs.readFileSync('signals.json', 'utf8')); } catch (e) { console.error('signals.json is not valid JSON:', e.message); process.exit(1); }
const asOf = new Date(d.asOf);
if (Number.isNaN(asOf.getTime())) errors.push('asOf is not a date');
else if (Math.abs(Date.now() - asOf.getTime()) > 2 * 36e5) errors.push('asOf must be the time of this run (within 2 hours of now, in UTC)');
if (!Array.isArray(d.items) || d.items.length !== 10) errors.push('items must hold exactly 10 lines');
const seen = new Set();
for (const [i, it] of (d.items || []).entries()) {
  const at = `line ${i + 1}`;
  if (!FORCES.includes(it.force)) errors.push(`${at}: unknown force "${it.force}"`);
  if (it.label !== LABELS[it.force]) errors.push(`${at}: label must be "${LABELS[it.force]}"`);
  if (!['Global', 'Australia'].includes(it.place)) errors.push(`${at}: place must be Global or Australia`);
  if (typeof it.cause !== 'string' || !it.cause.trim() || it.cause.length > 36) errors.push(`${at}: cause is missing or over 36 characters (${(it.cause || '').length})`);
  if (typeof it.effect !== 'string' || !it.effect.trim() || it.effect.length > 28) errors.push(`${at}: effect is missing or over 28 characters (${(it.effect || '').length})`);
  if (typeof it.source !== 'string' || !it.source.trim() || it.source.length > 40) errors.push(`${at}: source is missing or over 40 characters`);
  if (!/^\d{4}-\d\d-\d\d$/.test(it.date || '') || Number.isNaN(Date.parse(it.date))) errors.push(`${at}: date must be YYYY-MM-DD`);
  else if (Date.parse(it.date) > Date.now() + 864e5) errors.push(`${at}: date is in the future`);
  if (!/^https:\/\//.test(it.url || '')) errors.push(`${at}: url must be the https address of the source that was read`);
  if (/trading ?economics/i.test(JSON.stringify(it))) errors.push(`${at}: do not name the market data service`);
  seen.add(`${it.force}|${it.place}`);
}
for (const f of FORCES) for (const p of ['Global', 'Australia']) if (!seen.has(`${f}|${p}`)) errors.push(`missing the ${p} line for ${f}`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('signals.json is valid: 10 lines, two for each force.');
