import * as T from 'three';
import { Batch, TAU, decals, sides } from './coachwork.js';

const side = [0, Math.PI / 2, 0];
const spec = {
  // x, z, tyre radius, width. The origin of each wheel is its axle.
  kart: [[.97, .96, .39, .41], [1, -1.04, .455, .54]],
  f1: [[1.04, 1.32, .435, .43], [1.04, -1.35, .49, .56]],
  gt: [[.955, 1.17, .46, .39], [.975, -1.2, .48, .43]],
  buggy: [[1.14, 1.2, .62, .54], [1.14, -1.24, .64, .61]],
  classic: [[.91, 1.23, .455, .27], [.94, -1.13, .5, .34]],
};
export const axles = id => spec[id];

function wheel(id, rear, q) {
  const [,, radius, width] = spec[id][rear];
  const mud = id === 'buggy', retro = id === 'classic', slick = id === 'f1', gt = id === 'gt';
  const r = radius - (mud ? .044 : 0), h = width / 2;
  const rim = r * (retro ? .58 : mud ? .62 : gt ? .755 : .635), face = h - .008;
  const B = new Batch(q), segs = [16, 28, 48][q];
  // Shoulder, sidewall and rim seat form a single closed tyre, without a hole at the back.
  const pts = [[rim * .94, -h], [r * .86, -h], [r * .95, -h * .94], [r * .995, -h * .74]];
  if (!mud && q && !slick) for (const k of [-.43, .43]) {
    pts.push([r, (k - .065) * h], [r - .012, k * h], [r, (k + .065) * h]);
  }
  pts.push([r, .69 * h], [r * .98, .86 * h], [r * .93, .96 * h], [r * .86, h], [rim, h], [rim * .94, h * .96]);
  const tire = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), segs).rotateZ(-Math.PI / 2);
  B.put('rubber', tire);
  const annulus = (color, a, b, x, tile) => B.put(color, new T.RingGeometry(a, b, segs), [x, 0, 0], side, tile);
  if (retro) annulus('cream', rim * 1.03, r * .866, h + .001);
  else if (!gt && q) annulus('print', rim * 1.03, .896 * r, h + .002, decals.tire);
  if (!mud) annulus(retro ? 'chrome' : slick ? 'gold' : 'paint', r * .885, r * .914, h + .0022);

  // Alternating chevron blocks on the off-road tyres.
  if (mud) for (let j = 0; j < (q ? 24 : 16); j++) {
    for (const s of sides) {
      const a = (j + (s > 0 ? .36 : 0)) * TAU / (q ? 24 : 16);
      B.box('tread', [s * h * .49, Math.cos(a) * r, Math.sin(a) * r], [h * .99, .085, q ? .091 : .136], 0, [a, s * .24, 0]);
    }
  }
  const spindle = (name, x1, x2, rad, n = segs) => B.bar(name, [x1, 0, 0], [x2, 0, 0], rad, rad, n);
  spindle('ink', -h, h * .28, rim);
  spindle('titanium', h * .25, h * .42, rim * .77);
  const lip = retro || gt ? 'chrome' : mud ? 'gold' : 'titanium';
  const spoke = retro ? 'chrome' : gt ? 'titanium' : slick ? 'carbon' : mud ? 'carbon' : 'gold';
  annulus('carbon', .82 * rim, rim, face);
  annulus(lip, rim * .89, rim * .995, h + .003);
  if (q) {
    B.ring('chrome', [h + .001, 0, 0], rim * .98, .008, side);
    if (!retro && !mud) B.box('lens', [.53 * h, 0, -.56 * rim], [.04, .89 * rim, .3 * rim], .008);
  }
  const count = retro ? (q ? 24 : 12) : gt ? 10 : slick ? 12 : mud ? 6 : 5;
  for (let j = 0; j < count; j++) {
    const a = j * TAU / count, b = a + (retro ? .39 : gt ? (j % 2 ? -.14 : .14) : .1);
    if (retro) {
      B.bar(spoke, [face, 0, 0], [.94 * face, rim * .95 * Math.cos(b), rim * .95 * Math.sin(b)], .008, .006, 5);
      if (q === 2) B.bar(spoke, [.63 * face, rim * .18 * Math.cos(a - .75), rim * .18 * Math.sin(a - .75)], [face, rim * .93 * Math.cos(a), rim * .93 * Math.sin(a)], .005, .005, 5);
    } else {
      const bar = new T.BoxGeometry(.04, rim * .84, rim * (mud ? .22 : slick ? .09 : gt ? .1 : .16));
      bar.rotateX(b - a).translate(face - .008, .535 * rim, 0).rotateX(a);
      B.put(spoke, bar);
    }
  }
  if (mud && q) for (let i = 0; i < 14; i++) {
    const a = TAU * i / 14, y = Math.cos(a) * rim * .938, z = Math.sin(a) * rim * .938;
    B.bar('ink', [face, y, z], [h + .008, y, z], .012, .012, 6);
  }
  spindle('carbon', face - .035, h + .014, rim * .28, 12);
  spindle(retro ? 'chrome' : 'gold', h + .012, h + .032, rim * .185, retro ? 16 : 6);
  if (q) spindle('ink', h + .03, h + .034, rim * .1, 8);
  return B.bake();
}

const cache = new Map();
export function addWheels(out, id, quality) {
  for (const rear of [0, 1]) {
    const key = id + rear + quality;
    if (!cache.has(key)) cache.set(key, wheel(id, rear, quality));
    const [x, z, r] = spec[id][rear];
    for (const s of sides) {
      const pivot = new T.Group(), tyre = new T.Mesh(cache.get(key), out.paint);
      tyre.userData.radius = r;
      tyre.castShadow = true; tyre.receiveShadow = true;
      tyre.rotation.y = s < 0 ? Math.PI : 0; pivot.position.set(s * x, r, z); pivot.add(tyre);
      out.group.add(pivot); out.wheels.push(tyre);
      if (!rear) out.fronts.push(pivot);
    }
  }
}
