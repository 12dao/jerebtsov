(() => {
  'use strict';
  if (window !== window.top || !window.JX_EDITS) {
    document.body.textContent = 'Не удалось открыть редактор. Откройте сайт в отдельной вкладке и повторите вход.';
    return;
  }
  const $ = id => document.getElementById(id);
  const frame = $('site'), panel = $('panel'), field = $('text'), dialog = $('dialog');
  const root = new URL('../', location.href);
  function safePage(value) {
    const url = new URL(value || 'index.html', root);
    if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return root.href;
    const file = url.pathname.slice(root.pathname.length);
    return /^(?:(?:index(?:-v1)?|JEREBTSOV_[\w-]+(?:\.v1)?)\.html)?$/.test(file) ? url.href : root.href;
  }
  let baseline = window.JX_EDITS, draft = structuredClone(baseline);
  const publisher = window.jxPublisher;
  let checking = true, signingIn = false;
  const history = [], uploads = new Map();
  let model, syncing = false, editing = true, dirty = false, busy = false, loading = false;
  let active, groupId, itemId, restore, timer, dragId, textSession, notice;
  window.jxDraft = page => draft[page];
  window.jxPreviewURL = path => uploads.get(path)?.url;

  let removeLighting;
  function syncLighting() {
    const light = model?.lighting;
    if (!light || !editing || !publisher.signedIn) {
      removeLighting?.();
      removeLighting = null;
      return;
    }
    if (removeLighting) return;
    removeLighting = window.jxEditLighting(frame.contentDocument, light, value => {
      if (!publisher.signedIn || !editing || busy || loading || light !== model?.lighting) return;
      remember();
      set('lighting', 'profile', value, light.original);
    });
  }

  function message(value, delay = 4500) {
    clearTimeout(timer);
    $('hint').textContent = value;
    $('hint').hidden = !value;
    if (delay) timer = setTimeout(() => { $('hint').hidden = true; }, delay);
  }
  function controls() {
    dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
    $('summary').textContent = dirty ? 'Есть изменения' : '';
    $('undo').disabled = !history.length || busy || loading;
    $('photos').disabled = !model?.groups.length || busy || loading || !editing;
    $('publish').disabled = !dirty || busy || loading || checking;
    $('account').disabled = busy || checking;
    $('account').textContent = publisher.signedIn ? 'Выйти' : 'Войти';
    $('account').title = publisher.remembered ? 'Выйти и удалить вход из этого браузера' :
      publisher.signedIn ? 'Выйти из аккаунта в этой вкладке' : 'Войти через GitHub';
    $('account').setAttribute('aria-label', $('account').title);
    $('mode').disabled = busy || loading || !model;
    $('exit').disabled = busy;
    panel.inert = busy || loading;
    syncLighting();
  }
  function remember() {
    history.push(structuredClone(draft));
    if (history.length > 60) history.shift();
  }
  function set(section, key, value, original) {
    const page = draft[model.page] ||= {};
    const fields = page[section] ||= {};
    if (JSON.stringify(value) === JSON.stringify(original)) delete fields[key];
    else fields[key] = value;
    if (!Object.keys(fields).length) delete page[section];
    if (!Object.keys(page).length) delete draft[model.page];
    controls();
  }
  function closePanel() {
    panel.hidden = true;
    active = textSession = undefined;
    frame.contentDocument?.querySelector('[data-jx-selected]')?.removeAttribute('data-jx-selected');
  }
  function select(el) {
    closePanel();
    message('');
    panel.hidden = false;
    const rect = el?.getBoundingClientRect();
    panel.classList.toggle('upper', !!rect && rect.top > frame.clientHeight / 2);
    el?.setAttribute('data-jx-selected', '');
  }
  function reload(keep) {
    restore = { y: frame.contentWindow.scrollY, keep };
    loading = true;
    controls();
    frame.contentWindow.location.reload();
  }
  function editText(entry) {
    select(entry.node.parentElement);
    active = entry;
    $('heading').textContent = 'Текст · ' + model.lang.toUpperCase();
    $('media').hidden = true;
    $('copy').hidden = false;
    $('label').textContent = 'Текст на странице';
    field.rows = Math.max(3, Math.min(7, Math.ceil(entry.node.data.length / 43)));
    field.value = entry.node.data.trim();
    field.focus({ preventScroll: true });
  }
  field.oninput = () => {
    if (!active) return;
    if (textSession !== active) { remember(); textSession = active; }
    set('texts', active.id, field.value, active.source);
    if (active.node) {
      const current = active.node.data;
      active.node.data = current.trim() ? current.replace(current.trim(), () => field.value) : field.value;
    } else {
      active.el.dataset.cap = field.value;
      if (active.el.classList.contains('is-on')) {
        const parts = field.value.split(' · ');
        frame.contentDocument.querySelectorAll('.v2-cap__t,.v2-cap__s').forEach((el, i) => { el.textContent = parts[i] || ''; });
      }
    }
  };
  field.onblur = () => { textSession = undefined; };
  $('done').onclick = closePanel;
  $('undo').onclick = () => {
    if (!history.length) return;
    draft = history.pop();
    closePanel();
    reload(false);
  };
  $('mode').onclick = () => {
    closePanel();
    editing = !editing;
    $('mode').textContent = editing ? 'Просмотр' : 'Редактировать';
    $('mode').setAttribute('aria-pressed', String(!editing));
    frame.contentDocument.documentElement.toggleAttribute('data-jx-editing', editing);
    message(editing ? 'Нажмите на текст или фото.' : 'Просмотр. Перейдите на другую страницу или проверьте изменения.');
    controls();
  };
  $('exit').onclick = () => {
    if (dirty && !confirm('Выйти и потерять неопубликованные изменения?')) return;
    dirty = false;
    let url = root.href;
    try { url = safePage(frame.contentWindow.location.href); } catch (_) {}
    location.replace(url);
  };
  window.addEventListener('beforeunload', event => {
    if (dirty || busy) { event.preventDefault(); event.returnValue = true; }
  });

  function currentGroup() {
    return model.groups.find(g => g.id === groupId) || model.groups[0];
  }
  function showMedia(group, item = group.items[0], el) {
    select(el || item.el);
    groupId = group.id;
    itemId = item.id;
    const index = group.items.indexOf(item);
    $('heading').textContent = 'Фотографии';
    $('media').hidden = false;
    $('group').replaceChildren(...model.groups.map(g => new Option(g.title, g.id)));
    $('group').value = groupId;
    $('left').disabled = index === 0;
    $('right').disabled = index === group.items.length - 1;
    $('position').textContent = (index + 1) + ' / ' + group.items.length;
    $('replace').disabled = item.video;
    $('replace').textContent = item.video ? 'Видео' : 'Заменить фото';
    $('copy').hidden = !item.captionId;
    if (item.captionId) {
      active = { id: item.captionId, source: item.caption, el: item.el };
      $('label').textContent = 'Подпись слайда';
      field.rows = 2;
      field.value = item.el.dataset.cap;
    }
    const doc = frame.contentDocument;
    if (groupId === 'hero') doc.querySelectorAll('[data-slide-dots] button')[index]?.click();
    if (groupId === 'gallery' && !item.video) {
      const thumb = doc.querySelectorAll('.jx-thumb')[index];
      if (thumb && !thumb.classList.contains('is-on')) {
        syncing = true;
        try { thumb.click(); } finally { syncing = false; }
      }
    }
    const strip = $('strip');
    strip.replaceChildren();
    group.items.forEach((other, i) => {
      const b = document.createElement('button');
      b.classList.toggle('active', other === item);
      b.title = other.label || 'Кадр ' + (i + 1);
      const img = new Image();
      img.src = new URL(other.video ? other.record.poster || other.record.thumb : other.src, root).href;
      img.alt = other.video ? 'Видео' : b.title;
      img.draggable = false;
      const number = document.createElement('span');
      number.textContent = String(i + 1);
      b.append(img, number);
      b.onclick = () => showMedia(group, other);
      b.draggable = true;
      b.ondragstart = event => {
        dragId = other.id;
        event.dataTransfer.setData('text/plain', String(i));
        event.dataTransfer.effectAllowed = 'move';
      };
      b.ondragend = () => { dragId = undefined; };
      b.ondragover = event => { if (dragId) { event.preventDefault(); b.classList.add('over'); } };
      b.ondragleave = () => b.classList.remove('over');
      b.ondrop = event => {
        event.preventDefault();
        b.classList.remove('over');
        if (dragId) move(dragId, i);
        dragId = undefined;
      };
      strip.append(b);
    });
    const button = strip.children[index];
    strip.scrollLeft = button.offsetLeft - strip.offsetLeft - (strip.clientWidth - button.clientWidth) / 2;
  }
  function move(id, to) {
    const group = currentGroup();
    const ids = group.items.map(item => item.id);
    const from = ids.indexOf(id);
    if (from < 0 || from === to || to < 0 || to >= ids.length) return;
    ids.splice(from, 1);
    ids.splice(to, 0, id);
    remember();
    const original = [...group.items].sort((a, b) => a.originalIndex - b.originalIndex).map(item => item.id);
    set('order', group.id, ids, original);
    itemId = id;
    reload(true);
  }
  $('group').onchange = () => showMedia(model.groups.find(g => g.id === $('group').value));
  $('photos').onclick = () => showMedia(currentGroup());
  $('left').onclick = () => move(itemId, currentGroup().items.findIndex(i => i.id === itemId) - 1);
  $('right').onclick = () => move(itemId, currentGroup().items.findIndex(i => i.id === itemId) + 1);
  $('replace').onclick = () => $('file').click();
  $('file').onchange = async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const selected = currentGroup().items.find(item => item.id === itemId);
    if (!selected || selected.video) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 25 * 1024 * 1024) {
      message('Выберите JPEG, PNG или WebP до 25 МБ.');
      return;
    }
    busy = true;
    frame.inert = true;
    controls();
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.92));
      if (blob?.type !== 'image/webp') throw new Error();
      const path = './assets/uploads/' + crypto.randomUUID() + '.webp';
      uploads.set(path, { blob, url: URL.createObjectURL(blob) });
      remember();
      set('images', selected.id, path, selected.original);
      reload(true);
    } catch (_) {
      message('Не удалось обработать фото. Проверьте файл или откройте редактор в Chrome.');
    } finally {
      bitmap?.close();
      busy = false;
      frame.inert = false;
      controls();
    }
  };

  function locate(event, doc) {
    const el = event.target;
    if (!el.closest) return;
    const media = (id, index) => {
      const group = model.groups.find(g => g.id === id);
      if (group?.items[index]) return { group, item: group.items[index], el };
    };
    if (el.closest('.jx-thumb,[data-frame]')) {
      const b = el.closest('.jx-thumb,[data-frame]');
      return media('gallery', +(b.dataset.k ?? b.dataset.frame));
    }
    if (el.closest('.jx-stage__media,.jx-stage__zoom')) return media('gallery', +(doc.querySelector('.jx-thumb.is-on')?.dataset.k || 0));
    if (el.closest('.v2-frame,[data-jx-cap]')) return media('hero', [...doc.querySelectorAll('.v2-slide')].findIndex(x => x.classList.contains('is-on')));
    if (el.closest('.v2-pubs__main')) return media('press', Math.max(0, +doc.querySelector('.v2-pubs__item.is-on')?.dataset.k || 0));
    const caret = doc.caretPositionFromPoint?.(event.clientX, event.clientY)?.offsetNode || doc.caretRangeFromPoint?.(event.clientX, event.clientY)?.startContainer;
    const text = model.texts.find(t => t.node === caret && el.contains(caret)) || model.texts.find(t => t.node.parentElement === el);
    if (text && el.tagName !== 'IMG') return { text };
    for (const group of model.groups) {
      const item = group.items.find(it => it.el?.contains(el) || (it.img && el.contains(it.img) && el.querySelectorAll('img').length === 1));
      if (item) return { group, item, el: item.el };
    }
  }
  frame.onload = () => {
    removeLighting?.();
    removeLighting = null;
    loading = false;
    const doc = frame.contentDocument;
    model = doc && frame.contentWindow.jxModel;
    model?.lighting?.select(draft[model.page]?.lighting?.profile);
    const prev = restore;
    restore = null;
    closePanel();
    controls();
    if (!model) {
      message('На этой странице редактор недоступен. Вернитесь на сайт через ×.', 0);
      return;
    }
    const style = doc.createElement('style');
    style.textContent = '[data-jx-editing] .v7-tagline{pointer-events:auto!important} [data-jx-editing] [data-jx-selected]{outline:2px solid #aa7348!important;outline-offset:3px} [data-jx-editing] :is(img,h1,h2,h3,p,blockquote,.v2-frame,.jx-thumb):hover{outline:1px dashed #aa7348;outline-offset:2px;cursor:pointer}';
    doc.head.append(style);
    doc.documentElement.toggleAttribute('data-jx-editing', editing);
    doc.addEventListener('click', event => {
      if (event.target.closest('[data-slide-dots],.jx-tune')) return;
      const link = event.target.closest('a[href]');
      if (link && (link.target === '_blank' || link.href !== safePage(link.href))) {
        event.preventDefault();
      }
      if (!editing || syncing) return;
      const hit = locate(event, doc);
      if (!hit && !link) { closePanel(); return; }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (hit?.text) editText(hit.text);
      else if (hit?.group) showMedia(hit.group, hit.item, hit.el);
      else message('Для перехода по ссылке включите «Просмотр».');
    }, true);
    if (prev) {
      frame.contentWindow.scrollTo({ top: prev.y, behavior: 'instant' });
      if (prev.keep && model.groups.length) {
        const group = currentGroup();
        showMedia(group, group.items.find(i => i.id === itemId));
      }
    } else if (editing) message('Нажмите на текст или фото. Для перехода по сайту включите «Просмотр».', 5500);
  };
  window.addEventListener('jx-login-change', controls);
  publisher.restore().finally(() => { checking = false; controls(); });

  function askLogin(onlyLogin, error = '') {
    message('');
    signingIn = onlyLogin;
    $('title').textContent = onlyLogin ? 'Вход в редактор' : 'Вход и публикация';
    $('changes').hidden = onlyLogin;
    $('changes').textContent = 'Все изменения в этой вкладке станут видны посетителям сайта.';
    $('send').textContent = onlyLogin ? 'Войти' : 'Сохранить и опубликовать';
    $('status').textContent = error;
    if (!dialog.open) dialog.showModal();
    $('token').focus();
  }
  $('remember').onchange = () => {
    $('privacy').textContent = $('remember').checked
      ? 'Вход сохранится после закрытия браузера. Любой, кто пользуется этим профилем, сможет публиковать изменения. На общем компьютере снимите галочку.'
      : 'Вход действует только в этой вкладке до закрытия или обновления страницы.';
  };
  $('cancel').onclick = () => dialog.close();
  dialog.oncancel = event => { if (busy) event.preventDefault(); };
  dialog.onclose = () => { $('token').value = ''; };

  function lock(value) {
    busy = value;
    frame.inert = busy;
    $('send').disabled = $('cancel').disabled = $('token').disabled = $('remember').disabled = busy;
    controls();
  }
  $('account').onclick = async () => {
    closePanel();
    if (!publisher.signedIn) return askLogin(true);
    lock(true);
    try {
      await publisher.signOut();
      message('Вы вышли из аккаунта. Для публикации потребуется новый вход.');
    } catch (error) {
      message(error.message, 12000);
    } finally { lock(false); }
  };
  $('publish').onclick = () => {
    closePanel();
    if (!publisher.signedIn) return askLogin(false);
    run(false);
  };
  $('form').onsubmit = event => {
    event.preventDefault();
    const token = $('token').value.trim();
    $('token').value = '';
    if (token) run(signingIn, token);
  };
  async function run(onlyLogin, token) {
    if (busy || (!onlyLogin && !dirty)) return;
    const progress = text => {
      if (dialog.open) $('status').textContent = text;
      else message(text, 0);
    };
    lock(true);
    try {
      const persist = $('remember').checked;
      const fallback = 'Браузер не разрешил сохранить вход. Он действует только в этой вкладке.';
      if (onlyLogin) {
        progress('Проверяю доступ к репозиторию…');
        await publisher.signIn(token, persist);
        dialog.close();
        message(publisher.remembered ? 'Вход сохранён в этом браузере.' :
          persist ? fallback : 'Вы вошли до закрытия или обновления вкладки.');
        return;
      }
      const result = await publisher.publish(baseline, draft, uploads, progress, token, persist);
      baseline = structuredClone(draft);
      history.length = 0;
      if (dialog.open) dialog.close();
      message('Сохранено в GitHub. Идёт публикация сайта…' +
        (token && persist && !publisher.remembered ? ' ' + fallback : ''), 10000);
      clearInterval(notice);
      let attempt = 0;
      notice = setInterval(async () => {
        if (++attempt >= 30) clearInterval(notice);
        try {
          const response = await fetch('../assets/edits.js?rev=' + result.sha + '&check=' + attempt, { cache: 'no-store' });
          if (response.ok && (await response.text()).trim() === result.content.trim()) {
            clearInterval(notice);
            message('Изменения опубликованы на сайте.');
          }
        } catch (_) { /* The commit already succeeded. */ }
      }, 7000);
    } catch (error) {
      if (dialog.open) progress(error.message);
      else if (!publisher.signedIn) { message(''); askLogin(false, error.message); }
      else message(error.message, 12000);
    } finally {
      lock(false);
      if (dialog.open) $('token').focus();
    }
  }
  controls();
  frame.src = safePage(new URLSearchParams(location.search).get('page'));
})();
