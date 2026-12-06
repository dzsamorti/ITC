/* ITC – nem görgetős, nézetváltós weboldal */
(function () {
  'use strict';

  /* ---- Elérhetőségek: ezeket írja át a valós adatokra ---- */
  /* Ide érkeznek az űrlapon küldött üzenetek (az oldalon nem jelenik meg) */
  var CONTACT = {
    email: 'info@itctrade.eu'
  };

  /* Impresszum adatai (Kapcsolat → Impresszum). Az üresen hagyott mezők helyén „—” jelenik meg. */
  var COMPANY = {
    name: 'ITC Trade Kft.',
    seat: '1137 Budapest, Radnóti Miklós utca 38.',
    email: 'info@itctrade.eu',
    regno: '',
    court: 'Fővárosi Törvényszék Cégbírósága',
    tax: '',
    rep: '',
    host: ''
  };

  var VIEWS = ['home', 'about', 'services', 'news', 'contact', 'legal'];
  var LEGAL = ['impresszum', 'adatkezeles'];
  var SERVICES = ['export', 'sanctions', 'fta'];
  /* A szolgáltatások önálló aloldalai (saját cím a Google számára): exportellenorzes.html stb.
     Az oldalakat a  node build-pages.js  készíti el az index.html-ből. */
  var PAGES = { export: 'exportellenorzes', sanctions: 'szankciok', fta: 'ellatasi-lanc' };
  var DICT = window.ITC_I18N;
  var body = document.body;
  var lang = 'hu';
  var current = null;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var t = function (key) { var v = DICT[lang][key]; return v === undefined ? DICT.hu[key] : v; };

  /* ================= Nyelv ================= */
  function detectLang() {
    /* Az oldal mindig magyarul nyílik; angolra a nyelvválasztóval vagy ?lang=en címmel lehet váltani */
    return /[?&]lang=en\b/.test(location.search) ? 'en' : 'hu';
  }

  function applyLang(next) {
    lang = DICT[next] ? next : 'hu';
    document.documentElement.lang = lang;
    applyMeta();

    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.dataset.i18nHtml); });
    $$('[data-i18n-list]').forEach(function (el) {
      el.innerHTML = '';
      t(el.dataset.i18nList).forEach(function (item) {
        var li = document.createElement('li');
        li.textContent = item;
        el.appendChild(li);
      });
    });
    $$('[data-i18n-tags]').forEach(function (el) {
      el.innerHTML = '';
      t(el.dataset.i18nTags).forEach(function (tag, i) {
        if (i) {
          var sep = document.createElement('span');
          sep.className = 'sep';
          sep.setAttribute('aria-hidden', 'true');
          sep.textContent = '|';
          el.appendChild(sep);
          el.appendChild(document.createTextNode('​'));   /* itt törhet a sor, ha nem fér ki */
        }
        var item = document.createElement('span');
        item.className = 'tag';                 /* egy címke nem törik két sorba */
        item.textContent = tag;
        el.appendChild(item);
      });
    });
    $$('[data-i18n-attr]').forEach(function (el) {
      el.dataset.i18nAttr.split(';').forEach(function (pair) {
        var p = pair.split(':');
        el.setAttribute(p[0], t(p[1]));
      });
    });
    $('#main-nav').setAttribute('aria-label', t('nav.label'));

    $('.lang__current').textContent = lang.toUpperCase();
    $$('[data-lang]').forEach(function (b) {
      b.setAttribute('aria-current', b.dataset.lang === lang ? 'true' : 'false');
    });
    measureCards();
    if (typeof renderImprint === 'function') renderImprint();
    if (typeof fitPanels === 'function' && current === 'services') fitPanels();
  }

  /* Az aloldalakon saját cím és leírás (a böngésző fülén és a Google-ben is) */
  function pageFromPath() {
    var slug = location.pathname.replace(/\/+$/, '').split('/').pop().replace(/\.html$/, '');
    for (var id in PAGES) if (PAGES[id] === slug) return id;
    return null;
  }
  function applyMeta() {
    var r = parseHash();
    var page = r.view === 'services' && pageFromPath() ? (SERVICES.indexOf(r.sub) > -1 ? r.sub : pageFromPath()) : null;
    document.title = t(page ? 'page.' + page + '.title' : 'meta.title');
    $('meta[name="description"]').setAttribute('content', t(page ? 'page.' + page + '.description' : 'meta.description'));
  }

  /* Nyelvválasztó */
  var langBtn = $('.lang__btn');
  var langMenu = $('#lang-menu');
  function toggleLangMenu(open) {
    langMenu.hidden = !open;
    langBtn.setAttribute('aria-expanded', String(open));
  }
  langBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    toggleLangMenu(langMenu.hidden);
    if (!langMenu.hidden) $('[data-lang="' + lang + '"]', langMenu).focus();
  });
  $$('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      applyLang(b.dataset.lang);
      toggleLangMenu(false);
      langBtn.focus();
    });
  });
  document.addEventListener('click', function (e) {
    if (!langMenu.hidden && !e.target.closest('.lang')) toggleLangMenu(false);
    if (body.classList.contains('menu-open') && !e.target.closest('.main-nav, .menu-toggle')) setMenu(false);
  });

  /* ================= Mobil menü ================= */
  var menuBtn = $('.menu-toggle');
  function setMenu(open) {
    body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  menuBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    setMenu(!body.classList.contains('menu-open'));
  });

  /* ================= Nézetváltás (hash-alapú) ================= */
  function parseHash() {
    /* aloldal (pl. /szankciok) hash nélkül: a megfelelő szolgáltatás nyílik meg */
    if (!location.hash.replace(/^#\/?/, '') && pageFromPath()) return { view: 'services', sub: pageFromPath() };
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    /* az Impresszum és az Adatkezelési tájékoztató a Kapcsolat aloldalai */
    if (parts[0] === 'contact' && LEGAL.indexOf(parts[1]) > -1) return { view: 'legal', sub: parts[1] };
    var view = VIEWS.indexOf(parts[0]) > -1 && parts[0] !== 'legal' ? parts[0] : 'home';
    return { view: view, sub: parts[1] || '' };
  }

  function route() {
    var r = parseHash();
    var changed = r.view !== current;
    var initial = current === null;

    applyMeta();
    if (changed) {
      $$('.view').forEach(function (v) {
        var on = v.dataset.view === r.view;
        v.classList.toggle('is-active', on);
        if (on) v.removeAttribute('inert'); else v.setAttribute('inert', '');
      });
      $$('[data-nav]').forEach(function (a) {
        if (a.dataset.nav === (r.view === 'legal' ? 'contact' : r.view)) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
      body.classList.toggle('is-home', r.view === 'home');
      /* telefonon görgethető főoldal: visszatéréskor mindig a tetején kezdődjön */
      var homeView = $('.view--home');
      if (homeView && r.view === 'home') homeView.scrollTop = 0;
      body.dataset.view = r.view;
      current = r.view;
    }

    if (r.view === 'services') selectService(SERVICES.indexOf(r.sub) > -1 ? r.sub : (changed ? 'export' : null));
    if (r.view === 'services' && changed) { fitPanels(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPanels); }
    if (r.view === 'contact' && SERVICES.indexOf(r.sub) > -1) $('#f-topic').value = r.sub;
    if (r.view === 'legal') selectLegal(r.sub || 'impresszum');

    setMenu(false);
    toggleLangMenu(false);
    if (modal.open) modal.close();

    if (changed && !initial) {
      var heading = $('.view.is-active [tabindex="-1"]');
      if (heading) setTimeout(function () { heading.focus({ preventScroll: true }); }, 60);
    }
    /* biztosíték: a dokumentum sosem gördül el */
    window.scrollTo(0, 0);
  }

  /* ================= Szolgáltatás-fülek ================= */
  var tabs = $$('[data-service]');
  function selectService(id, focus) {
    if (!id) return;
    tabs.forEach(function (tab) {
      var on = tab.dataset.service === id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus();
    });
    $$('[data-panel]').forEach(function (p) {
      var on = p.dataset.panel === id;
      p.hidden = !on;
      p.classList.toggle('is-active', on);
      if (on) p.scrollTop = 0;
    });
  }
  /* A szolgáltatás-panelek tartalma görgetés nélkül férjen el: ha nem fér ki, a betűméretet
     (--ps) lépésenként kicsinyítjük, legfeljebb 72%-ig. Mindhárom panelre közös érték. */
  function fitPanels() {
    var panels = $$('[data-panel]');
    if (!panels.length) return;
    var box = panels[0].parentElement;
    box.style.setProperty('--ps', '1');
    if (window.innerWidth <= 820 || window.innerHeight <= 520 || current !== 'services') return;
    var mores = $$('.panel__more');
    mores.forEach(function (m) { m.style.display = 'none'; });
    var saved = panels.map(function (p) { return p.hidden; });
    panels.forEach(function (p) { p.hidden = false; p.style.position = 'absolute'; p.style.inset = '0'; p.style.visibility = 'hidden'; });
    var fits = function () { return panels.every(function (p) { return p.scrollHeight <= p.clientHeight + 1; }); };
    var ps = 1;
    while (!fits() && ps > 0.72) {
      ps = Math.round((ps - 0.02) * 100) / 100;
      box.style.setProperty('--ps', String(ps));
    }
    panels.forEach(function (p, i) { p.hidden = saved[i]; p.style.position = ''; p.style.inset = ''; p.style.visibility = ''; });
    mores.forEach(function (m) { m.style.display = ''; });
  }
  window.addEventListener('resize', function () { if (current === 'services') fitPanels(); });

  /* Fülváltáskor a cím: az aloldalakon a másik szolgáltatás aloldala, a főoldalon #services/… */
  function setServiceUrl(id) {
    if (pageFromPath() && location.protocol.indexOf('http') === 0) history.replaceState(null, '', PAGES[id]);
    else history.replaceState(null, '', '#services/' + id);
    applyMeta();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () {
      selectService(tab.dataset.service);
      setServiceUrl(tab.dataset.service);
    });
    tab.addEventListener('keydown', function (e) {
      var dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      var idx = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : dir ? (i + dir + tabs.length) % tabs.length : -1;
      if (idx < 0) return;
      e.preventDefault();
      selectService(tabs[idx].dataset.service, true);
      setServiceUrl(tabs[idx].dataset.service);
    });
  });

  /* ================= Impresszum és adatkezelés ================= */
  var legalTabs = $$('[data-legal]');
  function selectLegal(id, focus) {
    legalTabs.forEach(function (tab) {
      var on = tab.dataset.legal === id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus();
    });
    $$('[data-legal-panel]').forEach(function (p) {
      var on = p.dataset.legalPanel === id;
      p.hidden = !on;
      p.classList.toggle('is-active', on);
      if (on) p.scrollTop = 0;
    });
  }
  legalTabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () {
      selectLegal(tab.dataset.legal);
      history.replaceState(null, '', '#contact/' + tab.dataset.legal);
    });
    tab.addEventListener('keydown', function (e) {
      var dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      var next = legalTabs[(i + dir + legalTabs.length) % legalTabs.length];
      selectLegal(next.dataset.legal, true);
      history.replaceState(null, '', '#contact/' + next.dataset.legal);
    });
  });

  function renderImprint() {
    var list = $('#imprint');
    if (!list) return;
    list.innerHTML = '';
    [['name', 'legal.f.name'], ['seat', 'legal.f.seat'], ['email', 'legal.f.email'], ['regno', 'legal.f.regno'],
     ['court', 'legal.f.court'], ['tax', 'legal.f.tax'], ['rep', 'legal.f.rep'], ['host', 'legal.f.host']].forEach(function (f) {
      var dt = document.createElement('dt');
      dt.textContent = t(f[1]);
      var dd = document.createElement('dd');
      var v = COMPANY[f[0]];
      if (v && f[0] === 'email') {
        var a = document.createElement('a');
        a.href = 'mailto:' + v;
        a.textContent = v;
        dd.appendChild(a);
      } else if (v) {
        dd.textContent = v;
      } else {
        dd.textContent = '—';
        dd.className = 'is-empty';
      }
      list.appendChild(dt);
      list.appendChild(dd);
    });
  }

  /* ================= Cikk-olvasó ================= */
  var modal = $('#article-modal');
  $$('[data-article]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.dataset.article;
      $('#modal-tag').textContent = t('news.' + id + '.tag');
      $('#modal-title').textContent = t('news.' + id + '.title');
      $('#modal-body').innerHTML = t('news.' + id + '.body');
      modal.showModal();
      modal.scrollTop = 0;
    });
  });
  $('[data-close]', modal).addEventListener('click', function () { modal.close(); });
  modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });

  /* ================= Kapcsolat ================= */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  var form = $('.contact-form');
  var note = $('.form-note', form);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    if (!form.checkValidity()) {
      note.textContent = t('form.invalid');
      note.classList.add('is-error');
      var bad = $(':invalid', form);
      if (bad) bad.focus();
      return;
    }
    var topicLabel = form.topic.options[form.topic.selectedIndex].text;
    var subject = 'ITC – ' + t('form.subject') + ': ' + topicLabel;
    var text = [
      t('form.name') + ': ' + d.get('name'),
      t('form.company') + ': ' + (d.get('company') || '-'),
      t('form.email') + ': ' + d.get('email'),
      t('form.topic') + ': ' + topicLabel,
      '',
      d.get('message')
    ].join('\n');
    window.location.href = 'mailto:' + CONTACT.email +
      '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
    note.classList.remove('is-error');
    note.textContent = t('form.success');
  });
  form.addEventListener('input', function () {
    if (note.classList.contains('is-error')) {
      note.classList.remove('is-error');
      note.textContent = t('form.note');
    }
  });

  /* ================= Billentyűk ================= */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!langMenu.hidden) { toggleLangMenu(false); langBtn.focus(); }
    if (body.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
  });

  /* Görgetés tiltása a dokumentum szintjén (belső panelek görgethetők maradnak) */
  window.addEventListener('scroll', function () {
    if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
  }, { passive: true });

  /* ================= Indítás ================= */
  /* ================= Főoldali kártyák ================= */
  /* A kártyák helye a csukott (csak címes) magasságukhoz igazodik; egérrel ráállva felfelé nőnek.
     A cím és a címkék együtt egyforma magasak, így a sárga csík minden kártyán egy vonalban van. */
  var cardsBox = $('.cards');
  var compactCards = window.matchMedia('(min-width: 821px)');

  /* A kártyacímek betűmérete: ha egy cím az utolsó szava nélkül nem fér el egy sorban (pl.
     „Szankciók és kereskedelmi”), mindhárom címet annyival kisebbre vesszük, amennyivel kell, de
     legfeljebb 84%-ig; ha ennél többre lenne szükség, marad az eredeti méret. */
  function fitCardTitles() {
    cardsBox.style.setProperty('--tfs', '1');
    var titles = $$('.card__title', cardsBox);
    if (!titles.length) return;
    var cs = getComputedStyle(titles[0]);
    var probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;';
    probe.style.font = cs.font;
    probe.style.letterSpacing = cs.letterSpacing;
    probe.style.textTransform = cs.textTransform;
    document.body.appendChild(probe);
    var scale = 1;
    titles.forEach(function (t) {
      var words = t.textContent.replace(/\u00AD/g, '').trim().split(/\s+/);
      /* az utolsó szó nélküli rész egy sorba férjen, és egyetlen szó se törjön ketté */
      var parts = [words.length > 1 ? words.slice(0, -1).join(' ') : words[0]].concat(words);
      parts.forEach(function (part) {
        probe.textContent = part;
        var need = probe.getBoundingClientRect().width;
        if (need > 0 && t.clientWidth > 0) scale = Math.min(scale, (t.clientWidth - 2) / need);
      });
    });
    document.body.removeChild(probe);
    if (scale < 0.84) scale = 1;
    cardsBox.style.setProperty('--tfs', String(Math.floor(scale * 1000) / 1000));
  }

  function measureCards() {
    if (!cardsBox) return;
    fitCardTitles();
    if (!compactCards.matches) {
      /* telefonon az első kártya magassága alapján kerül úgy a kártyasor, hogy a következő kilátsszon */
      var first = $('.card', cardsBox);
      if (first) document.documentElement.style.setProperty('--peek-card', first.offsetHeight + 'px');
      return;
    }
    cardsBox.classList.add('is-measuring');
    var titleH = 0;
    $$('.card__head', cardsBox).forEach(function (el) { titleH = Math.max(titleH, el.offsetHeight); });
    if (titleH) cardsBox.style.setProperty('--title-h', titleH + 'px');
    var h = 0;
    $$('.card', cardsBox).forEach(function (c) { h = Math.max(h, c.offsetHeight); });
    cardsBox.classList.remove('is-measuring');
    if (h) cardsBox.style.setProperty('--card-h', h + 'px');
    cardsBox.classList.add('is-measuring-open');
    var openH = 0;
    $$('.card', cardsBox).forEach(function (c) { openH = Math.max(openH, c.offsetHeight); });
    cardsBox.classList.remove('is-measuring-open');
    if (openH) cardsBox.style.setProperty('--open-h', openH + 'px');
  }

  if (cardsBox) {
    window.addEventListener('resize', measureCards);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureCards);
  }

  applyLang(detectLang());
  window.addEventListener('hashchange', route);
  /* Belső linkek (logó, menü, gombok): mindig a megfelelő nézetet nyitják meg,
     akkor is, ha a böngésző vagy a beágyazó keret nem váltana magától */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var target = a.getAttribute('href');
    e.preventDefault();
    if (location.hash !== target) {
      try { history.pushState(null, '', target); } catch (err) { location.hash = target; }
    }
    route();
  });
  /* A szolgáltatás-aloldalakra mutató linkek (pl. a főoldali kártyák) újratöltés nélkül váltanak */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-page-link]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (location.protocol.indexOf('http') !== 0) return;
    e.preventDefault();
    try { history.pushState(null, '', a.getAttribute('href')); } catch (err) { location.href = a.href; return; }
    route();
  });
  window.addEventListener('popstate', route);
  route();
  requestAnimationFrame(function () { body.classList.add('is-ready'); });

  /* ================= Első megjelenés =================
     Megvárjuk a két háttérképet és a látható betűtípusokat, kimérjük a kártyákat (és a
     szolgáltatás-paneleket), és csak ezután vesszük le a takarást: az oldal egyszerre jelenik meg. */
  function whenImage(el, pseudo) {
    return new Promise(function (resolve) {
      if (!el) return resolve();
      var m = /url\(["']?(.*?)["']?\)/.exec(getComputedStyle(el, pseudo || null).backgroundImage || '');
      if (!m) return resolve();
      var img = new Image();
      img.onload = img.onerror = function () { resolve(); };
      img.src = m[1];
      if (img.decode) img.decode().then(resolve, resolve);
    });
  }
  function whenFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(['400 1em Figtree', '400 1em "Source Serif 4"', 'italic 400 1em "Source Serif 4"', '400 1em "Julius Sans One"']
      .map(function (f) { return document.fonts.load(f).catch(function () {}); }));
  }
  var revealed = false;
  function reveal() {
    if (revealed) return;
    revealed = true;
    measureCards();
    if (current === 'services') fitPanels();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { document.documentElement.classList.remove('is-loading'); });
    });
  }
  if (document.documentElement.classList.contains('is-loading')) {
    Promise.all([whenFonts(), whenImage($('.scene__photo'), '::before'), whenImage($('.scene__sky'))]).then(reveal, reveal);
    setTimeout(reveal, 3000);
  }
})();
