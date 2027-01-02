/* Карты одного фрагмента шпона: цвет, поворот волокон на 360°, шероховатость. */
(() => {
  'use strict';
  const epoch = performance.now();
  function initFinishes() {
    const picker = document.querySelector('.jx-finishes');
    const panel = picker?.previousElementSibling;
    const sheet = panel?.querySelector('.jx-veneer__panels image');
    if (!sheet) return;
    const swatches = picker.querySelectorAll('button[data-wood]');
    for (const button of swatches) {
      button.style.setProperty('--chip', 'url("' + new URL(button.dataset.chip, document.baseURI).href + '")');
    }
    let revision = 0;
    function select(key, value) {
      panel.dataset[key] = value;
      for (const button of picker.querySelectorAll('button[data-' + key + ']')) {
        button.setAttribute('aria-pressed', String(button.dataset[key] === value));
      }
    }
    select('metal', 'gold');
    select('wood', '86');
    picker.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.metal) {
        select('metal', button.dataset.metal);
        panel.dispatchEvent(new Event('finishchange'));
        return;
      }
      const wood = button.dataset.wood;
      const current = ++revision;
      picker.setAttribute('aria-busy', 'true');
      try {
        const image = new Image();
        image.src = button.dataset.sheet;
        await image.decode();
        if (revision !== current) return;
        // Тот же лист для всех SVG-фрагментов. Стыки и углы остаются на месте.
        sheet.setAttribute('href', button.dataset.sheet);
        select('wood', wood);
        panel.dispatchEvent(new Event('finishchange'));
      } catch {
        if (revision === current) select('wood', panel.dataset.wood);
      } finally {
        if (revision === current) picker.removeAttribute('aria-busy');
      }
    });
    picker.hidden = false;
  }
  initFinishes();
  // На серию панелей нужен один поток показаний и одно разрешение.
  function motionInput() {
    const sensor = window.DeviceOrientationEvent;
    const motion = window.DeviceMotionEvent;
    if (!window.isSecureContext || !(sensor || motion) ||
        !(navigator.maxTouchPoints || matchMedia('(any-pointer: coarse)').matches)) return;
    const clients = new Set();
    const ask = [sensor, motion].find(source => typeof source?.requestPermission === 'function');
    let listening = false, hasSignal = false, requested = false;
    let reference, direction, last = 0, orientationAt = -Infinity;
    function project(x, y, source) {
      hasSignal = true;
      const angle = screen.orientation?.angle ?? window.orientation ?? 0;
      if (direction !== angle || source !== reference?.source) {
        direction = angle;
        reference = {x, y, source};
        last = 0;
        return;
      }
      const a = angle * Math.PI / 180;
      const dx = x - reference.x, dy = y - reference.y;
      const position = (Math.cos(a) + .32 * Math.sin(a)) * dx + (Math.sin(a) - .32 * Math.cos(a)) * dy;
      const value = .56 * Math.tanh(3.6 * position);
      if (Math.abs(value - last) < .013) return;
      last = value;
      for (const receive of clients) receive(value);
    }
    function orient({alpha, beta, gamma}) {
      if (!Number.isFinite(beta) || !Number.isFinite(gamma) || !window.DOMMatrix) return;
      orientationAt = performance.now();
      // Нормаль к экрану в начальной системе координат. Добавка крена
      // даёт отклик и при повороте вертикально стоящего телефона вокруг себя.
      const pose = new DOMMatrix().rotateSelf(0, 0, Number.isFinite(alpha) ? alpha : 0)
        .rotateSelf(beta, 0, 0).rotateSelf(0, gamma, 0);
      if (!reference?.neutral || direction !== (screen.orientation?.angle ?? window.orientation ?? 0)) {
        reference = null;
        project(0, 0, 'angles');
        reference.neutral = pose.inverse();
      }
      const relative = reference.neutral.multiply(pose);
      project(relative.m31 + .52 * relative.m12, relative.m32, 'angles');
    }
    function gravity(event) {
      if (performance.now() - orientationAt < 500) return;
      const a = event.accelerationIncludingGravity;
      if (Number.isFinite(a?.x) && Number.isFinite(a?.y)) project(a.x / 9.81, a.y / 9.81, 'gravity');
    }
    function listen() {
      const active = !document.hidden && clients.size > 0;
      if (active === listening) return;
      listening = active;
      reference = null;
      orientationAt = -Infinity;
      const method = active ? 'addEventListener' : 'removeEventListener';
      window[method]('deviceorientation', orient);
      window[method]('devicemotion', gravity);
    }
    // Подписываемся сразу при появлении шпона в кадре. Если браузер
    // ждёт явного разрешения, используем первое касание самого образца.
    if (ask) {
      async function enable(event) {
        if (hasSignal || requested || !event.isTrusted) return;
        requested = true;
        try {
          if (await ask.requestPermission() !== 'granted') return;
          // WebKit может пропустить подписки, сделанные до разрешения.
          listening = false;
          listen();
        } catch { /* Без доступа к датчику продолжает работать автоперелив. */ }
      }
      for (const surface of document.querySelectorAll('.v2-concept__banner, .jx-veneer, .jx-finishes, .jx-materials')) {
        surface.addEventListener('click', enable, {capture: true});
      }
    }
    document.addEventListener('visibilitychange', listen);
    return receive => active => {
      if (active) clients.add(receive);
      else clients.delete(receive);
      listen();
    };
  }
  const trackTilt = motionInput();
  // Общая полоса света пересекает образцы по очереди, даже в промежутках между ними.
  for (const section of document.querySelectorAll('.jx-metal-samples')) {
    const samples = [...section.querySelectorAll('li')];
    const stars = section.id === 'metals';
    function illuminate(x, y) {
      const area = section.getBoundingClientRect();
      if (!area.width) return;
      const centers = samples.map(sample => {
        const rect = sample.getBoundingClientRect();
        return [(rect.left + rect.width / 2 - area.left) / area.width,
                (rect.top + rect.height / 2 - area.top) / area.height];
      });
      samples.forEach((sample, i) => {
        const [cx, cy] = centers[i];
        const distance = Math.tanh((x - cx + .12 * (y - cy)) * 4);
        sample.style.setProperty('--shine-x', (50 - distance * (stars ? 48 : 28)) + '%');
        if (stars) sample.style.setProperty('--value', 1.31 - .54 * distance * distance);
      });
    }
    section.addEventListener('pointermove', event => {
      const r = section.getBoundingClientRect();
      illuminate((event.clientX - r.left)/r.width, (event.clientY - r.top)/r.height);
    }, {passive: true});
    function reset() {
      for (const sample of samples) {
        sample.style.removeProperty('--shine-x');
        sample.style.removeProperty('--value');
      }
    }
    section.addEventListener('pointerleave', reset);
    section.addEventListener('pointercancel', reset);
    const visible = trackTilt?.(value => illuminate(.5 + value, .5));
    if (visible && 'IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => visible(entry.isIntersecting)).observe(section);
    } else visible?.(true);
  }
  // Для светлой отделки задаём усиление и глубину полутени отдельно.
  // Светлый дуб № 55 отражает свет мягче остальных светлых отделок.
  const satin = {
    28: [1.03, .018], 177: [1.12, .032], 3: [1.19, .04],
    26: [1.22, .052], 27: [1.32, .074], 55: [.82, .045]
  };
  document.querySelectorAll('.jx-veneer, .v2-concept__veneer').forEach(mount);

