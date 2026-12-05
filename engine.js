// Quantum Check engine: works in the browser and in Node 18+ (uses global fetch and crypto.subtle).
// Reads public data from mempool.space only. No keys, no signing, nothing stored.
export const API = 'https://mempool.space/api';
// Same Esplora API, used automatically if mempool.space is down, slow or rate-limits us.
export const APIS = [API, 'https://blockstream.info/api'];
let apiIdx = 0;
export const apiHost = () => new URL(APIS[apiIdx]).host;

// ---------- bytes ----------
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
const unhex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
const cat = (...a) => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length } return o };
export async function sha256(b) { return new Uint8Array(await crypto.subtle.digest('SHA-256', b)) }

// ---------- RIPEMD-160 (public domain style compact implementation) ----------
export function ripemd160(msg) {
  const rl = [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,7,4,13,1,10,6,15,3,12,0,9,5,2,14,11,8,3,10,14,4,9,15,8,1,2,7,0,6,13,11,5,12,1,9,11,10,0,8,12,4,13,3,7,15,14,5,6,2,4,0,5,9,7,12,2,10,14,1,3,8,11,6,15,13];
  const rr = [5,14,7,0,9,2,11,4,13,6,15,8,1,10,3,12,6,11,3,7,0,13,5,10,14,15,8,12,4,9,1,2,15,5,1,3,7,14,6,9,11,8,12,2,10,0,4,13,8,6,4,1,3,11,15,0,5,12,2,13,9,7,10,14,12,15,10,4,1,5,8,7,6,2,13,14,0,3,9,11];
  const sl = [11,14,15,12,5,8,7,9,11,13,14,15,6,7,9,8,7,6,8,13,11,9,7,15,7,12,15,9,11,7,13,12,11,13,6,7,14,9,13,15,14,8,13,6,5,12,7,5,11,12,14,15,14,15,9,8,9,14,5,6,8,6,5,12,9,15,5,11,6,8,13,12,5,12,13,14,11,8,5,6];
  const sr = [8,9,9,11,13,15,15,5,7,7,8,11,14,14,12,6,9,13,15,7,12,8,9,11,7,7,12,7,6,15,13,11,9,7,15,11,8,6,6,14,12,13,5,14,13,13,7,5,15,5,8,11,14,14,6,14,6,9,12,9,12,5,15,8,8,5,12,9,12,5,14,6,8,13,6,5,15,13,11,11];
  const KL = [0x00000000,0x5a827999,0x6ed9eba1,0x8f1bbcdc,0xa953fd4e], KR = [0x50a28be6,0x5c4dd124,0x6d703ef3,0x7a6d76e9,0x00000000];
  const f = (j, x, y, z) => j < 16 ? x ^ y ^ z : j < 32 ? (x & y) | (~x & z) : j < 48 ? (x | ~y) ^ z : j < 64 ? (x & z) | (y & ~z) : x ^ (y | ~z);
  const rol = (x, n) => (x << n) | (x >>> (32 - n));
  const ml = msg.length, padLen = ((ml + 8) >> 6 << 6) + 64;
  const m = new Uint8Array(padLen); m.set(msg); m[ml] = 0x80;
  const bits = ml * 8; m[padLen - 8] = bits & 255; m[padLen - 7] = (bits >>> 8) & 255; m[padLen - 6] = (bits >>> 16) & 255; m[padLen - 5] = (bits >>> 24) & 255;
  let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
  for (let o = 0; o < padLen; o += 64) {
    const X = []; for (let i = 0; i < 16; i++) X[i] = m[o + i * 4] | (m[o + i * 4 + 1] << 8) | (m[o + i * 4 + 2] << 16) | (m[o + i * 4 + 3] << 24);
    let al = h0, bl = h1, cl = h2, dl = h3, el = h4, ar = h0, br = h1, cr = h2, dr = h3, er = h4;
    for (let j = 0; j < 80; j++) {
      let t = (rol((al + f(j, bl, cl, dl) + X[rl[j]] + KL[j >> 4]) | 0, sl[j]) + el) | 0;
      al = el; el = dl; dl = rol(cl, 10); cl = bl; bl = t;
      t = (rol((ar + f(79 - j, br, cr, dr) + X[rr[j]] + KR[j >> 4]) | 0, sr[j]) + er) | 0;
      ar = er; er = dr; dr = rol(cr, 10); cr = br; br = t;
    }
    const t = (h1 + cl + dr) | 0; h1 = (h2 + dl + er) | 0; h2 = (h3 + el + ar) | 0; h3 = (h4 + al + br) | 0; h4 = (h0 + bl + cr) | 0; h0 = t;
  }
  const out = new Uint8Array(20); [h0, h1, h2, h3, h4].forEach((h, i) => { out[i * 4] = h & 255; out[i * 4 + 1] = (h >>> 8) & 255; out[i * 4 + 2] = (h >>> 16) & 255; out[i * 4 + 3] = (h >>> 24) & 255 });
  return out;
}
export async function hash160(b) { return ripemd160(await sha256(b)) }

