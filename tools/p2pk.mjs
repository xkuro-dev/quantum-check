// node tools/p2pk.mjs <keys.txt> -> data/p2pk/<3 hex>.bin
// keys.txt: lines "script_hex<TAB>block" for P2PK outputs (Blockchair daily output dumps, type=pubkey).
// Each record = 7-byte hash160 prefix + 33-byte compressed public key (40 bytes). For every key we store the
// hash160 of BOTH encodings, so a 1.../bc1q... address made from either form finds its raw-key (P2PK) twin.
// The page fetches one shard only for addresses that never spent, then confirms the match against live chain data.
import fs from 'fs'; import * as E from '../engine.js';
const src = process.argv[2]; if (!src) { console.error('usage: node tools/p2pk.mjs keys.txt'); process.exit(1) }
const hex = b => Buffer.from(b).toString('hex');
const keys = new Set();
for (const line of fs.readFileSync(src, 'utf8').split('\n')) {
  const s = line.split('\t')[0]; if (!s) continue;
  if (/^41(04[0-9a-f]{128})ac$/.test(s)) keys.add(s.slice(2, 132));
  else if (/^21(0[23][0-9a-f]{64})ac$/.test(s)) keys.add(s.slice(2, 68));
}
console.log('distinct P2PK keys', keys.size);
const shards = new Map(); let bad = 0, n = 0;
for (const k of keys) {
  const enc = E.bothEncodings(k); if (!enc) { bad++; continue }
  const comp = Buffer.from(enc[0], 'hex');
  for (const e of enc) {
    const h = hex(await E.hash160(Buffer.from(e, 'hex'))), sh = h.slice(0, 3);
    if (!shards.has(sh)) shards.set(sh, []);
    shards.get(sh).push(Buffer.concat([Buffer.from(h.slice(0, 14), 'hex'), comp])); n++;
  }
}
const dir = new URL('../data/p2pk/', import.meta.url); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
let bytes = 0;
for (const [sh, recs] of shards) { recs.sort(Buffer.compare); const b = Buffer.concat(recs); fs.writeFileSync(new URL(sh + '.bin', dir), b); bytes += b.length }
fs.writeFileSync(new URL('meta.json', dir), JSON.stringify({ keys: keys.size, records: n, invalid: bad, built: new Date().toISOString(), source: 'Blockchair daily output dumps, P2PK outputs 2009-01-03..2011-12-31' }));
console.log('records', n, 'invalid', bad, 'shards', shards.size, 'MB', (bytes / 1e6).toFixed(1));
