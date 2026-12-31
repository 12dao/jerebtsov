/* Shared by the storefront and the visual editor. Apply overrides before galleries
   read the DOM. Keys refer to the unmodified page, never to the last saved value. */
window.jxContent = function (lang) {
  'use strict';
  const page = location.pathname.split('/').pop() || 'index.html';
  const copyright = document.querySelector('.jx-foot__bottom > span');
  if (copyright && window === window.top) {
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.textContent = '©';
    trigger.style.cssText = 'background:none;border:0;padding:6px;margin:-6px;font:inherit;letter-spacing:inherit;color:inherit;cursor:default';
    copyright.firstChild.data = copyright.firstChild.data.replace(/^©/, '');
    copyright.prepend(trigger);
    let presses = 0, reset;
    trigger.addEventListener('click', () => {
      clearTimeout(reset);
      if (++presses === 5) {
        location.assign('./editor/?page=' + encodeURIComponent(page + location.search + location.hash));
      }
      reset = setTimeout(() => { presses = 0; }, 1200);
    });
  }
  let editor;
  try {
    if (parent !== window && typeof parent.jxDraft === 'function') editor = parent;
  } catch (_) { /* Embedded on a different origin. */ }
  const saved = editor ? editor.jxDraft(page) : window.JX_EDITS?.[page];
  if (!editor && !saved) return;
  const { texts = {}, images = {}, order = {} } = saved || {};
  const model = { page, lang, texts: [], groups: [] };
  if (editor) window.jxModel = model;
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const counts = new Map();
  function key(prefix, value) {
    const base = prefix + '/' + value;
    const count = counts.get(base) || 0;
    counts.set(base, count + 1);
    return count + '/' + base;
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const el = node.parentElement;
    const source = node.data.trim();
    if (!source || el.closest('script,style,noscript,svg,template,textarea,select,.jx-pre,.jx-foot__bottom > span,.jx-switch,.jx-lang,[data-slide-dots],[data-review-dots]')) continue;
    const id = key(lang + '/' + el.localName, source);
    if (typeof texts[id] === 'string') node.data = node.data.replace(source, () => texts[id]);
    if (editor) model.texts.push({ id, node, source });
  }

  const used = new Set();
  function photo(img, el = img, record = null) {
    if (img) used.add(img);
    return { img, el, record, src: record?.src || img?.getAttribute('data-src') || img?.getAttribute('src'),
      label: record?.name || record?.alt || img?.alt || '', video: record?.type === 'video' };
  }
  function changeImage(img, url) {
    for (const attr of ['data-src', 'srcset', 'data-srcset', 'sizes']) img.removeAttribute(attr);
    img.closest('picture')?.querySelectorAll('source').forEach(item => item.remove());
    img.src = url;
  }
  function group(id, title, list, json) {
    list = list.filter(item => item.src || item.record);
    if (!list.length) return;
    list.forEach((item, index) => {
      item.id = key(id, item.src || 'video');
      item.originalIndex = index;
      item.original = item.src;
      const path = images[item.id];
      if (!item.video && typeof path === 'string' && /^\.\/assets\/uploads\/[a-f0-9-]{36}\.webp$/.test(path)) {
        item.src = (editor && editor.jxPreviewURL(path)) || path;
        if (item.img) changeImage(item.img, item.src);
        if (item.record) {
          item.record.src = item.src;
          delete item.record.arrows;
          if ('thumb' in item.record) item.record.thumb = item.src;
        }
      }
      if (item.el?.hasAttribute('data-cap')) {
        item.caption = item.el.dataset.cap;
        item.captionId = key(lang + '/caption', item.id);
        const caption = texts[item.captionId];
        if (typeof caption === 'string') item.el.dataset.cap = caption;
      }
    });
    let items = list;
    if (Array.isArray(order[id])) {
      const remaining = new Map(list.map(item => [item.id, item]));
      items = [];
      for (const k of order[id]) {
        if (remaining.has(k)) {
          items.push(remaining.get(k));
          remaining.delete(k);
        }
      }
      items.push(...remaining.values());
      // Preserve the layout slots, including interleaved controls and captions.
      if (list.every(item => item.el)) {
        const slots = list.map(item => {
          const slot = document.createComment('photo');
          item.el.replaceWith(slot);
          return slot;
        });
        items.forEach((item, i) => slots[i].replaceWith(item.el));
      }
    }
    if (json) json.textContent = JSON.stringify(items.map(item => item.record));
    items.forEach((item, i) => {
      if (item.el?.hasAttribute('data-k')) item.el.dataset.k = i;
    });
    if (id === 'gallery') {
      all('[data-frame]').forEach(button => {
        const item = list[Number(button.dataset.frame)];
        if (!item) return;
        button.dataset.frame = items.indexOf(item);
        const img = button.querySelector('img');
        if (img) {
          used.add(img);
          if (item.original !== item.src) changeImage(img, item.src);
        }
      });
    }
    if (editor) model.groups.push({ id, title, items });
  }

  for (const id of ['gallery', 'variants']) {
    const script = document.getElementById('jx-' + id);
    if (!script) continue;
    const buttons = all('.jx-vars__grid .jx-var');
    const records = JSON.parse(script.textContent);
    group(id, id === 'gallery' ? 'Галерея' : 'Текстуры', records.map((record, i) => {
      const el = id === 'variants' ? buttons[i] : null;
      return photo(el?.querySelector('img'), el, record);
    }), script);
  }
  function cards(id, title, selector, root) {
    group(id, title, all(selector, root).filter(el => el.querySelector('img')).map(el => photo(el.querySelector('img'), el)));
  }
  cards('hero', 'Слайдер', '.v2-frame .v2-slide');
  cards('press', 'Публикации', '.v2-pubs__item');
  cards('entries', 'Разделы каталога', '.jx-entry__item');
  all('.jx-grid').forEach((grid, i) => cards('grid' + i, grid.closest('.jx-cat__group')?.querySelector('h2')?.textContent || 'Каталог ' + (i + 1), '.jx-card', grid));
  all('.jx-proj').forEach((root, i) => {
    group('project-' + (root.id || i), root.querySelector('h2,h3')?.textContent || 'Проект ' + (i + 1), all('img', root).map(img => photo(img, img.closest('picture') || img)));
  });
  group('workshop', 'Мастерская', all('.workshop__team img, .workshop__portrait img').map(img => photo(img)));
  const other = all('img').filter(img => !used.has(img) && !img.closest('[data-jx-gallery],header,footer,.jx-pre,.jx-veneer,.v2-concept__veneer,.v2-pubs__main,.v2-review__av,.jx-logo,.jx-lb') && !/\.svg(\?|$)/i.test(img.getAttribute('src') || ''));
  group('photos', 'Фото страницы', other.map(img => photo(img, img.closest('picture') || img)));
};