// ---------- base58check ----------
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
async function b58decode(s) {
  let n = 0n; for (const c of s) { const i = B58.indexOf(c); if (i < 0) return null; n = n * 58n + BigInt(i) }
  let h = n.toString(16); if (h.length % 2) h = '0' + h;
  let b = n === 0n ? new Uint8Array(0) : unhex(h); let z = 0; while (s[z] === '1') z++;
  b = cat(new Uint8Array(z), b); if (b.length < 5) return null;
  const body = b.slice(0, -4), chk = await sha256(await sha256(body));
  for (let i = 0; i < 4; i++) if (chk[i] !== b[b.length - 4 + i]) return null;
  return body;
}
async function b58encode(body) {
  const chk = (await sha256(await sha256(body))).slice(0, 4), b = cat(body, chk);
  let n = BigInt('0x' + (hex(b) || '0')), s = ''; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n }
  for (const x of b) { if (x === 0) s = '1' + s; else break } return s;
}

// ---------- bech32 / bech32m (BIP173 / BIP350) ----------
const CH = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
function polymod(v) { const G = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3]; let c = 1; for (const x of v) { const b = c >> 25; c = ((c & 0x1ffffff) << 5) ^ x; for (let i = 0; i < 5; i++) if ((b >> i) & 1) c ^= G[i] } return c }
const hrpx = h => [...[...h].map(c => c.charCodeAt(0) >> 5), 0, ...[...h].map(c => c.charCodeAt(0) & 31)];
function conv(data, from, to, pad) { let acc = 0, bits = 0; const out = [], max = (1 << to) - 1; for (const v of data) { acc = (acc << from) | v; bits += from; while (bits >= to) { bits -= to; out.push((acc >> bits) & max) } } if (pad) { if (bits) out.push((acc << (to - bits)) & max) } else if (bits >= from || ((acc << (to - bits)) & max)) return null; return out }
function bech32decode(s) {
  s = s.toLowerCase(); const p = s.lastIndexOf('1'); if (p < 1 || s.length > 90) return null;
  const hrp = s.slice(0, p), d = [...s.slice(p + 1)].map(c => CH.indexOf(c)); if (d.some(x => x < 0) || d.length < 6) return null;
  const pm = polymod([...hrpx(hrp), ...d]); const ver = d[0];
  if (!((ver === 0 && pm === 1) || (ver > 0 && pm === 0x2bc830a3))) return null;
  const prog = conv(d.slice(1, -6), 5, 8, false); if (!prog) return null;
  return { hrp, ver, prog: new Uint8Array(prog) };
}
function bech32encode(hrp, ver, prog) {
  const d = [ver, ...conv(prog, 8, 5, true)], c = ver === 0 ? 1 : 0x2bc830a3;
  const pm = polymod([...hrpx(hrp), ...d, 0, 0, 0, 0, 0, 0]) ^ c;
  return hrp + '1' + [...d, ...[0, 1, 2, 3, 4, 5].map(i => (pm >> 5 * (5 - i)) & 31)].map(x => CH[x]).join('');
}

// ---------- address parsing ----------
export const TYPES = { P2PKH: 'legacy', P2SH: 'script', P2WPKH: 'native segwit', P2WSH: 'segwit script', P2TR: 'taproot', P2PK: 'raw public key' };
export async function parse(input) {
  const s = input.trim();
  if (/^(02|03)[0-9a-fA-F]{64}$/.test(s) || /^04[0-9a-fA-F]{128}$/.test(s)) return { type: 'P2PK', pubkey: s.toLowerCase(), input: s };
  if (/^[13]/.test(s)) { const b = await b58decode(s); if (!b || b.length !== 21) return null; if (b[0] === 0) return { type: 'P2PKH', address: s, h160: b.slice(1) }; if (b[0] === 5) return { type: 'P2SH', address: s, h160: b.slice(1) }; return null }
  if (/^bc1/i.test(s)) { if (s !== s.toLowerCase() && s !== s.toUpperCase()) return null; const d = bech32decode(s); if (!d || d.hrp !== 'bc') return null; const a = s.toLowerCase();
    if (d.ver === 0 && d.prog.length === 20) return { type: 'P2WPKH', address: a, h160: d.prog };
    if (d.ver === 0 && d.prog.length === 32) return { type: 'P2WSH', address: a, prog: d.prog };
    if (d.ver === 1 && d.prog.length === 32) return { type: 'P2TR', address: a, pubkey: hex(d.prog) }; return null }
  return null;
}
// The same key hash spelled three ways. 1... and bc1q... share the hash; 3... wraps it in a P2SH-P2WPKH script.
export async function siblingsOfKeyHash(h160) {
  return { P2PKH: await b58encode(cat([0], h160)), P2WPKH: bech32encode('bc', 0, h160), 'P2SH-P2WPKH': await b58encode(cat([5], await hash160(cat([0, 20], h160)))) };
}

