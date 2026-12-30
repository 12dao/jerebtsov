/* Карты одного фрагмента шпона: цвет, поворот волокон на 360°, шероховатость. */
(() => {
  'use strict';
  const panel = document.querySelector('.jx-veneer');
  if (!panel) return;
  const images = [...panel.querySelectorAll('img')];
  const lightMaps = images.slice(1);
  const wood = images[0];
  const strength = Number(panel.dataset.strength);
  const stretch = Math.exp(1.82 * strength);
  const initial = Number(panel.dataset.angle);
  const radians = Math.PI / 180;
  const leaves = panel.classList.contains('jx-veneer--leaves');

  // Профиль хранит свои параметры. Положение руки общее для сравнения при одном угле.
  function setupLighting(collection) {
    const query = new URLSearchParams(location.search);
    let en = document.documentElement.lang === 'en';
    try { en ||= sessionStorage.getItem('jx-lang') === 'en'; } catch {}
    if (query.has('lang')) en = query.get('lang') === 'en';
    const tr = (ru, english) => en ? english : ru;
    const defaultBlend = leaves ? 20 : collection === 'horses' ? 66 : 50;
    const groups = [
      [tr('Шпон', 'Veneer'), [
        ['blend', leaves ? tr('Доля перелива', 'Shimmer share') : tr('Баланс 1 / 4', 'Mix 1 / 4'), defaultBlend, 0, 100],
        ['light', tr('Яркость', 'Intensity'), 28, 0, 100],
        ['beam', tr('Ширина света', 'Light width'), 100, 12, 200],
        ['fiber', tr('Перелив волокон', 'Grain contrast'), 68, 0, 100],
        ['tilt', tr('Наклон', 'Tilt'), 12, -60, 60],
        ['tone', tr('Теплота', 'Warmth'), 55, 0, 100]
      ]],
      [tr('Тень', 'Shadow'), [
        ['shadow', tr('Затемнение', 'Strength'), 7, 0, 100],
        ['width', tr('Ширина', 'Width'), 84, 10, 160],
        ['offset', tr('Смещение', 'Side offset'), 14, -70, 70],
        ['limit', tr('Порог яркости', 'Luminance cutoff'), ...(leaves ? [83, 55, 100] : [23, 8, 32])]
      ]],
      leaves ? [tr('Меню', 'Menu'), [
        ['menu', tr('Свет под меню', 'Menu light'), 72, 0, 100],
        ['fade', tr('Длина градиента', 'Fade length'), 52, 0, 90]
      ]] : [tr('Золото', 'Gold'), [
        ['metal', tr('Светлота золота', 'Gold lightness'), 100, 0, 100],
        ['gold', tr('Яркость блика', 'Glint intensity'), 57, 0, 100],
        ['spread', tr('Ширина блика', 'Glint width'), 126, 10, 150],
        ['white', tr('Белая зона', 'White core'), 21, 0, 85]
      ]]
    ];
    const ranges = groups.flatMap(([, list]) => list);
    // Рассеянный свет, направленный свет, отражение от волокон и форма источника.
    const profiles = leaves ? [
      {id: 'satin', name: tr('Мягкий шёлк', 'Soft satin'), source: [.018, .27, .39, 1],
        settings: {light: 75, beam: 122, fiber: 78, tilt: -15, tone: 39, shadow: 9, width: 94, offset: -34}},
      {id: 'window', name: tr('Свет из окна', 'Window light'), source: [.005, .55, .19, 3],
        settings: {light: 85, beam: 49, fiber: 68, tilt: 36, tone: 20, shadow: 13, width: 72, offset: 35}},
      {id: 'grain', name: tr('Перелив веера', 'Fan shimmer'), source: [.005, .07, .78, 2],
        settings: {light: 89, beam: 144, fiber: 98, tilt: 6, tone: 58, shadow: 16, width: 150, offset: -6}}
    ] : [
      {id: 'sample', name: tr('Как в образце', 'Sample'), source: [.053, .265, .30, 0],
        settings: {light: 68, beam: 124, fiber: 76, tilt: 14, tone: 43, shadow: 13, offset: -41, metal: 29, gold: 73, spread: 87, white: 9}},
      {id: 'satin', name: tr('Матовый шёлк', 'Satin'), source: [.125, .235, .18, 1],
        settings: {light: 64, beam: 166, fiber: 38, tilt: -12, tone: 64, shadow: 6, metal: 62, gold: 57, spread: 142, white: 10}},
      {id: 'grain', name: tr('Контраст волокон', 'Grain contrast'), source: [.035, .088, .435, 2],
        settings: {light: 74, beam: 145, fiber: 94, tilt: 6, tone: 72, shadow: 19, width: 120, offset: -36, metal: 35, gold: 72, spread: 94, white: 14}},
      {id: 'window', name: tr('Свет из окна', 'Window light'), source: [.06, .37, .19, 3],
        settings: {light: 72, beam: 56, fiber: 64, tilt: 32, tone: 28, shadow: 18, width: 82, offset: 44, metal: 38, gold: 94, spread: 45, white: 9}},
      {id: 'classic', name: tr('Исходный', 'Original'), source: [0, 0, 0, -1], settings: {}},
      {id: 'mix', name: tr('Микс 1 + 4', 'Mix 1 + 4'), settings: {
        light: 50, beam: 90, fiber: 79, tilt: 5, tone: 52, shadow: 30, width: 83, offset: 2,
        metal: 34, gold: 84, spread: 66, white: 9
      }}
    ];
    // Смешиваем исходные настройки, не меняя личную калибровку отдельных вариантов.
    const primary = profiles.find(p => p.id === (leaves ? 'satin' : 'sample'));
    const secondary = profiles.find(p => p.id === (leaves ? 'grain' : 'window'));
    function silkMix(percent) {
      const result = {};
      for (const [id, value] of Object.entries(primary.settings)) {
        result[id] = Math.round((value * (100 - percent) + secondary.settings[id] * percent) / 100);
      }
      return result;
    }
    if (leaves) profiles.unshift({id: 'mix', name: tr('Шёлк + веер', 'Satin + fan'), settings: silkMix(defaultBlend)});
    const key = 'jx-' + collection + '-light-v3';
    const read = name => { try { return JSON.parse(localStorage.getItem(name)); } catch { return null; } };
    const legacy = collection === 'dune' ? read('jx-dune-light-v2') : null;
    const saved = read(key);
    const fields = leaves ? ranges : [...ranges, ['overlay', '', 1, 0, 1]];
    const oldLink = !leaves && !query.has('variant') && fields.some(([id]) => query.has(id));
    const previous = leaves && !saved?.mix ? null : saved;
    const requested = oldLink ? 'classic' : query.get('variant') || previous?.selected || (legacy ? 'classic' : 'mix');
    let index = Math.max(0, profiles.findIndex(p => p.id === requested));
    function clamp(raw, fallback, min, max) {
      const n = Number(raw ?? fallback);
      return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
    }
    for (const [i, p] of profiles.entries()) {
      const stored = saved?.[p.id] ?? (p.id === 'classic' ? legacy : null);
      const blend = leaves && p.id === 'mix' && i === index ? query.get('blend') : null;
      const linked = blend == null ? null : silkMix(clamp(blend, defaultBlend, 0, 100));
      p.values = {};
      p.defaults = {};
      for (const [id, , value, min, max] of fields) {
        if (id === 'blend' && p.id !== 'mix') continue;
        const fallback = p.settings[id] ?? value;
        p.defaults[id] = fallback;
        p.values[id] = clamp((i === index ? query.get(id) : null) ?? linked?.[id] ?? stored?.[id], fallback, min, max);
      }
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
          ${!leaves ? `<div class="jx-tune__switch jx-tune__layout" role="group" aria-label="${tr('Положение баннера', 'Banner position')}">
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
    const header = document.querySelector('.jx-top');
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
    const api = {get values() { return profiles[index].values; },
      get profile() { return profiles[index]; }, primary, secondary,
      box, lock, position, repaint: null, aim: null};
    const pose = query.get('pose') ?? (query.has('variant') || oldLink ? null : previous?.pose);
    lock.checked = pose != null;
    position.value = clamp(pose, 0, -600, 600) / 10;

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
      const keys = ['variant', 'pose', ...fields.map(([id]) => id)];
      if (keys.some(id => query.has(id))) {
        keys.forEach(id => query.delete(id));
        history.replaceState(history.state, '', location.pathname + (query.size ? '?' + query : '') + location.hash);
      }
      const state = {selected: profiles[index].id};
      if (lock.checked) state.pose = Math.round(position.valueAsNumber * 10);
      for (const p of profiles) state[p.id] = p.values;
      try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
    }
    function apply(persist = true) {
      const {id: variant, name, values} = profiles[index];
      const number = (index + 1) + ' / ' + profiles.length;
      picker.querySelector('strong').textContent = name;
      picker.querySelector('span').textContent = tab.querySelector('span').textContent = number;
      tab.title = name;
      tab.setAttribute('aria-label', heading + ' · ' + name + ' · ' + number);
      panel.dataset.variant = variant;
      if (leaves) {
        header?.style.setProperty('--leaves-menu', values.menu / 100);
        header?.style.setProperty('--leaves-fade', -values.fade + '%');
      } else {
        const over = !!values.overlay;
        header?.classList.toggle('jx-top--photo', over);
        header?.classList.toggle('jx-top--dark-wood', over);
        panel.classList.toggle('is-overlay', over);
        layouts.forEach((button, i) => button.setAttribute('aria-pressed', String(i === values.overlay)));
        // От тёплой бронзы в тени до прежнего светлого золота.
        const level = values.metal / 100;
        panel.style.setProperty('--gold-base', 'rgb(' + (140 + 58 * level) + ' ' + (94 + 87 * level) + ' ' + (57 + 85 * level) + ')');
        panel.style.setProperty('--gold-amount', values.gold / 100);
        panel.style.setProperty('--gold-width', values.spread + 'vw');
        panel.style.setProperty('--gold-core', values.white / 2 + '%');
      }
      for (const [id, slider] of sliders) {
        const hidden = !(id in values) || variant === 'classic' && ['beam','fiber','tilt','tone'].includes(id);
        const label = slider.labels[0];
        slider.hidden = label.hidden = hidden;
        if (hidden) continue;
        slider.value = values[id];
        if (id === 'blend' && !leaves) {
          label.querySelector('output').value = (100 - values.blend) + ' / ' + values.blend;
          slider.setAttribute('aria-valuetext', '1 — ' + (100 - values.blend) + '%, 4 — ' + values.blend + '%');
          continue;
        }
        label.querySelector('output').value = (values[id] > 0 && id === 'offset' ? '+' : '') + values[id] + (id === 'tilt' ? '°' : '%');
      }
      copy.textContent = copyText;
      link.hidden = true;
      if (persist) save();
      api.repaint?.();
    }
    function cycle(direction) {
      index = (index + direction + profiles.length) % profiles.length;
      apply();
    }
    tab.onclick = () => { open(true); close.focus({preventScroll: true}); };
    step.onclick = forward.onclick = () => cycle(1);
    prev.onclick = () => cycle(-1);
    close.onclick = () => { open(false); tab.focus({preventScroll: true}); };
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !aside.hidden) close.click();
    });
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
        apply();
      };
    }
    position.oninput = () => {
      lock.checked = true;
      api.aim?.(position.valueAsNumber / 100);
      link.hidden = true;
    };
    position.onchange = save;
    lock.onchange = () => {
      link.hidden = true;
      save();
    };
    reset.onclick = () => {
      Object.assign(api.values, profiles[index].defaults);
      apply();
    };
    copy.onclick = async () => {
      const url = new URL(location.pathname, location.origin);
      if (en) url.searchParams.set('lang', 'en');
      url.searchParams.set('tune', '1');
      url.searchParams.set('variant', profiles[index].id);
      if (lock.checked) url.searchParams.set('pose', Math.round(position.valueAsNumber * 10));
      for (const [id, n] of Object.entries(api.values)) url.searchParams.set(id, n);
      try {
        await navigator.clipboard.writeText(url.href);
        copy.textContent = tr('Скопировано', 'Copied');
        setTimeout(() => { copy.textContent = copyText; }, 1800);
      } catch {
        link.hidden = false;
        link.value = url.href;
        link.select();
      }
    };
    group(0);
    apply(false);
    open(query.get('tune') === '1');
    return api;
  }
  const collection = leaves ? 'leaves' : panel.classList.contains('jx-veneer--horses') ? 'horses'
    : panel.classList.contains('jx-veneer--dune') ? 'dune' : null;
  const lighting = collection ? setupLighting(collection) : null;

  // У Leaves object-fit: cover. Луч движется по видимой части шпона,
  // а углы волокон читаются в координатах полного листа.
  function frameScale() {
    if (!leaves) return [wood.clientWidth / panel.clientWidth, 1];
    const ratio = panel.clientHeight / panel.clientWidth * wood.naturalWidth / wood.naturalHeight;
    return [Math.max(1, ratio), Math.max(1, 1 / ratio)];
  }

  // Ширина и смещение заданы в процентах видимой панорамы.
  function reflection(glint, scale) {
    const p = lighting.values;
    return [
      p.light / 100, p.shadow / 100, p.limit / 100,
      (glint * .82 + p.offset / 100) * scale, p.width / 200 * scale
    ];
  }
  // Свет от окна и рассеянное отражение считаются в координатах экрана.
  // Волокна и маска стыков остаются привязаны к исходному листу шпона.
  function illumination(glint, scale) {
    const p = lighting.values;
    const aspect = panel.clientHeight / panel.clientWidth;
    const slope = tilt => Math.tan(tilt * radians) * aspect;
    const {source} = lighting.profile;
    if (source) {
      return [scale, glint, 200 / p.beam, slope(p.tilt), p.fiber / 100, p.tone / 100, ...source, 0, 0, 0];
    }
    const a = lighting.primary, b = lighting.secondary, weight = p.blend / 100;
    const mix = n => a.source[n] * (1 - weight) + b.source[n] * weight;
    if (leaves) {
      // На светлом шпоне один луч плавно переходит от шёлка к контрастному вееру.
      return [scale, glint, 200 / p.beam, slope(p.tilt), p.fiber / 100, p.tone / 100,
        mix(0), mix(1), mix(2), 5, 0, 0, weight];
    }
    // Для тёмного шпона у каждого из двух источников свои ширина и наклон.
    // Сохраняем углы и пропорции из ссылок при изменении начальных настроек микса.
    const size = lamp => (200 / lamp.defaults.beam) * 90 / p.beam;
    const tilt = lamp => slope(lamp.defaults.tilt + p.tilt - 23);
    return [scale, glint, size(a), tilt(a), p.fiber / 100, p.tone / 100,
      mix(0), mix(1), mix(2), 4, size(b), tilt(b), weight];
  }
  const maps = lighting ? [...lightMaps, wood] : lightMaps;

  function gpu(canvas, gl) {
    const program = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, `#version 300 es
      out vec2 uv;
      void main() {
        vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
        uv = vec2(p.x, 1.0 - p.y);
        gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
      }`);
    attach(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      in vec2 uv;
      uniform sampler2D rotation, roughness, veneer;
      uniform bool lighting;
      const bool pale = ${leaves};
      uniform float scaleY;
      uniform vec3 strength;
      uniform vec2 band;
      uniform vec4 beam, source;
      uniform vec2 finish;
      uniform vec3 secondBeam;
      uniform vec2 light;
      uniform float stretch;
      out vec4 color;
      void main() {
        float a = -6.2831853 * texture(rotation, uv).r;
        vec2 grain = vec2(cos(a), sin(a));
        vec2 h = light - 0.125 * (uv - 0.5) * vec2(1.0, float(textureSize(rotation, 0).y) / float(textureSize(rotation, 0).x));
        vec2 local = vec2(dot(h, grain), dot(h, vec2(-grain.y, grain.x)));
        float r = texture(roughness, uv).r;
        vec2 axes = (r*r*r*r) * vec2(1.0 / stretch, stretch) + 0.0015;
        float d = 1.0 - dot(h,h) + dot(local * local, 1.0 / axes);
        float sheen = 0.0079 / (sqrt(axes.x * axes.y) * d*d);
        float shine = min(0.30, 1.25 * sheen);
        vec3 tint = vec3(1.0, 0.92, 0.82);
        if (!lighting) {
          color = vec4(tint, shine);
          return;
        }
        // Повторяем CSS-фильтр шпона и экранное наложение света.
        // Считаем яркость уже освещённой поверхности, до золотых вставок.
        vec3 base = clamp(((texture(veneer, uv).rgb - 0.5) * 1.08 + 0.5) * 1.015, 0.0, 1.0);
        vec3 screen = tint + (1.0 - tint) * base;
        float lit = strength.x * shine;
        if (source.w >= 0.0) {
          // Шелковистый отсвет лака и более тёплый отклик волокон под ним.
          vec2 pos = (uv - .5) * vec2(beam.x, scaleY);
          float t = pos.x + beam.w * pos.y - beam.y * 1.18;
          float y = pos.y + .24 - beam.y * .45;
          float x = t * beam.z;
          float field = 1. / (1. + 2.4 * x*x + 1.45 * y*y);
          if (source.w == 0. || source.w == 4.) {
            // Отражение окна пересекает верхний край, даже когда волокна темнеют.
            float rim = x - .63 + .3 * pos.y;
            float top = y + .14;
            field += .88 / (1. + 5. * rim*rim + 5.5 * top*top);
          }
          if (source.w == 1. || source.w == 2. || source.w == 5.) {
            float silk = 1. / (1. + 1.6*x*x + .45*y*y);
            float fan = 1. / (1. + 2.*x*x + .32*pos.y*pos.y);
            field = source.w == 5. ? mix(silk, fan, secondBeam.z) : (source.w == 1. ? silk : fan);
          }
          if (source.w == 3. || source.w == 4.) {
            float wx = source.w == 3. ? x : (pos.x + secondBeam.y * pos.y - beam.y * 1.18) * secondBeam.x;
            float windowLight = (1. - smoothstep(.1, 1.3, abs(wx))) * (1. - .32*y*y);
            field = source.w == 3. ? windowLight : mix(field, windowLight, secondBeam.z);
          }
          // При повороте образца соседние участки с перпендикулярной
          // нарезкой меняются ролями. Шероховатость модулирует мелкие детали.
          float across = local.y * local.y / max(dot(h,h), .00001);
          float fiber = mix(across, min(1., shine * 3.8), .28);
          // На светлом шпоне сохраняем рисунок пор и тонкие стыки в засвете.
          float mid = pale ? .76 : .085;
          float detail = clamp(1. + (.367 - r) * 6. + (base.g - mid) * 2.8, .55, 1.45);
          float satin = source.x + source.y * field;
          float grainLight = source.z * finish.x * fiber * (.45 + .55 * field) * detail;
          vec3 lacquer = mix(vec3(.94,.94,1.), vec3(1.,.86,.75), finish.y);
          vec3 glowing = mix(vec3(1.,.92,.88), vec3(1.,.58,.44), finish.y);
          vec3 hue = (satin * lacquer + grainLight * glowing) / (satin + grainLight);
          screen = hue + (1. - hue) * base;
          float mask = pale ? smoothstep(.41,.72,base.g) : smoothstep(.01,.105,base.r);
          lit = strength.x * min(.76, satin + grainLight) * mask;
        }
        float luminance = dot(mix(base, screen, lit), vec3(.2126, .7152, .0722));
        float low = 1.0 - smoothstep(strength.z - .09, strength.z, luminance);
        float skew = pale ? .16 * scaleY / beam.x : .16;
        float distanceX = abs(uv.x - .5 + skew * (uv.y - .5) - band.x);
        float dark = strength.y * low * (1.0 - smoothstep(0.0, band.y, distanceX));
        // Два слоя (свет, затем тень) в одной прозрачной текстуре.
        float white = lit * (1.0 - dark);
        float alpha = white + dark;
        color = vec4(screen * white / max(alpha, .000001), alpha);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Veneer shader');
    gl.useProgram(program);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    const names = ['rotation', 'roughness', 'veneer'];
    maps.forEach((image, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      // Не усредняем углы на границах деталей.
      const angleMap = names[i] === 'rotation';
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, angleMap ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, angleMap ? gl.NEAREST : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (!angleMap) gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(gl.getUniformLocation(program, names[i]), i);
    });
    if (gl.getError() !== gl.NO_ERROR) throw Error('Veneer maps');
    gl.uniform1f(gl.getUniformLocation(program, 'stretch'), stretch);
    const lamp = gl.getUniformLocation(program, 'light');
    gl.uniform1i(gl.getUniformLocation(program, 'lighting'), lighting ? 1 : 0);
    const scaleY = gl.getUniformLocation(program, 'scaleY');
    const strength = gl.getUniformLocation(program, 'strength');
    const band = gl.getUniformLocation(program, 'band');
    const beam = gl.getUniformLocation(program, 'beam');
    const finish = gl.getUniformLocation(program, 'finish');
    const source = gl.getUniformLocation(program, 'source');
    const secondBeam = gl.getUniformLocation(program, 'secondBeam');
    return (x, y, glint) => {
      const scale = Math.min(1, (window.devicePixelRatio || 1) *
        Math.max(wood.clientWidth / wood.naturalWidth, wood.clientHeight / wood.naturalHeight));
      const w = Math.round(wood.naturalWidth * scale), h = Math.round(wood.naturalHeight * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      if (lighting) {
        const [sx, sy] = frameScale();
        gl.uniform1f(scaleY, sy);
        const [light, depth, cutoff, center, radius] = reflection(glint, 1 / sx);
        gl.uniform3f(strength, light, depth, cutoff);
        gl.uniform2f(band, center, radius);
        const params = illumination(glint, sx);
        gl.uniform4fv(beam, params.slice(0,4));
        gl.uniform2fv(finish, params.slice(4,6));
        gl.uniform4fv(source, params.slice(6,10));
        gl.uniform3fv(secondBeam, params.slice(10));
      }
      gl.uniform2f(lamp, x, y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // Без WebGL 2 уменьшаем только слой света. Изображение под ним остаётся чётким.
  function cpu(canvas) {
    const w = canvas.width = 1024, h = canvas.height = Math.round(w * wood.naturalHeight / wood.naturalWidth);
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    const [rot, rough, base] = maps.map((img, i) => {
      ctx.imageSmoothingEnabled = i !== 0;
      ctx.drawImage(img, 0, 0, w, h);
      return ctx.getImageData(0, 0, w, h).data;
    });
    const output = ctx.createImageData(w, h);
    const sin = [], cos = [], ax = [], ay = [], spec = [];
    for (let n = 0; n < 256; n++) {
      sin[n] = Math.sin(-2 * Math.PI * n / 255);
      cos[n] = Math.cos(-2 * Math.PI * n / 255);
      ax[n] = 1 / ((n / 255) ** 4 / stretch + 0.0015);
      ay[n] = 1 / ((n / 255) ** 4 * stretch + 0.0015);
      spec[n] = 0.0079 * Math.sqrt(ax[n] * ay[n]);
    }
    const dst = output.data;
    for (let k = 0; k < dst.length; k += 4) {
      dst[k] = 255;
      dst[k+1] = 235;
      dst[k+2] = 209;
    }
    const filtered = Array.from({length: 256}, (_, n) =>
      Math.min(1, Math.max(0, ((n / 255 - .5) * 1.08 + .5) * 1.015)));
    const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
    return (lx, ly, glint) => {
      const [sx, sy] = frameScale();
      const skew = leaves ? .16 * sy / sx : .16;
      const mid = leaves ? .76 : .085;
      const [light, depth, cutoff, center, radius] = lighting ? reflection(glint, 1 / sx) : [];
      const [scale, pos, size, slope, contrast, warmth, ambient, diffuse, gain, shape, sizeB, slopeB, weight] =
        lighting ? illumination(glint, sx) : [];
      for (let y = 0, k = 0; y < h; y++) {
        const py = ((y + .5) / h - .5) * sy, lightY = py + .24 - pos * .45;
        const shift = slope * py - pos * 1.18;
        const shiftB = slopeB * py - pos * 1.18;
        const hy = ly - 0.125 * (y - h / 2) / w;
        for (let x = 0; x < w; x++, k += 4) {
          const hx = lx - 0.125 * (x - w / 2) / w, a = rot[k], r = rough[k];
          const u = hx * cos[a] + hy * sin[a], v = hy * cos[a] - hx * sin[a];
          const d = 1 - hx*hx - hy*hy + u*u * ax[r] + v*v * ay[r], s = spec[r] / (d*d);
          const shine = Math.min(0.30, 1.25 * s);
          if (!lighting) {
            dst[k+3] = 255 * shine;
            continue;
          }
          // Те же маска теней и наложение света, что и в WebGL.
          let lit = light * shine;
          const red = filtered[base[k]], green = filtered[base[k+1]], blue = filtered[base[k+2]];
          let sr = 1, sg = .92 + .08 * green, sb = .82 + .18 * blue;
          if (shape >= 0) {
            const px = (((x + .5) / w - .5) * scale + shift) * size;
            let field = 1 / (1 + 2.4 * px*px + 1.45 * lightY*lightY);
            if (shape === 0 || shape === 4) {
              const rim = px - .63 + .3 * py, top = lightY + .14;
              field += .88 / (1 + 5 * rim*rim + 5.5 * top*top);
            }
            if (shape === 1 || shape === 2 || shape === 5) {
              const silk = 1 / (1 + 1.6 * px*px + .45 * lightY*lightY);
              const fan = 1 / (1 + 2 * px*px + .32 * py*py);
              field = shape === 5 ? silk * (1 - weight) + fan * weight : shape === 1 ? silk : fan;
            }
            if (shape === 3 || shape === 4) {
              const wx = shape === 3 ? px : (((x + .5) / w - .5) * scale + shiftB) * sizeB;
              const windowLight = (1 - smooth((Math.abs(wx) - .1) / 1.2)) * (1 - .32 * lightY*lightY);
              field = shape === 3 ? windowLight : field * (1 - weight) + windowLight * weight;
            }
            const across = v*v / Math.max(hx*hx + hy*hy, .00001);
            const fiber = .72 * across + .28 * Math.min(1, shine * 3.8);
            const detail = Math.min(1.45, Math.max(.55, 1 + (.367 - r/255) * 6 + (green - mid) * 2.8));
            const satin = ambient + diffuse * field;
            const grain = gain * contrast * fiber * (.45 + .55 * field) * detail;
            const total = satin + grain;
            sr = 1 - (1 - red) * satin * (.06 - .06 * warmth) / total;
            sg = 1 - (1 - green) * (satin * (.06 + .08 * warmth) + grain * (.08 + .34 * warmth)) / total;
            sb = 1 - (1 - blue) * (satin * .25 * warmth + grain * (.12 + .44 * warmth)) / total;
            const mask = leaves ? smooth((green - .41) / .31) : smooth((red - .01) / .095);
            lit = light * Math.min(.76, total) * mask;
          }
          const luma = (1 - lit) * (.2126 * red + .7152 * green + .0722 * blue)
                     + lit * (.2126 * sr + .7152 * sg + .0722 * sb);
          const distance = Math.abs((x + .5) / w - .5 + skew * ((y + .5) / h - .5) - center);
          const dark = depth * smooth((cutoff - luma) / .09) * smooth(1 - distance / radius);
          const white = lit * (1 - dark), alpha = white + dark;
          const color = 255 * white / Math.max(alpha, .000001);
          dst[k] = color * sr;
          dst[k+1] = color * sg;
          dst[k+2] = color * sb;
          dst[k+3] = alpha * 255;
        }
      }
      ctx.putImageData(output, 0, 0);
    };
  }

  // Уменьшаем шпон отдельно от движущегося света. При прямом сжатии
  // 3072 пикселей до ширины телефона тонкие стыки превращаются в пунктир.
  function fitWood(image) {
    if (!window.ResizeObserver) return;
    const wood = document.createElement('canvas');
    const ctx = wood.getContext('2d', {alpha: false});
    if (!ctx) return;
    wood.setAttribute('aria-hidden', 'true');
    wood.className = 'jx-veneer__wood';
    function fit() {
      const ratio = image.naturalWidth / image.naturalHeight;
      const pixels = Math.max(image.clientWidth, image.clientHeight * ratio) * (window.devicePixelRatio || 1);
      const width = Math.min(image.naturalWidth, Math.ceil(pixels));
      if (!width || (wood.isConnected && wood.width === width)) return;
      let source = image;
      while ((source.naturalWidth || source.width) > 2 * width) {
        const half = document.createElement('canvas');
        half.width = Math.round((source.naturalWidth || source.width) / 2);
        half.height = Math.round(half.width / ratio);
        half.getContext('2d').drawImage(source, 0, 0, half.width, half.height);
        source = half;
      }
      wood.width = width;
      wood.height = Math.round(width / ratio);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 0, 0, wood.width, wood.height);
      if (!wood.isConnected) image.after(wood);
    }
    fit();
    new ResizeObserver(fit).observe(panel);
  }

  function start() {
    // На Horses и Dune фактуру вырезают векторные контуры. Растр нужен только для
    // расчёта освещения и как фон, пока загружается лист Espresso.
    if (!panel.querySelector('.jx-veneer__panels')) fitWood(wood);
    let canvas = document.createElement('canvas');
    let draw;
    const gl = canvas.getContext('webgl2', {premultipliedAlpha: false, antialias: false, depth: false});
    if (gl) {
      try { draw = gpu(canvas, gl); } catch { /* Используем Canvas 2D. */ }
    }
    function use2d() {
      const fallback = document.createElement('canvas');
      canvas.remove();
      draw = cpu(fallback);
      canvas = fallback;
    }
    if (!draw) use2d();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let glint = 0, targetGlint = 0;
    let angle = initial, goal = initial, frame = 0, last = 0, visible = true;
    function requestPaint() {
      if (visible && !frame) frame = requestAnimationFrame(paint);
    }
    function paint(now) {
      frame = 0;
      const delta = ((goal - angle) % 360 + 540) % 360 - 180;
      const dt = last ? Math.min(now - last, 80) : 16;
      const ease = reduce.matches ? 1 : 1 - Math.exp(-dt / 65);
      angle = Math.abs(delta) < 0.15 ? goal : angle + delta * ease;
      if (lighting) {
        const shift = targetGlint - glint;
        glint = Math.abs(shift) < 0.0003 ? targetGlint : glint + shift * ease;
        if (!leaves) {
          // Крайние силуэты HRS_2_2 расположены на 31% и 69% ширины кадра.
          // Замедляем блик у них, оставляя свет на шпоне под полным управлением мыши.
          const metal = collection === 'horses' ? .19 * Math.sin(Math.PI * glint / 1.2) : glint;
          panel.style.setProperty('--glint', metal);
        }
      }
      if (angle !== goal || (lighting && glint !== targetGlint)) {
        last = now;
        requestPaint();
      } else {
        last = 0;
      }
      draw(0.172 * Math.cos(angle * radians), 0.172 * Math.sin(angle * radians), glint);
    }
    function aim(value, position) {
      goal = value === 360 ? 360 : (value % 360 + 360) % 360;
      if (lighting) targetGlint = position ?? (goal / 360 - 0.5);
      if (lighting) lighting.position.value = targetGlint * 100;
      const degrees = Math.round(goal);
      panel.setAttribute('aria-valuenow', degrees);
      panel.setAttribute('aria-valuetext', degrees + '°');
      requestPaint();
    }
    function point(event) {
      if (!event.isPrimary || (lighting && (lighting.lock.checked || lighting.box.contains(event.target)))) return;
      const touch = event.pointerType === 'touch';
      if (touch && !panel.contains(event.target)) return;
      // Мышь управляет светом со всей видимой страницы. Касания работают на образце.
      const area = touch ? panel.getBoundingClientRect() : {
        left: 0, top: 0, width: window.innerWidth, height: window.innerHeight
      };
      const x = (event.clientX - area.left) / area.width - 0.5;
      const y = (event.clientY - area.top) / area.height - 0.5;
      // Угол меняет свет на шпоне. Блик скользит за указателем без скачка на 360°.
      if (lighting) lighting.aim(x - .18 * y);
      else aim(initial + 360 * x - 72 * y, x - .18 * y);
    }
    function show() {
      canvas.className = 'jx-veneer__light';
      canvas.setAttribute('aria-hidden', 'true');
      paint(performance.now());
      panel.append(canvas);
    }
    if ('ResizeObserver' in window) {
      new ResizeObserver(requestPaint).observe(panel);
    } else {
      window.addEventListener('resize', requestPaint);
    }
    if (gl && canvas === gl.canvas) {
      canvas.addEventListener('webglcontextlost', () => {
        cancelAnimationFrame(frame);
        frame = 0;
        use2d();
        show();
      }, {once: true});
    }
    if (lighting) {
      lighting.repaint = requestPaint;
      lighting.aim = value => aim(initial + 360 * value, value);
      if (lighting.lock.checked) {
        targetGlint = glint = lighting.position.valueAsNumber / 100;
        goal = angle = initial + 360 * glint;
      }
    }
    show();
    panel.tabIndex = 0;
    panel.setAttribute('role', 'slider');
    panel.setAttribute('aria-label', document.documentElement.lang === 'en'
      ? 'Light angle on the ' + wood.alt + ' veneer' : 'Угол света на шпоне ' + wood.alt);
    panel.setAttribute('aria-valuemin', '0');
    panel.setAttribute('aria-valuemax', '360');
    aim(angle, glint);
    window.addEventListener('pointermove', point, {capture: true, passive: true});
    panel.addEventListener('pointerdown', point, {passive: true});
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) requestPaint();
        else {
          cancelAnimationFrame(frame);
          frame = 0;
          last = 0;
        }
      }).observe(panel);
    }
    panel.addEventListener('keydown', e => {
      const steps = {ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5};
      if (lighting) {
        const value = Number(lighting.position.value);
        if (e.key === 'Home') lighting.aim(leaves ? -initial / 360 : -.5);
        else if (e.key === 'End') lighting.aim(leaves ? 1 - initial / 360 : .5);
        else if (steps[e.key]) lighting.aim(Math.max(-.6, Math.min(.6, value / 100 + steps[e.key] / 360)));
        else return;
        if (lighting.lock.checked) lighting.position.dispatchEvent(new Event('change'));
      } else if (e.key === 'Home') aim(0);
      else if (e.key === 'End') aim(360);
      else if (steps[e.key]) aim(goal + steps[e.key]);
      else return;
      e.preventDefault();
      e.stopPropagation(); // Стрелки внутри образца не должны листать галерею.
    });
  }

  // Если карта недоступна, оставляем исходный шпон без интерактивных элементов.
  const ready = new Promise(resolve => {
    if (document.readyState !== 'loading') resolve();
    else document.addEventListener('DOMContentLoaded', resolve, {once: true});
  });
  Promise.all([ready, ...images.map(image => image.decode())]).then(start).catch(() => {});
})();