function mount(panel) {
  const series = panel.closest('[data-veneer-series]');
  const cover = panel.closest('.jx-finishes-cover');
  const offset = Number(panel.dataset.phase || 0) * Math.PI / 180;
  const backdrop = panel.classList.contains('v2-concept__veneer');
  const afterGallery = panel.classList.contains('jx-veneer--after-gallery');
  const images = [...panel.querySelectorAll('img')];
  const lightMaps = images.slice(1);
  const wood = images[0];
  const strength = Number(panel.dataset.strength);
  const stretch = Math.exp(1.82 * strength);
  const initial = Number(panel.dataset.angle);
  const radians = Math.PI / 180;
  const leaves = backdrop || panel.classList.contains('jx-veneer--leaves');
  const pale = leaves && !panel.hasAttribute('data-dark');

  // Профиль хранит свои параметры. Положение руки общее для сравнения при одном угле.
  function setupLighting(collection) {
    const query = new URLSearchParams(location.search);
    let en = document.documentElement.lang === 'en';
    try { en ||= sessionStorage.getItem('jx-lang') === 'en'; } catch {}
    if (query.has('lang')) en = query.get('lang') === 'en';
    const tr = (ru, english) => en ? english : ru;
    const defaultBlend = leaves ? 8 : collection === 'horses' ? 66 : 50;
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
      !leaves && [tr('Золото', 'Gold'), [
        ['metal', tr('Светлота золота', 'Gold lightness'), 100, 0, 100],
        ['gold', tr('Яркость блика', 'Glint intensity'), 57, 0, 100],
        ['spread', tr('Ширина блика', 'Glint width'), 126, 10, 150],
        ['white', tr('Белая зона', 'White core'), 21, 0, 85]
      ]]
    ].filter(Boolean);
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
    if (leaves) profiles.unshift({id: 'mix', name: tr('Шёлк + веер', 'Satin + fan'),
      settings: {...silkMix(defaultBlend), shadow: 0}});
    const fields = leaves || afterGallery ? ranges : [...ranges, ['overlay', '', 1, 0, 1]];
    for (const p of profiles) {
      p.defaults = {};
      for (const [id, , value] of fields) {
        if (id !== 'blend' || p.id === 'mix') p.defaults[id] = p.settings[id] ?? value;
      }
      p.values = {...p.defaults};
    }

    const header = backdrop ? null : document.querySelector('.jx-top');
    const api = {
      collection, wood, leaves, en, tr, groups, fields, ranges, profiles, primary, secondary, silkMix,
      index: profiles.findIndex(p => p.id === 'mix'),
      glint: 0, controls: null, repaint: null, aim: null,
      get profile() { return profiles[this.index]; },
      get values() { return this.profile.values; },
      snapshot() { return {variant: this.profile.id, ...this.values}; },
      select, apply
    };
    api.original = api.snapshot();
    function select(config = api.original) {
      const index = profiles.findIndex(p => p.id === config.variant);
      api.index = index < 0 ? profiles.findIndex(p => p.id === 'mix') : index;
      const {defaults, values} = api.profile;
      const blend = Number(config.blend);
      const mix = leaves && api.profile.id === 'mix' && Number.isFinite(blend)
        ? silkMix(Math.min(100, Math.max(0, Math.round(blend)))) : {};
      for (const [id, , , min, max] of fields) {
        if (!(id in defaults)) continue;
        const n = Number(config[id] ?? mix[id] ?? defaults[id]);
        values[id] = Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : defaults[id];
      }
      apply();
    }
    function apply() {
      const {id: variant, values} = api.profile;
      panel.dataset.variant = variant;
      if (!leaves) {
        const over = !afterGallery && !!values.overlay;
        header?.classList.toggle('jx-top--photo', over);
        header?.classList.toggle('jx-top--dark-wood', over);
        panel.classList.toggle('is-overlay', over);
        // От тёплой бронзы в тени до прежнего светлого золота.
        const level = values.metal / 100;
        panel.style.setProperty('--gold-base', 'rgb(' + (144 + 65 * level) + ' ' + (113 + 80 * level) + ' ' + (66 + 94 * level) + ')');
        panel.style.setProperty('--gold-amount', values.gold / 100);
        panel.style.setProperty('--gold-width', values.spread + 'cqw');
        panel.style.setProperty('--gold-core', values.white / 2 + '%');
      }
      api.repaint?.();
    }
    const page = backdrop || series ? 'JEREBTSOV_col_leaves.html' : location.pathname.split('/').pop();
    select(window.JX_EDITS?.[page]?.lighting?.profile);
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
  const calibration = () => satin[panel.dataset.wood || (leaves && !backdrop ? 27 : 0)];
  const blackOak = () => panel.dataset.wood === '14';
  const lightGain = backdrop ? .8 : panel.id === 'n60' ? .37
    : leaves && !pale ? .61 : leaves ? 1.17 : 1;
  function reflection(glint, scale) {
    const p = lighting.values;
    const response = calibration();
    const gain = blackOak() ? (leaves ? .52 : .72) : response?.[0] ?? lightGain;
    return [
      p.light / 100 * gain,
      (!leaves && !['86', '60', '14', '1'].includes(panel.dataset.wood)) ? 0 : p.shadow / 100, p.limit / 100,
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
      const bool pale = ${pale};
      uniform float scaleY;
      uniform vec3 strength;
      uniform float penumbra;
      uniform bool marquetry, blackOak;
      uniform vec2 band;
      uniform vec4 beam, source;
      uniform vec2 finish;
      uniform vec3 secondBeam;
      uniform vec2 light;
      uniform float stretch;
      out vec4 color;
      void main() {
        vec2 angles = texture(rotation, uv).rg;
        float a = -6.2831853 * (marquetry ? angles.g : angles.r);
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
          color = vec4(tint * shine, shine);
          return;
        }
        // Повторяем CSS-фильтр шпона и экранное наложение света.
        // Считаем яркость уже освещённой поверхности, до золотых вставок.
        vec3 wood = texture(veneer, uv).rgb;
        vec3 base = clamp(((wood - 0.5) * 1.08 + 0.5) * 1.015, 0.0, 1.0);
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
          float satin = source.x + source.y * field;
          if (blackOak) {
            // Отражение лака гаснет вне светового пятна. На LEAVES видны поры
            // самого листа, а у SVG-панелей рельеф берём из карты шероховатости.
            float relief = ${leaves} ? .43 + .57 * smoothstep(.025, .09, wood.g)
                                     : clamp(1. + (.367 - r) * 5., .65, 1.15);
            float spot = max(0., field);
            lit = strength.x * min(.72, spot * spot * (satin + source.z * finish.x * fiber) * relief);
          } else {
            // На светлом шпоне сохраняем рисунок пор и тонкие стыки в засвете.
            float mid = pale ? .76 : .085;
            float detail = clamp(1. + (.367 - r) * 6. + (base.g - mid) * 2.8, .55, 1.45);
            float grainLight = source.z * finish.x * fiber * (.45 + .55 * field) * detail;
            vec3 lacquer = mix(vec3(.94,.94,1.), vec3(1.,.86,.75), finish.y);
            vec3 glowing = mix(vec3(1.,.92,.88), vec3(1.,.58,.44), finish.y);
            vec3 hue = (satin * lacquer + grainLight * glowing) / (satin + grainLight);
            screen = hue + (1. - hue) * base;
            float mask = pale ? smoothstep(.41,.72,base.g) : smoothstep(.01,.105,base.r);
            if (penumbra > 0.) mask = max(.79, mask);
            lit = strength.x * min(.76, satin + grainLight) * mask;
          }
        }
        if (penumbra > 0. || blackOak) screen = vec3(1.);
        float luminance = dot(mix(base, screen, lit), vec3(.2126, .7152, .0722));
        float low = 1.0 - smoothstep(strength.z - .09, strength.z, luminance);
        float skew = ${leaves} ? .16 * scaleY / beam.x : .16;
        float distanceX = abs(uv.x - .5 + skew * (uv.y - .5) - band.x);
        float dark = strength.y * low * (1.0 - smoothstep(0.0, band.y, distanceX));
        if (penumbra > 0.) {
          dark = penumbra * min(1., strength.x * 2.) * (1. - smoothstep(.04, .36, lit));
        }
        // Два слоя (свет, затем тень) в одной прозрачной текстуре.
        float white = lit * (1.0 - dark);
        // Отдаём уже умноженный на прозрачность цвет, в том числе в WebKit.
        color = vec4(screen * white, white + dark);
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
    const penumbra = gl.getUniformLocation(program, 'penumbra');
    const oak = gl.getUniformLocation(program, 'blackOak');
    const marquetry = gl.getUniformLocation(program, 'marquetry');
    const band = gl.getUniformLocation(program, 'band');
    const beam = gl.getUniformLocation(program, 'beam');
    const finish = gl.getUniformLocation(program, 'finish');
    const source = gl.getUniformLocation(program, 'source');
    const secondBeam = gl.getUniformLocation(program, 'secondBeam');
    return (x, y, glint) => {
      const scale = Math.min(series ? .85 : 1, (window.devicePixelRatio || 1) *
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
        gl.uniform1f(penumbra, calibration()?.[1] || 0);
        gl.uniform1i(oak, blackOak() ? 1 : 0);
        gl.uniform1i(marquetry, panel.dataset.metal === 'none' ? 1 : 0);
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
    const w = canvas.width = series ? 660 : 1024, h = canvas.height = Math.round(w * wood.naturalHeight / wood.naturalWidth);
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
      const mid = pale ? .76 : .085;
      const penumbra = calibration()?.[1] || 0;
      const black = blackOak();
      const channel = panel.dataset.metal === 'none' ? 1 : 0;
      const [light, depth, cutoff, center, radius] = lighting ? reflection(glint, 1 / sx) : [];
      const [scale, pos, size, slope, contrast, warmth, ambient, diffuse, gain, shape, sizeB, slopeB, weight] =
        lighting ? illumination(glint, sx) : [];
      for (let y = 0, k = 0; y < h; y++) {
        const py = ((y + .5) / h - .5) * sy, lightY = py + .24 - pos * .45;
        const shift = slope * py - pos * 1.18;
        const shiftB = slopeB * py - pos * 1.18;
        const hy = ly - 0.125 * (y - h / 2) / w;
        for (let x = 0; x < w; x++, k += 4) {
          const hx = lx - 0.125 * (x - w / 2) / w, a = rot[k+channel], r = rough[k];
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
            const satin = ambient + diffuse * field;
            if (black) {
              const relief = leaves ? .43 + .57 * smooth((base[k+1]/255 - .025) / .065)
                                    : Math.min(1.15, Math.max(.65, 1 + (.367 - r/255) * 5));
              const spot = Math.max(0, field);
              lit = light * Math.min(.72, spot * spot * (satin + gain * contrast * fiber) * relief);
            } else {
              const detail = Math.min(1.45, Math.max(.55, 1 + (.367 - r/255) * 6 + (green - mid) * 2.8));
              const grain = gain * contrast * fiber * (.45 + .55 * field) * detail;
              const total = satin + grain;
              sr = 1 - (1 - red) * satin * (.06 - .06 * warmth) / total;
              sg = 1 - (1 - green) * (satin * (.06 + .08 * warmth) + grain * (.08 + .34 * warmth)) / total;
              sb = 1 - (1 - blue) * (satin * .25 * warmth + grain * (.12 + .44 * warmth)) / total;
              const mask = pale ? smooth((green - .41) / .31) : smooth((red - .01) / .095);
              lit = light * Math.min(.76, total) * (penumbra ? Math.max(.79, mask) : mask);
            }
          }
          if (penumbra || black) sr = sg = sb = 1;
          const luma = (1 - lit) * (.2126 * red + .7152 * green + .0722 * blue)
                     + lit * (.2126 * sr + .7152 * sg + .0722 * sb);
          const distance = Math.abs((x + .5) / w - .5 + skew * ((y + .5) / h - .5) - center);
          const dark = penumbra
            ? penumbra * Math.min(1, light * 2) * (1 - smooth((lit - .04) / .32))
            : depth * smooth((cutoff - luma) / .09) * smooth(1 - distance / radius);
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
      const width = Math.min(image.naturalWidth, Math.ceil(pixels * (series ? 1.25 : 1)));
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
    const gl = canvas.getContext('webgl2', {premultipliedAlpha: true, antialias: false, depth: false});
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
    const surface = cover || (backdrop ? panel.parentElement : panel);
    let manual = false, phase = 0, tilt = 0, scroll = 0, moved = -Infinity;
    function scrollPosition() {
      const {top, height} = panel.getBoundingClientRect();
      scroll = .14 * Math.sin(Math.PI * ((innerHeight - top) / (innerHeight + height) - .5));
    }
    if (backdrop) scrollPosition();
    // Все образцы идут по общим часам, даже если один из них был вне экрана.
    // Проход за 1,8 с и короткая остановка у каждого края.
    const cycle = 2 * Math.PI / 4700;
    const seriesPhase = now => offset + (now - epoch) * cycle;
    const sweep = t => .52 * Math.sin(Math.max(-1, Math.min(1, Math.asin(Math.sin(t)) / 1.21)) * Math.PI / 2);
    let glint = series ? sweep(reduce.matches ? offset : seriesPhase(performance.now())) : 0;
    let targetGlint = glint;
    let angle = initial + 360 * glint, goal = angle, frame = 0, last = 0, visible = true;
    function requestPaint() {
      if (visible && !document.hidden && !frame) frame = requestAnimationFrame(paint);
    }
    function paint(now) {
      frame = 0;
      const auto = !manual && !reduce.matches && !lighting?.controls?.lock.checked;
      // Пока телефон движется, положение блика задаёт только датчик.
      // Через 0,6 с покоя плавно возвращаемся к общему ритму.
      const influence = Math.min(1, Math.max(0, (moved + 1150 - now) / 550));
      if (auto && !influence && last && now - last < 32) {
        requestPaint();
        return;
      }
      const dt = last ? Math.min(now - last, 100) : 16;
      if (auto) {
        phase = series ? seriesPhase(now) : phase + dt * cycle;
        const idle = sweep(phase) + scroll * .45;
        targetGlint = Math.max(-.56, Math.min(.56, idle + (tilt - idle) * influence));
        goal = initial + 360 * targetGlint;
        if (lighting) lighting.glint = targetGlint;
      }
      const delta = ((goal - angle) % 360 + 540) % 360 - 180;
      const ease = reduce.matches ? 1 : 1 - Math.exp(-dt / (auto && !influence ? 110 : 65));
      angle = Math.abs(delta) < 0.15 ? goal : angle + delta * ease;
      if (lighting) {
        const shift = targetGlint - glint;
        glint = Math.abs(shift) < 0.0003 ? targetGlint : glint + shift * ease;
        if (!leaves) {
          // Крайние силуэты HRS_2_2 расположены на 31% и 69% ширины кадра.
          // Замедляем блик у них, сохраняя полный ход света на шпоне.
          const metal = collection === 'horses' ? .19 * Math.sin(Math.PI * glint / 1.2) : glint;
          panel.style.setProperty('--glint', metal);
        }
      }
      if (auto || angle !== goal || (lighting && glint !== targetGlint)) {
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
      if (lighting) {
        lighting.glint = targetGlint;
        if (lighting.controls) lighting.controls.position.value = targetGlint * 100;
      }
      if (!backdrop && !cover) {
        const degrees = Math.round(goal);
        panel.setAttribute('aria-valuenow', degrees);
        panel.setAttribute('aria-valuetext', degrees + '°');
      }
      requestPaint();
    }
    function point(event) {
      if (event.pointerType !== 'mouse' || !event.isPrimary || lighting?.controls?.lock.checked) return;
      if (backdrop && reduce.matches) return;
      const rect = (cover || panel).getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      manual = true;
      const drift = cover ? .19 * Math.sin(offset) : 0;
      aim(initial + 360 * (x + drift) - 65 * y, x - .18 * y + drift);
    }
    function resume() {
      if (!manual) return;
      manual = false;
      // Подхватываем свет там, где пользователь оставил его.
      phase = Math.asin(Math.max(-1, Math.min(1, (glint - scroll * .45) / .52))) * 2.42 / Math.PI;
      requestPaint();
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
      if (lighting.controls?.lock.checked) {
        targetGlint = glint = lighting.controls.position.valueAsNumber / 100;
        goal = angle = initial + 360 * glint;
      }
    }
    show();
    surface.addEventListener('pointerenter', point, {passive: true});
    surface.addEventListener('pointermove', point, {passive: true});
    surface.addEventListener('pointerleave', resume);
    surface.addEventListener('pointercancel', resume);
    panel.addEventListener('blur', resume);
    const setTiltVisible = trackTilt?.(value => {
      if (manual || lighting?.controls?.lock.checked) return;
      tilt = value;
      moved = performance.now();
      if (reduce.matches) lighting?.aim(value);
      else requestPaint();
    });
    if (!('IntersectionObserver' in window)) setTiltVisible?.(true);
    panel.addEventListener('finishchange', requestPaint);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) requestPaint();
      else {
        cancelAnimationFrame(frame);
        frame = last = 0;
      }
    });
    reduce.addEventListener('change', requestPaint);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        setTiltVisible?.(visible);
        if (visible) {
          if (backdrop) scrollPosition();
          requestPaint();
        }
        else {
          cancelAnimationFrame(frame);
          frame = 0;
          last = 0;
        }
      }).observe(panel);
    }
    if (backdrop) {
      window.addEventListener('scroll', () => {
        if (visible && !reduce.matches) scrollPosition();
      }, {passive: true});
      return;
    }
    if (cover) return;
    panel.tabIndex = 0;
    panel.setAttribute('role', 'slider');
    panel.setAttribute('aria-label', document.documentElement.lang === 'en'
      ? 'Light angle on the ' + wood.alt + ' veneer' : 'Угол света на шпоне ' + wood.alt);
    panel.setAttribute('aria-valuemin', '0');
    panel.setAttribute('aria-valuemax', '360');
    aim(angle, glint);
    panel.addEventListener('keydown', e => {
      const steps = {ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5};
      if (lighting) {
        if (e.key === 'Home') lighting.aim(leaves ? -initial / 360 : -.5);
        else if (e.key === 'End') lighting.aim(leaves ? 1 - initial / 360 : .5);
        else if (steps[e.key]) lighting.aim(Math.max(-.6, Math.min(.6, targetGlint + steps[e.key] / 360)));
        else return;
      } else if (e.key === 'Home') aim(0);
      else if (e.key === 'End') aim(360);
      else if (steps[e.key]) aim(goal + steps[e.key]);
      else return;
      e.preventDefault();
      manual = true;
      e.stopPropagation(); // Стрелки внутри образца не должны листать галерею.
    });
  }

  // Если карта недоступна, оставляем исходный шпон без интерактивных элементов.
  const ready = new Promise(resolve => {
    if (document.readyState !== 'loading') resolve();
    else document.addEventListener('DOMContentLoaded', resolve, {once: true});
  });
  // К моменту загрузки iframe content.js уже подготовил модель редактора.
  if (!backdrop && !series && lighting && window !== parent) window.addEventListener('load', () => {
    if (window.jxModel) window.jxModel.lighting = lighting;
  }, {once: true});
  async function loadMaps() {
    try {
      if (backdrop || cover) {
        // Видимый лист загружается обычной картинкой, карты не конкурируют с ним.
        if (cover) {
          await Promise.all([...cover.querySelectorAll('.jx-veneer > img:first-child')].map(img => img.decode()));
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        } else await wood.decode();
        for (const map of lightMaps) map.src = map.dataset.map;
      }
      await Promise.all([ready, ...images.map(image => image.decode())]);
      start();
    } catch { /* При недоступной карте остаётся фотография. */ }
  }
  if ((backdrop || series) && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      loadMaps();
    }, {rootMargin: '320px 0px'}).observe(panel);
  } else loadMaps();
}
})();
