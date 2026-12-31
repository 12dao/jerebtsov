// node tools/leaves-veneer.cjs <лист N.60 в JPEG>
// Раскладка шпона для двух дополнительных вариантов LEAVES на странице материалов.
const sharp = require('sharp');
const path = require('node:path');
const assets = path.join(__dirname, '../assets');
const leaves = file => path.join(assets, 'leaves', file);

async function build(sheet60) {
  if (!sheet60) throw new Error('Укажите путь к исходному листу N.60');
  const {data: angles, info: {width, height}} = await sharp(leaves('angle.png'))
    .greyscale().raw().toBuffer({resolveWithObject: true});
  const reference = await sharp(leaves('wood.webp')).greyscale().raw().toBuffer();
  const sheet = file => sharp(file).resize(1200).removeAlpha().toColourspace('srgb')
    .raw().toBuffer({resolveWithObject: true});
  const sheets = await Promise.all([sheet(path.join(assets, 'horses/espresso.webp')), sheet(sheet60)]);
  const materials = sheets.map(({data, info}, i) => ({
    src: data, w: info.width, h: info.height, dst: Buffer.alloc(3 * angles.length), number: [86, 60][i]
  }));
  const visited = new Uint8Array(angles.length);
  const piece = new Int32Array(angles.length);
  // Каждый связный участок карты вырезаем из одного места листа, без повторов и зеркал.
  for (let first = 0; first < angles.length; first++) {
    if (visited[first]) continue;
    const angle = angles[first];
    const theta = -2 * Math.PI * angle / 255;
    const sin = angle === 64 ? -1 : Math.sin(theta);
    const cos = angle === 64 ? 0 : Math.cos(theta);
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    let count = 0;
    function add(k) {
      if (visited[k] || angles[k] !== angle) return;
      visited[k] = 1;
      piece[count++] = k;
    }
    add(first);
    for (let i = 0; i < count; i++) {
      const k = piece[i], x = k % width, y = Math.floor(k / width);
      if (x) add(k - 1);
      if (x + 1 < width) add(k + 1);
      add(k - width);
      add(k + width);
      const u = -sin * x + cos * y, v = cos * x + sin * y;
      left = Math.min(left, u);
      right = Math.max(right, u);
      top = Math.min(top, v);
      bottom = Math.max(bottom, v);
    }
    for (const {src, w, h, dst} of materials) {
      const scale = Math.min(1, (w - 2) / (right - left), (h - 2) / (bottom - top));
      const u0 = (first * 0.618034 % 1) * (w - 2 - (right - left) * scale);
      const v0 = (first * 0.414214 % 1) * (h - 2 - (bottom - top) * scale);
      for (let i = 0; i < count; i++) {
        const k = piece[i], x = k % width, y = Math.floor(k / width);
        const u = u0 + (-sin * x + cos * y - left) * scale;
        const v = v0 + (cos * x + sin * y - top) * scale;
        const a = Math.floor(u), b = Math.floor(v), fx = u - a, fy = v - b;
        const p = 3 * (b * w + a);
        // Сохраняем тонкую линию стыка исходной мозаики.
        const joint = Math.min(1, reference[k] / 157);
        for (let c = 0; c < 3; c++) {
          const t = p + c, s = t + w * 3;
          const row = src[t] * (1 - fx) + src[t + 3] * fx;
          const next = src[s] * (1 - fx) + src[s + 3] * fx;
          dst[3 * k + c] = Math.round(joint * (row * (1 - fy) + next * fy));
        }
      }
    }
  }
  for (const {number, dst} of materials) {
    const info = await sharp(dst, {raw: {width, height, channels: 3}})
      .webp({quality: 93, effort: 5}).toFile(leaves('wood-' + number + '.webp'));
    console.log('N.' + number, info.size);
  }
}

build(process.argv[2]).catch(error => { console.error(error); process.exitCode = 1; });
