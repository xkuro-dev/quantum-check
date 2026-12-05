import fs from 'fs';
const css = fs.readFileSync('fonts/g.css', 'utf8'); const blocks = css.split('/* ').filter(b => b.startsWith('latin */'));
let out = '', got = {};
for (const b of blocks) { const fam = b.match(/font-family: '([^']+)'/)[1], w = b.match(/font-weight: (\d+)/)[1], url = b.match(/url\((https:[^)]+)\)/)[1];
  const name = fam.replace(/ /g, '') + '.woff2'; if (!got[url]) { fs.writeFileSync('fonts/' + name, Buffer.from(await (await fetch(url)).arrayBuffer())); got[url] = name }
  out += `@font-face{font-family:'${fam}';font-style:normal;font-weight:${w};font-display:swap;src:url(fonts/${got[url]}) format('woff2')}\n` }
fs.writeFileSync('fonts/fonts.css', out); console.log(Object.values(got).join(' '), out.split('\n').length - 1, 'faces');
