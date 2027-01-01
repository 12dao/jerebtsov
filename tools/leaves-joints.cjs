// Исходник стыков – вектор LEAVES_4_90х137.ai, экспортированный в joints.svg.
// Внутренняя точка каждой детали (x, y) и угол шпона в долях оборота 1/255.
const sharp = require('sharp'), path = require('node:path'), fs = require('node:fs');
const folder = path.join(__dirname, '../assets/leaves');
const seeds = [
  [221,109,64], [579,96,43], [671,99,26], [768,102,8], [840,103,118],
  [899,107,102], [961,106,85], [1018,269,98], [1082,307,43], [1170,316,108],
  [1260,246,28], [1281,120,45], [1305,61,63], [1730,280,64], [2133,62,0],
  [2307,113,49], [2358,6,78], [2480,171,11], [2541,133,29], [2641,80,47],
  [2716,22,63], [2736,349,0], [3012,291,64], [2359,68,97], [530,123,61],
  [2435,276,123], [2267,181,113], [495,173,78], [2245,228,96], [2219,282,77],
  [34,260,125], [135,272,115], [213,415,6], [284,491,23], [338,534,41],
  [552,448,58], [622,445,119], [689,392,64], [768,309,1], [842,251,64],
  [476,493,124], [2211,393,60], [72,392,108], [710,815,0], [401,578,55],
  [1395,519,23], [2218,489,41], [1459,654,6], [91,538,91], [2048,554,28],
  [1168,802,64], [2225,551,24], [1991,640,11], [1508,754,117], [1938,678,122],
  [1905,723,105], [2394,875,64], [2479,594,21], [2573,620,38], [2685,681,55],
  [2763,735,72], [2830,759,89], [2921,816,106], [90,632,73], [87,745,55],
  [1533,814,100], [214,921,64], [1888,802,88], [1566,916,83], [2988,907,123],
  [55,863,38], [1911,915,71], [3020,954,10], [1666,988,66], [24,935,20],
  [3044,1009,27], [10,973,3], [1734,1033,49], [1938,1032,54], [1789,1066,32],
  [1929,1074,37]
];

async function layout() {
  const svg = fs.readFileSync(path.join(folder, 'joints.svg'), 'utf8');
  // Небольшой припуск на сглаживание контура. Сами стыки рисует SVG в браузере.
  const contour = svg.replace(/stroke-width="[^"]+"/, 'stroke-width="1.7"');
  const {data: edges, info: {width: w, height: h}} = await sharp(Buffer.from(contour))
    .extractChannel(3).raw().toBuffer({resolveWithObject: true});
  const ids = Buffer.alloc(w * h);
  const queue = new Uint32Array(ids.length);
  let head = 0, tail = 0;
  function paint(k, id) {
    if (ids[k] === 0 && edges[k] <= 45) {
      ids[k] = id;
      queue[tail++] = k;
    }
  }
  function fill() {
    while (head < tail) {
      const k = queue[head++], x = k % w;
      if (x) paint(k - 1, ids[k]);
      if (x < w - 1) paint(k + 1, ids[k]);
      paint(k - w, ids[k]);
      paint(k + w, ids[k]);
    }
  }
  for (const [i, [x, y]] of seeds.entries()) {
    paint(y*w + x, i + 1);
    if (tail === head) throw Error('Разомкнутый стык или точка на контуре: ' + [x, y]);
    fill();
  }
  if (tail < .95 * ids.length) throw Error('Проверьте раскладку LEAVES');
  // От обоих краёв реза продолжаем волокна до его осевой линии.
  head = tail = 0;
  edges.fill(0);
  for (let k = 0; k < ids.length; k++) {
    if (ids[k] && (!ids[k-1] || !ids[k+1] || !ids[k-w] || !ids[k+w])) queue[tail++] = k;
  }
  fill();
  const angles = ids.map(id => seeds[id-1][2]);
  await sharp(angles, {raw: {width:w, height:h, channels:1}}).toColourspace('b-w')
    .png().toFile(path.join(folder, 'angle.png'));
  console.log('LEAVES:', seeds.length, 'деталей');
}

// По красному каналу читаем фон, по зелёному – ту же раскладку с деревянными вставками.
// Маска строится из того же вектора, что и инкрустация. Угол кодируем в долях оборота.
async function inlay(slug) {
  const dir = path.join(__dirname, '../assets', slug);
  const target = path.join(dir,'angle.png');
  const {data: base, info: {width, height}} = await sharp(target).extractChannel(0)
    .raw().toBuffer({resolveWithObject:true});
  const mask = await sharp(path.join(dir,'inlay.svg')).extractChannel(3).raw().toBuffer();
  if (mask.length !== base.length) throw Error(slug + ': размеры маски и карты не совпадают');
  const pixels = Buffer.alloc(base.length * 3);
  for (let k=0; k<base.length; k++) {
    pixels[3*k] = pixels[3*k+1] = pixels[3*k+2] = base[k];
    if (mask[k] >= 128) pixels[3*k+1] = slug === 'dune' ? 32 : (base[k]+64) % 128;
  }
  await sharp(pixels, {raw: {width,height,channels:3}}).png().toFile(target);
}

Promise.all([layout(), inlay('horses'), inlay('dune')]).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
