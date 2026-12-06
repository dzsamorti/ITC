# ITC – Nemzetközi kereskedelmi compliance tanácsadás

Statikus, **nem görgetős** weboldal. Minden menüpont (Főoldal, Az ITC-ről, Szolgáltatások,
Hírek, Kapcsolat) egy teljes képernyős nézet; a menü a nézetek között vált, az oldal nem gördül.
Kétnyelvű (magyar / angol), a nyelvválasztás a fejlécben található.

## Megnyitás

Nincs szükség build lépésre. Helyi megtekintéshez:

```bash
npx http-server -p 8080 .
# majd: http://localhost:8080
```

Bármilyen statikus tárhelyre (GitHub Pages, Netlify, saját szerver) feltölthető a mappa tartalma.

## Egyetlen fájlos változat

A `dist/index.html` az egész weboldal egyetlen fájlban: a stílus, a programkód és a háttérkép
is benne van. Dupla kattintással megnyitható bármely böngészőben, internet nélkül is működik
(a betűtípusok is benne vannak).

A szerkesztések után így készíthető el újra:

```bash
node build-single.js
```

## Frissítés a tárhelyen

A szerver a CSS- és JS-fájlokat napokig a böngészőben tárolja. Ezért a `css/` vagy `js/` fájlok
módosítása után futtasd le:

```bash
node stamp-assets.js
```

Ez az `index.html`-ben a hivatkozásokhoz verziószámot ír (pl. `css/style.css?v=dda4c78f`), így a
látogatók böngészője azonnal az új fájlokat tölti le. Utána az `index.html`-t is fel kell tölteni.

## Szolgáltatás-aloldalak (Google)

A három szolgáltatásnak saját, önálló oldala van, saját címmel és leírással a Google-találatokhoz:

| Oldal | Cím | Fájl |
| --- | --- | --- |
| Exportellenőrzés | `https://itctrade.eu/exportellenorzes` | `exportellenorzes.html` |
| Szankciók | `https://itctrade.eu/szankciok` | `szankciok.html` |
| Ellátási lánc és kockázatkezelés | `https://itctrade.eu/ellatasi-lanc` | `ellatasi-lanc.html` |

Az aloldalakat **nem kézzel kell szerkeszteni**: a `build-pages.js` készíti el őket az `index.html`-ből.
Ugyanúgy néznek ki, mint a főoldal, de megnyitáskor a megfelelő szolgáltatás látszik, és a panelben
a gomb alatt részletes leírás is van. Ezek szövege a `js/i18n.js`-ben van (`page.*.title`,
`page.*.description`, `svc.*.more`). A kiterjesztés nélküli címeket a `.htaccess` szolgálja ki.

**Bármilyen szerkesztés után** elég ezt az egyet futtatni (a `prerender.js`-t és a
`stamp-assets.js`-t is lefuttatja, és a `sitemap.xml`-t is frissíti):

```bash
node build-pages.js
```

Feltöltéskor az `index.html` mellett a három aloldalt, a `.htaccess`-t és a `sitemap.xml`-t is fel kell tölteni.

## Mit hol lehet szerkeszteni

| Mit | Hol |
| --- | --- |
| Szövegek (HU és EN) | `js/i18n.js`, utána `node prerender.js` (beírja a magyar szöveget az `index.html`-be a Google számára) |
| Az űrlap címzett e-mail-címe | `js/main.js`, a fájl elején a `CONTACT` objektum |
| Impresszum adatai (cégnév, székhely, adószám stb.) | `js/main.js`, a fájl elején a `COMPANY` objektum |
| Adatkezelési tájékoztató szövege (HU és EN) | `js/i18n.js`, `legal.privacy.body` |
| Színek, betűtípusok, méretek | `css/style.css`, a `:root` változók |
| Háttérkép | `assets/img/hero-port.webp` (és `hero-left.webp`) |
| Betűtípusok (Figtree, Source Serif 4, Julius Sans One – OFL licenc, helyben tárolva) | `assets/fonts/` |

## Keresőoptimalizálás

- Az oldal címe és leírása a `js/i18n.js` `meta.title` / `meta.description` kulcsaiban van.
- Az `index.html` fejlécében strukturált adat (schema.org ProfessionalService) és Open Graph címkék vannak.
- A `robots.txt` és a `sitemap.xml` a gyökérben van; a sitemapet a Google Search Console-ban kell beküldeni.

## Fontos teendők élesítés előtt

- **Űrlap címzettje:** `info@itctrade.eu` (a `CONTACT` objektumban); ide érkeznek az üzenetek.
- **Háttérkép:** a jelenlegi fotó a tervből van kivágva, ezért nagy kijelzőn kissé lágy.
  Érdemes azonos hangulatú, legalább 2400 px széles fotóra cserélni ugyanezen a néven.
- **Hírek:** a három cikk mintatartalom, a saját híreikre cserélhetők a `js/i18n.js`-ben.
- **Űrlap:** a küldés a látogató levelezőprogramját nyitja meg (mailto). Szerveroldali
  küldéshez (pl. Formspree, Netlify Forms) a `js/main.js` űrlapkezelőjét kell átírni.

## Közvetlen hivatkozások

Minden nézetnek saját címe van, így linkelhető és a böngésző „vissza” gombja is működik:
`/exportellenorzes`, `/szankciok`, `/ellatasi-lanc`, `#about`, `#services`, `#services/export`, `#services/sanctions`, `#services/fta`, `#news`, `#contact`, `#contact/impresszum`, `#contact/adatkezeles`.
