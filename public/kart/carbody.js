// 모든 차는 +z가 앞, 바닥이 y=0. 운전자 그림은 좌석(driverZ)에 허리부터 앉힌다.
import * as T from 'three';
import { Batch, enamel, sides } from './coachwork.js';
import { addWheels, axles } from './wheels.js';

// 운전대를 center(차 기준 좌표)에 반지름 r로 두고, 기둥을 계기판까지 잇는다
export function placeSteer(out, center, r) {
  const st = out.steer; if (!st) return;
  st.position.copy(center); st.scale.set(r / 0.34, r / 0.34, 1);
  const col = out.steerCol; if (!col) return;
  const to = new T.Vector3(0, out.driverY + 0.12, center.z + 0.55), len = center.distanceTo(to);
  col.scale.set(1, len, 1); col.position.copy(center).add(to).multiplyScalar(0.5);
  col.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(center).normalize());
}
export const BODIES = [
  { id: 'kart', name: '레이싱 카트' },
  { id: 'f1', name: '포뮬러' },
  { id: 'gt', name: '스포츠카' },
  { id: 'buggy', name: '오프로드 버기' },
  { id: 'classic', name: '클래식 레이서' },
];
export const PAINTS = ['#d7263d', '#ff7a1a', '#ffc72c', '#7fd13b', '#1d9a5b', '#14b8a6', '#38a8ff', '#1f4fd6', '#1b2a4a', '#7c4dff', '#ff4fa3', '#f2f2f2', '#b8bec9', '#16181d'];
export const FINISHES = [{ id: 'gloss', name: '유광' }, { id: 'metal', name: '메탈릭' }, { id: 'matte', name: '무광' }, { id: 'pearl', name: '펄' }];
export const RIMS = [{ id: 'sport', name: '스포츠 은색' }, { id: 'black', name: '블랙 메시' }, { id: 'gold', name: '골드' }, { id: 'white', name: '화이트월' }];
export const DECALS = [{ id: 'none', name: '없음' }, { id: 'stripe', name: '레이싱 줄무늬' }, { id: 'number', name: '번호판' }, { id: 'flame', name: '불꽃' }];

export function defaultCar(charIdx) { return { b: 0, c: -1, f: 0, w: 0, d: 0, n: (charIdx % 99) + 1 }; }
export function cleanCar(o, charIdx = 0) {
  const d = defaultCar(charIdx), n = (v, lo, hi, def) => Number.isInteger(v) && v >= lo && v <= hi ? v : def;
  if (!o || typeof o !== 'object') return d;
  return { b: n(o.b, 0, BODIES.length - 1, 0), c: n(o.c, -1, PAINTS.length - 1, -1), f: n(o.f, 0, FINISHES.length - 1, 0), w: n(o.w, 0, RIMS.length - 1, 0), d: n(o.d, 0, DECALS.length - 1, 0), n: n(o.n, 1, 99, d.n) };
}


const PI = Math.PI;
const rear = [0, PI, 0];
const side = s => [0, s * PI / 2, 0];
const cache = new Map();