// ---------- block explorers (mempool.space, blockstream.info as backup) ----------
async function fetchT(url, ms) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { return await fetch(url, { signal: c.signal }) } finally { clearTimeout(t) } }
const sleep = ms => new Promise(z => setTimeout(z, ms));
// Each request walks the explorers from the last one that worked; the shared preference only changes on success.
export async function get(path, tries = 4) {
  let lastErr; const start = apiIdx;
  for (let i = 0; i < tries; i++) {
    const k = (start + i) % APIS.length;
    try {
      const r = await fetchT(APIS[k] + path, 5000);
      if (r.ok) { const j = await r.json(); apiIdx = k; return j }
      if (r.status === 400 || r.status === 404) throw Object.assign(new Error('api ' + r.status), { fatal: true });
      lastErr = new Error('api ' + r.status);
    } catch (e) { if (e.fatal) throw e; lastErr = e }
    if (i >= APIS.length - 1) await sleep(500 * i);
  }
  throw lastErr || new Error('network');
}
const statsOf = d => { const c = d.chain_stats, m = d.mempool_stats; return { funded: c.funded_txo_count + m.funded_txo_count, spent: c.spent_txo_count + m.spent_txo_count, balance: c.funded_txo_sum - c.spent_txo_sum + m.funded_txo_sum - m.spent_txo_sum, txs: c.tx_count + m.tx_count } };
const addStats = (a, b) => ({ funded: a.funded + b.funded, spent: a.spent + b.spent, balance: a.balance + b.balance, txs: a.txs + b.txs });
export async function addrStats(a) { return statsOf(await get('/address/' + a)) }
const p2pkHash = async pubkey => hex(await sha256(cat([pubkey.length / 2], unhex(pubkey), [0xac])));
export async function p2pkStats(pubkey) { return statsOf(await get('/scripthash/' + await p2pkHash(pubkey))) }
// Oldest confirmed payment to a raw public key (P2PK). For P2PK the key is public from that moment.
export async function p2pkFirstSeen(pubkey) {
  const txs = await get('/scripthash/' + await p2pkHash(pubkey) + '/txs');
  const t = txs.map(x => x.status && x.status.block_time).filter(Boolean); return t.length ? Math.min(...t) : null;
}

