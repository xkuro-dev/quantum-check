// node tools/whales.mjs [maxPages] -> data/whales.json. Gentle: one request at a time, resumable (data/whales.partial.json).
import * as E from '../engine.js'; import fs from 'fs';
E.useApi(1); // blockstream.info first for bulk work, mempool.space as backup
const maxPages = +process.argv[2] || 40;
const list = fs.readFileSync(new URL('./richlist.txt', import.meta.url), 'utf8').split(/\s+/).filter(Boolean);
const PART = new URL('../data/whales.partial.json', import.meta.url);
const done = fs.existsSync(PART) ? JSON.parse(fs.readFileSync(PART, 'utf8')) : {};
for (const a of list) {
  if (done[a]) continue;
  try { const r = await E.check(a, { maxPages });
    done[a] = { address: a, type: r.type, balance: r.balance, spent: r.spent, verdict: r.verdict, reason: r.reason,
      reveal: r.reveal ? { kind: r.reveal.kind, m: r.reveal.m, n: r.reveal.n, keys: r.reveal.keys.length } : null,
      revealedAt: r.revealedIn ? r.revealedIn.time : null, p2pk: r.p2pk ? r.p2pk.balance : 0 };
    fs.writeFileSync(PART, JSON.stringify(done)); console.log(a.slice(0, 10), r.verdict, (r.balance / 1e8).toFixed(0), E.apiHost());
  } catch (e) { console.log(a.slice(0, 10), 'ERR', e.message) }
  await new Promise(z => setTimeout(z, 600));
}
let price = 0; try { price = (await (await fetch('https://mempool.space/api/v1/prices')).json()).USD } catch {}
const out = Object.values(done).filter(x => x.balance > 0).sort((x, y) => y.balance - x.balance);
fs.writeFileSync(new URL('../data/whales.json', import.meta.url), JSON.stringify({ asOf: new Date().toISOString(), priceUSD: price, list: out }));
const ex = out.filter(x => x.verdict === 'EXPOSED'); console.log('DONE', out.length, '/', list.length, 'exposed', ex.length, 'btc', (ex.reduce((s, x) => s + x.balance, 0) / 1e8).toFixed(0), 'of', (out.reduce((s, x) => s + x.balance, 0) / 1e8).toFixed(0));
