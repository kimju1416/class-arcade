// Shared geometry tools for the five bodies. +Z = nose, +Y = up.
// One indexed mesh per rigid part. The finish travels with the vertices so
// a spoke, a rubber tyre and the chrome lip can rotate in a single draw.
import * as T from 'three';

export const TAU = Math.PI * 2, sides = [-1, 1];
const V = (...p) => new T.Vector3(...p);
export const finishes = {
  // sRGB, roughness, metalness, driver paint mask, lamp output (negative = stop lamp)
  paint: [0xffffff, .225, .32, 1], shade: [0xc9c9c9, .28, .28, 1],
  stripe: [0xeef4ff, .245, .22], cream: [0xffedc6, .32, .25],
  carbon: [0x242939, .34, .48], ink: [0x090e17, .53, .18],
  rubber: [0x23252d, .79, .04], tread: [0x30333c, .72, .05],
  leather: [0x282532, .6, .06], saddle: [0x8b3921, .55, .06],
  titanium: [0x778199, .28, .76], chrome: [0xeef5ff, .155, .88],
  gold: [0xffbb46, .25, .67], amber: [0xff850b, .24, .15, 0, .6],
  led: [0xcbf6ff, .14, .38, 0, 3.2], warm: [0xffdf9c, .17, .26, 0, 2.2],
  tail: [0xff0725, .21, .16, 0, -1], lens: [0x930221, .17, .35],
  glass: [0x162d4b, .105, .63], print: [0xffffff, .36, .14],
};
const palette = {};
for (const [name, [hex, rough, metal, dye = 0, glow = 0]] of Object.entries(finishes)) {
  palette[name] = { rgb: new T.Color(hex).toArray(), surface: [rough, metal, dye, glow] };
}

// Decals share a single atlas, including the ten driver numbers.
export const decals = {
  number: [0, 0, 192, 192], racing: [0, 400, 512, 116], star: [528, 400, 480, 116],
  tire: [0, 544, 480, 480], grill: [512, 548, 480, 180], flag: [512, 756, 480, 104],
};
let sheet;
function atlas() {
  if (sheet) return sheet;
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const ink = '#0c111e', yellow = '#ffcb28';
  const fill = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const type = (s, x, y, px, color, max) => {
    g.font = 'italic 1000 ' + px + 'px Arial Black, Arial, sans-serif';
    g.fillStyle = color; g.fillText(s, x, y, max);
  };
  for (let i = 0; i < 10; i++) {
    const x = i % 5 * 192, y = Math.floor(i / 5) * 192;
    fill(x + 3, y + 3, 186, 186, ink);
    fill(x + 10, y + 10, 172, 172, '#fffafa');
    fill(x + 10, y + 10, 172, 32, yellow);
    type('SUPERSTAR', x + 96, y + 27, 24, ink, 155);
    type(String(i + 1).padStart(2, '0'), x + 92, y + 121, 144, ink, 154);
  }
  for (const [x, y, w, h] of [decals.racing, decals.star, decals.tire, decals.grill, decals.flag]) fill(x, y, w, h, ink);
  type('SUPERSTAR', 283, 465, 103, '#f5faff', 420);
  type('★  KART  ★', 768, 465, 99, '#f5faff', 435);
  for (let i = 0; i < 3; i++) {
    g.save(); g.translate(39 + i * 16, 421); g.transform(1, 0, -.3, 1, 0, 0);
    fill(0, 0, 11, 74, yellow); g.restore();
  }
  fill(...decals.tire, '#22242c');
  g.save(); g.translate(240, 784);
  for (const theta of [0, Math.PI]) {
    const word = theta ? 'PRO  SPORT' : 'SUPERSTAR';
    for (let j = 0; j < word.length; j++) {
      g.save(); g.rotate(theta + (j - (word.length - 1) / 2) * .157);
      type(word[j], 0, -203, 36, '#e0e2e6', 32); g.restore();
    }
    for (let j = 0; j < 3; j++) {
      g.save(); g.rotate(theta + 1.13 + .077 * j); fill(-4, -214, 10, 21, yellow); g.restore();
    }
  }
  g.restore();
  for (let j = 0; j < 12; j++) for (let i = 0; i < 24; i++) {
    const x = 522 + i * 20 + j % 2 * 10, y = 555 + j * 15;
    g.beginPath();
    for (let k = 0; k <= 6; k++) g.lineTo(x + Math.sin(k * TAU / 6) * 9.8, y + Math.cos(k * TAU / 6) * 9.8);
    g.strokeStyle = '#43495a'; g.lineWidth = 2; g.stroke();
  }
  for (let i = 0; i < 18; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) fill(512 + i * 27, 756 + j * 26, 27, 26, '#fff');
  sheet = new T.CanvasTexture(c); sheet.colorSpace = T.SRGBColorSpace; sheet.anisotropy = 4;
  return sheet;
}