// ---------- keys: the same point has a compressed (02/03) and an uncompressed (04) spelling ----------
const P = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2Fn;
const modpow = (b, e, m) => { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n } return r };
export function bothEncodings(pk) {
  if (pk.startsWith('04')) { const y = BigInt('0x' + pk.slice(66)); return [((y & 1n) ? '03' : '02') + pk.slice(2, 66), pk] }
  const x = BigInt('0x' + pk.slice(2)), y2 = (x * x * x + 7n) % P; let y = modpow(y2, (P + 1n) / 4n, P);
  if (y * y % P !== y2) return null;                                   // not a point on secp256k1
  if ((y & 1n) !== (pk.startsWith('03') ? 1n : 0n)) y = P - y;
  return [pk, '04' + pk.slice(2) + y.toString(16).padStart(64, '0')];
}
// Every on-chain place a key can sit: raw P2PK outputs + 1... / bc1q... / 3... (P2SH-P2WPKH), for both encodings.
async function scanKey(pub) {
  const encs = bothEncodings(pub) || [pub]; let p2pk = { funded: 0, spent: 0, balance: 0, txs: 0 }, firstSeen = null; const addrs = [];
  for (const e of encs) {
    const [p, sib] = await Promise.all([p2pkStats(e), hash160(unhex(e)).then(siblingsOfKeyHash)]);
    p2pk = addStats(p2pk, p);
    if (p.funded > 0 && p.txs <= 25) { try { const f = await p2pkFirstSeen(e); if (f && (!firstSeen || f < firstSeen)) firstSeen = f } catch {} }
    const ks = Object.keys(sib), st = await Promise.all(ks.map(k => addrStats(sib[k])));
    ks.forEach((k, i) => addrs.push({ type: k + (e.startsWith('04') && encs.length > 1 ? ' (uncompressed)' : ''), address: sib[k], ...st[i] }));
  }
  return { p2pk, firstSeen, addrs };
}
// Famous keys whose coins were paid straight to the raw key; their address alone can't show that.
const KNOWN_P2PK = {
  '04678afdb0fe5548271967f1a67130b7105cd6a828e03909a67962e0ea1f61deb649f6bc3f4cef38c4f35504e51ec112de5c384df7ba0b8d578a4c702b6bf11d5f': 1231006505, // block 0 (genesis)
  '0496b538e853519c726a2c91e61ec11600ae1390813a627c66fb8be7947be63c52da7589379515d4e0a604f8141781e62294721166bf621e73a82cbf2342c858ee': 1231469665, // block 1
};
// Optional lookup of the 2009-2011 P2PK key list: fn(hash160 hex) -> compressed pubkey hex or null.
// The page and the Node tools each plug in their own loader (fetch / fs) for data/p2pk/<3 hex>.bin.
let p2pkLookup = null;
export const setP2PKLookup = fn => { p2pkLookup = fn };
async function lookupP2PK(h160) {
  if (!p2pkLookup) return null;
  let c; try { c = await p2pkLookup(hex(h160)) } catch { return null } if (!c) return null;
  for (const e of bothEncodings(c) || []) if (hex(await hash160(unhex(e))) === hex(h160)) return e;   // confirm the full hash, not just the prefix
  return null;
}
let knownH = null;
async function knownKeyFor(h160) { if (!knownH) { knownH = {}; for (const k of Object.keys(KNOWN_P2PK)) knownH[hex(await hash160(unhex(k)))] = k } return knownH[hex(h160)] || null }

// Find one input that spends from address `a` (newest first), up to maxPages of 25 txs.
export async function findSpend(a, maxPages = 6) {
  let last = '';
  for (let p = 0; p < maxPages; p++) {
    const txs = await get(`/address/${a}/txs/chain${last ? '/' + last : ''}`); if (!txs.length) return null;
    for (const t of txs) for (const v of t.vin) if (v.prevout && v.prevout.scriptpubkey_address === a) return { vin: v, txid: t.txid, time: t.status && t.status.block_time };
    last = txs[txs.length - 1].txid;
  }
  return null;
}
// Pull the revealed public key(s) / script out of a spending input. keys is always an array of hex keys.
export function revealed(vin) {
  const w = vin.witness || [], asm = vin.inner_witnessscript_asm || vin.inner_redeemscript_asm || '';
  const ms = asm.match(/^OP_PUSHNUM_(\d+) (.*) OP_PUSHNUM_(\d+) OP_CHECKMULTISIG$/);
  if (ms) { const keys = (ms[2].match(/OP_PUSHBYTES_(33|65) ([0-9a-f]+)/g) || []).map(x => x.split(' ')[1]); return { kind: 'multisig', m: +ms[1], n: +ms[3], keys } }
  const pt = vin.prevout.scriptpubkey_type;
  if (pt === 'v0_p2wpkh' || (pt === 'p2sh' && /^OP_0 OP_PUSHBYTES_20 /.test(vin.inner_redeemscript_asm || '') && w.length === 2)) return { kind: 'single', keys: [w[1]] };
  if (pt === 'p2pkh') { const k = (vin.scriptsig_asm || '').match(/OP_PUSHBYTES_(33|65) ([0-9a-f]+)$/); return k ? { kind: 'single', keys: [k[2]] } : { kind: 'script', keys: [] } }
  return { kind: 'script', keys: [] };
}

