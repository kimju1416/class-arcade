// 차량 선택 화면. 경기와 같은 모델을 더 조밀한 곡면으로 전시한다.
import * as T from 'three';
import { buildCar, cleanCar } from './carbody.js';
import { contactShadow, TAU } from './coachwork.js';

function artwork(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function studioLights(s, renderer) {
  const room = new T.Scene();
  room.background = new T.Color(0x232d44);
  const panel = new T.PlaneGeometry(1, 1);
  // Long soft boxes give the curved shoulders a continuous specular highlight.
  for (const [x, y, z, w, h, col, gain] of [
    [0, 9, 1, 14, 4, 0xecf5ff, 3], [-9, 5, 5, 9, 3, 0xffede0, 4],
    [8, 5, -5, 15, 2, 0xd2eaff, 5], [0, 4, -9, 19, 1.5, 0xe5f5ff, 4],
    [-9, 1, -3, 7, .6, 0x79aaff, 4], [8, 0, 4, 4, 6, 0xd2dcff, 1.35],
    [0, 3, 10, 18, 2, 0xffffff, 1.5], [1, -7, 0, 14, 11, 0x475981, .7],
  ]) {
    const p = new T.Mesh(panel, new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(gain), side: T.DoubleSide }));
    p.scale.set(w, h, 1); p.position.set(x, y, z); p.lookAt(0, 0, 0); room.add(p);
  }
  const pm = new T.PMREMGenerator(renderer);
  const env = pm.fromScene(room, .016);
  s.environment = env.texture;
  panel.dispose(); room.children.forEach(p => p.material.dispose()); pm.dispose();
  s.add(new T.HemisphereLight(0xe5efff, 0x454459, .74));
  const key = new T.DirectionalLight(0xfff7e6, 1.84); key.position.set(-4, 7, 6); s.add(key);
  const rim = new T.DirectionalLight(0xaacfff, 1.89); rim.position.set(4, 4, -7); s.add(rim);
}

function backdrop(g, size) {
  const wall = g.createLinearGradient(0, 0, 0, size);
  for (const [k, c] of [[0, '#080e1b'], [.27, '#182a47'], [.476, '#49678b'], [.48, '#1e304b'], [.68, '#131f34'], [1, '#070d18']]) wall.addColorStop(k, c);
  g.fillStyle = wall; g.fillRect(0, 0, size, size);
  g.globalAlpha = .38;
  for (let j = 0; j < 21; j++) {
    g.fillStyle = '#091120'; g.fillRect(j * size / 20, .14 * size, 2, .335 * size);
  }
  g.shadowBlur = 26; g.shadowColor = '#71baff'; g.fillStyle = '#c8eeff'; g.globalAlpha = .84;
  for (let j = 0; j < 10; j++) g.fillRect(j * size / 10 + 3, size * .455, size / 10 - 6, 4);
  g.shadowBlur = 0;
  const fade = g.createRadialGradient(size * .35, size * .48, 0, size * .35, size * .48, size * .58);
  fade.addColorStop(0, '#86bcff33'); fade.addColorStop(.55, '#0f1c333b'); fade.addColorStop(1, '#040810e8');
  g.fillStyle = fade; g.fillRect(0, 0, size, size);
}
function platform(g, size) {
  const r = size / 2;
  g.translate(r, r); g.scale(r, r);
  const paint = g.createRadialGradient(0, 0, .18, 0, 0, 1);
  paint.addColorStop(0, '#607699'); paint.addColorStop(.655, '#3c4f6b'); paint.addColorStop(.96, '#1d293f'); paint.addColorStop(1, '#0f1c2e');
  g.fillStyle = paint; g.fillRect(-1, -1, 2, 2);
  function arc(radius, width, color, start = 0, length = TAU) {
    g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.arc(0, 0, radius, start, start + length); g.stroke();
  }
  for (const radius of [.71, .84, .94, .993]) arc(radius, .002, '#8db2d87d');
  for (let i = 0; i < 144; i++) arc(.897, i % 6 ? .026 : .052, i % 6 ? '#8398b579' : '#d7efffac', i * TAU / 144, .005);
  for (let i = 0; i < 12; i++) {
    arc(.967, .009, '#d5edff', i * TAU / 12 + .018, TAU / 12 - .036);
    arc(.831, .009, '#ffcb27', i * TAU / 12 + .16, .18);
  }
}

