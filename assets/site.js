/* Сайт JEREBTSOV: язык RU/EN,
   просмотрщик коллекций, фильтр каталога, слайдер главной V2. */
(function () {
  'use strict';

  var KEY = 'jx-lang';
  var CYR = /[А-Яа-яЁё]/;
  var D = window.JX_EN || {};
  var MISS = window.JX_MISS = [];
  var lang = detectLang();

  // по умолчанию русский: выбор языка помнится только до закрытия вкладки
  function remember(l) { try { sessionStorage.setItem(KEY, l); } catch (e) {} }
  function detectLang() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    var m = location.search.match(/[?&]lang=(ru|en)\b/);
    if (m) { remember(m[1]); return m[1]; }
    try { return sessionStorage.getItem(KEY) === 'en' ? 'en' : 'ru'; } catch (e) { return 'ru'; }
  }
  function norm(s) { return s.replace(/ /g, ' ').replace(/\s+/g, ' ').trim(); }
  var LOW = null, FRX = null, FMAP = null, RX = null;
  function prep() {
    LOW = {}; FMAP = {};
    var keys = [];
    Object.keys(D).forEach(function (k) {
      LOW[k.toLowerCase()] = D[k];
      if (k.length >= 3 && k.length <= 32) { FMAP[k] = D[k]; keys.push(k); }
    });
    (window.JX_EN_FRAG || []).forEach(function (p) { FMAP[p[0]] = p[1]; keys.push(p[0]); });
    keys.sort(function (a, b) { return b.length - a.length; });
    var alts = keys.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|');
    FRX = new RegExp('(^|[^А-Яа-яЁёA-Za-z])(' + alts + ')(?=$|[^А-Яа-яЁёA-Za-z])', 'g');
    RX = (window.JX_EN_RX || []).map(function (r) { return [new RegExp(r[0], 'g'), r[1]]; });
  }
  function fallback(k) {
    if (!LOW) prep();
    var low = LOW[k.toLowerCase()];
    if (low != null) return k === k.toUpperCase() ? low.toUpperCase() : low;
    var out = k;
    RX.forEach(function (r) { out = out.replace(r[0], r[1]); });
    out = out.replace(FRX, function (m, pre, w) { return pre + FMAP[w]; });
    var upper = out.replace(/(^|[^А-Яа-яЁё])([А-ЯЁ][А-ЯЁ -]{2,})(?=$|[^А-Яа-яЁё])/g, function (m, pre, w) {
      var v = LOW[w.toLowerCase()]; return v != null ? pre + v.toUpperCase() : m;
    });
    return upper !== k ? upper : null;
  }
  function tr(s) {
    if (lang !== 'en' || !s || !CYR.test(s)) return s;
    var k = norm(s), t = D[k];
    if (t == null) t = fallback(k);
    if (t == null) { if (MISS.indexOf(k) < 0) MISS.push(k); return s; }
    if (CYR.test(t) && MISS.indexOf(k) < 0) MISS.push(k);
    var lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0];
    return lead + t + trail;
  }
  window.jxT = tr;

  function withLang(href) {
    if (lang !== 'en' || !href) return href;
    if (/^(https?:|mailto:|tel:|#|javascript:|data:)/i.test(href)) return href;
    if (!/\.html?(?:[?#]|$)/i.test(href) && href !== './' && href !== '.') return href;
    if (/[?&]lang=/.test(href)) return href;
    var i = href.indexOf('#'), hash = i >= 0 ? href.slice(i) : '', base = i >= 0 ? href.slice(0, i) : href;
    return base + (base.indexOf('?') >= 0 ? '&' : '?') + 'lang=en' + hash;
  }

  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1 };
  var ATTRS = ['alt', 'title', 'placeholder', 'aria-label', 'data-title'];
  function trElement(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute && el.getAttribute(ATTRS[i]);
      if (v && CYR.test(v)) { var t = tr(v); if (t !== v) el.setAttribute(ATTRS[i], t); }
    }
    if (el.tagName === 'A') {
      var h = el.getAttribute('href'); var nh = withLang(h);
      if (nh !== h) el.setAttribute('href', nh);
    }
    if (el.tagName === 'INPUT' && (el.type === 'submit' || el.type === 'button') && CYR.test(el.value)) el.value = tr(el.value);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!root.parentNode || !SKIP[root.parentNode.nodeName]) { var t = tr(root.nodeValue); if (t !== root.nodeValue) root.nodeValue = t; } return; }
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    trElement(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (n.nodeType === 1) return SKIP[n.nodeName] ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        return CYR.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    var n, list = [];
    while ((n = w.nextNode())) list.push(n);
    for (var i = 0; i < list.length; i++) {
      n = list[i];
      if (n.nodeType === 1) trElement(n);
      else { var tt = tr(n.nodeValue); if (tt !== n.nodeValue) n.nodeValue = tt; }
    }
  }
  function translatePage() {
    document.documentElement.lang = 'en';
    if (CYR.test(document.title)) document.title = document.title.split(' – ').map(tr).join(' – ');
    walk(document.body);
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'characterData') walk(m.target);
        else if (m.type === 'attributes') trElement(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['alt', 'title', 'placeholder', 'aria-label', 'href'] });
  }

  /* ---------- Переключатели ---------- */
  function setLangUrl(l) {
    var u = new URL(location.href);
    u.searchParams.set('lang', l);
    return u.pathname.split('/').pop() + u.search + u.hash;
  }
  function group(cls, items) {
    var g = document.createElement('div');
    g.className = 'jx-sw ' + cls;
    items.forEach(function (it) {
      var a = document.createElement('a');
      a.href = it.href; a.textContent = it.label;
      if (it.on) { a.className = 'is-on'; a.setAttribute('aria-current', 'true'); }
      if (it.click) a.addEventListener('click', it.click);
      g.appendChild(a);
    });
    return g;
  }
  function place(el, host, after) {
    if (host) { host.parentNode.replaceChild(el, host); return; }
    var inner = document.querySelector('.header__inner');
    if (!inner) return;
    if (after && after.parentNode === inner) inner.insertBefore(el, after.nextSibling);
    else inner.insertBefore(el, inner.querySelector('.burger'));
  }
  function languageLinks() {
    return group('jx-lang', [
      { label: 'RU', href: setLangUrl('ru'), on: lang === 'ru', click: function () { remember('ru'); } },
      { label: 'EN', href: setLangUrl('en'), on: lang === 'en', click: function () { remember('en'); } }
    ]);
  }
  function buildSwitches() {
    var inner = document.querySelector('.header__inner');
    if (document.documentElement.dataset.jxMain === 'v6') {
      var home = inner ? './index-v1.html' : './index.html';
      document.querySelectorAll('.jx-top__logo, .jx-header .header__logo, .jx-foot a[href^="./index.html"]').forEach(function (a) {
        a.href = withLang(home + '?hero=6');
      });
    }
    place(languageLinks(), document.querySelector('[data-jx-lang]'), inner && inner.querySelector('nav'));
  }

  function initMobileMenu() {
    const header = document.querySelector('.jx-top__in, .jx-header .header__inner');
    if (!header || !window.HTMLDialogElement) return;
    const logo = header.querySelector('.jx-top__logo, .header__logo');
    const main = header.querySelectorAll('nav a');
    if (!logo || main.length < 3) return;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'jx-menu-toggle';
    toggle.setAttribute('aria-label', lang === 'en' ? 'Open menu' : 'Открыть меню');
    toggle.setAttribute('aria-haspopup', 'dialog');
    toggle.setAttribute('aria-controls', 'jx-mobile-menu');
    toggle.setAttribute('aria-expanded', 'false');
    header.append(toggle);
    const menu = document.createElement('dialog');
    menu.id = 'jx-mobile-menu';
    menu.className = 'jx-mobile-menu';
    menu.setAttribute('aria-label', lang === 'en' ? 'Main menu' : 'Главное меню');
    menu.innerHTML = '<div class="jx-mobile-menu__bar"><button type="button" class="jx-menu-toggle" autofocus></button></div><nav></nav>';
    const close = menu.querySelector('button');
    close.setAttribute('aria-label', lang === 'en' ? 'Close menu' : 'Закрыть меню');
    close.onclick = () => menu.close();
    const home = logo.cloneNode(true);
    home.className = 'jx-mobile-menu__home';
    home.setAttribute('aria-label', lang === 'en' ? 'Home' : 'Главная');
    close.before(home, languageLinks());

    // Собираем ссылки при открытии, чтобы сохранить текущий фильтр каталога и язык.
    const nav = menu.querySelector('nav');
    function openMenu() {
      nav.replaceChildren(main[0].cloneNode(true));
      const categories = document.createElement('div');
      const sections = document.querySelectorAll('.jx-catalog-nav a');
      if (sections.length) {
        sections.forEach(a => categories.append(a.cloneNode(true)));
      } else {
        [['Стеновые панели', 'catalog.html#panels'], ['Мебель', 'catalog.html#furniture'],
         ['Проекты', 'projects.html']].forEach(([name, path]) => {
          const a = document.createElement('a');
          a.href = withLang('./JEREBTSOV_' + path);
          a.textContent = tr(name);
          categories.append(a);
        });
      }
      categories.className = 'jx-menu-catalog';
      const covers = {
        panels: './JEREBTSOV_catalog_files/p1zz33z19j1izfwufyyjm9j70ehnj54y.webp',
        furniture: './JEREBTSOV_catalog_files/lj4uezo51n1xixk7axbrikzw06pt5zas.webp',
        projects: './assets/projects/hall-1.webp'
      };
      for (const link of categories.children) {
        const key = link.hash.slice(1) || 'projects';
        if (!covers[key]) continue;
        const icon = document.createElement('span');
        if (key === 'projects') icon.className = 'jx-menu-hall';
        const img = new Image();
        img.alt = '';
        img.src = covers[key];
        icon.append(img);
        link.prepend(icon);
      }
      nav.append(categories);
      const info = document.querySelector('.jx-foot .jx-info-links');
      nav.append(main[1].cloneNode(true));
      if (info) {
        const links = info.cloneNode(true);
        const here = document.querySelector('.jx-tech-parts a[aria-current]') || document.querySelector('.info-side__nav a[aria-current]');
        if (here) {
          const active = [...links.querySelectorAll('a')].reverse().find(a => a.href === here.href);
          if (active) active.setAttribute('aria-current', 'location');
        }
        nav.append(links);
      }
      nav.append(main[2].cloneNode(true));
      toggle.setAttribute('aria-expanded', 'true');
      menu.showModal();
      menu.scrollTop = 0;
    }
    toggle.onclick = openMenu;
    menu.addEventListener('click', e => {
      if (e.target.closest('a')) menu.close();
    });
    menu.addEventListener('close', () => toggle.setAttribute('aria-expanded', 'false'));
    window.addEventListener('resize', () => {
      if (menu.open && !toggle.offsetWidth) menu.close();
    });
    document.body.append(menu);
    document.documentElement.classList.add('jx-mobile-ready');
  }

  /* ---------- Базовая шапка поверх страницы: место под неё ----------
     Вёрстка шаблона рассчитана на шапку высотой 86 px (80 px на телефоне).
     Новая шапка выше (логотип и меню в две строки), поэтому страницу сдвигаем ровно на разницу. */
  function fitOverHeader() {
    var h = document.querySelector('.jx-top--over');
    if (!h) return;
    function fit() {
      var base = window.innerWidth <= 768 ? 80 : 86;
      var extra = Math.max(0, Math.round(h.offsetHeight - base));
      document.body.style.paddingTop = extra ? extra + 'px' : '';
      document.documentElement.style.setProperty('--jx-over-pad', extra + 'px');
    }
    fit();
    window.addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  }

  function initInfoLinks() {
    if (document.documentElement.classList.contains('jx-info-side')) {
      for (const link of document.querySelectorAll('a[href*="JEREBTSOV_info"]')) {
        const url = new URL(link.href);
        url.searchParams.set('info', '1');
        link.href = url.href;
      }
    }
    // Вся техническая информация на одной странице. Не сбрасываем язык и
    // параметры URL при переходе из подвала или из мобильного меню.
    const group = document.querySelector('.info-side .jx-tech-parts');
    if (!group) return;
    const sections = [...document.querySelectorAll('.info-content > .info-section[id]')];
    if (sections.length < 2) return;
    const links = [...group.querySelectorAll('a')];
    for (const link of document.querySelectorAll('.jx-foot .jx-info-links a')) {
      if (link.pathname === location.pathname) link.href = link.hash || links[0].hash;
    }
    let current, frame = 0;
    function update() {
      frame = 0;
      const section = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
        ? sections[sections.length - 1]
        : sections.filter(el => el.getBoundingClientRect().top <= Math.min(innerHeight * .3, 112)).pop() || sections[0];
      if (current === section) return;
      current = section;
      for (const link of links) {
        const active = link.hash === '#' + section.id;
        link.classList.toggle('info-side__item--active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    update();
  }

  /* ---------- Просмотрщик: большой кадр + плитки ---------- */
  var ARROW_L = '<svg viewBox="0 0 20 60" fill="none" stroke="currentColor" stroke-width="1.1"><path d="M19 1 2 30l17 29"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 20 60" fill="none" stroke="currentColor" stroke-width="1.1"><path d="m1 1 17 29L1 59"/></svg>';

  function Viewer(root, frames, opts) {
    this.root = root; this.opts = opts || {};
    root.innerHTML =
      '<div class="jx-stage' + (this.opts.square ? ' jx-stage--square' : '') + '">' +
      '<div class="jx-stage__media"></div>' +
      '<button class="jx-stage__arrow jx-stage__arrow--prev" type="button" aria-label="Предыдущий кадр">' + ARROW_L + '</button>' +
      '<button class="jx-stage__arrow jx-stage__arrow--next" type="button" aria-label="Следующий кадр">' + ARROW_R + '</button>' +
      '<span class="jx-stage__count"></span></div>' +
      '<div class="jx-thumbs" role="tablist"></div>';
    this.media = root.querySelector('.jx-stage__media');
    this.count = root.querySelector('.jx-stage__count');
    this.thumbs = root.querySelector('.jx-thumbs');
    this.prev = root.querySelector('.jx-stage__arrow--prev');
    this.next = root.querySelector('.jx-stage__arrow--next');
    var self = this;
    this.prev.onclick = function () { self.go(self.i - 1); };
    this.next.onclick = function () { self.go(self.i + 1); };
    var sx = null;
    var stage = root.querySelector('.jx-stage');
    stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (sx == null) return;
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) self.go(self.i + (dx < 0 ? 1 : -1));
    }, { passive: true });
    this.set(frames || []);
  }
  Viewer.prototype.set = function (frames) {
    this.frames = frames; this.i = -1;
    var self = this, html = '';
    frames.forEach(function (f, k) {
      var bg = f.thumb || f.poster || (f.type === 'img' ? f.src : '');
      html += '<button type="button" class="jx-thumb" data-k="' + k + '" aria-label="' + tr(f.type === 'video' ? 'Видео' : 'Фото') + ' ' + (k + 1) + '"' +
        (bg ? ' style="background-image:url(\'' + bg + '\')"' : '') + '>' +
        (f.type === 'video' ? '<span class="jx-thumb__play"></span>' : '') + '</button>';
    });
    this.thumbs.innerHTML = html;
    this.thumbs.hidden = frames.length < 2;
    this.thumbs.querySelectorAll('.jx-thumb').forEach(function (b) {
      b.onclick = function () { self.go(+b.getAttribute('data-k')); };
    });
    this.go(0);
  };
  Viewer.prototype.go = function (k) {
    var n = this.frames.length;
    if (!n) { this.media.innerHTML = ''; return; }
    k = (k + n) % n;
    if (k === this.i) return;
    this.i = k;
    var f = this.frames[k];
    if (this.opts.square) this.root.dataset.arrows = f.arrows || 'black';
    this.media.innerHTML = '';
    if (f.type === 'video') {
      var v = document.createElement('video');
      v.controls = true; v.playsInline = true; v.muted = true; v.loop = true;
      v.setAttribute('playsinline', ''); v.preload = 'metadata';
      if (f.poster) v.poster = f.poster;
      var media = this.media;
      v.addEventListener('error', function () {
        media.innerHTML = '<div class="jx-stage__note"><span>' + tr('Это видео лежит на рабочем сайте и сюда не загрузилось.') + '</span>' +
          '<a href="https://jerebtsov.ru/projects/" target="_blank" rel="noopener">' + tr('Смотреть на jerebtsov.ru') + '</a></div>';
      });
      v.src = f.src;
      this.media.appendChild(v);
    } else {
      var img = document.createElement('img');
      // У заменённого в редакторе фото нет готового замера. Измеряем
      // обе зоны стрелок локально, только если кадр всё ещё открыт.
      if (this.opts.square && !f.arrows) img.onload = () => {
        if (!this.media.contains(img) || img.naturalWidth < .85 * img.naturalHeight) return;
        const canvas = document.createElement('canvas');
        canvas.width = 20; canvas.height = 10;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        try {
          const w = img.naturalWidth, h = img.naturalHeight;
          [.018, .898].forEach((x, i) => ctx.drawImage(img, w*x, h*.414, w*.084, h*.172, i*10, 0, 10, 10));
          const pixels = ctx.getImageData(0, 0, 20, 10).data;
          let total = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            total += .299 * pixels[i] + .587 * pixels[i+1] + .114 * pixels[i+2];
          }
          this.root.dataset.arrows = f.arrows = total / 200 < 125 ? 'white' : 'black';
        } catch { /* Для внешней картинки без доступа к пикселям остаётся контрастная обводка. */ }
      };
      img.src = f.src; img.alt = f.alt || '';
      this.media.appendChild(img);
      if (this.opts.zoom) {
        var zoom = document.createElement('button');
        zoom.type = 'button';
        zoom.className = 'jx-stage__zoom';
        zoom.setAttribute('aria-haspopup', 'dialog');
        zoom.setAttribute('aria-label', (lang === 'en' ? 'Enlarge photo ' : 'Увеличить фото ') + (k + 1));
        var opts = this.opts;
        zoom.onclick = function () { opts.zoom(f, zoom); };
        this.media.appendChild(zoom);
      }
    }
    this.count.textContent = (k + 1) + ' / ' + n;
    this.count.hidden = n < 2;
    this.prev.hidden = this.next.hidden = n < 2;
    this.thumbs.querySelectorAll('.jx-thumb').forEach(function (b, j) { b.classList.toggle('is-on', j === k); });
    var on = this.thumbs.children[k];
    if (on && on.scrollIntoView && this.thumbs.scrollWidth > this.thumbs.clientWidth) {
      this.thumbs.scrollTo({ left: on.offsetLeft - this.thumbs.clientWidth / 2 + on.clientWidth / 2, behavior: 'smooth' });
    }
  };

  function readJSON(id) {
    var el = document.getElementById(id);
    if (!el) return null;
    try { return JSON.parse(el.textContent); } catch (e) { return null; }
  }

  // Ранее выпущенные страницы без панорамы в разметке.
  function initVeneerBanner() {
    var page = /\/JEREBTSOV_col_(horses|dune)\.html$/.exec(location.pathname);
    if (!page) return;
    var main = document.querySelector('main.jx-col');
    var header = document.querySelector('header.jx-top');
    if (!main || !header || main.querySelector('.jx-veneer')) return;
    var slug = page[1];
    var maps = {
      horses: ['9555c8d7', '140a383d', 'fd0a2e51'],
      dune: ['94dd1511', '1673115a', '1e019133']
    }[slug];
    var root = './assets/' + slug + '/';
    var title = slug === 'horses' ? 'Horses' : 'Dune';
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = './assets/leaves/veneer.css?v=7d71d05a';
    css.onload = function () {
      const top = main.querySelector('.jx-col__top');
      if (!top) return;
      header.classList.remove('jx-top--photo', 'jx-top--dark-wood');
      top.insertAdjacentHTML('afterend',
        '<div class="jx-veneer jx-veneer--' + slug + ' jx-veneer--after-gallery" id="veneer" data-strength="0.75" data-angle="115">' +
        '<img src="' + root + 'wood.webp?v=' + maps[0] + '" width="3072" height="1536" alt="' + title + '" fetchpriority="high" draggable="false">' +
        '<img src="' + root + 'angle.png?v=' + maps[1] + '" alt="" hidden>' +
        '<img src="' + root + 'roughness.webp?v=' + maps[2] + '" alt="" hidden></div>');
      var light = document.createElement('script');
      light.src = './assets/leaves/veneer.js?v=13e3e1a6';
      document.head.appendChild(light);
    };
    document.head.appendChild(css);
  }

  function initCollection() {
    initVeneerBanner();
    var el = document.querySelector('[data-jx-gallery]');
    if (!el) return;
    var frames = readJSON('jx-gallery') || [];
    if (lang === 'en') frames.forEach(function (frame) {
      if (frame.src.split('?')[0] === './assets/img/wing-dimensions.svg') frame.src += '#en';
    });
    var opts = { square: true }, zoom;
    if (el.hasAttribute('data-jx-zoom')) {
      var pictures = frames.filter(function (frame) { return frame.type === 'img'; });
      zoom = makeLightbox(pictures);
      opts.zoom = function (frame, from) { zoom.open(pictures.indexOf(frame), from); };
    }
    var v = new Viewer(el, frames, opts);
    var lb = initVariants();
    document.addEventListener('keydown', function (e) {
      if ((lb && lb.open()) || (zoom && zoom.isOpen()) || e.target.closest?.('.jx-mobile-menu')) return;
      if (e.key === 'ArrowRight') v.go(v.i + 1);
      if (e.key === 'ArrowLeft') v.go(v.i - 1);
    });
  }

  /* Варианты рисунка: плитки → крупный просмотр поверх страницы */
  // общий просмотр картинок во весь экран: data = [{src, name}]
  function makeLightbox(data, packaging) {
    var box = document.createElement('div');
    box.className = 'jx-lb'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<button type="button" class="jx-lb__close" aria-label="' + tr('Закрыть') + '">×</button>' +
      '<button type="button" class="jx-lb__arrow jx-lb__arrow--prev" aria-label="' + tr('Предыдущий кадр') + '">' + ARROW_L + '</button>' +
      (packaging ? '<span class="jx-pack-stage"><img alt=""></span>' : '<img alt="">') +
      '<span class="jx-lb__name"></span>' +
      '<button type="button" class="jx-lb__arrow jx-lb__arrow--next" aria-label="' + tr('Следующий кадр') + '">' + ARROW_R + '</button>';
    document.body.appendChild(box);
    var im = box.querySelector('img'), nm = box.querySelector('.jx-lb__name'), cur = 0, last = null;
    function show(k) {
      cur = (k + data.length) % data.length;
      im.src = data[cur].src; im.alt = data[cur].name || data[cur].alt || ''; nm.textContent = data[cur].name || '';
      if (packaging) {
        const labels = data[cur].parentElement.querySelector('.jx-pack-sizes');
        const stage = im.parentElement;
        stage.querySelector('.jx-pack-sizes')?.remove();
        if (labels) stage.appendChild(labels.cloneNode(true));
        nm.textContent = labels ? tr('Габариты упаковки, мм') : '';
      }
    }
    function close() { box.hidden = true; document.documentElement.style.overflow = ''; if (last) last.focus(); }
    box.querySelector('.jx-lb__close').onclick = close;
    box.querySelector('.jx-lb__arrow--prev').onclick = function () { show(cur - 1); };
    box.querySelector('.jx-lb__arrow--next').onclick = function () { show(cur + 1); };
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(cur + 1);
      if (e.key === 'ArrowLeft') show(cur - 1);
    });
    return {
      open: function (k, from) {
        last = from || null; show(k);
        box.hidden = false; document.documentElement.style.overflow = 'hidden';
        box.querySelector('.jx-lb__close').focus();
      },
      isOpen: function () { return !box.hidden; }
    };
  }

  function initPackPhotos() {
    var buttons = Array.from(document.querySelectorAll('.jx-pack__photos button'));
    if (!buttons.length) return;
    var photos = buttons.map(function (button) { return button.querySelector('img'); });
    var viewer = makeLightbox(photos, true);
    buttons.forEach(function (button, index) {
      button.addEventListener('click', function () { viewer.open(index, button); });
    });
  }

  function initVariants() {
    var grid = document.querySelector('[data-jx-vars]');
    var data = readJSON('jx-variants');
    if (!grid || !data || !data.length) return null;
    var lb = makeLightbox(data);
    grid.querySelectorAll('.jx-var').forEach(function (b) {
      b.addEventListener('click', function () { lb.open(+b.getAttribute('data-k'), b); });
    });
    return { open: lb.isOpen };
  }

  /* ---------- Главная V2: публикации. Три вида вёрстки, выбор — классом v2-pubs--a/b/c
     или параметром ?pubs=a|b|c в адресе (для сравнения вариантов). ---------- */
  function initPubs() {
    var root = document.querySelector('[data-jx-pubs]');
    if (!root) return;
    var m = /[?&]pubs=([abc])/.exec(location.search);
    if (m) root.className = root.className.replace(/v2-pubs--[abc]/, 'v2-pubs--' + m[1]);
    var items = [].slice.call(root.querySelectorAll('.v2-pubs__item'));
    var data = items.map(function (b) { var i = b.querySelector('img'); return { src: i.getAttribute('src'), name: i.getAttribute('data-name') || '' }; });
    var lb = makeLightbox(data);
    var main = root.querySelector('.v2-pubs__main img'), cur = 0;
    function isC() { return /v2-pubs--c/.test(root.className); }
    function pick(k) {
      cur = k;
      if (main) { main.src = data[k].src; main.alt = items[k].querySelector('img').alt; }
      items.forEach(function (b, j) { b.classList.toggle('is-on', j === k); });
    }
    items.forEach(function (b, k) {
      b.addEventListener('click', function () { if (isC()) pick(k); else lb.open(k, b); });
    });
    if (main) main.parentNode.addEventListener('click', function () { lb.open(cur, main.parentNode); });
    pick(0);
    var list = root.querySelector('.v2-pubs__list');
    root.querySelectorAll('[data-pubs-go]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var step = (items[0] ? items[0].getBoundingClientRect().width : 300) + 16;
        list.scrollBy({ left: step * +btn.getAttribute('data-pubs-go'), behavior: 'smooth' });
      });
    });
  }

  // При смене кадра сохраняем фокус на кнопке. Число позиций отзывов зависит от ширины.
  function makeDots(root, go, label) {
    var active;
    if (root) {
      root.setAttribute('role', 'group');
      root.setAttribute('aria-label', label);
    }
    return function (count, index) {
      if (!root) return;
      if (root.children.length !== count) {
        root.hidden = count < 2;
        root.textContent = '';
        for (var k = 0; k < count; k++) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.setAttribute('aria-label', (k + 1) + ' / ' + count);
          btn.addEventListener('click', go.bind(null, k));
          root.appendChild(btn);
        }
      }
      var next = root.children[index];
      if (active === next) return;
      if (active) active.removeAttribute('aria-current');
      if (next) next.setAttribute('aria-current', 'true');
      active = next;
    };
  }

  function initStrip(root, listSelector, cardSelector, dotsSelector, title) {
    if (!root) return;
    var list = root.querySelector(listSelector);
    var card = list.querySelector(cardSelector);
    if (!card) return;
    var dots = makeDots(root.querySelector(dotsSelector), go, tr(title));
    var step, count;
    function current() {
      return Math.max(0, Math.min(count - 1, Math.round(list.scrollLeft / step)));
    }
    function sync() { dots(count, current()); }
    function measure() {
      step = card.getBoundingClientRect().width + (parseFloat(getComputedStyle(list).columnGap) || 0);
      count = step ? Math.round((list.scrollWidth - list.clientWidth) / step) + 1 : 1;
      sync();
    }
    function go(index) {
      var instant = index < 0 || index >= count || matchMedia('(prefers-reduced-motion: reduce)').matches;
      list.scrollTo({left: ((index + count) % count) * step, behavior: instant ? 'instant' : 'smooth'});
    }
    root.querySelectorAll('[data-rev-go]').forEach(function (btn) {
      btn.addEventListener('click', function () { go(current() + Number(btn.getAttribute('data-rev-go'))); });
    });
    list.addEventListener('scroll', sync, {passive: true});
    if (window.ResizeObserver) {
      var observer = new ResizeObserver(measure);
      observer.observe(card);
      observer.observe(list);
    } else window.addEventListener('resize', measure);
    measure();
  }

  function initCatalog() {
    var nav = document.querySelector('[data-jx-catnav]');
    if (!nav) return;
    var links = nav.querySelectorAll('a[data-f]');
    var groups = document.querySelectorAll('.jx-cat [data-g]');
    function apply() {
      var f = (location.hash || '#all').slice(1);
      if (!/^(all|panels|furniture)$/.test(f)) f = 'all';
      links.forEach(function (a) {
        var on = a.getAttribute('data-f') === f;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      groups.forEach(function (g) { g.hidden = g.getAttribute('data-g') !== f; });
      delete document.documentElement.dataset.jxStart;
    }
    window.addEventListener('hashchange', function () {
      apply();
      if (nav.getBoundingClientRect().top < 0) nav.scrollIntoView();
    });
    apply();
  }

  /* ---------- Слайдер главной V2 ---------- */
  function initSlider() {
    var root = document.querySelector('[data-jx-slider]');
    if (!root) return;
    var slides = root.querySelectorAll('.v2-slide'), n = slides.length, i = 0;
    var dots = makeDots(root.querySelector('[data-slide-dots]'), show, tr('Работы мастерской'));
    var cap = document.querySelector('[data-jx-cap]');
    var more = document.querySelector('[data-jx-go]');
    var hero = document.documentElement.getAttribute('data-jx-hero');
    var big = hero === '3' || hero === '4';
    var count = big && document.querySelector('[data-jx-count]');
    var bar = big && document.querySelector('[data-jx-bar]');
    var timer = null;
    var imageSize = big ? '100vw' : hero === '5' ? 'min(calc(100vw - 16px), max(300px, calc(100svh - 56px)))' : null;
    // Для основной V7 размеры уже заданы в разметке, для архивных макетов уточняем их здесь.
    if (!hero) imageSize = 'min(calc(100vw - 32px), max(360px, calc(100vh - 250px)), 1000px)';
    if (imageSize) [].forEach.call(root.querySelectorAll('.v2-slide img'), function (im) { im.sizes = imageSize; });
    // каждый кадр ведёт на свою страницу каталога: и подпись со стрелкой, и само фото
    var frame = root.querySelector('.v2-frame');
    if (frame) frame.addEventListener('click', function () { location.href = withLang(slides[i].getAttribute('data-href')); });
    // На телефоне верхний край кадра находится прямо под шапкой. Смотрим
    // две небольшие области исходного фото с учётом обрезки object-fit: cover.
    const header = hero === '7' && document.querySelector('.jx-top');
    function fitSlideHeader() {
      if (!header) return;
      const photo = slides[i].querySelector('img');
      const button = header.querySelector('.jx-menu-toggle');
      if (!button?.offsetWidth || getComputedStyle(header).position !== 'absolute') {
        header.classList.remove('jx-top--slide', 'is-dark-logo', 'is-dark-right', 'is-light-right');
        return;
      }
      if (!photo?.naturalWidth) return;
      const box = photo.getBoundingClientRect();
      const scale = Math.max(box.width / photo.naturalWidth, box.height / photo.naturalHeight);
      if (!scale) return;
      const sample = document.createElement('canvas');
      sample.width = sample.height = 8;
      const ctx = sample.getContext('2d', {willReadFrequently: true});
      function isDark(node) {
        const area = node.getBoundingClientRect();
        const x = (area.left - box.left + (photo.naturalWidth * scale - box.width) / 2) / scale;
        const y = (area.top - box.top + (photo.naturalHeight * scale - box.height) / 2) / scale;
        ctx.drawImage(photo, x, y, area.width / scale, area.height / scale, 0, 0, 8, 8);
        const data = ctx.getImageData(0, 0, 8, 8).data;
        let brightness = 0;
        for (let k = 0; k < data.length; k += 4) {
          brightness += .2126 * data[k] + .7152 * data[k+1] + .0722 * data[k+2];
        }
        return brightness / 64 < 140;
      }
      header.classList.add('jx-top--slide');
      try {
        const right = isDark(button);
        header.classList.toggle('is-dark-logo', isDark(header.querySelector('.jx-top__logo')));
        header.classList.toggle('is-dark-right', right);
        header.classList.toggle('is-light-right', !right);
      } catch {
        // Если стороннее фото запрещает чтение пикселей, оставляем светлую подложку.
        header.classList.remove('is-dark-logo', 'is-dark-right', 'is-light-right');
      }
    }
    if (header) {
      root.addEventListener('load', e => {
        if (slides[i].contains(e.target)) fitSlideHeader();
      }, true);
      window.addEventListener('resize', fitSlideHeader);
    }
    // кадры со 2-го ждут в data-src/data-srcset (tools/optimize.py), чтобы не мешать первому
    function wake(s) {
      var im = s && s.querySelector('img[data-src]');
      if (!im) return;
      if (im.getAttribute('data-srcset')) im.srcset = im.getAttribute('data-srcset');
      im.src = im.getAttribute('data-src');
      im.removeAttribute('data-src'); im.removeAttribute('data-srcset');
    }
    function wakeAll() { [].forEach.call(slides, wake); }
    if (document.readyState === 'complete') setTimeout(wakeAll, 0);
    else window.addEventListener('load', wakeAll);
    function show(k) {
      i = (k + n) % n;
      dots(n, i);
      wake(slides[i]); if (document.readyState === 'complete') wake(slides[(i + 1) % n]);
      slides.forEach(function (s, j) { s.classList.toggle('is-on', j === i); s.setAttribute('aria-hidden', j === i ? 'false' : 'true'); });
      fitSlideHeader();
      if (cap) {
        var s = slides[i];
        cap.innerHTML = '';
        var a = document.createElement('a');
        a.href = withLang(s.getAttribute('data-href'));
        var parts = s.getAttribute('data-cap').split(' · ', hero === '7' ? 1 : 2);
        parts.forEach(function (txt, j) {
          var t = document.createElement('span');
          t.className = j ? 'v2-cap__s' : 'v2-cap__t';
          t.textContent = tr(txt);
          a.appendChild(t);
        });
        a.insertAdjacentHTML('beforeend', '<svg class="v2-cap__arr" viewBox="0 0 22 10" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M0 5h20.5M16.5 1l4 4-4 4"/></svg>');
        cap.appendChild(a);
      }
      if (more) more.href = withLang(slides[i].getAttribute('data-href'));
      if (count) count.textContent = ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + n).slice(-2);
      if (bar) { bar.classList.remove('is-run'); void bar.offsetWidth; bar.classList.add('is-run'); }
      if (big) { clearTimeout(timer); timer = setTimeout(function () { show(i + 1); }, 6000); }
      var nx = slides[(i + 1) % n].querySelector('img');
      if (nx && nx.loading === 'lazy') nx.loading = 'eager';
    }
    root.querySelector('.v2-arrow--prev').onclick = function () { show(i - 1); };
    root.querySelector('.v2-arrow--next').onclick = function () { show(i + 1); };
    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || !root.contains(e.target) && e.target !== document.body) return;
      if (e.key === 'ArrowRight') show(i + 1);
      if (e.key === 'ArrowLeft') show(i - 1);
    });
    var start = null;
    root.addEventListener('touchstart', function (e) {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, { passive: true });
    root.addEventListener('touchcancel', function () { start = null; }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (!start) return;
      var dx = e.changedTouches[0].clientX - start.clientX;
      var dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(i + (dx < 0 ? 1 : -1));
    }, { passive: true });
    show(0);
  }

  /* ---------- Прелоадер (черновой) ----------
     Закрывает страницу, пока грузится первый экран: на главной — до первого кадра
     слайдера, на остальных — до события load; не дольше 3 с.
     Если скрипт не сработал, CSS сам прячет его через 6 с. */
  function hidePreloader() {
    var pre = document.querySelector('.jx-pre');
    if (!pre) return;
    if (document.documentElement.classList.contains('jx-seen')) { pre.parentNode.removeChild(pre); return; }
    var done = false;
    function off() {
      if (done) return; done = true;
      pre.classList.add('is-off');
      setTimeout(function () { if (pre.parentNode) pre.parentNode.removeChild(pre); }, 600);
    }
    // Статичный кадр шпона уже встроен в HTML, можно не ждать карт освещения.
    if (document.querySelector('.jx-veneer')) { off(); return; }
    var hero = document.querySelector('.v2-slide img');
    if (hero) {
      if (hero.complete) off();
      else { hero.addEventListener('load', off); hero.addEventListener('error', off); }
    }
    if (document.readyState === 'complete') off();
    else window.addEventListener('load', off);
    setTimeout(off, 3000);
  }

  /* Вопросы на главной и в разделе «Информация». */
  function initFaq() {
    var root = document.querySelector('[data-jx-faq]');
    if (!root) return;
    const items = [...root.querySelectorAll('.faq-v2__item')];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let shown = null, wanted = null, busy = false;
    async function change(item, open) {
      const button = item.querySelector('.faq-v2__question');
      const answer = item.querySelector('.faq-v2__answer');
      if (open) {
        answer.hidden = false;
        item.classList.add('faq-v2__item--open');
      }
      button.setAttribute('aria-expanded', String(open));
      if (!reduced.matches && answer.animate) {
        const height = answer.scrollHeight;
        const motion = answer.animate([
          {height: (open ? 0 : height) + 'px', opacity: open ? 0 : 1},
          {height: (open ? height : 0) + 'px', opacity: open ? 1 : 0}
        ], {duration: open ? 320 : 230, easing: 'cubic-bezier(.35,0,.2,1)'});
        await motion.finished.catch(() => {});
      }
      if (!open) {
        item.classList.remove('faq-v2__item--open');
        answer.hidden = true;
      }
    }
    // Закрываем предыдущий ответ целиком. При быстрых нажатиях открываем последний выбранный.
    async function switchAnswer() {
      if (busy) return;
      busy = true;
      try {
        while (shown !== wanted) {
          if (shown) {
            await change(shown, false);
            shown = null;
          } else {
            shown = wanted;
            const top = shown.getBoundingClientRect().top;
            if (top < 0) shown.scrollIntoView({block: 'start', behavior: reduced.matches ? 'instant' : 'smooth'});
            await change(shown, true);
          }
        }
      } finally { busy = false; }
    }
    items.forEach(item => {
      const button = item.querySelector('.faq-v2__question');
      item.classList.remove('faq-v2__item--open');
      button.setAttribute('aria-expanded', 'false');
      item.querySelector('.faq-v2__answer').hidden = true;
      button.addEventListener('click', () => {
        wanted = wanted === item ? null : item;
        switchAnswer();
      });
    });
  }

  /* ---------- Уведомление о cookie и заявка с jerebtsov.ru ---------- */
  const policyURL = 'https://jerebtsov.ru/privacy-policy.html';
  const contactURL = 'https://jerebtsov.ru/local/templates/jerebtsov/ajax/';

  function privacyLink(text) {
    return `<a class="jx-policy" href="${policyURL}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  }

  function initCookieNotice() {
    const key = 'cookieConsent';
    const preview = new URLSearchParams(location.search).get('cookies') === 'preview';
    function accepted() {
      if (preview) return false;
      try { return localStorage.getItem(key) === 'accepted'; } catch { return false; }
    }
    if (accepted()) return;
    setTimeout(() => {
      if (accepted()) return;
      const en = lang === 'en';
      const card = document.createElement('aside');
      card.id = 'cookieConsent';
      card.className = 'jx-cookies';
      card.setAttribute('aria-labelledby', 'jx-cookie-title');
      card.innerHTML = `
        <img src="./assets/J-co.svg" width="32" height="32" alt="">
        <p id="jx-cookie-title">${en ? 'We value your privacy' : 'Мы ценим вашу конфиденциальность'}</p>
        <p>${en
          ? 'We use cookies to improve the website and personalise content. By continuing to use this site, you agree to our ' + privacyLink('privacy policy')
          : 'Мы используем файлы cookie для улучшения работы сайта и персонализации контента. Продолжая использование, вы соглашаетесь с ' + privacyLink('политикой обработки данных')}.</p>
        <div class="jx-cookies__actions">
          <a class="jx-form-btn jx-form-btn--outline" href="${policyURL}" target="_blank" rel="noopener noreferrer">${en ? 'Learn more' : 'Подробнее'}</a>
          <button type="button" class="jx-form-btn">${en ? 'Accept' : 'Принять'}</button>
        </div>`;
      function dismiss() {
        window.removeEventListener('storage', sync);
        card.inert = true;
        card.classList.add('is-leaving');
        setTimeout(() => card.remove(), 350);
      }
      function sync(e) { if (e.key === key && accepted()) dismiss(); }
      window.addEventListener('storage', sync);
      card.querySelector('button').onclick = () => {
        if (preview) return dismiss();
        try { localStorage.setItem(key, 'accepted'); } catch {}
        dismiss();
      };
      document.body.append(card);
    }, preview ? 0 : 1500);
  }

  function initContactForm() {
    if (!window.HTMLDialogElement) return;
    const en = lang === 'en';
    const close = en ? 'Close' : 'Закрыть';
    const send = en ? 'Send' : 'Отправить';
    const nameLabel = en ? 'Name (optional)' : 'Имя (необязательно)';
    const contactLabel = en ? 'Phone or email' : 'Телефон или email';
    const dialog = document.createElement('dialog');
    dialog.className = 'jx-contact';
    dialog.setAttribute('aria-labelledby', 'jx-contact-title');
    dialog.innerHTML = `
      <button type="button" class="jx-contact__close" aria-label="${close}"></button>
      <h2 id="jx-contact-title">${en ? 'Contact us' : 'Связаться с нами'}</h2>
      <form method="post" action="${contactURL}" novalidate>
        <input type="hidden" name="action" value="sendForm">
        <input type="text" name="name" autocomplete="name" placeholder="${nameLabel}" aria-label="${nameLabel}" autofocus>
        <input type="text" id="jx-reply-to" required inputmode="email" autocapitalize="none" spellcheck="false"
          placeholder="${contactLabel}" aria-label="${contactLabel}">
        <input type="hidden" name="phone">
        <input type="email" name="email" autocomplete="off" hidden>
        <label><input type="checkbox" required>
          <span>${en ? 'I agree to the ' + privacyLink('privacy policy') : 'Я согласен с ' + privacyLink('политикой конфиденциальности')}</span>
        </label>
        <p id="jx-contact-error" class="jx-contact__error" role="alert"></p>
        <button type="submit" class="jx-form-btn">${send}</button>
      </form>
      <div class="jx-contact__reply" hidden>
        <p role="status"></p>
        <iframe name="jx-contact-response" title="${en ? 'Server response' : 'Ответ сайта'}" sandbox="allow-same-origin"></iframe>
        <a class="jx-policy" href="https://jerebtsov.ru/contacts/" target="_blank" rel="noopener noreferrer">${en ? 'Workshop contacts' : 'Контакты мастерской'}</a>
        <button class="jx-form-btn" type="button">${close}</button>
      </div>`;
    const title = dialog.querySelector('h2');
    const originalTitle = title.textContent;
    const form = dialog.querySelector('form');
    const contact = form.querySelector('#jx-reply-to');
    const { phone, email } = form.elements;
    const agree = form.querySelector('[type=checkbox]');
    const error = form.querySelector('[role=alert]');
    const reply = dialog.querySelector('.jx-contact__reply');
    const status = reply.querySelector('[role=status]');
    const frame = reply.querySelector('iframe');
    const contacts = reply.querySelector('a');
    const triggers = '.order-button, .jx-btn[href^="./JEREBTSOV_contact.html"], .contacts__inner .jx-btn, .jx-foot__contacts .jx-btn';
    document.querySelectorAll(triggers).forEach(button => {
      button.setAttribute('aria-haspopup', 'dialog');
      // В сохранённых страницах есть старый обработчик Bitrix с относительным адресом.
      button.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!dialog.isConnected) {
          document.getElementById('main_form')?.closest('.popup')?.remove();
          document.body.append(dialog);
        }
        dialog.showModal();
        dialog.scrollTop = 0;
      }, true);
    });
    dialog.querySelectorAll('button[type=button]').forEach(button => button.onclick = () => dialog.close());
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener('keydown', e => e.stopPropagation());
    function clearError() {
      error.textContent = '';
      const invalid = form.querySelector('[aria-invalid]');
      if (invalid) {
        invalid.removeAttribute('aria-invalid');
        invalid.removeAttribute('aria-describedby');
      }
    }
    form.oninput = clearError;
    function invalid(input, message) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'jx-contact-error');
      error.textContent = message;
      input.focus();
    }

    // Обычный POST сохраняет формат sendForm. На GitHub Pages ответ другого домена
    // читается только посетителем. Событие load само по себе не подтверждает заявку.
    form.target = frame.name;
    let pending = false;
    let timeout;
    form.onsubmit = event => {
      event.preventDefault();
      if (pending) return;
      clearError();
      const name = form.elements.namedItem('name');
      name.value = name.value.trim();
      const value = contact.value.trim();
      if (!value) return invalid(contact, en ? 'Enter a phone number or email address.' : 'Укажите телефон или email.');
      // Обработчик сайта по-прежнему принимает два отдельных поля.
      const isEmail = value.includes('@');
      email.value = isEmail ? value : '';
      phone.value = isEmail ? '' : value;
      if (isEmail && (!email.validity.valid || !/@.+\./.test(email.value)))
        return invalid(contact, en ? 'Check your email address.' : 'Проверьте email.');
      if (!isEmail && (!/^\+?[\d\s().-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g, ''))))
        return invalid(contact, en ? 'Check your phone number or email address.' : 'Проверьте телефон или email.');
      if (!agree.checked) return invalid(agree, en ? 'Please agree to the privacy policy.' : 'Подтвердите согласие с политикой конфиденциальности.');
      pending = true;
      status.textContent = en ? 'Sending…' : 'Отправляем…';
      title.textContent = en ? 'Your request' : 'Ваша заявка';
      form.hidden = true;
      reply.hidden = false;
      frame.hidden = false;
      contacts.hidden = true;
      reply.querySelector('button').focus();
      dialog.scrollTop = 0;
      timeout = setTimeout(() => {
        status.textContent = en ? 'No confirmation received. Please contact the workshop.' : 'Подтверждения пока нет. Свяжитесь с мастерской.';
        contacts.hidden = false;
      }, 15000);
      form.submit();
    };
    frame.onload = () => {
      if (!pending) return;
      const doc = frame.contentDocument;
      if (doc?.URL === 'about:blank') return;
      clearTimeout(timeout);
      pending = false;
      if (doc) {
        frame.hidden = true;
        const ok = doc.body.textContent.trim() === 'OK';
        title.textContent = ok ? (en ? 'Request sent' : 'Заявка отправлена') : (en ? 'Request not confirmed' : 'Нет подтверждения');
        status.textContent = ok ? (en ? 'We’ll be in touch shortly.' : 'Мы свяжемся с вами в ближайшее время.') :
          (en ? 'Please contact the workshop.' : 'Пожалуйста, свяжитесь с мастерской.');
        contacts.hidden = ok;
      } else {
        status.textContent = en ? '“OK” below means your request has been received.' : 'Код «OK» в ответе сайта подтверждает приём заявки.';
        contacts.hidden = false;
      }
    };
    dialog.onclose = () => {
      clearTimeout(timeout);
      pending = false;
      frame.src = 'about:blank';
      title.textContent = originalTitle;
      reply.hidden = true;
      form.hidden = false;
      clearError();
      form.reset();
    };
  }

  function boot() {
    hidePreloader();
    initFaq();
    if (lang === 'en') translatePage();
    if (window.jxContent) window.jxContent(lang);
    buildSwitches();
    initMobileMenu();
    initCookieNotice();
    initContactForm();
    fitOverHeader();
    initInfoLinks();
    initCollection();
    initPackPhotos();
    initCatalog();
    initSlider();
    initPubs();
    initStrip(document.querySelector('[data-jx-reviews]'), '.v2-reviews__list', '.v2-review', '[data-review-dots]', 'Отзывы');
    initStrip(document.querySelector('#concept'), '.v2-cols', '.v2-col', '[data-concept-dots]', 'О мастерской');
    document.documentElement.classList.remove('jx-pending');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