// ---------- the check ----------
export const GENESIS = '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa';
const sum = l => l.reduce((s, x) => s + x.balance, 0);
export async function check(input, { onStep = () => {}, maxPages = 6 } = {}) {
  const a = await parse(input); if (!a) return { error: 'bad-address' };
  const r = { input: a.address || a.pubkey, type: a.type, steps: [], exposedSats: 0, safeSats: 0 };
  const step = s => { r.steps.push(s); onStep(s) };

  if (a.type === 'P2PK') {
    if (!bothEncodings(a.pubkey)) return { error: 'bad-address' };
    step('Reading coins sent straight to this public key');
    step('Checking every address built from this key');
    const k = await scanKey(a.pubkey); r.p2pk = k.p2pk; r.siblings = k.addrs; r.firstSeen = k.firstSeen; r.balance = k.p2pk.balance;
    const onChain = k.p2pk.funded > 0 || k.addrs.some(s => s.spent > 0), total = k.p2pk.balance + sum(k.addrs);
    if (!onChain) { r.safeSats = total; r.verdict = total > 0 ? 'SAFE FOR NOW' : 'UNUSED'; r.reason = 'pubkey-offchain'; return r }
    r.exposedSats = total; r.reason = 'pubkey-input';
    r.verdict = k.p2pk.balance > 0 ? 'SATOSHI-ERA' : total > 0 ? 'EXPOSED' : 'KEY PUBLIC, EMPTY'; return r;
  }

  step('Reading this address from the blockchain');
  const me = await addrStats(a.address); Object.assign(r, me);
  const single = a.type === 'P2PKH' || a.type === 'P2WPKH';

  if (single) {
    step('Checking the same key under its other address formats');
    const sib = await siblingsOfKeyHash(a.h160); const others = Object.entries(sib).filter(([, x]) => x !== a.address);
    const st = await Promise.all(others.map(([, x]) => addrStats(x)));
    r.siblings = others.map(([k, x], i) => ({ type: k, address: x, ...st[i] }));
    if (me.spent === 0 && !r.siblings.some(s => s.spent > 0)) {
      // Never spent, but the key may still be public: early coins were often paid straight to the raw key (P2PK).
      let known = await knownKeyFor(a.h160);
      if (!known && p2pkLookup) { step('Checking the 2009-2011 raw public key list'); known = await lookupP2PK(a.h160) }
      if (known) {
        step('Reading coins sent straight to this public key');
        const k = await scanKey(known);
        if (k.p2pk.funded > 0) {                     // confirmed on-chain: the key has been public since those coins arrived
          r.p2pk = k.p2pk; r.firstSeen = KNOWN_P2PK[known] || k.firstSeen;
          r.siblings = k.addrs.filter(s => s.address !== a.address);
          r.exposedSats = me.balance + sum(r.siblings) + k.p2pk.balance; r.reason = 'p2pk-known';
          r.verdict = k.p2pk.balance > 0 ? 'SATOSHI-ERA' : r.exposedSats > 0 ? 'EXPOSED' : 'KEY PUBLIC, EMPTY'; return r;
        }
      }
    }
  } else r.siblings = [];

  const sibSpent = r.siblings.some(s => s.spent > 0);
  if (me.spent > 0 || sibSpent) {
    step('Finding the transaction that revealed the key');
    const from = me.spent > 0 ? a.address : r.siblings.find(s => s.spent > 0).address;
    const sp = await findSpend(from, maxPages);
    if (sp) { r.revealedIn = { txid: sp.txid, time: sp.time, from }; r.reveal = revealed(sp.vin);
      if (r.reveal.kind === 'single' && r.reveal.keys[0]) {
        step('Checking every place this key holds coins, incl. raw P2PK');
        const k = await scanKey(r.reveal.keys[0]); r.p2pk = k.p2pk;
        const seen = new Set([a.address, ...r.siblings.map(s => s.address)]);
        r.siblings = [...r.siblings, ...k.addrs.filter(s => !seen.has(s.address))];
      } }
  }
  const p2pkBal = r.p2pk ? r.p2pk.balance : 0;

  if (a.type === 'P2TR') { r.verdict = me.balance > 0 ? 'EXPOSED' : 'KEY PUBLIC, EMPTY'; r.reason = 'taproot'; r.exposedSats = me.balance; return r }
  if (me.spent > 0 || r.siblings.some(s => s.spent > 0)) {
    r.exposedSats = me.balance + sum(r.siblings) + p2pkBal;
    r.reason = me.spent > 0 ? 'spent-here' : 'spent-sibling';
    r.verdict = p2pkBal > 0 ? 'SATOSHI-ERA' : r.exposedSats > 0 ? 'EXPOSED' : 'KEY PUBLIC, EMPTY'; return r;
  }
  const sibBal = sum(r.siblings);
  if (me.funded === 0 && sibBal === 0) { r.verdict = 'UNUSED'; r.reason = 'unused'; return r }
  r.safeSats = me.balance + sibBal; r.verdict = 'SAFE FOR NOW';
  r.reason = single ? 'never-spent' : 'never-spent-script'; return r;
}
export const useApi = i => { apiIdx = i };
