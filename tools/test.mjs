import * as E from '../engine.js'; E.useApi(1);
const hx=b=>Buffer.from(b).toString('hex');
console.log('rmd("")', hx(E.ripemd160(new Uint8Array())) === '9c1185a5c5e9fc54612808977ee8f548b2258d31');
console.log('rmd(abc)', hx(E.ripemd160(new TextEncoder().encode('abc'))) === '8eb208f7e05d987a9b044a8e98c6b087f15a0bfc');
const g='04678afdb0fe5548271967f1a67130b7105cd6a828e03909a67962e0ea1f61deb649f6bc3f4cef38c4f35504e51ec112de5c384df7ba0b8d578a4c702b6bf11d5f';
const h=await E.hash160(Buffer.from(g,'hex')); console.log('genesis h160', hx(h)==='62e907b15cbf27d5425399ebf6f0fb50ebb88f18');
const s=await E.siblingsOfKeyHash(h); console.log('siblings', JSON.stringify(s));
for (const a of Object.values(s)) { const p=await E.parse(a); console.log(' parse', a.slice(0,8), p&&p.type) }
console.log('bad checksum', await E.parse('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNb'), await E.parse('bc1qgdjqv0av3q56jvd82tkdjpy7gdp9ut8tlqmgrpmv24sq90ecnvqqjwvw98'));
const b1='0496b538e853519c726a2c91e61ec11600ae1390813a627c66fb8be7947be63c52da7589379515d4e0a604f8141781e62294721166bf621e73a82cbf2342c858ee';
console.log('block1 P2PK', JSON.stringify(await E.p2pkStats(b1)));
for (const a of process.argv.slice(2)) { const r=await E.check(a); console.log(a.slice(0,10), r.verdict, r.reason, 'bal', (r.balance/1e8).toFixed(2), 'spent', r.spent, 'exp', (r.exposedSats/1e8).toFixed(2), 'sibs', (r.siblings||[]).map(x=>x.type+':'+x.spent+'/'+(x.balance/1e8).toFixed(2)).join(','), 'reveal', r.reveal?JSON.stringify({k:r.reveal.kind,m:r.reveal.m,n:r.reveal.n,keys:r.reveal.keys.length}):'-', 'p2pk', r.p2pk?(r.p2pk.balance/1e8).toFixed(2):'-', r.revealedIn?new Date(r.revealedIn.time*1000).toISOString().slice(0,10):'') }
