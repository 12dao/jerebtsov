// Это окно принадлежит редактору. Размещаем элементы управления внутри карточки.
window.jxEditLighting = function (document, api, onChange) {
  'use strict';
  const { collection, wood, leaves, tr, en, groups, fields, profiles, ranges, silkMix } = api;
  const query = new URLSearchParams(document.location.search);
  if (query.has('variant') || fields.some(([id]) => query.has(id))) {
    const linked = Object.fromEntries(query);
    if (!leaves && !linked.variant) linked.variant = 'classic';
    api.select(linked);
  }
  const box = document.createElement('div');
  box.className = 'jx-tune';
  const label = tr('Блики', 'Light');
  const heading = tr('Настройка света', 'Lighting');
  const next = tr('Следующий вариант', 'Next variant');
  const chevron = '<svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M1 1l6 6-6 6"/></svg>';
  box.innerHTML = `
    <div class="jx-tune__dock">
      <button type="button" class="jx-tune__tab" aria-controls="jx-tune-body" aria-label="${heading}">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="M1 4h3m4 0h7M1 12h7m4 0h3"/><circle cx="6" cy="4" r="2"/><circle cx="10" cy="12" r="2"/>
        </svg>${label} <span></span>
      </button>
      <button type="button" aria-label="${next}" title="${next}">${chevron}</button>
    </div>
    <aside id="jx-tune-body" aria-label="${heading}" hidden>
      <div class="jx-tune__head"><strong>${wood.alt} · ${label}</strong>
        <button type="button" aria-label="${tr('Свернуть', 'Collapse')}">×</button>
      </div>
      <div class="jx-tune__picker">
        <button type="button" aria-label="${tr('Предыдущий вариант', 'Previous variant')}">${chevron}</button>
        <div aria-live="polite" aria-atomic="true"><strong></strong><span></span></div>
        <button type="button" aria-label="${next}">${chevron}</button>
      </div>
      <div class="jx-tune__body">
        ${fields.some(([id]) => id === 'overlay') ? `<div class="jx-tune__switch jx-tune__layout" role="group" aria-label="${tr('Положение баннера', 'Banner position')}">
          <button type="button">${tr('Под меню', 'Below menu')}</button>
          <button type="button">${tr('За меню', 'Behind menu')}</button>
        </div>` : ''}
        <div class="jx-tune__pose">
          <label class="jx-tune__lock"><input type="checkbox">${tr('Зафиксировать блик', 'Freeze light')}</label>
          <input id="${collection}-position" type="range" min="-60" max="60" step="0.1" value="0" aria-label="${tr('Положение блика', 'Light position')}">
        </div>
        <div class="jx-tune__switch jx-tune__groups" role="group" aria-label="${tr('Настройки', 'Settings')}">
          ${groups.map(([name], i) => `<button type="button" aria-controls="${collection}-group-${i}">${name}</button>`).join('')}
        </div>
        ${groups.map(([, list], i) => `<section id="${collection}-group-${i}">
          ${list.map(([id, title, , min, max]) => `
            <label for="${collection}-${id}">${title}<output for="${collection}-${id}"></output></label>
            <input type="range" id="${collection}-${id}" min="${min}" max="${max}">`).join('')}
        </section>`).join('')}
      </div>
      <div class="jx-tune__actions">
        <button type="button">${tr('Сбросить вариант', 'Reset variant')}</button>
        <button type="button">${tr('Скопировать ссылку', 'Copy link')}</button>
      </div>
      <input type="text" aria-label="${tr('Ссылка на настройки', 'Settings URL')}" hidden readonly>
    </aside>`;
  document.body.append(box);
  const dock = box.querySelector('.jx-tune__dock');
  const [tab, step] = dock.querySelectorAll('button');
  const aside = box.querySelector('aside');
  const close = box.querySelector('.jx-tune__head button');
  const picker = box.querySelector('.jx-tune__picker');
  const [prev, forward] = picker.querySelectorAll('button');
  const layouts = [...box.querySelectorAll('.jx-tune__layout button')];
  const tabs = [...box.querySelectorAll('.jx-tune__groups button')];
  const sections = [...box.querySelectorAll('section')];
  const lock = box.querySelector('[type=checkbox]');
  const position = box.querySelector('#' + collection + '-position');
  const link = box.querySelector('[type=text]');
  const [reset, copy] = box.querySelectorAll('.jx-tune__actions button');
  const copyText = copy.textContent;
  const sliders = ranges.map(([id]) => [id, box.querySelector('#' + collection + '-' + id)]);
  api.controls = { box, lock, position };
  const pose = query.get('pose');
  lock.checked = pose != null;
  position.value = pose == null ? api.glint * 100 : Math.max(-60, Math.min(60, Number(pose) / 10 || 0));
  if (lock.checked) api.aim?.(position.valueAsNumber / 100);

  function open(show) {
    aside.hidden = !show;
    dock.hidden = show;
    tab.setAttribute('aria-expanded', String(show));
  }
  function group(selected) {
    tabs.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === selected));
      sections[i].hidden = i !== selected;
    });
  }
  function save() {
    if (query.has('tune') || query.has('variant') || fields.some(([id]) => query.has(id))) {
      for (const id of ['tune', 'variant', 'pose', ...fields.map(([id]) => id)]) query.delete(id);
      const loc = document.location;
      document.defaultView.history.replaceState(null, '', loc.pathname + (query.size ? '?' + query : '') + loc.hash);
    }
    onChange(api.snapshot());
  }
  function apply(persist = true) {
    const {id: variant, name, values} = profiles[api.index];
    const number = (api.index + 1) + ' / ' + profiles.length;
    picker.querySelector('strong').textContent = name;
    picker.querySelector('span').textContent = tab.querySelector('span').textContent = number;
    tab.title = name;
    tab.setAttribute('aria-label', heading + ' · ' + name + ' · ' + number);
    api.apply();
    layouts.forEach((button, i) => button.setAttribute('aria-pressed', String(i === values.overlay)));
    for (const [id, slider] of sliders) {
      const hidden = !(id in values) || variant === 'classic' && ['beam','fiber','tilt','tone'].includes(id);
      const label = slider.labels[0];
      slider.hidden = label.hidden = hidden;
      if (hidden) continue;
      slider.value = values[id];
      if (id === 'blend' && !leaves) {
        label.querySelector('output').value = (100 - values.blend) + ' / ' + values.blend;
        slider.setAttribute('aria-valuetext', '1 – ' + (100 - values.blend) + '%, 4 – ' + values.blend + '%');
        continue;
      }
      label.querySelector('output').value = (values[id] > 0 && id === 'offset' ? '+' : '') + values[id] + (id === 'tilt' ? '°' : '%');
    }
    copy.textContent = copyText;
    link.hidden = true;
    if (persist) save();
  }
  function cycle(direction) {
    api.index = (api.index + direction + profiles.length) % profiles.length;
    apply();
  }
  tab.onclick = () => { open(true); close.focus({preventScroll: true}); };
  step.onclick = forward.onclick = () => cycle(1);
  prev.onclick = () => cycle(-1);
  close.onclick = () => { open(false); tab.focus({preventScroll: true}); };
  function escape(e) {
    if (e.key === 'Escape' && !aside.hidden) close.click();
  }
  document.addEventListener('keydown', escape);
  box.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
  tabs.forEach((button, i) => button.onclick = () => group(i));
  layouts.forEach((button, i) => button.onclick = () => { api.values.overlay = i; apply(); });
  for (const [id, slider] of sliders) {
    slider.oninput = () => {
      if (leaves && id === 'blend') {
        // Двигаем вместе со смесью только те параметры, которые не правили вручную.
        const old = silkMix(api.values.blend);
        const next = silkMix(slider.valueAsNumber);
        for (const key of Object.keys(old)) {
          if (api.values[key] === old[key]) api.values[key] = next[key];
        }
      }
      api.values[id] = slider.valueAsNumber;
      apply(false);
    };
    slider.onchange = save;
  }
  position.oninput = () => {
    lock.checked = true;
    api.aim?.(position.valueAsNumber / 100);
    link.hidden = true;
  };
  lock.onchange = () => {
    link.hidden = true;
  };
  reset.onclick = () => {
    Object.assign(api.values, profiles[api.index].defaults);
    apply();
  };
  copy.onclick = async () => {
    const url = new URL(document.location.pathname, location.origin);
    if (en) url.searchParams.set('lang', 'en');
    url.searchParams.set('tune', '1');
    url.searchParams.set('variant', api.profile.id);
    if (lock.checked) url.searchParams.set('pose', Math.round(position.valueAsNumber * 10));
    for (const [id, n] of Object.entries(api.values)) url.searchParams.set(id, n);
    const share = new URL('./', location.href);
    share.searchParams.set('page', url.pathname.split('/').pop() + url.search);
    try {
      await navigator.clipboard.writeText(share.href);
      copy.textContent = tr('Скопировано', 'Copied');
      setTimeout(() => { copy.textContent = copyText; }, 1800);
    } catch {
      link.hidden = false;
      link.value = share.href;
      link.select();
    }
  };
  group(0);
  apply(false);
  open(query.get('tune') === '1');
  return () => {
    document.removeEventListener('keydown', escape);
    api.controls = null;
    box.remove();
  };
};
