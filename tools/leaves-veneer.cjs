// node tools/leaves-veneer.cjs 3=dub.jpg 1=orekh.jpg
// Сохранён и прежний вызов с одним листом N.60 для сборки пары N.86 и N.60.
const sharp = require('sharp');
const path = require('node:path');
const assets = path.join(__dirname, '../assets');
const leaves = file => path.join(assets, 'leaves', file);

async function build(files) {
  if (!files.length) throw new Error('Укажите листы шпона, например 3=dub.jpg 1=orekh.jpg');
  if (files.length === 1 && !files[0].includes('=')) {
    files = ['86=' + path.join(assets, 'horses/espresso.webp'), '60=' + files[0]];
  }
  const {data: angles, info: {width, height}} = await sharp(leaves('angle.png'))
    .greyscale().raw().toBuffer({resolveWithObject: true});
  const materials = await Promise.all(files.map(async arg => {
    const match = /^(\d+)=(.+)$/.exec(arg);
    if (!match) throw new Error('Нужны номер цвета и файл в формате 3=dub.jpg');
    const [, number, file] = match;
    const {data, info} = await sharp(file).resize({width:2000, withoutEnlargement:true}).removeAlpha().toColourspace('srgb')
      .raw().toBuffer({resolveWithObject: true});
    if (number === '1' || number === '3') {
      await sharp(file).resize(1380,2070,{fit:'cover'}).webp({quality:86}).toFile(leaves('sheet-'+number+'.webp'));
    }
    return {src: data, w: info.width, h: info.height, dst: Buffer.alloc(3 * angles.length), number};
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
    for (const {src, w, h, dst, number} of materials) {
      const scale = Math.min(number === '3' ? .74 : .96, (w - 2) / (right - left), (h - 2) / (bottom - top));
      const u0 = (first * 0.618034 % 1) * (w - 2 - (right - left) * scale);
      const v0 = (first * 0.414214 % 1) * (h - 2 - (bottom - top) * scale);
      for (let i = 0; i < count; i++) {
        const k = piece[i], x = k % width, y = Math.floor(k / width);
        const u = u0 + (-sin * x + cos * y - left) * scale;
        const v = v0 + (cos * x + sin * y - top) * scale;
        const a = Math.floor(u), b = Math.floor(v), fx = u - a, fy = v - b;
        const p = 3 * (b * w + a);
        for (let c = 0; c < 3; c++) {
          const t = p + c, s = t + w * 3;
          const row = src[t] * (1 - fx) + src[t + 3] * fx;
          const next = src[s] * (1 - fx) + src[s + 3] * fx;
          dst[3 * k + c] = Math.round(row * (1 - fy) + next * fy);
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

build(process.argv.slice(2)).catch(error => { console.error(error); process.exitCode = 1; });