function seat(B, y, z, vintage = false) {
  const leather = vintage ? 'saddle' : 'leather';
  B.box(leather, [0, y, z], [.84, .18, .85], .088);
  B.box(leather, [0, y + .38, z - .43], [.85, .96, .19], .09, [-.19, 0, 0]);
  B.box(leather, [0, y + .84, z - .52], [.52, .29, .21], .1, [-.19, 0, 0]);
  for (const s of sides) {
    B.box(vintage ? 'saddle' : 'carbon', [s * .4, y + .4, z - .34], [.18, .85, .3], .085, [-.24, s * -.19, s * .1]);
    if (!vintage) {
      B.box('ink', [s * .17, y + .67, z - .367], [.18, .11, .07], .03, [-.2, 0, 0]);
      B.box('shade', [s * .175, y + .36, z - .286], [.102, .55, .044], .018, [-.2, 0, -s * .052]);
      B.box('titanium', [s * .175, y + .31, z - .245], [.117, .096, .034], .01);
    }
  }
  if (B.q) for (let i = 0; i < 5; i++) B.box(leather, [0, y + .12 + i * .092, z - .283 - i * .018], [.62, .086, .052], .02, [-.19, 0, 0]);
}
function exhaust(B, pos, r) {
  const [x, y, z] = pos, n = B.q ? 24 : 10;
  B.bar('titanium', [x, y, z + .43], [x, y, z + .025], r * 1.18, r, n);
  B.bar('chrome', [x, y, z + .11], [x, y, z], r * 1.05, r * 1.04, n);
  B.bar('ink', [x, y, z], [x, y, z - .005], .86 * r, .86 * r, n);
  if (B.q) B.ring('amber', [x, y, z - .009], r * .63, .009);
}
function suspension(B, id) {
  for (const s of sides) for (const [x, z, r] of axles(id)) {
    const classic = id === 'classic', mud = id === 'buggy';
    const startY = mud ? .58 : .28;
    for (const d of sides) {
      B.bar('carbon', [s * .27, startY, z + d * .41], [s * x, r - .1, z], mud ? .052 : .036);
      B.bar(classic ? 'chrome' : 'carbon', [s * .33, startY + .26, z + d * .24], [s * x, r + .085, z], .029);
    }
    if (mud) {
      const a = new T.Vector3(s * .57, 1.17, z), b = new T.Vector3(s * .94, .54, z);
      B.bar('chrome', a.toArray(), b.toArray(), .048);
      if (B.q) {
        const coil = [];
        for (let i = 0; i <= 42; i++) {
          const t = i / 42, angle = t * PI * 14, p = a.clone().lerp(b, t * .85);
          coil.push([p.x + .074 * Math.cos(angle), p.y + s * .044 * Math.cos(angle), p.z + .085 * Math.sin(angle)]);
        }
        B.pipe('gold', coil, .021, 2);
      }
    }
  }
}
function wing(B, w, y, z, depth, base, big = false) {
  const tilt = .17;
  B.box('carbon', [0, y, z], [w, .088, depth], .04, [tilt, 0, 0]);
  B.box('paint', [0, y + .058, z - depth * .415], [w, .076, depth * .26], .027, [.31, 0, 0]);
  B.sticker('racing', [0, y + .05, z], w * .57, depth * .64, [tilt - PI / 2, 0, PI]);
  if (big) {
    B.box('paint', [0, y - .17, z + .06], [w, .074, .29], .033, [.32, 0, 0]);
    B.box('carbon', [0, y - .1, z - depth * .49], [w * .94, .235, .048], .016);
    B.sticker('racing', [0, y - .1, z - depth * .49 - .026], 1.15, .21, rear);
  }
  for (const s of sides) {
    B.box('carbon', [s * w * .258, (y + base) / 2, z + .08], [.065, y - base + .08, .17], .029, [-.24, 0, 0]);
    B.box('paint', [s * w / 2, y - .053, z], [.083, big ? .52 : .26, depth * 1.24], .04, [.16, 0, 0]);
    B.box('stripe', [s * (w / 2 + .042), y - .048, z], [.009, .06, depth * 1.12], 0, [.16, 0, 0]);
  }
}