export class Garage {
  constructor(renderer) {
    this.renderer = renderer;
    const s = this.scene = new T.Scene();
    this.cam = new T.PerspectiveCamera(30, 1, .1, 100);
    s.background = artwork(1024, backdrop);
    studioLights(s, renderer);
    const top = new T.Mesh(new T.CircleGeometry(3.19, 128).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ map: artwork(1536, platform), transparent: true, opacity: .893, toneMapped: false, depthWrite: false }));
    top.renderOrder = -2; s.add(top);
    const rim = new T.Mesh(new T.CylinderGeometry(3.19, 3.13, .16, 128, 1, true),
      new T.MeshStandardMaterial({ color: 0x19243d, metalness: .63, roughness: .29 }));
    rim.position.y = -.081; s.add(rim);
    const led = new T.Mesh(new T.TorusGeometry(3.158, .011, 6, 128), new T.MeshBasicMaterial({ color: 0x82dfff, toneMapped: false }));
    led.rotation.x = Math.PI / 2; led.position.y = -.103; s.add(led);
    // Write depth just outside the turntable before the reflected model.
    // This prevents the reflection leaking below the rim at shallow angles.
    const mask = new T.Mesh(new T.RingGeometry(3.19, 18, 128).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ colorWrite: false }));
    mask.renderOrder = 1; s.add(mask);
    this.yaw = -.86; this.spin = .16; this.drag = null; this.pitch = .257;
    this.hold = 2;
  }
  show(char, car) {
    if (this.car) {
      this.scene.remove(this.car.group, this.shadow, this.reflection);
      this.car.paint.dispose(); this.car.steerCol.material.dispose(); this.shadow.material.dispose();
    }
    const model = this.car = buildCar(cleanCar(car), char, 2);
    this.shadow = contactShadow(model);
    this.shadow.position.y = .012;
    // The mirrored parts share the original buffers and sit behind the translucent platform.
    this.reflection = model.group.clone();
    this.reflection.scale.y = -1;
    this.reflection.renderOrder = 2;
    this.scene.add(model.group, this.shadow, this.reflection);
    this.hold = 1.65;
  }
  bind(el) {
    this.viewport = el;
    el.addEventListener('pointerdown', e => {
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: this.yaw, pitch: this.pitch };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      const d = this.drag;
      if (d?.id !== e.pointerId) return;
      this.yaw = d.yaw + (e.clientX - d.x) * .011;
      this.pitch = T.MathUtils.clamp(d.pitch + (e.clientY - d.y) * .003, .095, .59);
    });
    const up = () => { this.drag = null; this.hold = 3.5; };
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('dblclick', () => { this.yaw = -.86; this.pitch = .257; this.hold = 2; });
  }
  render(dt, w, h) {
    if (!this.car) return;
    this.hold -= dt;
    if (!this.drag && this.hold <= 0) this.yaw -= dt * this.spin;
    const front = Math.cos(this.yaw) > 0;
    if (front !== this.front) { this.front = front; this.onTurn?.(); }
    this.car.group.rotation.y = this.reflection.rotation.y = this.shadow.rotation.y = this.yaw;
    // Match the actual CSS safe area, also on landscape phones and tablets.
    const rect = this.viewport.getBoundingClientRect();
    const vCenter = (rect.top + rect.height * .5) / h;
    this.scene.background.repeat.y = .5 / vCenter;
    this.scene.background.offset.y = 1 - this.scene.background.repeat.y;
    const target = this.car.id === 'buggy' ? .807 : .634;
    const dist = 9.45;
    const px = Math.min(rect.width / (this.car.id === 'f1' ? 5.93 : 5.46), rect.height / (4.015 + Math.max(0, this.pitch - .29) * 2.7));
    this.cam.setViewOffset(w, h, (w - rect.width) / 2 - rect.left, (h - rect.height) / 2 - rect.top + rect.height * .028, w, h);
    this.cam.fov = Math.atan(h / (2 * dist * Math.max(1, px))) * 360 / Math.PI;
    this.cam.position.set(0, target + Math.sin(this.pitch) * dist, Math.cos(this.pitch) * dist);
    this.cam.lookAt(0, target, 0); this.cam.updateProjectionMatrix();
    this.renderer.render(this.scene, this.cam);
  }
}
