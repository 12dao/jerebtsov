// Изображения для роботов мессенджеров. Запуск из корня сайта после gen.py.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const cache = process.argv[2];
const read = file => fs.readFileSync(file, 'utf8');
const out = 'assets/share';
const remote = 'https://jerebtsov.ru/upload/';
const originals = new Map();
for (const item of JSON.parse(read('tools/live_catalog.json')).items) {
  for (const [type, src] of item[5]) {
    if (type === 'i' && src.startsWith('~')) {
      originals.set(path.basename(src) + '.webp', remote + 'dev2fun.imagecompress/webp/iblock/' + src.slice(1) + '.webp');
    }
  }
}

// Номер фотографии с нуля, положение по вертикали в процентах.
// Обычно подходит первый кадр. Для вертикальных работ выбираем деталь или интерьер.
const focus = {
  col_amulet: [3, 70], col_cats: [0, 62], col_chess: [0, 60],
  col_circles: [0, 72], col_compass: [0, 90], col_cranes: [0, 52],
  col_cubism: [0, 80], col_dots: [0, 86], col_dune: [0, 80],
  col_forest: [0, 86], col_forms: [0, 88], col_ginkgo: [0, 42],
  'col_horses-flow': [3, 55], col_horses: [0, 53],
  'col_konsol-krylya': [0, 67], 'col_koren-oreha': [0, 50], col_leaves: [0, 78],
  'col_materials-colours': [2, 45], col_palms: [0, 76], col_pinball: [0, 60],
  col_rain: [0, 77], col_royal: [0, 88], col_sakura: [0, 68],
  col_spring: [0, 70], col_stars: [0, 70], col_suprematism: [0, 80],
  'col_tumba-krylya': [0, 91], col_wood: [0, 80],
  product_acoustic: [1], product_acoustic2: [4, 67], product_crilo: [3, 60],
  project_krylya: [0], project_forest: [0, 21], project_stars: [0, 14],
  'project_horses-oak': [0, 67], 'project_horses-ash': [0, 36],
  'project_koren-oreha': [0, 64], 'project_tumba-krylya': [0, 65], project_komod: [1, 100],
  project_dune: [0, 38], 'project_tumba-dune': [1, 95], project_sun: [0, 39], projects: [0, 64],
};

function photos(key) {
  if (key === 'catalog') return ['JEREBTSOV_catalog_files/p1zz33z19j1izfwufyyjm9j70ehnj54y.webp'];
  if (key === 'workshop') return ['JEREBTSOV_info_files/8awq0srigvmdvy4ek5z5pcc0d3qfl57b.webp'];
  if (key === 'projects') return ['assets/projects/studio-3.webp'];
  if (key === 'col_materials-colours') return ['assets/leaves/wood.webp'];
  if (key === 'starsky') return ['assets/starsky-card.jpg'];
  const page = read('JEREBTSOV_' + key + '.html');
  if (key.startsWith('project_')) {
    const article = page.match(/<article class="jx-proj(?: jx-proj--portrait)?"[^>]*>([\s\S]*?)<\/article>/)[1];
    return Array.from(article.matchAll(/(?:<img src|poster)="([^"]+)"/g), m => m[1]);
  }
  const gallery = page.match(/<script[^>]+id="jx-gallery"[^>]*>([\s\S]*?)<\/script>/)[1];
  return JSON.parse(gallery).filter(f => f.type === 'img').map(f => f.src);
}

async function source(src) {
  if (fs.existsSync(src) && (await sharp(src).metadata()).width >= 1200) return src;
  const name = path.basename(src);
  const local = cache && path.join(cache, name);
  if (local && fs.existsSync(local)) return local;
  // В карточках встречаются уменьшенные WebP. Берём оригинал с тем же именем.
  const url = originals.get(name) || src;
  if (!url.startsWith(remote)) return src;
  const response = await fetch(url);
  if (!response.ok) throw new Error(url + ' ' + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (local) fs.writeFileSync(local, bytes);
  return bytes;
}

async function render(key) {
  const [index = 0, y = 50] = focus[key] || [];
  const file = photos(key)[index];
  if (!file) throw new Error('Нет фотографии для ' + key);
  const photo = sharp(await source(file));
  if (key === 'project_cinema') photo.flatten({background: '#f6f4ef'});
  const {width, height} = await photo.metadata();
  const w = Math.min(width, Math.round(height * 1200 / 630));
  const h = Math.min(height, Math.round(width * 630 / 1200));
  const left = Math.round((width - w) / 2);
  const top = Math.round((height - h) * y / 100);
  await photo.extract({left, top, width: w, height: h}).resize(1200, 630)
    .jpeg({quality: 88, mozjpeg: true}).toFile(path.join(out, key + '.jpg'));
}

async function main() {
  fs.mkdirSync(out, {recursive: true});
  if (cache) fs.mkdirSync(cache, {recursive: true});
  if (process.argv.length > 3) {
    for (const key of process.argv.slice(3)) await render(key);
    return;
  }
  for (const file of fs.readdirSync('.')) {
    const match = file.match(/^JEREBTSOV_((?:col|product|project)_[\w-]+|starsky)\.html$/);
    if (match) await render(match[1]);
  }
  for (const key of ['catalog', 'projects', 'workshop']) await render(key);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