// Sprint kart. Wrap-around crash bar, high nose fairing and exposed twin pipes.
function kart(B) {
  suspension(B, 'kart');
  B.body('carbon', [[-1.57, .56, .2, .37], [-1.2, .67, .15, .44], [0, .72, .135, .38], [1.45, .52, .18, .37]], .34);
  B.body('paint', [[.15, .39, .27, .64], [.43, .4, .26, 1.015], [.62, .36, .25, 1.01], [1.27, .315, .19, .62], [1.68, .36, .21, .49], [1.8, .31, .25, .44]], .52);
  B.body('ink', [[.44, .31, .96, 1], [.6, .31, .98, 1.027], [.78, .29, .865, .96]], .39);
  B.box('carbon', [0, .218, 1.52], [2.2, .14, .55], .068);
  B.body('paint', [[1.345, .98, .24, .49], [1.46, 1.105, .22, .57], [1.63, 1.02, .22, .54], [1.794, .49, .245, .425]], .41);
  B.box('carbon', [0, .348, 1.797], [.565, .154, .039], .019);
  B.sticker('star', [0, .347, 1.819], .526, .124);
  B.sticker('number', [0, .803, 1.014], .375, .375, [-.975, 0, 0]);
  B.box('shade', [0, .505, -1.18], [1.3, .6, .74], .146);
  B.box('carbon', [0, .503, -1.536], [1.31, .435, .132], .066);
  B.sticker('grill', [0, .49, -1.605], 1.18, .31, rear);
  B.box('paint', [0, .815, -1.178], [1.41, .165, .63], .08);
  for (const s of sides) {
    B.body('paint', [[-.57, .18, .26, .58, .81 * s], [-.398, .275, .18, .73, .825 * s], [.224, .286, .18, .645, .81 * s], [.51, .18, .22, .44, .807 * s]], .35);
    B.box('carbon', [1.079 * s, .426, -.082], [.091, .204, .734], .055, [.08, 0, 0]);
    B.sticker('racing', [1.129 * s, .43, -.086], .648, .145, [.08, s * PI / 2, 0]);
    B.box('stripe', [s * .823, .223, -.04], [.57, .074, .839], .035);
    B.box('carbon', [.72 * s, .397, 1.703], [.59, .193, .117], .052, [0, s * .381, s * .094]);
    B.box('led', [.715 * s, .412, 1.765], [.455, .05, .026], .012, [0, s * .381, s * .094]);
    B.pipe('stripe', [[s * .219, .989, .62], [s * .212, .865, .88], [s * .201, .609, 1.26], [s * .188, .465, 1.597]], .028);
    B.box('tail', [s * .49, .686, -1.605], [.263, .053, .044], .022);
    for (let i = 0; i < 4; i++) B.box('titanium', [s * .45, .914, -1.32 + i * .092], [.355, .055, .052], .012);
  }
  B.sticker('star', [0, .706, -1.61], .587, .128, rear);
  B.box('tail', [0, .265, -1.606], [.33, .042, .027], .01);
  seat(B, .53, -.19);
  wing(B, 1.9, 1.14, -1.384, .389, .785);
  return { y: .565, z: -.19, pipes: [[-.315, .453, -1.706], [.315, .453, -1.706]], r: .152 };
}

// Formula. Raised monocoque, tapered sidepods, double wishbones and two-plane wings.
function f1(B) {
  suspension(B, 'f1');
  B.body('carbon', [[-1.86, .55, .143, .23], [-.8, .84, .12, .25], [.43, .899, .12, .23], [.95, .33, .14, .27]], .28);
  B.body('paint', [[-1.86, .31, .26, .62], [-1.46, .49, .225, .91], [-.95, .58, .2, 1.19], [-.73, .6, .19, 1.015], [-.54, .599, .19, .56], [.27, .534, .21, .53], [.56, .471, .24, .875], [.877, .393, .26, .795], [1.78, .209, .302, .537], [2.172, .166, .28, .415], [2.23, .114, .296, .39]], .65);
  B.body('carbon', [[-1.52, .084, .68, .91], [-1.12, .152, .86, 1.277], [-.96, .197, 1.015, 1.468], [-.871, .174, 1.076, 1.46]], .8);
  B.box('ink', [0, 1.301, -.859], [.264, .195, .065], .031);
  B.box('carbon', [0, .155, 2.008], [2.322, .081, .55], .038, [.08, 0, 0]);
  B.box('paint', [0, .25, 1.96], [2.205, .072, .301], .035, [.228, 0, 0]);
  B.box('stripe', [0, .335, 1.86], [2.145, .05, .196], .024, [.29, 0, 0]);
  B.sticker('number', [0, .696, 1.303], .306, .334, [-1.286, 0, 0]);
  for (const s of sides) {
    B.body('paint', [[-1.18, .14, .211, .382, .51 * s], [-.627, .28, .24, .638, .628 * s], [.17, .312, .235, .702, .653 * s], [.53, .254, .28, .667, .658 * s], [.631, .216, .316, .609, .664 * s]], .46);
    B.box('ink', [s * .683, .465, .634], [.341, .204, .067], .033);
    B.sticker('grill', [s * .683, .465, .67], .296, .154);
    B.box('carbon', [s * .922, .451, -.056], [.093, .206, .795], .043, [-.045, 0, 0]);
    B.sticker('racing', [s * .97, .453, -.056], .711, .157, side(s));
    B.pipe('stripe', [[s * .305, .675, .47], [s * .297, .77, .87], [s * .146, .52, 1.79], [s * .114, .417, 2.164]], .028);
    B.box('paint', [s * 1.128, .296, 2.013], [.068, .324, .615], .033, [.118, 0, 0]);
    B.bar('carbon', [s * .364, .685, .601], [s * .753, .953, .476], .026);
    B.box('paint', [s * .743, .96, .475], [.248, .118, .18], .05);
    B.box('glass', [s * .743, .96, .387], [.204, .088, .025], .01);
    B.box('tail', [s * .591, .443, -1.848], [.067, .264, .06], .023);
  }
  B.sticker('flag', [0, .177, 2.295], .956, .065);
  B.box('carbon', [0, .347, -1.745], [1.22, .417, .211], .072);
  for (let i = -2; i <= 2; i++) B.box('tail', [i * .059, .294, -1.862], [.04, .112, .043], .009);
  seat(B, .484, -.09);
  wing(B, 1.778, 1.241, -1.738, .496, .498, true);
  return { y: .513, z: -.09, pipes: [[0, .586, -1.945]], r: .166 };
}

