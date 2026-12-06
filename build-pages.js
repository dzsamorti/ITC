// A szolgáltatások önálló aloldalai a Google számára:
//   exportellenorzes.html, szankciok.html, ellatasi-lanc.html  (címük: itctrade.eu/exportellenorzes stb.)
// Mindegyik az index.html másolata, saját címmel, leírással, főcímmel és részletes szöveggel,
// és megnyitáskor a megfelelő szolgáltatás látszik. A sitemap.xml-t is frissíti.
//
// Bármilyen szerkesztés után (szöveg, stílus, programkód) elég ezt futtatni:
//   node build-pages.js
// Ez előbb lefuttatja a prerender.js-t és a stamp-assets.js-t is, majd elkészíti az aloldalakat.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = __dirname;
require('./prerender.js');
require('./stamp-assets.js');

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/i18n.js'), 'utf8'), ctx);
const HU = ctx.window.ITC_I18N.hu;
const SITE = 'https://itctrade.eu/';
const PAGES = [
  { id: 'export', slug: 'exportellenorzes', service: 'Exportellenőrzés és dual-use termékbesorolás' },
  { id: 'sanctions', slug: 'szankciok', service: 'Szankciós megfelelés és partnerszűrés' },
  { id: 'fta', slug: 'ellatasi-lanc', service: 'Ellátási lánc kockázatkezelés és beszállítói átvilágítás' }
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const get = (k) => { if (!(k in HU)) throw new Error('Hiányzó kulcs: ' + k); return HU[k]; };
const base = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

function swap(html, from, to, label) {
  const n = typeof from === 'string' ? html.split(from).length - 1 : (html.match(new RegExp(from.source, 'g')) || []).length;
  if (n !== 1) throw new Error(`${label}: ${n} találat (1 kellene)`);
  return html.replace(from, to);
}

for (const p of PAGES) {
  const url = SITE + p.slug;
  const title = get(`page.${p.id}.title`);
  const desc = get(`page.${p.id}.description`);
  let h = base;

  // Fej: cím, leírás, kanonikus cím, megosztási előnézet
  h = swap(h, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`, 'title');
  h = swap(h, /(<meta name="description" content=")[^"]*(")/, `$1${esc(desc)}$2`, 'description');
  h = swap(h, '<link rel="canonical" href="https://itctrade.eu/">', `<link rel="canonical" href="${url}">`, 'canonical');
  h = swap(h, '<meta property="og:url" content="https://itctrade.eu/">', `<meta property="og:url" content="${url}">`, 'og:url');
  h = swap(h, /(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`, 'og:title');
  h = swap(h, /(<meta property="og:description" content=")[^"]*(")/, `$1${esc(desc)}$2`, 'og:description');

  // Strukturált adat: a szolgáltatás és a morzsamenü
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Service', name: p.service, description: desc, url, serviceType: p.service,
        provider: { '@type': 'ProfessionalService', name: 'itctrade', legalName: 'ITC Trade Kft.', url: SITE },
        areaServed: ['HU', 'EU'], availableLanguage: ['hu', 'en'] },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Főoldal', item: SITE },
        { '@type': 'ListItem', position: 2, name: p.service, item: url } ] }
    ]
  };
  h = swap(h, '  <meta name="theme-color"', `  <script type="application/ld+json">\n  ${JSON.stringify(ld)}\n  </script>\n  <meta name="theme-color"`, 'ld+json');

  // Kezdő nézet: a szolgáltatások, a megfelelő füllel
  h = swap(h, '<body class="is-home">', `<body data-page="${p.id}" data-view="services">`, 'body');
  h = swap(h, 'class="view view--home is-active" data-view="home"', 'class="view view--home" data-view="home" inert', 'home view');
  h = swap(h, /<section class="view" data-view="services"([^>]*?) inert>/, '<section class="view is-active" data-view="services"$1>', 'services view');

  // Egyetlen főcím (h1) az oldalon: a szolgáltatás neve; a főoldali szlogen bekezdés lesz
  h = swap(h, /<h1 class="hero__title"([^>]*)>([\s\S]*?)<\/h1>/, '<p class="hero__title"$1>$2</p>', 'hero h1');
  h = swap(h, new RegExp(`(data-panel="${p.id}"[^>]*>\\s*)<h3 class="panel__title"([^>]*)>([\\s\\S]*?)</h3>`),
    '$1<h1 class="panel__title"$2>$3</h1>', 'panel h1');

  // Fülek és panelek állapota
  for (const id of PAGES.map((x) => x.id)) {
    const on = id === p.id;
    h = swap(h, new RegExp(`(<button class="tab"[^>]*?) aria-selected="(?:true|false)"( tabindex="-1")?([^>]*data-service="${id}")`),
      `$1 aria-selected="${on}"${on ? '' : ' tabindex="-1"'}$3`, 'tab ' + id);
    h = swap(h, new RegExp(`<div class="panel glass(?: is-active)?"([^>]*data-panel="${id}")( hidden)?>`),
      `<div class="panel glass${on ? ' is-active' : ''}"$1${on ? '' : ' hidden'}>`, 'panel ' + id);
    // Részletes leírás a gomb alatt
    h = swap(h, new RegExp(`(href="#contact/${id}">[\\s\\S]*?</a>)`),
      `$1\n              <div class="panel__more" data-i18n-html="svc.${id}.more">${get(`svc.${id}.more`)}</div>`, 'more ' + id);
  }

  fs.writeFileSync(path.join(root, p.slug + '.html'), h);
  console.log(p.slug + '.html', Math.round(h.length / 1024) + ' KB');
}

// Oldaltérkép
const today = new Date().toISOString().slice(0, 10);
const urls = [SITE].concat(PAGES.map((p) => SITE + p.slug));
fs.writeFileSync(path.join(root, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`).join('\n') + '\n</urlset>\n');
console.log('sitemap.xml', urls.length + ' cím');
