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

  // Калибровка только для Dune. Любое значение из ссылки или хранилища
  // проходит те же ограничения, что и при ручной настройке.
  function setupDune() {
    let en = document.documentElement.lang === 'en';
    try { en ||= sessionStorage.getItem('jx-lang') === 'en'; } catch {}
    const tr = (ru, english) => en ? english : ru;
    const key = 'jx-dune-light-v1';
    const query = new URLSearchParams(location.search);
    const groups = [
      ['', [
        ['light', tr('Свет на шпоне', 'Wood sheen'), 75, 0, 100]
      ]],
      [tr('Тёмный блик', 'Dark reflection'), [
        ['shadow', tr('Затемнение', 'Strength'), 38, 0, 100],
        ['width', tr('Ширина', 'Width'), 78, 10, 160],
        ['offset', tr('Смещение', 'Side offset'), -24, -70, 70],
        ['limit', tr('Порог яркости', 'Luminance cutoff'), 21, 8, 32]
      ]],
      [tr('Золотые жилы', 'Gold veins'), [
        ['gold', tr('Яркость', 'Intensity'), 100, 0, 100],
        ['spread', tr('Ширина блика', 'Glint width'), 66, 10, 150],
        ['white', tr('Белая зона', 'White core'), 30, 0, 85]
      ]]
    ];
    const ranges = groups.flatMap(([, list]) => list);
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    const defaults = {};
    const values = {};
    for (const [id, , value, min, max] of [...ranges, ['overlay', '', 0, 0, 1]]) {
      defaults[id] = value;
      const n = Number(query.get(id) ?? saved?.[id] ?? value);
      values[id] = Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : value;
    }

    const box = document.createElement('div');
    box.className = 'jx-tune';
    const label = tr('Блики', 'Light');
    const heading = tr('Настройка света', 'Lighting');
    box.innerHTML = `
      <button type="button" class="jx-tune__tab" aria-controls="jx-tune-body" aria-label="${heading}">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="M1 4h3m4 0h7M1 12h7m4 0h3"/><circle cx="6" cy="4" r="2"/><circle cx="10" cy="12" r="2"/>
        </svg>${label}
      </button>
      <aside id="jx-tune-body" aria-label="${heading}" hidden>
        <div class="jx-tune__head"><strong>Dune · ${heading}</strong>
          <button type="button" aria-label="${tr('Свернуть', 'Collapse')}">×</button>
        </div>
        <div class="jx-tune__body">
          <div class="jx-tune__switch" role="group" aria-label="${tr('Положение баннера', 'Banner position')}">
            <button type="button">${tr('Под меню', 'Below menu')}</button>
            <button type="button">${tr('За меню', 'Behind menu')}</button>
          </div>
          <label class="jx-tune__lock"><input type="checkbox">${tr('Зафиксировать блик', 'Freeze light')}</label>
          ${groups.map(([name, list]) => `<section>${name ? '<strong>' + name + '</strong>' : ''}
            ${list.map(([id, title, , min, max]) => `
              <label for="dune-${id}">${title}<output for="dune-${id}"></output></label>
              <input type="range" id="dune-${id}" min="${min}" max="${max}">`).join('')}
          </section>`).join('')}
        </div>
        <div class="jx-tune__actions">
          <button type="button">${tr('Сбросить', 'Reset')}</button>
          <button type="button">${tr('Скопировать ссылку', 'Copy link')}</button>
        </div>
        <input type="text" aria-label="${tr('Ссылка на настройки', 'Settings URL')}" hidden readonly>
      </aside>`;
    document.body.append(box);
    const header = document.querySelector('.jx-top');
    const tab = box.querySelector('.jx-tune__tab');
    const aside = box.querySelector('aside');
    const close = box.querySelector('.jx-tune__head button');
    const layouts = [...box.querySelectorAll('.jx-tune__switch button')];
    const lock = box.querySelector('[type=checkbox]');
    const link = box.querySelector('[type=text]');
    const [reset, copy] = box.querySelectorAll('.jx-tune__actions button');
    const copyText = copy.textContent;
    const sliders = ranges.map(([id]) => [id, box.querySelector('#dune-' + id)]);
    const api = {values, box, lock, repaint: null};

    function open(show) {
      aside.hidden = !show;
      tab.hidden = show;
      tab.setAttribute('aria-expanded', String(show));
    }
    function apply(save = true) {
      const over = !!values.overlay;
      header?.classList.toggle('jx-top--photo', over);
      header?.classList.toggle('jx-top--dark-wood', over);
      panel.classList.toggle('is-overlay', over);
      layouts.forEach((button, i) => button.setAttribute('aria-pressed', String(i === values.overlay)));
      panel.style.setProperty('--gold-amount', values.gold / 100);
      panel.style.setProperty('--gold-width', values.spread + 'vw');
      panel.style.setProperty('--gold-core', values.white / 2 + '%');
      for (const [id, slider] of sliders) {
        slider.value = values[id];
        slider.labels[0].querySelector('output').value = (values[id] > 0 && id === 'offset' ? '+' : '') + values[id] + '%';
      }
      link.hidden = true;
      if (save) {
        if (Object.keys(values).some(id => query.has(id))) {
          for (const id of Object.keys(values)) query.delete(id);
          history.replaceState(history.state, '', location.pathname + (query.size ? '?' + query : '') + location.hash);
        }
        try { localStorage.setItem(key, JSON.stringify(values)); } catch {}
        api.repaint?.();
      }
    }
    tab.onclick = () => { open(true); close.focus({preventScroll: true}); };
    close.onclick = () => { open(false); tab.focus({preventScroll: true}); };
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !aside.hidden) close.click();
    });
    // Не листать галерею стрелками при настройке ползунков.
    box.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
    layouts.forEach((button, i) => button.onclick = () => { values.overlay = i; apply(); });
    for (const [id, slider] of sliders) {
      slider.oninput = () => { values[id] = slider.valueAsNumber; apply(); };
    }
    reset.onclick = () => {
      Object.assign(values, defaults);
      lock.checked = false;
      apply();
    };
    copy.onclick = async () => {
      const url = new URL(location.pathname, location.origin);
      if (en) url.searchParams.set('lang', 'en');
      url.searchParams.set('tune', '1');
      for (const [id, n] of Object.entries(values)) url.searchParams.set(id, n);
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
    apply(false);
    open(query.get('tune') === '1');
    return api;
  }
  const dune = panel.classList.contains('jx-veneer--dune') ? setupDune() : null;

  // Ширина и смещение заданы в процентах видимой панорамы.
  function reflection(glint) {
    const p = dune.values;
    const scale = panel.clientWidth / wood.clientWidth;
    return [
      p.light / 100, p.shadow / 100, p.limit / 100,
      (glint * .82 + p.offset / 100) * scale, p.width / 200 * scale
    ];
  }
  const maps = dune ? [...lightMaps, wood] : lightMaps;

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
      uniform bool dune;
      uniform vec3 strength;
      uniform vec2 band;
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
        if (!dune) {
          color = vec4(tint, shine);
          return;
        }
        // Повторяем CSS-фильтр шпона и экранное наложение света.
        // Считаем яркость уже освещённой поверхности, до золотых вставок.
        vec3 base = clamp(((texture(veneer, uv).rgb - 0.5) * 1.08 + 0.5) * 1.015, 0.0, 1.0);
        vec3 screen = tint + (1.0 - tint) * base;
        float lit = strength.x * shine;
        float luminance = dot(mix(base, screen, lit), vec3(.2126, .7152, .0722));
        float low = 1.0 - smoothstep(strength.z - .09, strength.z, luminance);
        float distanceX = abs(uv.x - .5 + .16 * (uv.y - .5) - band.x);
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
    gl.uniform1i(gl.getUniformLocation(program, 'dune'), dune ? 1 : 0);
    const strength = gl.getUniformLocation(program, 'strength');
    const band = gl.getUniformLocation(program, 'band');
    return (x, y, glint) => {
      const scale = Math.min(1, (window.devicePixelRatio || 1) *
        Math.max(wood.clientWidth / wood.naturalWidth, wood.clientHeight / wood.naturalHeight));
      const w = Math.round(wood.naturalWidth * scale), h = Math.round(wood.naturalHeight * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      if (dune) {
        const [light, depth, cutoff, center, radius] = reflection(glint);
        gl.uniform3f(strength, light, depth, cutoff);
        gl.uniform2f(band, center, radius);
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
      const [light, depth, cutoff, center, radius] = dune ? reflection(glint) : [];
      for (let y = 0, k = 0; y < h; y++) {
        const hy = ly - 0.125 * (y - h / 2) / w;
        for (let x = 0; x < w; x++, k += 4) {
          const hx = lx - 0.125 * (x - w / 2) / w, a = rot[k], r = rough[k];
          const u = hx * cos[a] + hy * sin[a], v = hy * cos[a] - hx * sin[a];
          const d = 1 - hx*hx - hy*hy + u*u * ax[r] + v*v * ay[r], s = spec[r] / (d*d);
          const shine = Math.min(0.30, 1.25 * s);
          if (!dune) {
            dst[k+3] = 255 * shine;
            continue;
          }
          // Те же маска теней и наложение света, что и в WebGL.
          const lit = light * shine;
          const red = filtered[base[k]], green = filtered[base[k+1]], blue = filtered[base[k+2]];
          const sg = .92 + .08 * green, sb = .82 + .18 * blue;
          const luma = (1 - lit) * (.2126 * red + .7152 * green + .0722 * blue)
                     + lit * (.2126 + .7152 * sg + .0722 * sb);
          const distance = Math.abs((x + .5) / w - .5 + .16 * ((y + .5) / h - .5) - center);
          const dark = depth * smooth((cutoff - luma) / .09) * smooth(1 - distance / radius);
          const white = lit * (1 - dark), alpha = white + dark;
          const color = 255 * white / Math.max(alpha, .000001);
          dst[k] = color;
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
    fitWood(wood);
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
    const metal = panel.matches('.jx-veneer--horses, .jx-veneer--dune');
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
      if (metal) {
        const shift = targetGlint - glint;
        glint = Math.abs(shift) < 0.0003 ? targetGlint : glint + shift * ease;
        panel.style.setProperty('--glint', glint);
      }
      if (angle !== goal || (metal && glint !== targetGlint)) {
        last = now;
        requestPaint();
      } else {
        last = 0;
      }
      draw(0.172 * Math.cos(angle * radians), 0.172 * Math.sin(angle * radians), glint);
    }
    function aim(value, position) {
      goal = value === 360 ? 360 : (value % 360 + 360) % 360;
      if (metal) targetGlint = position ?? (goal / 360 - 0.5);
      const degrees = Math.round(goal);
      panel.setAttribute('aria-valuenow', degrees);
      panel.setAttribute('aria-valuetext', degrees + '°');
      requestPaint();
    }
    function point(event) {
      if (!event.isPrimary || (dune && (dune.lock.checked || dune.box.contains(event.target)))) return;
      const touch = event.pointerType === 'touch';
      if (touch && !panel.contains(event.target)) return;
      // Мышь управляет светом со всей видимой страницы. Касания работают на образце.
      const area = touch ? panel.getBoundingClientRect() : {
        left: 0, top: 0, width: window.innerWidth, height: window.innerHeight
      };
      const x = (event.clientX - area.left) / area.width - 0.5;
      const y = (event.clientY - area.top) / area.height - 0.5;
      // Угол меняет свет на шпоне. Блик скользит за указателем без скачка на 360°.
      aim(initial + 360 * x - 72 * y, x - 0.18 * y);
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
    if (dune) dune.repaint = requestPaint;
    show();
    panel.tabIndex = 0;
    panel.setAttribute('role', 'slider');
    panel.setAttribute('aria-label', document.documentElement.lang === 'en'
      ? 'Light angle on the ' + wood.alt + ' veneer' : 'Угол света на шпоне ' + wood.alt);
    panel.setAttribute('aria-valuemin', '0');
    panel.setAttribute('aria-valuemax', '360');
    aim(initial, 0);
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
      if (e.key === 'Home') aim(0);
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