// Roadster. The wheel openings follow the axle centres and the shoulders
// continue across the doors, so the arches stay clear of the rotating tyres.
function gt(B) {
  B.body('carbon', [[-2.026, 1.006, .178, .391], [-1.6, .777, .145, .39], [.4, .833, .123, .34], [1.71, .855, .166, .365], [2.138, .955, .153, .225]], .32);
  B.body('paint', [[-2.01, .937, .334, .945], [-1.709, .772, .241, 1.03], [-.924, .788, .21, 1.069], [-.652, .806, .207, .693], [.334, .791, .204, .57], [.548, .758, .195, .908], [.89, .762, .208, .929], [1.745, .813, .223, .71], [2.072, .848, .231, .528]], .465);
  B.box('carbon', [0, .67, -.148], [1.21, .224, 1.276], .1);
  B.box('paint', [0, .339, 1.933], [2.029, .312, .31], .14);
  B.box('ink', [0, .386, 2.064], [1.334, .31, .13], .065);
  B.sticker('grill', [0, .377, 2.131], 1.233, .206);
  B.box('carbon', [0, .169, 1.98], [2.117, .098, .421], .041);
  B.body('glass', [[.231, .583, .87, 1.221], [.277, .716, .867, 1.234], [.465, .806, .707, 1.146], [.79, .725, .764, .963], [.874, .555, .864, .935]], .72);
  B.pipe('chrome', [[-.76, .827, .353], [-.68, 1.171, .29], [0, 1.242, .266], [.68, 1.171, .29], [.76, .827, .353]], .021);
  B.box('carbon', [0, .647, -1.987], [2.066, .501, .162], .075);
  B.sticker('grill', [0, .528, -2.071], 1.84, .195, rear);
  B.box('lens', [0, .795, -2.073], [1.968, .128, .046], .023);
  B.box('tail', [0, .828, -2.103], [1.901, .033, .021], .01);
  B.sticker('star', [0, .604, -2.082], .61, .144, rear);
  for (const s of sides) {
    const rail = [[-2, .196, .367, .889, .875], [-1.765, .258, .302, 1.011, .914]];
    for (const [x, z, r] of [...axles('gt')].reverse()) {
      for (let i = 0; i <= 12; i++) {
        const a = i * PI / 12, t = Math.sin(a);
        rail.push([z - Math.cos(a) * (r + .067), .259 + .027 * t, r + t * (r + .056), .941 + .199 * t - (z > 0 ? .059 : 0), x - .04 + t * .019]);
      }
      if (z < 0) rail.push([-.548, .235, .243, .893, .908], [-.16, .214, .195, .853, .878], [.455, .236, .217, .855, .886]);
    }
    rail.push([1.802, .235, .233, .779, .892], [2.013, .195, .254, .608, .828], [2.07, .162, .23, .469, .81]);
    B.body('paint', rail.map(([z, w, a, b, x]) => [z, w, a, b, s * x]), .532);
    B.body('paint', [[-1.82, .15, .788, 1, s * .706], [-1.02, .208, .745, 1.175, s * .573], [-.786, .194, .82, 1.236, s * .534], [-.677, .175, .917, 1.176, s * .509]], .803);
    B.box('carbon', [s * .964, .207, -.006], [.373, .106, 1.347], .05);
    B.box('ink', [s * 1.09, .535, -.452], [.106, .479, .221], .049, [.361, 0, 0]);
    B.box('paint', [s * 1.092, .525, -.314], [.09, .509, .071], .035, [.35, 0, 0]);
    B.bar('carbon', [s * .754, .908, .385], [s * 1.118, 1.043, .39], .037);
    B.ball('paint', [s * 1.133, 1.059, .361], [.166, .08, .119]);
    B.ball('glass', [s * 1.133, 1.059, .286], [.137, .063, .034]);
    B.box('ink', [.843 * s, .409, 2.022], [.376, .291, .157], .078, [.038, s * .23, s * .1]);
    B.box('glass', [.829 * s, .653, 1.94], [.51, .147, .232], .073, [-.47, .21 * s, .1 * s]);
    for (let j = 0; j < 3; j++) B.box('led', [(.697 + .132 * j) * s, .688 + .02 * j, 2.073 - .027 * j], [.112, .051, .049], .019, [-.47, .21 * s, .1 * s]);
    B.pipe('stripe', [[s * .069, .952, .845], [s * .081, .864, 1.251], [s * .09, .724, 1.748], [s * .101, .548, 2.076]], .033);
    B.box('tail', [s * .698, .755, -2.105], [.493, .034, .018], .009);
    B.box('carbon', [s * .971, .496, .162], [.28, .211, .61], .066);
    B.sticker('racing', [s * 1.115, .498, .162 + s * .093], .377, .117, side(s));
    B.sticker('number', [s * 1.115, .498, .162 - s * .202], .164, .164, side(s));
    for (let i = 0; i < 4; i++) B.box('carbon', [s * (.11 + i * .12), .261, -1.996], [.029, .243, .31], .008, [-.26, 0, 0]);
    if (B.q) for (let i = 0; i < 5; i++) B.box('ink', [s * .339, 1.066 - .014 * i, -1.176 - .113 * i], [.53, .043, .071], .019, [-.18, 0, 0]);
  }
  seat(B, .607, -.201);
  wing(B, 2.102, 1.266, -1.693, .32, .921);
  return { y: .68, z: -.201, pipes: [[-.706, .408, -2.15], [.706, .408, -2.15]], r: .137 };
}

