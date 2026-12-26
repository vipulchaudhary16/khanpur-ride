// What the rider has in front of the eyes: dials whose needle moves, and mirrors that show the road behind.
import { THREE, U } from './core.js';
const { Vector3: V3, Matrix4 } = THREE;

const canvas = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
// a scale from 0 to top round (x, y); a0 and a1 in degrees, 0 = to the right, counted like a clock's hands run back
const scale = (g, x, y, r, { top, step, small, a0, a1, ink, size, red = 1e9 }) => {
  const at = (v, q) => {
    const a = ((a0 + ((a1 - a0) * v) / top) * Math.PI) / 180;
    return [x + Math.cos(a) * q, y - Math.sin(a) * q];
  };
  g.lineCap = 'butt';
  for (let v = 0; v <= top + 0.01; v += small) {
    const big = Math.abs(v / step - Math.round(v / step)) < 0.01;
    g.strokeStyle = v >= red ? '#e0482c' : ink;
    g.lineWidth = big ? size * 0.16 : size * 0.08;
    g.beginPath();
    g.moveTo(...at(v, r));
    g.lineTo(...at(v, r - size * (big ? 0.62 : 0.36)));
    g.stroke();
    if (!big) continue;
    g.fillStyle = v >= red ? '#e0482c' : ink;
    g.font = `600 ${size}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(v, ...at(v, r - size * 1.3));
  }
};
const words = (g, s, x, y, size, ink) => {
  g.fillStyle = ink;
  g.font = `600 ${size}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
};

// p = the middle of the dial on the vehicle, n = where it looks, w and h = half its size. x, y = the needle's pin in parts of w and h
const DIALS = {
  scooter: {
    p: [0, 1.0855, 0.2035],
    n: [0, 0.84, -0.54],
    w: 0.067,
    h: 0.0275,
    pin: [0, -0.7],
    len: 0.032,
    top: 100,
    a0: 180,
    a1: 0,
    round: true,
    size: [640, 262],
    draw(g, w, h) {
      const b = g.createLinearGradient(0, 0, 0, h);
      b.addColorStop(0, '#26303a');
      b.addColorStop(0.5, '#0d1116');
      b.addColorStop(1, '#161c22');
      g.fillStyle = b;
      g.fillRect(0, 0, w, h);
      scale(g, w / 2, h * 0.85, 172, { top: 100, step: 20, small: 5, a0: 180, a1: 0, ink: '#f2f4f4', size: 34, red: 80 });
      words(g, 'km/h', w / 2, h * 0.5, 22, '#aeb6bc');
      // small window with the kilometres
      g.fillStyle = '#b9c9b0';
      g.fillRect(w / 2 - 58, h * 0.62, 116, 28);
      words(g, '014 286', w / 2, h * 0.62 + 15, 24, '#1a221a');
      // indicator lamps left and right, and the petrol bars
      for (const s of [-1, 1]) {
        g.fillStyle = '#1f7a3c';
        g.beginPath();
        g.moveTo(w / 2 + s * 232, h * 0.44);
        g.lineTo(w / 2 + s * 206, h * 0.36);
        g.lineTo(w / 2 + s * 206, h * 0.52);
        g.fill();
      }
      for (let i = 0; i < 5; i++) {
        g.fillStyle = i < 3 ? '#e8b43c' : '#3a4148';
        g.fillRect(w / 2 + 196 + i * 11, h * (0.74 - i * 0.022), 8, 14 + i * 4);
      }
      words(g, 'E', w / 2 + 186, h * 0.77, 15, '#aeb6bc');
    },
  },
  bullet: {
    p: [0, 1.0153, 0.4204],
    n: [0, 0.906, -0.423],
    w: 0.0345,
    h: 0.0345,
    pin: [0, 0],
    len: 0.026,
    top: 160,
    a0: 225,
    a1: -45,
    round: true,
    size: [320, 320],
    draw(g, w, h) {
      g.fillStyle = '#efe9da';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#2a2622';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(w / 2, h / 2, w / 2 - 6, 0, 7);
      g.stroke();
      scale(g, w / 2, h / 2, w / 2 - 14, { top: 160, step: 20, small: 10, a0: 225, a1: -45, ink: '#1e1b18', size: 25 });
      words(g, 'km/h', w / 2, h * 0.68, 18, '#3a342e');
      g.fillStyle = '#1e1b18';
      g.fillRect(w / 2 - 42, h * 0.75, 84, 22);
      words(g, '38 502', w / 2, h * 0.75 + 12, 18, '#f0ead8');
    },
  },
  tractor: {
    p: [0, 1.318, 0.2075],
    n: [0, 0, -1],
    w: 0.155,
    h: 0.048,
    pin: [0, -0.18],
    len: 0.032,
    top: 30,
    a0: 210,
    a1: -30,
    size: [620, 192],
    draw(g, w, h) {
      g.fillStyle = '#17181a';
      g.fillRect(0, 0, w, h);
      const ring = (x, r) => {
        g.fillStyle = '#0b0b0c';
        g.beginPath();
        g.arc(x, h * 0.54, r, 0, 7);
        g.fill();
        g.strokeStyle = '#a9adb0';
        g.lineWidth = 5;
        g.stroke();
      };
      ring(w / 2, 84);
      scale(g, w / 2, h * 0.59, 76, { top: 30, step: 10, small: 5, a0: 210, a1: -30, ink: '#f0f0ea', size: 22, red: 25 });
      words(g, 'x100 r/min', w / 2, h * 0.86, 13, '#b8bcbe');
      for (const [x, a, b, v] of [
        [w * 0.17, 'C', 'H', 0.42],
        [w * 0.83, 'E', 'F', 0.66],
      ]) {
        ring(x, 58);
        words(g, a, x - 34, h * 0.68, 18, '#f0f0ea');
        words(g, b, x + 34, h * 0.68, 18, '#f0f0ea');
        g.strokeStyle = '#f0f0ea';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(x, h * 0.62, 44, Math.PI * 1.12, Math.PI * 1.88);
        g.stroke();
        const q = Math.PI * (1.12 + 0.76 * v);
        g.strokeStyle = '#ff6a2a';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(x, h * 0.62);
        g.lineTo(x + Math.cos(q) * 40, h * 0.62 + Math.sin(q) * 40);
        g.stroke();
      }
    },
  },
};
// the glasses: middle, half width and half height
const GLASS = {
  scooter: { p: [0.271, 1.239, 0.2433], n: [0, 0.04, -1], w: 0.0585, h: 0.0345 },
  bullet: { p: [0.265, 1.2, 0.3322], n: [0, 0.02, -1], w: 0.0425, h: 0.039 },
};
// lies on the vehicle at p, looks along n, its top away from the rider; o = where the group it hangs in has its middle
const lay = (m, p, n, o, up = 0) => {
  const Z = new V3(...n).normalize(),
    X = new V3(-1, 0, 0),
    Y = new V3().crossVectors(Z, X).normalize();
  m.matrixAutoUpdate = false;
  m.matrix.copy(new Matrix4().makeBasis(X, Y, Z)).setPosition(p[0] - o[0] + Z.x * up, p[1] - o[1] + Z.y * up, p[2] - o[2] + Z.z * up);
  return m;
};

export class Dash {
  // live: the mirrors are drawn anew every third picture, else they keep a plain painted one
  constructor(ride, live) {
    this.ride = ride;
    this.live = live;
    this.n = 0;
    this.d = {};
    const at = {
      scooter: [ride.sc.steer, ride.sc.steer.position.toArray()],
      bullet: [ride.bu.steer, ride.bu.steer.position.toArray()],
      tractor: [ride.tr, [0, 0, 0]],
    };
    for (const [k, D] of Object.entries(DIALS)) {
      const g = D.round ? new THREE.CircleGeometry(1, 40) : new THREE.PlaneGeometry(2, 2),
        t = canvas(...D.size, D.draw),
        m = new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 });
      g.scale(D.w, D.h, 1);
      const f = lay(new THREE.Mesh(g, m), D.p, D.n, at[k][1]),
        nd = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xe8421c }));
      nd.geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([-0.18 * D.len, -0.035 * D.len, 0, D.len, 0, 0, -0.18 * D.len, 0.035 * D.len, 0], 3),
      );
      nd.position.set(D.pin[0] * D.w, D.pin[1] * D.h, 0.0009);
      f.add(nd);
      f.receiveShadow = true;
      at[k][0].add(f);
      this.d[k] = { D, f, nd, m, v: 0 };
    }
    this.cam = new THREE.PerspectiveCamera(19, 3.5, 0.6, 300);
    this.rt = live && new THREE.WebGLRenderTarget(560, 160, { type: THREE.HalfFloatType, samples: 2 });
    this.plain = canvas(8, 128, (g, w, h) => {
      const b = g.createLinearGradient(0, 0, 0, h);
      for (const [q, c] of [
        [0, '#7fa6cc'],
        [0.36, '#c4d3dc'],
        [0.44, '#d9d3c2'],
        [0.47, '#8d8a66'],
        [0.53, '#b39a72'],
        [0.6, '#8a8078'],
        [1, '#6d6761'],
      ])
        b.addColorStop(q, c);
      g.fillStyle = b;
      g.fillRect(0, 0, w, h);
    });
    this.gl = new THREE.MeshBasicMaterial({ map: live ? this.rt.texture : this.plain, color: 0xe4ecf2 });
    this.glasses = [];
    for (const [k, G] of Object.entries(GLASS))
      for (const s of [1, -1]) {
        const g = new THREE.CircleGeometry(1, 32),
          u = g.attributes.uv;
        // seen in a mirror left stays left: the left glass takes the outer half of the picture, turned round
        for (let i = 0; i < u.count; i++) u.setX(i, (s > 0 ? 1 : 0.5) - u.getX(i) / 2);
        g.scale(G.w, G.h, 1);
        const m = lay(new THREE.Mesh(g, this.gl), [G.p[0] * s, G.p[1], G.p[2]], G.n, at[k][1]);
        at[k][0].add(m);
        this.glasses.push(m);
      }
  }
  update(dt) {
    const r = this.ride,
      o = this.d[r.mode],
      dusk = U.uDusk.value;
    if (!this.live) this.gl.color.setRGB(0.78, 0.83, 0.88).multiplyScalar(1 - 0.8 * dusk);
    if (!o) return;
    const v = Math.abs(r.v),
      want = r.mode === 'tractor' ? 8 + (v / 8) * 15 : v * 3.6;
    o.v += (want - o.v) * Math.min(1, dt * 5);
    const q = Math.min(o.v / o.D.top, 1.02);
    o.nd.rotation.z = ((o.D.a0 + (o.D.a1 - o.D.a0) * q) * Math.PI) / 180;
    o.m.emissiveIntensity = dusk * 0.55;
  }
  // the road behind, seen from the bars; only while somebody looks through the rider's eyes
  look(R, scene) {
    const r = this.ride,
      g = r.mode === 'scooter' ? r.sc : r.mode === 'bullet' ? r.bu : null;
    if (!this.live || !g || r.view !== 1 || this.n++ % 3) return;
    const s = Math.sin(r.ry),
      c = Math.cos(r.ry),
      [auto, need] = [R.shadowMap.autoUpdate, R.shadowMap.needsUpdate];
    this.cam.position.set(r.x - s * 0.5, r.h + 1.3, -r.y - c * 0.5);
    this.cam.lookAt(this.cam.position.x - s * 10, this.cam.position.y - 0.35, this.cam.position.z - c * 10);
    this.cam.updateMatrixWorld();
    g.visible = false;
    R.shadowMap.autoUpdate = R.shadowMap.needsUpdate = false;
    R.setRenderTarget(this.rt);
    R.render(scene, this.cam);
    R.setRenderTarget(null);
    g.visible = true;
    R.shadowMap.autoUpdate = auto;
    R.shadowMap.needsUpdate = need;
  }
  // for a device that is too slow for a second picture
  plainly() {
    this.live = false;
    this.gl.map = this.plain;
  }
}
