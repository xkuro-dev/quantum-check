// node tools/test-p2pk.mjs <addr...> : runs the engine with the local data/p2pk shards plugged in
import * as E from '../engine.js'; import fs from 'fs'; E.useApi(1);
E.setP2PKLookup(async h => { const f = new URL(`../data/p2pk/${h.slice(0, 3)}.bin`, import.meta.url); if (!fs.existsSync(f)) return null; const b = fs.readFileSync(f), pre = h.slice(0, 14);
  for (let i = 0; i + 40 <= b.length; i += 40) if (b.subarray(i, i + 7).toString('hex') === pre) return b.subarray(i + 7, i + 40).toString('hex'); return null });
for (const a of process.argv.slice(2)) { const r = await E.check(a); console.log(a.slice(0, 12), r.verdict, r.reason, 'p2pk', r.p2pk ? (r.p2pk.balance / 1e8).toFixed(2) + '/' + r.p2pk.funded : '-', 'first', r.firstSeen ? new Date(r.firstSeen * 1000).toISOString().slice(0, 10) : '-') }
