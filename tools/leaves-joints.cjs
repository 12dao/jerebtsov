// Стыки совпадают с границами нарезки на карте углов LEAVES.
const sharp = require('sharp'), path = require('node:path'), fs = require('node:fs');
const folder = path.join(__dirname, '../assets/leaves');
async function trace() {
  const {data: map, info: {width: w, height: h}} = await sharp(path.join(folder, 'angle.png'))
    .greyscale().raw().toBuffer({resolveWithObject: true});
  const links = new Map(), stride = w + 1;
  function edge(a, b) {
    for (const [from,to] of [[a,b],[b,a]]) {
      if (!links.has(from)) links.set(from,new Set());
      links.get(from).add(to);
    }
  }
  for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
    const k=x+y*w, v=x+y*stride;
    if (x && map[k]!==map[k-1]) edge(v,v+stride);
    if (y && map[k]!==map[k-w]) edge(v,v+1);
  }
  const ends = new Set([...links.keys()].filter(v=>links.get(v).size!==2));
  function simplify(line) {
    const [x,y]=line[0], [u,v]=line[line.length-1], length=Math.hypot(u-x,v-y);
    let far=2.1*(length || 1), idx=0;
    for (let i=1;i<line.length-1;i++) {
      const [a,b]=line[i];
      const d=length ? Math.abs((a-x)*(v-y)-(b-y)*(u-x)) : Math.hypot(a-x,b-y);
      if (d>far) { far=d; idx=i; }
    }
    return idx ? simplify(line.slice(0,idx+1)).slice(0,-1).concat(simplify(line.slice(idx))) : [line[0],line[line.length-1]];
  }
  const xy=v=>[v%stride,Math.floor(v/stride)];
  let d='';
  for (const start of [...ends,...links.keys()]) {
    while (links.get(start).size) {
      let a=start;
      const line=[xy(a)];
      do {
        const b=links.get(a).values().next().value;
        links.get(a).delete(b); links.get(b).delete(a);
        a=b; line.push(xy(a));
      } while (!ends.has(a) && links.get(a).size);
      if (line.length>2) d+='M'+simplify(line).map(p=>p.join(' ')).join('L');
    }
  }
  // Соседние детали с одинаковым углом волокон.
  d+='M357 773V1080M983 508V1080M1352 1031V1080';
  fs.writeFileSync(path.join(folder,'joints.svg'),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="xMidYMid slice"><path fill="none" stroke="#080503" stroke-width=".76" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" d="'+d+'"/></svg>\n');
}
trace().catch(e=>{ console.error(e);process.exitCode=1; });