// Desert buggy. Bent cage tubes, exposed shocks, skid plate, roof lamps.
function buggy(B) {
  suspension(B, 'buggy');
  B.body('carbon', [[-1.784, .55, .622, .863], [-1.498, .71, .373, .911], [.713, .709, .335, .916], [1.423, .67, .481, .92], [1.71, .555, .731, .944]], .38);
  B.body('paint', [[-1.704, .66, .798, 1.115], [-1.22, .761, .66, 1.201], [-.806, .746, .626, 1.31], [-.57, .724, .533, .844], [.31, .704, .544, .858], [.65, .805, .68, 1.272], [1.304, .771, .741, 1.225], [1.705, .619, .752, 1.019]], .39);
  B.body('carbon', [[.551, .42, .915, 1.221], [.804, .394, 1.06, 1.313], [1.487, .296, .941, 1.161], [1.643, .226, .924, 1.083]], .49);
  B.sticker('number', [0, 1.282, 1.102], .398, .398, [-1.348, 0, 0]);
  B.box('ink', [0, .883, 1.692], [1.286, .302, .128], .061);
  B.sticker('grill', [0, .89, 1.758], .571, .215);
  B.box('titanium', [0, .569, 1.551], [1.063, .093, .772], .045, [-.558, 0, 0]);
  B.box('carbon', [0, .898, -1.683], [1.38, .41, .162], .076);
  B.sticker('racing', [0, .902, -1.769], .75, .177, rear);
  B.box('carbon', [0, 1.838, -.883], [1.559, .226, .223], .046);
  for (let j = -3; j <= 3; j++) {
    const x = j * .195;
    B.bar('titanium', [x, 1.838, -.8], [x, 1.838, -.733], .095);
    B.bar(j % 2 ? 'warm' : 'led', [x, 1.838, -.733], [x, 1.838, -.72], .073);
    B.box('tail', [x, 1.838, -1], [.13, .033, .026], .012);
  }
  for (const s of sides) {
    B.box('paint', [s * .794, .844, -.018], [.249, .603, 1.074], .113, [0, 0, -s * .078]);
    B.box('ink', [s * .918, .824, 0], [.038, .203, .934], .018, [.182, 0, 0]);
    B.sticker('racing', [s * .941, .825, 0], .8, .176, [.182, s * PI / 2, 0]);
    B.pipe('carbon', [[s * .75, .746, .604], [s * .794, 1.245, .49], [s * .794, 1.504, -.539], [s * .686, 1.754, -.841], [s * .632, 1.755, -1.057], [s * .584, 1.057, -1.635]], .064);
    B.bar('titanium', [s * .682, .783, -.568], [s * .698, 1.794, -.901], .054);
    B.bar('carbon', [s * .603, 1.132, -1.612], [-s * .61, 1.749, -.97], .041);
    B.box('titanium', [s * .963, .507, -.01], [.106, .115, 1.094], .05);
    B.box('paint', [s * .496, 1.053, 1.571], [.506, .161, .46], .08, [.298, s * .042, 0]);
    for (let i = 0; i < 2; i++) {
      const x = s * (.377 + .187 * i);
      B.bar('chrome', [x, .91, 1.718], [x, .91, 1.796], .092);
      B.bar('warm', [x, .91, 1.795], [x, .91, 1.809], .072);
      B.box('tail', [s * .532, .852 + i * .109, -1.771], [.22, .062, .054], .027);
    }
    if (B.q) for (let i = 0; i < 3; i++) B.box('ink', [s * .257 + i * s * .201, .578, 1.667], [.069, .036, .36], .012, [-.558, 0, 0]);
  }
  B.pipe('titanium', [[-.79, .679, 1.485], [-.629, .708, 1.809], [0, .718, 1.849], [.629, .708, 1.809], [.79, .679, 1.485]], .058);
  B.pipe('carbon', [[-.706, .799, -1.664], [-.81, .561, -1.83], [0, .443, -1.877], [.81, .561, -1.83], [.706, .799, -1.664]], .062);
  seat(B, .808, -.11);
  return { y: .877, z: -.11, pipes: [[-.421, .641, -1.879], [.421, .641, -1.879]], r: .137 };
}

