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
      uniform sampler2D rotation, roughness;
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
        color = vec4(1.0, 0.92, 0.82, min(0.30, 1.25 * sheen));
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Veneer shader');
    gl.useProgram(program);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    const names = ['rotation', 'roughness'];
    lightMaps.forEach((image, i) => {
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
    return (x, y) => {
      const scale = Math.min(1, (window.devicePixelRatio || 1) *
        Math.max(wood.clientWidth / wood.naturalWidth, wood.clientHeight / wood.naturalHeight));
      const w = Math.round(wood.naturalWidth * scale), h = Math.round(wood.naturalHeight * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(lamp, x, y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // Без WebGL 2 уменьшаем только слой света. Изображение под ним остаётся чётким.
  function cpu(canvas) {
    const w = canvas.width = 1024, h = canvas.height = Math.round(w * wood.naturalHeight / wood.naturalWidth);
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    const [rot, rough] = lightMaps.map((img, i) => {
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
    return (lx, ly) => {
      for (let y = 0, k = 0; y < h; y++) {
        const hy = ly - 0.125 * (y - h / 2) / w;
        for (let x = 0; x < w; x++, k += 4) {
          const hx = lx - 0.125 * (x - w / 2) / w, a = rot[k], r = rough[k];
          const u = hx * cos[a] + hy * sin[a], v = hy * cos[a] - hx * sin[a];
          const d = 1 - hx*hx - hy*hy + u*u * ax[r] + v*v * ay[r], s = spec[r] / (d*d);
          dst[k+3] = 255 * Math.min(0.30, 1.25 * s);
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
    let draw, resize;
    const gl = canvas.getContext('webgl2', {premultipliedAlpha: false, antialias: false, depth: false});
    if (gl) {
      try { draw = gpu(canvas, gl); } catch { /* Используем Canvas 2D. */ }
    }
    function use2d() {
      if (resize) resize.disconnect();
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
      draw(0.172 * Math.cos(angle * radians), 0.172 * Math.sin(angle * radians));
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
      if (!event.isPrimary) return;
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
    if (gl && canvas === gl.canvas) {
      if ('ResizeObserver' in window) {
        resize = new ResizeObserver(requestPaint);
        resize.observe(panel);
      }
      canvas.addEventListener('webglcontextlost', () => {
        cancelAnimationFrame(frame);
        frame = 0;
        use2d();
        show();
      }, {once: true});
    }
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
