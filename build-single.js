// Egyetlen, önálló index.html készítése a dist/ mappába (CSS, JS és kép beágyazva).
const fs = require('fs');
const path = require('path');
const root = __dirname;
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const b64 = (f) => 'data:image/webp;base64,' + fs.readFileSync(path.join(root, f)).toString('base64');
const favicon = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(root, 'assets/favicon.svg')).toString('base64');

const css = read('css/style.css')
  .replace('url("../assets/img/hero-port.webp")', () => `url("${b64('assets/img/hero-port.webp')}")`)
  .replace('url("../assets/img/hero-left.webp")', () => `url("${b64('assets/img/hero-left.webp')}")`)
  .replace(/url\("\.\.\/assets\/fonts\/([^"]+)"\)/g, (m, f) => {
    const type = f.endsWith('.woff2') ? 'font/woff2' : 'font/ttf';
    return `url("data:${type};base64,${fs.readFileSync(path.join(root, 'assets/fonts', f)).toString('base64')}")`;
  });
if (css.includes('../assets/')) throw new Error('Maradt kép-hivatkozás a CSS-ben');
const js = read('js/i18n.js') + '\n' + read('js/main.js');

let html = read('index.html')
  .replace('<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">', `<link rel="icon" href="${favicon}" type="image/svg+xml">`)
  .replace(/  <link rel="preload" href="assets\/img\/[^"]+" as="image"[^>]*>\n/g, '')
  .replace(/  <link rel="preload" href="assets\/fonts\/[^"]+" as="font"[^>]*>\n/g, '')
  .replace(/<link rel="stylesheet" href="css\/style\.css(?:\?v=[0-9a-f]+)?">/, () => `<style>\n${css}\n</style>`)
  .replace(/<script src="js\/i18n\.js(?:\?v=[0-9a-f]+)?"><\/script>\n  <script src="js\/main\.js(?:\?v=[0-9a-f]+)?"><\/script>/, () => `<script>\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`);

// a szolgáltatás-aloldalak linkjei helyett az egyfájlos változatban a nézetek
html = html.replace(/href="exportellenorzes" data-page-link/, 'href="#services/export"')
  .replace(/href="szankciok" data-page-link/, 'href="#services/sanctions"')
  .replace(/href="ellatasi-lanc" data-page-link/, 'href="#services/fta"');

if (/(href|src)="(css|js|assets)\//.test(html)) throw new Error('Maradt külső hivatkozás');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/index.html'), html);
console.log('dist/index.html', Math.round(html.length / 1024) + ' KB');
