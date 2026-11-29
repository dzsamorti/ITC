// Verziószám a CSS és JS hivatkozásokra az index.html-ben (pl. css/style.css?v=3f9a1c2b).
// A szerver ezeket napokig gyorsítótárazza; a tartalomból számolt verzió miatt a böngésző
// minden módosítás után azonnal az új fájlt tölti le. Szerkesztés után futtasd:  node stamp-assets.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = __dirname;
const file = path.join(root, 'index.html');
let html = fs.readFileSync(file, 'utf8');

for (const asset of ['css/style.css', 'js/i18n.js', 'js/main.js']) {
  const v = crypto.createHash('md5').update(fs.readFileSync(path.join(root, asset))).digest('hex').slice(0, 8);
  const re = new RegExp(`((?:href|src)=")${asset.replace(/[.\/]/g, '\\$&')}(?:\\?v=[0-9a-f]+)?(")`, 'g');
  const before = html;
  html = html.replace(re, `$1${asset}?v=${v}$2`);
  if (html === before && !html.includes(`${asset}?v=${v}`)) throw new Error('Nem található hivatkozás: ' + asset);
  console.log(asset + '?v=' + v);
}
fs.writeFileSync(file, html);