export function enamel(color, number, studio) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, map: atlas(), envMapIntensity: studio ? 1.2 : 1 });
  const index = T.MathUtils.clamp(number - 1, 0, 9);
  const uniforms = {
    tint: { value: new T.Color(color) }, brake: { value: 0 },
    bib: { value: new T.Vector2(index % 5, -Math.floor(index / 5)).multiplyScalar(192 / 1024) },
  };
  mat.userData.brake = uniforms.brake;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = 'attribute vec4 finish; varying vec4 vFinish; uniform vec2 bib;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        vFinish = finish;
        if (uv.x < 0.188 && uv.y > 0.812) vMapUv += bib;`);
    sh.fragmentShader = 'varying vec4 vFinish; uniform vec3 tint; uniform float brake;\n' + sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y;')
      .replace('#include <emissivemap_fragment>', `
        diffuseColor.rgb *= mix(vec3(1.), tint, vFinish.z);
        float lamp = vFinish.w < 0. ? 1.1 + brake * 4. : vFinish.w;
        float edge = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
        vec3 lacquer = vec3(.19, .26, .4) * edge * edge * edge * vFinish.z;
        totalEmissiveRadiance = emissive * vFinish.z + diffuseColor.rgb * (lamp + .085 * vFinish.z) + lacquer;
      `);
  };
  return mat;
}

// Rounded panels with truly flat faces and cylindrical edge normals.
function rounded(w, h, d, radius, quality) {
  const r = Math.min(w / 2, h / 2, d / 2, radius);
  if (r <= 0 || quality === 0) return new T.BoxGeometry(w, h, d);
  const n = quality === 2 ? 5 : 3, geo = new T.BoxGeometry(1, 1, 1, n, n, n);
  const { position: p, normal: a } = geo.attributes;
  const half = V(w / 2 - r, h / 2 - r, d / 2 - r), point = V(), normal = V();
  for (let i = 0; i < p.count; i++) {
    point.fromBufferAttribute(p, i);
    normal.copy(point).set(Math.sign(point.x), Math.sign(point.y), Math.sign(point.z));
    point.addScaledVector(normal, -.5 / n).normalize();
    a.setXYZ(i, point.x, point.y, point.z);
    point.multiplyScalar(r).add(normal.multiply(half));
    p.setXYZ(i, point.x, point.y, point.z);
  }
  return geo;
}

// Loft rounded cross-sections along Z. Rows are [z, half-width, sill, crown, x offset].
// Closed end caps have their own normals so the painted shoulders stay smooth.
export function shell(rows, power, quality) {
  const N = [12, 20, 32][quality], steps = [1, 2, 4][quality], pos = [], idx = [];
  const rings = (rows.length - 1) * steps;
  const shape = x => Math.sign(x) * Math.pow(Math.abs(x) < 1e-7 ? 0 : Math.abs(x), power);
  for (let i = 0; i <= rings; i++) {
    const f = Math.min(rows.length - 2, Math.floor(i / steps)), u = i / steps - f;
    const pick = (j, k) => rows[Math.min(rows.length - 1, Math.max(0, j))][k] || 0;
    const [z, w, low, high, cx] = [0, 1, 2, 3, 4].map(k => {
      const a = pick(f, k), b = pick(f + 1, k);
      if (!k) return a + (b - a) * u;
      const m = .5 * (b - pick(f - 1, k)), n = .5 * (pick(f + 2, k) - a);
      return a + u * (m + u * (3 * (b - a) - 2 * m - n + u * (2 * (a - b) + m + n)));
    });
    for (let j = 0; j < N; j++) {
      const angle = j * TAU / N;
      pos.push(cx + w * shape(Math.cos(angle)), (high + low + (high - low) * shape(Math.sin(angle))) / 2, z);
      if (i) {
        const a = (i - 1) * N + j, b = (i - 1) * N + (j + 1) % N;
        idx.push(a, b, a + N, a + N, b, b + N);
      }
    }
  }
  for (const end of [0, rings]) {
    const base = pos.length / 3;
    pos.push(...pos.slice(end * N * 3, (end + 1) * N * 3));
    for (let j = 1; j < N - 1; j++) {
      if (end) idx.push(base, base + j, base + j + 1);
      else idx.push(base, base + j + 1, base + j);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

export class Batch {
  constructor(quality) {
    this.q = quality;
    this.p = []; this.n = []; this.c = []; this.uv = []; this.f = []; this.index = [];
  }
  put(name, geo, center = [0, 0, 0], rot = [], tile) {
    const offset = this.p.length / 3, { rgb, surface } = palette[name];
    if (rot.isQuaternion) geo.applyQuaternion(rot);
    else if (rot.length) geo.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rot)));
    geo.translate(...center);
    const { position: p, normal: n, uv } = geo.attributes;
    for (let i = 0; i < p.count; i++) {
      this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(n.getX(i), n.getY(i), n.getZ(i));
      this.c.push(...rgb); this.f.push(...surface);
      if (tile) {
        const [x, y, w, h] = tile;
        this.uv.push((x + 3 + (w - 6) * uv.getX(i)) / 1024, 1 - (y + 3 + (h - 6) * (1 - uv.getY(i))) / 1024);
      } else this.uv.push(.96, .065);
    }
    for (const i of geo.index.array) this.index.push(i + offset);
  }
  body(name, rows, power = .55, pos, rot) { this.put(name, shell(rows, power, this.q), pos, rot); }
  box(name, pos, size, r = 0, rot) { this.put(name, rounded(...size, r, this.q), pos, rot); }
  ball(name, pos, size, rot) {
    const n = [8, 12, 24][this.q];
    this.put(name, new T.SphereGeometry(1, n, n / 2).scale(...size), pos, rot);
  }
  bar(name, a, b, r, r2 = r, n = [6, 10, 16][this.q]) {
    const v = V(...b).sub(V(...a)), center = V(...a).addScaledVector(v, .5);
    const geo = new T.CylinderGeometry(r2, r, v.length(), n);
    this.put(name, geo, center.toArray(), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize()));
  }
  pipe(name, path, r, segs = 5) {
    const curve = new T.CatmullRomCurve3(path.map(a => V(...a)));
    this.put(name, new T.TubeGeometry(curve, (path.length - 1) * (this.q ? segs : 2), r, [5, 8, 12][this.q]));
  }
  ring(name, pos, r, tube, rot, arc = TAU) {
    this.put(name, new T.TorusGeometry(r, tube, [4, 6, 8][this.q], [12, 24, 44][this.q], arc), pos, rot);
  }
  sticker(tile, pos, w, h, rot) { this.put('print', new T.PlaneGeometry(w, h), pos, rot, decals[tile]); }
  bake() {
    const geo = new T.BufferGeometry();
    for (const [key, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.uv, 2], ['color', this.c, 3], ['finish', this.f, 4]]) {
      geo.setAttribute(key, new T.Float32BufferAttribute(a, n));
    }
    geo.setIndex(this.index); geo.computeBoundingSphere();
    return geo;
  }
}

// One soft contact patch per chassis. Tyre shadows still read at low graphics settings.
const shadows = new Map();
const footprint = new T.PlaneGeometry(4.4, 6).rotateX(-Math.PI / 2);
export function contactShadow(car) {
  if (!shadows.has(car.id)) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.translate(128, 128); g.scale(256 / 4.4, 256 / 6);
    function patch(x, z, w, l, opacity) {
      g.save(); g.translate(x, z); g.scale(w, l);
      const shade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      shade.addColorStop(0, 'rgba(2,4,9,' + opacity + ')');
      shade.addColorStop(.45, 'rgba(2,4,9,' + opacity * .78 + ')');
      shade.addColorStop(1, 'rgba(2,4,9,0)');
      g.fillStyle = shade; g.fillRect(-1, -1, 2, 2); g.restore();
    }
    const len = car.id === 'kart' ? 2.28 : 2.64;
    patch(0, 0, 1.78, len, .85); patch(0, 0, 1.18, len * .94, .94);
    for (const [x, z, r, w] of car.axles) for (const s of sides) {
      patch(s * x, z, w * 1.56, r * 1.36, .93);
      patch(s * x, z, w * .97, r * .66, 1);
    }
    shadows.set(car.id, new T.CanvasTexture(c));
  }
  const m = new T.Mesh(footprint, new T.MeshBasicMaterial({
    map: shadows.get(car.id), transparent: true, opacity: .88, depthWrite: false, toneMapped: false,
  }));
  m.position.y = .028;
  return m;
}
