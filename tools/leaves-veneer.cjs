// Обновление одной отделки: node tools/leaves-veneer.cjs 3=dub.png
// Сборка только изменённых листов: node tools/leaves-veneer.cjs --sync "путь к папке"
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const sharp = require('sharp');
const path = require('node:path');
const assets = path.join(__dirname, '../assets');
const leaves = file => path.join(assets, 'leaves', file);

const cover = ['27','86','60'];
async function build(files) {
  if (!files.length) throw new Error('Укажите листы шпона, например 3=dub.jpg 1=orekh.jpg');
  const {data: angles, info: {width, height}} = await sharp(leaves('angle.png'))
    .greyscale().raw().toBuffer({resolveWithObject: true});
  const materials = await Promise.all(files.map(async arg => {
    const match = /^(\d+)=(.+)$/.exec(arg);
    if (!match) throw new Error('Нужны номер цвета и файл в формате 3=dub.jpg');
    const [, number, file] = match;
    const input = fs.readFileSync(file);
    const meta = await sharp(input).metadata();
    if (meta.pages > 1 || (file.toLowerCase().endsWith('.png') && meta.format !== 'png')) throw new Error('Проверьте формат ' + file);
    if (meta.width < 640 || meta.height < 960 || Math.abs(meta.width / meta.height - 2/3) > .005) {
      throw new Error('Ожидается вертикальный лист 2:3 с сохранёнными пропорциями: ' + file);
    }
    const sheet = () => sharp(input).flatten({background: '#fff'}).toColourspace('srgb');
    const {data, info} = await sheet().resize({width:2048, withoutEnlargement:true})
      .raw().toBuffer({resolveWithObject: true});
    await sheet().resize({width:2048, withoutEnlargement:true})
      .webp({quality:91}).toFile(leaves('sheet-'+number+'.webp'));
    await sheet().resize(384).extract({left:128,top:224,width:128,height:128})
      .webp({quality:90}).toFile(leaves('chip-'+number+'.webp'));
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
      const scale = Math.min(number === '3' ? .89 : .98, (w - 2) / (right - left), (h - 2) / (bottom - top));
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
  // Цвет и карта волокон общие для всех масштабов. Стыки остаются векторными.
  for (const {number, dst} of materials) {
    const info = await sharp(dst, {raw: {width, height, channels: 3}})
      .sharpen({sigma: .68, m1: .8, m2: 1.25})
      .webp({quality: 93, effort: 5}).toFile(leaves('wood-' + number + '.webp'));
    if (cover.includes(number)) {
      await sharp(leaves('wood-' + number + '.webp')).resize(768)
        .webp({quality: 87}).toFile(leaves('cover-' + number + '.webp'));
    }
    console.log('N.' + number, info.size);
  }
}

async function main(args) {
  if (!['--sync', '--check'].includes(args[0])) return build(args);
  const manifest = path.join(__dirname, 'veneer-sources.json');
  const hashes = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest)) : {};
  const folder = args[1] || path.join(__dirname, '../../Текстуры шпона');
  const layout = createHash('sha256').update(fs.readFileSync(leaves('angle.png'))).digest('hex');
  const pending = [];
  for (const n of [60,86,14,1,28,3,177,26,27,55]) {
    const file = path.join(folder, n + '.png');
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || !stat.size) throw new Error('Проверьте файл ' + file);
    const hash = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    const targets = ['wood', 'sheet', 'chip'];
    if (cover.includes(String(n))) targets.push('cover');
    if (layout === hashes.layout && hash === hashes[n] && targets.every(s => fs.existsSync(leaves(s+'-'+n+'.webp')))) continue;
    pending.push(n + '=' + file);
    hashes[n] = hash;
  }
  if (args[0] === '--check') return console.log(JSON.stringify(pending.map(f => f.split('=')[0])));
  if (pending.length) {
    await build(pending);
    for (const arg of pending) {
      const n = arg.split('=')[0];
      const bytes = fs.readFileSync(path.join(folder, n + '.png'));
      if (hashes[n] !== createHash('sha256').update(bytes).digest('hex')) {
        throw new Error('Во время сборки изменился лист ' + n + '. Повторите сборку.');
      }
    }
    hashes.layout = layout;
    fs.writeFileSync(manifest, JSON.stringify(hashes, null, 2) + '\n');
  }
}

main(process.argv.slice(2)).catch(error => { console.error(error); process.exitCode = 1; });
