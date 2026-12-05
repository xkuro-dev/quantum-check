# Quantum Check

Can a quantum computer steal your Bitcoin? Paste any address and see in about 3 seconds.

**Live:** https://xkuro-dev.github.io/quantum-check/

A big enough quantum computer running Shor's algorithm could turn a Bitcoin **public key** into its private key.
It can't do that with a **hash**, and a normal address is only a hash. So the only question is whether the key
has ever been revealed on-chain. This page checks that, using public block explorer data, in your browser.

## Verdicts

- **SAFE FOR NOW** - the address (and every other address of the same key) never spent. Only a hash is on-chain.
- **EXPOSED** - the key is on-chain: this address or a sibling address of the same key spent, or it is Taproot (`bc1p...`), where the key is part of the address.
- **SATOSHI-ERA** - coins sit on a raw public key (P2PK), the way most 2009-2010 coins were paid.
- **KEY PUBLIC, EMPTY** / **UNUSED** - nothing at risk right now.

## What it checks

1. The pasted address (`1...`, `3...`, `bc1q...`, `bc1p...`) or a raw public key (hex).
2. The same key hash in its other formats: P2PKH, P2WPKH and P2SH-P2WPKH.
3. The spending input that revealed the key: single keys, and m-of-n multisig in P2SH / P2WSH.
4. Coins paid straight to the revealed key (P2PK), for both its compressed and uncompressed encoding.
5. A list of 161,126 public keys that received raw P2PK outputs in 2009-2011 (built from Blockchair output dumps, `data/p2pk/`), loaded one small shard at a time and confirmed against live chain data. It catches early addresses whose key is public even though the address never spent.

Known limits: P2PK outputs from 2012 onward are not in the list (paste the public key to check those); keys revealed off-chain (signed messages, shared xpubs) are invisible to any chain tool;
every key is briefly exposed while a spend waits in the mempool. No quantum computer can do this today. Not financial advice.

## Privacy

- One static page: `index.html` + `engine.js`. No backend, no cookies, no analytics, no wallet connect.
- Your address goes only to the public [mempool.space](https://mempool.space) API, with [blockstream.info](https://blockstream.info) as automatic backup, straight from your browser.
- The BTC price comes from mempool.space or Coinbase; no address is sent there.
- Seed phrases, private keys (WIF, hex, xprv) and xpubs are stopped in the browser before any request.
- Fonts are served from this repo.

## Sources

- Exposed supply (7.16M BTC, 35.6%; 1.71M BTC in P2PK): [census at block 975,019, Delving Bitcoin](https://delvingbitcoin.org/t/how-much-btc-sits-behind-keys-or-scripts-already-on-chain-block-975-019/3088)
- Vulnerable output types: [BIP-360](https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki), [Chaincode Labs](https://chaincode.com/bitcoin-post-quantum.pdf)
- Resource estimate: [Google Quantum AI, arXiv 2603.28846](https://arxiv.org/abs/2603.28846)

## Development

`node tools/test.mjs <address...>` runs the same engine in Node 18+. `node tools/whales.mjs` rebuilds `data/whales.json`
(the whale board) from `tools/richlist.txt`, gently and resumably.

Built by [@x_Kuro_](https://x.com/x_Kuro_) with AI. MIT license.