// Grand Prix racer. Hand-shaped aluminium tail, ivory pinstripes and wire wheels.
function classic(B) {
  suspension(B, 'classic');
  B.body('paint', [[-1.979, .088, .738, .894], [-1.914, .253, .549, 1.024], [-1.632, .5, .345, 1.159], [-.976, .648, .203, 1.258], [-.841, .653, .188, 1.207], [-.662, .66, .19, .772], [.127, .657, .18, .688], [.363, .645, .186, 1.094], [.605, .642, .201, 1.158], [1.387, .587, .243, 1.093], [1.874, .518, .31, 1.017], [1.962, .457, .358, .943]], .87);
  B.body('cream', [[.468, .09, 1.067, 1.145], [.644, .093, 1.127, 1.166], [1.365, .092, 1.05, 1.106], [1.884, .09, .975, 1.028], [1.956, .087, .907, .957]], .47);
  B.body('cream', [[-1.972, .065, .806, .916], [-1.91, .083, .98, 1.034], [-1.646, .091, 1.085, 1.177], [-.967, .09, 1.21, 1.27], [-.844, .087, 1.149, 1.217]], .48);
  B.ball('chrome', [0, .661, 1.936], [.445, .361, .113]);
  B.ball('ink', [0, .661, 1.986], [.402, .317, .099]);
  for (let i = -5; i <= 5; i++) {
    const x = i * .07, h = .31 * Math.sqrt(1 - (x / .402) ** 2);
    const z = 1.99 + .098 * Math.sqrt(1 - (x / .402) ** 2);
    B.pipe('chrome', [[x, .66 - h, 2.005], [x, .66 - .71 * h, z - .018], [x, .66, z + .005], [x, .66 + .71 * h, z - .018], [x, .66 + h, 2.005]], .011, 3);
  }
  B.ball('glass', [0, 1.111, .351], [.463, .253, .105], [-.39, 0, 0]);
  B.put('chrome', new T.TorusGeometry(.464, .021, 6, 24, PI).scale(1, .562, 1), [0, 1.107, .353], [-.39, 0, 0]);
  for (const s of sides) {
    B.body('paint', [[-.967, .142, .532, 1.115, s * .463], [-.557, .111, .429, .973, s * .553], [.087, .108, .415, .898, s * .549], [.497, .107, .536, 1.058, s * .479]], .957);
    B.pipe('chrome', [[s * .46, 1.008, -.976], [s * .553, .944, -.423], [s * .553, .901, .03], [s * .445, 1.03, .414]], .026);
    B.bar('chrome', [s * .601, .685, -.123], [s * .679, .685, -.123], .255, .255, 28);
    B.bar('cream', [s * .679, .685, -.123], [s * .683, .685, -.123], .228, .228, 28);
    B.sticker('number', [s * .687, .685, -.123], .316, .316, side(s));
    B.bar('chrome', [s * .411, .763, 1.683], [s * .732, .759, 1.683], .051);
    B.ball('chrome', [s * .701, .746, 1.711], [.161, .161, .233]);
    B.ball('warm', [s * .701, .746, 1.883], [.132, .132, .091]);
    B.ring('chrome', [s * .701, .746, 1.911], .134, .018);
    B.bar('chrome', [s * .337, .724, -1.691], [s * .337, .724, -1.893], .127);
    B.ball('tail', [s * .337, .724, -1.899], [.104, .104, .068]);
    B.pipe('chrome', [[s * .556, .488, .778], [s * .74, .327, .535], [s * .736, .321, -.512], [s * .563, .325, -1.348], [s * .296, .424, -1.727]], .064);
    if (B.q) for (let j = 0; j < 7; j++) {
      B.box('carbon', [s * (.595 - j * .0075), .864, .6 + j * .078], [.042, .204, .036], .016, [-.19, 0, s * .468]);
    }
  }
  B.bar('chrome', [0, 1.169, -1.12], [0, 1.264, -1.12], .106);
  seat(B, .64, -.277, true);
  return { y: .694, z: -.277, pipes: [[-.248, .44, -1.865], [.248, .44, -1.865]], r: .093 };
}

function model(id, q) {
  const key = id + q;
  if (!cache.has(key)) {
    const B = new Batch(q), spec = { kart, f1, gt, buggy, classic }[id](B);
    for (const p of spec.pipes) exhaust(B, p, spec.r);
    const steering = new Batch(q);
    steering.ring(id === 'classic' ? 'saddle' : 'leather', [0, 0, 0], .34, .044);
    for (const angle of [0, PI, -PI / 2]) {
      steering.bar('titanium', [0, 0, 0], [.34 * Math.cos(angle), .34 * Math.sin(angle), 0], .044, .029);
    }
    steering.bar('carbon', [0, 0, -.046], [0, 0, .046], .096);
    steering.bar('gold', [0, 0, -.051], [0, 0, -.046], .058);
    steering.box('gold', [0, .34, 0], [.062, .097, .096], .027);
    cache.set(key, { ...spec, chassis: B.bake(), wheel: steering.bake() });
  }
  return cache.get(key);
}

const column = new T.CylinderGeometry(.038, .05, 1, 10);
export function buildCar(cfg, char, quality = 1) {
  const id = BODIES[cfg.b].id, geometry = model(id, quality);
  const paint = enamel(cfg.c >= 0 ? PAINTS[cfg.c] : char.color, Number(char.id.slice(1)) || 1, quality === 2);
  const group = new T.Group(), chassis = new T.Mesh(geometry.chassis, paint);
  chassis.castShadow = chassis.receiveShadow = true;
  const steer = new T.Mesh(geometry.wheel, paint), steerCol = new T.Mesh(column, new T.MeshStandardMaterial({ color: 0x21252c }));
  steer.rotation.x = -.55;
  group.add(chassis, steer, steerCol);
  const out = {
    id, group, paint, steer, steerCol, wheels: [], fronts: [], axles: axles(id),
    exhaust: geometry.pipes.map(([x, y, z]) => new T.Vector3(x, y, z - .035)),
    driverY: geometry.y, driverZ: geometry.z,
  };
  addWheels(out, id, quality);
  if (quality === 2) placeSteer(out, new T.Vector3(0, geometry.y + .48, geometry.z + .417), .255);
  else placeSteer(out, new T.Vector3(0, geometry.y + .6, geometry.z + .5), .34);
  return out;
}
