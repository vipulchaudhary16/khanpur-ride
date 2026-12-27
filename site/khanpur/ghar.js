// The home of whoever plays "Live here": a yard on the north lane with a house, a cattle shed and buffaloes. It is made up, like the game.
// What stands in it depends on what you have bought (show); how the buffaloes are fed and milked is in game.js, the milking itself in Doh.
// Axes as in build.js: x = along the front, y = up, z = towards the lane. In the free ride it always looks the same.
import { THREE, H } from '../js/core.js';
import { L, Mesher, rng } from '../js/mesher.js';
import { T } from '../js/buildings.js';
import { charpai, hayStack, chhana, wallRun, barLeaf, floor, stop, sack } from '../js/parts.js';

const X = 9, // half the yard along the lane, and
  Z = 8.5, // from the lane to the back wall
  G0 = -0.1, // the gate, from here
  G1 = 2.9,
  HOUSE = [-3.95, -4.85, 9.2, 6.6], // middle and size
  STALL = [-6.6, -3.5, -0.4], // three places in the shed, heads to the wall on the right
  BX = 5.75;
const block = (m, x0, x1, z0, z1, o = {}) => stop(m, x0, x1, z0, z1, { foot: 0, ...o }),
  dim = (c, k) => c.map(v => Math.min(255, v * k)),
  WOOD = [138, 106, 78],
  CEM = [206, 202, 194],
  STEEL = [150, 156, 162];

/* ---------- what never changes: water, fodder, the cot under the neem ---------- */
T.maru = m => {
  // water tank with a hand pump
  m.sub(2.05, 0, -2.75, 0, () => {
    const w = 0.7,
      d = 0.55;
    for (const [x0, x1, z0, z1] of [
      [-w, w, d - 0.12, d],
      [-w, w, -d, -d + 0.12],
      [-w, -w + 0.12, -d, d],
      [w - 0.12, w, -d, d],
    ])
      m.box(x0, x1, 0, 0.8, z0, z1, L.concrete, CEM, { ao0: 0.55 });
    m.quad([-w, 0.66, d], [w, 0.66, d], [w, 0.66, -d], [-w, 0.66, -d], L.glass, [38, 56, 58]);
    m.pole([-w - 0.2, 0, -0.2], [-w - 0.2, 1.1, -0.2], 0.055, L.flat, [62, 104, 128], 8);
    m.pole([-w - 0.2, 0.98, -0.2], [-w + 0.22, 0.9, -0.1], 0.03, L.flat, [62, 104, 128], 6);
    m.pole([-w - 0.2, 1.16, -0.2], [-w - 0.75, 0.86, -0.45], 0.022, L.flat, [62, 104, 128], 5);
  });
  block(m, 1.35, 2.75, -3.3, -2.2, { thin: 1 });
  // dry fodder, dung cakes, two sacks
  hayStack(m, 6.7, 5.7, 0.7);
  block(m, 5.85, 7.55, 4.85, 6.55);
  chhana(m, 8.15, 2.85, 0.52, Math.PI / 2);
  block(m, 7.7, 8.6, 2.05, 3.65, { thin: 1 });
  sack(m, 4.95, 7.6, 0.9, [222, 206, 176]);
  sack(m, 5.5, 7.75, 0.8, [214, 196, 160]);
  block(m, 4.65, 5.85, 7.35, 8.05, { thin: 1 });
  // the cot in the shade
  charpai(m, -4.9, 5.0, 0.15);
  block(m, -5.45, -4.35, 4.0, 6.0, { thin: 1 });
  // tulsi in its little pillar
  m.sub(-1.5, 0, 3.4, 0, () => {
    m.box(-0.34, 0.34, 0, 0.16, -0.34, 0.34, L.plaster, [176, 92, 66], { ao0: 0.6 });
    m.box(-0.24, 0.24, 0.16, 0.78, -0.24, 0.24, L.plaster, [250, 240, 220]);
    m.box(-0.1, 0.1, 0.3, 0.56, 0.24, 0.25, L.flat, [214, 74, 40], { skip: 'b' });
    m.box(-0.31, 0.31, 0.78, 0.88, -0.31, 0.31, L.plaster, [176, 92, 66], { lt: L.mud, tt: [200, 160, 130] });
    m.fine(() => {
      const r = rng(5);
      for (let i = 0; i < 90; i++) {
        const a = r() * 6.28,
          q = 0.05 + r() * 0.2,
          y = 0.92 + r() * 0.42,
          s = 0.035 + r() * 0.03,
          p = [Math.cos(a) * q, y, Math.sin(a) * q],
          c = [58 + r() * 40, 96 + r() * 40, 44];
        for (const k of [1, -1]) m.tri([p[0] - s, y, p[2]], [p[0], y + s * 1.5 * k, p[2] + s], [p[0] + s, y, p[2] - s * 0.5], L.flat, c, 0.6 + 0.4 * r());
      }
      for (let i = 0; i < 5; i++) m.pole([0, 0.86, 0], [Math.cos(i * 1.3) * 0.15, 1.2, Math.sin(i * 1.3) * 0.15], 0.008, L.flat, [96, 74, 48], 3);
    });
  });
  block(m, -1.86, -1.14, 3.04, 3.76, { thin: 1 });

  /* what stops you is the same whatever has been built */
  block(m, -8.6, 0.7, -8.2, -1.5);
  for (const [x0, x1, z0, z1] of [
    [-X, X, -Z - 0.1, -Z + 0.1],
    [-X - 0.1, -X + 0.1, -Z, Z],
    [X - 0.1, X + 0.1, -Z, Z],
    [-X, G0 - 0.02, Z - 0.12, Z + 0.12],
    [G1 + 0.02, X, Z - 0.12, Z + 0.12],
  ])
    block(m, x0, x1, z0, z1, { thin: 1 });
  for (const x of [G0 - 0.05, G1 + 0.05]) block(m, x - 0.06, x + 0.06, 6.95, Z - 0.1, { thin: 1 });
  block(m, 7.35, 8.2, -8.2, 1.2, { thin: 1 }); // the trough
  for (const z of [-8.1, -5.05, -1.95, 1.2]) block(m, 3.62, 3.78, z - 0.08, z + 0.08, { thin: 1 });
  floor(m, 3.5, 8.9, -8.3, 1.3, 0.03, 0.03, 2.1);
};
T.maru.own = 1;

/* ---------- what changes ---------- */
// newly built, newly painted: smooth walls without the worn places of the old houses
const fresh = (m, f) => {
  const n = m.L.length;
  f();
  for (let i = n; i < m.L.length; i += 2) if (m.L[i] === L.plaster || m.L[i] === L.oldplaster) m.L[i] = L.flat;
};
// the trough, in both sheds
function gaman(m, l, c) {
  const [a, b, z0, z1, h] = [7.35, 8.2, -8.1, 1.2, 0.46];
  m.box(a, a + 0.12, 0, h, z0, z1, l, c, { ao0: 0.55 });
  m.box(b - 0.12, b, 0, h, z0, z1, l, c, { ao0: 0.55 });
  for (const z of [z0, -5.1, -2.0, z1 - 0.12]) m.box(a, b, 0, h, z, z + 0.12, l, c, { ao0: 0.55 });
  m.quad([a, 0.17, z1], [b, 0.17, z1], [b, 0.17, z0], [a, 0.17, z0], l, dim(c, 0.8), 0.6);
}
const under = (m, x0, y0, x1, y1, z0, z1, l, c, k) => {
  // a sloping roof: x0 is its open side
  m.quad([x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [x0, y0, z0], l, c, 1, { rot: true });
  m.quad([x0, y0 - k, z0], [x1, y1 - k, z0], [x1, y1 - k, z1], [x0, y0 - k, z1], l, dim(c, 1.05), 0.95, { rot: true });
  m.quad([x0, y0 - k, z0], [x0, y0 - k, z1], [x0, y0, z1], [x0, y0, z0], l, dim(c, 0.8), 0.85);
  m.quad([x0, y0 - k, z1], [x1, y1 - k, z1], [x1, y1, z1], [x0, y0, z1], l, dim(c, 0.8), 0.85);
  m.quad([x1, y1 - k, z0], [x0, y0 - k, z0], [x0, y0, z0], [x1, y1, z0], l, dim(c, 0.8), 0.85);
};
// a roof of sticks and straw over two buffaloes
function oldShed(m) {
  const r = rng(31);
  gaman(m, L.mud, [255, 240, 220]);
  for (const z of [-8.1, -5.05, -1.95]) {
    m.pole([3.7, 0, z], [3.72, 2.3, z + (r() - 0.5) * 0.12], 0.065, L.planks, WOOD, 6);
    m.pole([8.75, 0, z], [8.75, 1.92, z], 0.055, L.planks, WOOD, 5);
    m.pole([3.4, 2.32, z], [8.95, 1.86, z], 0.045, L.planks, dim(WOOD, 0.9), 5);
  }
  for (const x of [3.7, 6.2, 8.7]) m.pole([x, 2.36 - (x - 3.7) * 0.083, -8.4], [x, 2.36 - (x - 3.7) * 0.083, -1.65], 0.04, L.planks, dim(WOOD, 0.9), 5);
  m.pole([3.7, 0, 1.2], [3.7, 0.85, 1.2], 0.06, L.planks, WOOD, 6); // only a post to tie a calf to
  under(m, 3.2, 2.5, 9.1, 1.98, -8.55, -1.5, L.hay, [226, 206, 170], 0.14);
  m.fine(() => {
    // straw hangs over the edge
    for (let i = 0; i < 120; i++) {
      const z = -8.5 + r() * 6.95,
        l = 0.1 + r() * 0.2;
      m.tri([3.2, 2.42, z], [3.2, 2.42, z + 0.05], [3.16 - r() * 0.08, 2.4 - l, z + (r() - 0.5) * 0.12], L.flat, [186 + r() * 40, 156 + r() * 30, 104], 0.9);
      m.tri([3.2, 2.42, z + 0.05], [3.2, 2.42, z], [3.16 - r() * 0.08, 2.4 - l, z + (r() - 0.5) * 0.12], L.flat, [150, 124, 84], 0.7);
    }
  });
}
// steel posts, a tin roof, a floor of cement, and place for three
function newShed(m) {
  m.box(3.5, 8.9, 0, 0.05, -8.3, 1.35, L.concrete, [226, 220, 210], { ao0: 0.8 });
  gaman(m, L.concrete, [214, 224, 226]);
  m.sub(8.86, 0, -3.5, -Math.PI / 2, () => m.wall(-4.85, 4.85, 0, 2.05, 0, L.plaster, [250, 240, 214], [], { band: 0.95, bt: [120, 168, 176], shade: 0.85 }));
  m.sub(9.06, 0, -3.5, Math.PI / 2, () => m.wall(-4.85, 4.85, 0, 2.05, 0, L.brick, [240, 214, 200]));
  m.sub(6.2, 0, -8.3, 0, () => m.wall(-2.7, 2.85, 0, 1.5, 0, L.plaster, [250, 240, 214], [], { band: 0.95, bt: [120, 168, 176], shade: 0.8 }));
  for (const z of [-8.1, -5.05, -1.95, 1.2]) {
    m.box(3.58, 3.82, 0, 0.3, z - 0.12, z + 0.12, L.concrete, CEM);
    m.pole([3.7, 0.25, z], [3.7, 2.62, z], 0.042, L.flat, STEEL, 8);
    m.pole([3.3, 2.66, z], [8.98, 2.08, z], 0.034, L.flat, STEEL, 5);
  }
  for (const x of [3.5, 5.3, 7.1, 8.8]) m.pole([x, 2.68 - (x - 3.3) * 0.102, -8.45], [x, 2.68 - (x - 3.3) * 0.102, 1.55], 0.028, L.flat, dim(STEEL, 0.9), 4);
  under(m, 3.05, 2.76, 9.2, 2.13, -8.6, 1.7, L.tin, [220, 226, 230], 0.03);
  for (const z of [-5.05, 0]) {
    m.pole([6.1, 2.4, z], [6.1, 2.14, z], 0.008, L.flat, [40, 40, 42], 3);
    m.lathe(
      [
        [0.01, 2.0],
        [0.045, 2.05],
        [0.03, 2.12],
        [0.015, 2.15],
      ],
      6.1,
      z,
      8,
      L.lamp,
      [255, 214, 140],
    );
  }
}
// the wall round the yard: 0 of mud, 1 and 2 plastered and painted
function wall(m, k) {
  const h = [1.05, 1.3, 1.4][k],
    l = k ? L.plaster : L.mud,
    c = [
      [255, 240, 220],
      [240, 220, 178],
      [238, 214, 204],
    ][k],
    cap = [
      [196, 156, 118],
      [166, 74, 50],
      [134, 58, 70],
    ][k],
    o = { cap, cl: k ? L.plaster : L.mud };
  for (const [x0, z0, x1, z1] of [
    [-X, -Z, X, -Z],
    [-X, -Z, -X, Z],
    [X, -Z, X, Z],
    [-X, Z, G0 - 0.2, Z],
    [G1 + 0.2, Z, X, Z],
  ])
    wallRun(m, x0, z0, x1, z1, h, l, c, o);
  if (!k)
    m.fine(() => {
      // thorn twigs on the mud wall keep the goats out
      const r = rng(9);
      for (let i = 0; i < 90; i++) {
        const x = r() < 0.55 ? -X + r() * 8.6 : G1 + 0.4 + r() * 5.6;
        m.pole([x, h, Z], [x + (r() - 0.5) * 0.5, h + 0.12 + r() * 0.25, Z + (r() - 0.5) * 0.3], 0.007, L.flat, [120 + r() * 30, 100, 76], 3);
      }
    });
  for (const [x, s] of [
    [G0 - 0.12, 1],
    [G1 + 0.12, -1],
  ]) {
    if (k) {
      m.box(x - 0.2, x + 0.2, 0, h + 0.4, Z - 0.2, Z + 0.2, L.plaster, c, { ao0: 0.65 });
      m.box(x - 0.26, x + 0.26, h + 0.4, h + 0.5, Z - 0.26, Z + 0.26, L.plaster, cap);
      m.lathe(
        [
          [0, h + 0.5],
          [0.13, h + 0.56],
          [0.15, h + 0.64],
          [0.1, h + 0.74],
          [0, h + 0.8],
        ],
        x,
        Z,
        8,
        L.plaster,
        cap,
      );
    } else m.pole([x, 0, Z], [x, 1.5, Z], 0.075, L.planks, WOOD, 7);
    // the open leaf, folded inwards
    m.sub(x + s * 0.07, 0, Z - 0.1, Math.PI / 2, () => {
      if (k)
        return barLeaf(
          m,
          1.4,
          h + 0.15,
          [
            [0, 0, 0],
            [70, 112, 120],
            [92, 44, 52],
          ][k],
          0.5,
        );
      for (const y of [0.2, 0.6, 1.0]) m.pole([0, y, 0], [1.4, y + 0.04, 0], 0.024, L.planks, WOOD, 5);
      for (const a of [0.1, 0.5, 0.9, 1.3]) m.pole([a, 0.08, 0.02], [a + 0.05, 1.16, 0.02], 0.02, L.planks, dim(WOOD, 0.85), 5);
    });
  }
}

/* ---------- small things in your hands ---------- */
const M = {},
  mat = (k, o) => (M[k] = M[k] || new THREE.MeshLambertMaterial(o)),
  lathe = (P, n = 18) =>
    new THREE.LatheGeometry(
      P.map(([x, y]) => new THREE.Vector2(x, y)),
      n,
    );
function bucket() {
  const g = new THREE.Group(),
    b = new THREE.Mesh(
      lathe([
        [0, 0],
        [0.105, 0],
        [0.11, 0.015],
        [0.15, 0.27],
        [0.158, 0.275],
        [0.15, 0.28],
        [0.143, 0.27],
        [0.1, 0.02],
        [0, 0.02],
      ]),
      mat('steel', { color: 0xb4babf, side: THREE.DoubleSide }),
    ),
    h = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.006, 5, 16, Math.PI), mat('iron', { color: 0x4d5257 }));
  h.position.y = 0.27;
  g.liquid = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), mat('water', { color: 0x6f8f98 }));
  g.fill = (f, milk) => {
    g.liquid.visible = f > 0.01;
    g.liquid.material = milk ? mat('milk', { color: 0xfffdf6, emissive: 0x4a4844 }) : mat('water');
    const y = 0.025 + 0.215 * f;
    g.liquid.position.y = y;
    g.liquid.scale.setScalar(0.102 + 0.042 * (y / 0.27));
  };
  g.fill(0);
  g.add(b, h, g.liquid);
  b.castShadow = h.castShadow = b.receiveShadow = true;
  g.high = 0.42; // from its foot to the hand
  return g;
}
// where a joint of the person you walk with is right now, in three.js axes; far = how far along towards the fingers
function joint(r, bone, off) {
  const m = r.hero,
    a = r.me,
    n = m.clips[a.clip],
    f = (((a.ph % 1) + 1) % 1) * n,
    i = Math.floor(f),
    t = f - i,
    p = m.J[bone].map((v, k) => v + off[k]);
  let o = 0;
  for (const k in m.clips) {
    if (k === a.clip) break;
    o += m.clips[k];
  }
  const at = j => {
      const e = ((o + (j % n)) * m.bones + bone) * 12;
      return [0, 4, 8].map(k => (m.q[e + k] * p[0] + m.q[e + k + 1] * p[1] + m.q[e + k + 2] * p[2] + m.q[e + k + 3]) / 8192);
    },
    A = at(i),
    B = at(i + 1),
    [x, y, z] = A.map((v, k) => v + (B[k] - v) * t),
    c = Math.cos(a.ry),
    s = Math.sin(a.ry);
  return [a.x + c * x + s * z, a.h + y, -a.y - s * x + c * z];
}

/* ---------- the home ---------- */
export class Ghar {
  constructor(scene, village, life, arch) {
    this.b = village.b.find(b => b.t === 'maru');
    Object.assign(this, { scene, life, arch });
    const b = this.b;
    this.c = Math.cos(b.r);
    this.s = Math.sin(b.r);
    this.y = Math.min(H(b.x, b.y), H(b.x + 4, b.y + 4), H(b.x - 4, b.y - 4)) + 0.04;
    this.herd = [];
    this.gate = this.at(1.4, 9.6);
    this.lane = 'north';
    this.mesh = this.part();
    this.small = this.part(1);
    // fodder in the trough, and the bundle you carry there
    const lay = f => {
      const m = new Mesher();
      m.dust = false;
      f(m);
      const o = new THREE.Mesh(m.geometry(), arch);
      o.castShadow = o.receiveShadow = true;
      o.visible = false;
      scene.add(o);
      return o;
    };
    this.hay = lay(m => {
      m.at(b.x, this.y, -b.y, b.r);
      const r = rng(3);
      for (let i = 0; i < 9; i++) {
        const z = -7.6 + i * 1.02,
          h = 0.4 + r() * 0.14;
        if (Math.abs(z + 5.04) < 0.2 || Math.abs(z + 1.94) < 0.2) continue;
        m.lathe(
          [
            [0.42, 0.18],
            [0.36, h * 0.82],
            [0.18, h],
            [0, h + 0.03],
          ],
          7.78,
          z,
          9,
          L.hay,
          [214 - r() * 30, 216, 132],
        );
      }
    });
    this.bundle = lay(m => {
      m.at(0, 0, 0, 0);
      m.pole([-0.52, 0.17, 0], [0.52, 0.17, 0], 0.19, L.hay, [206, 210, 130], 10);
      const r = rng(8);
      for (const s of [-1, 1])
        for (let i = 0; i < 40; i++) {
          const a = r() * 6.28,
            q = Math.sqrt(r()) * 0.19,
            l = 0.05 + r() * 0.2;
          m.pole(
            [s * 0.46, 0.17 + Math.cos(a) * q, Math.sin(a) * q],
            [s * (0.52 + l), 0.15 + Math.cos(a) * q * 1.25 - l * 0.2, Math.sin(a) * q * 1.3],
            0.012,
            L.flat,
            [170 + r() * 50, 172 + r() * 30, 92],
            3,
          );
        }
      for (const x of [-0.26, 0.26]) m.pole([x - 0.012, 0.17, 0], [x + 0.012, 0.17, 0], 0.197, L.flat, [120, 86, 52], 12);
    });
    this.pail = bucket();
    this.pail.visible = false;
    scene.add(this.pail);
    this.jets = [0, 1].map(() => {
      const o = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.8, 1, 6).translate(0, -0.5, 0), mat('milk', { color: 0xfffdf6, emissive: 0x4a4844 }));
      o.visible = false;
      scene.add(o);
      return o;
    });
    // who lives here
    const p = this.at(-2.6, -0.7);
    life.put('woman', p.x, p.y, b.r + 0.5, 'stand');
    const q = this.at(-4.42, 5.0);
    life.put('dada', q.x, q.y, b.r + Math.PI / 2 + 0.15, 'sit', { up: 0.05 });
    this.show(null);
  }
  part(fine) {
    const o = new THREE.Mesh(new THREE.BufferGeometry(), this.arch);
    o.castShadow = !fine;
    o.receiveShadow = true;
    o.matrixAutoUpdate = false;
    o.name = fine ? 'fine' : 'arch';
    o.renderOrder = -4;
    this.scene.add(o);
    return o;
  }
  // a point of the yard in village metres
  at(x, z) {
    const { b, c, s } = this;
    return { x: b.x + c * x + s * z, y: b.y + s * x - c * z };
  }
  // where you stand to do something
  spot(k, n = 0) {
    return this.at(...{ in: [1.2, 5.6], hay: [5.0, 4.1], feed: [6.55, -1.95], tank: [2.05, -1.25], milk: [4.35, STALL[n] + 1.5] }[k]);
  }
  // own = what has been bought, herd = the buffaloes; null = the free ride
  show(s) {
    const own = s ? s.own : { shed: 1 },
      herd = s
        ? s.herd
        : [
            { k: 'good', b: -1 },
            { k: 'old', b: 3 },
          ],
      k = own.mal ? 2 : own.ghar ? 1 : 0,
      look = k + (own.shed ? '+' : '-');
    if (look !== this.look) {
      this.look = look;
      const m = new Mesher(),
        b = this.b,
        [x, z, w, d] = HOUSE;
      m.at(b.x, this.y, -b.y, b.r);
      const home = () =>
        m.sub(x, 0, z, 0, () => [T.tiled, T.pucca, T.tall][k](m, { w, d, pw: [0, [250, 226, 176], [246, 200, 190]][k] || undefined }, rng([4, 21, 7][k])));
      own.shed ? fresh(m, () => newShed(m)) : oldShed(m);
      if (k) fresh(m, () => (wall(m, k), home()));
      else (wall(m, 0), home());
      const g = m.geometry(),
        old = this.mesh.geometry;
      this.mesh.geometry = g;
      this.small.geometry = g.userData.fine;
      this.small.userData.c = g.boundingSphere;
      this.swapped && this.swapped(old, g);
      old.dispose();
    }
    const A = this.life.A;
    for (const a of this.herd) A.includes(a) && A.splice(A.indexOf(a), 1);
    this.herd = [];
    herd.forEach((q, i) => {
      const p = this.at(BX, STALL[i]),
        a = this.life.put('buffalo', p.x, p.y, this.b.r + Math.PI / 2, 'stand', { s: q.k === 'old' ? 0.94 : 1.06, ph: i * 0.37, in: 1 });
      a.stall = i;
      this.herd.push(a);
      if (q.b >= 0) {
        // the calf stands near the gate, or near its mother
        const e = this.at([4.6, 2.9, 0.4][i], [2.9, 1.0, 1.4][i]);
        this.herd.push(this.life.put('buffalo', e.x, e.y, this.b.r + 0.6 - i * 0.8, 'stand', { s: 0.42 + 0.02 * Math.min(q.b, 12), in: 1 }));
      }
    });
    this.feed(0);
  }
  // fodder lies in the trough, and they eat
  feed(on) {
    this.hay.visible = !!on;
    for (const a of this.herd)
      if (a.stall !== undefined) {
        a.clip = on ? 'graze' : 'stand';
        a.rate = on ? 0.09 : 0.16;
      }
  }
  // what you carry: 'hay' on the head, 'water' or 'milk' in the hand
  carry(k, r) {
    const on = k && r.mode === 'walk' && !r.up && r.avatar && !r.sit;
    this.bundle.visible = !!on && k === 'hay';
    if (r.sit) return;
    this.pail.visible = !!on && k !== 'hay';
    if (this.bundle.visible) {
      const p = joint(r, 3, [0, r.who === 'girl' ? 0.235 : 0.215, 0.01]);
      this.bundle.position.set(...p);
      this.bundle.rotation.set(0, r.ry, 0);
    }
    if (this.pail.visible) {
      const h = r.hero.hands.find(h => h.a === 9),
        p = joint(
          r,
          9,
          h.d.map(v => v * h.R * 0.62),
        );
      this.pail.fill(0.8, k === 'milk');
      this.pail.position.set(p[0], p[1] - this.pail.high, p[2]);
      this.pail.rotation.set(0, r.ry + Math.PI / 2, 0);
    }
  }
}

/* ---------- milking: left, right, left, right, in an even beat ---------- */
const NEED = 28, // good pulls for a full pail
  TIME = 24; // seconds until she has had enough
export class Doh {
  // n = which stall, was = what stood in the pail when you got up in the middle: { fill, left }
  constructor(home, ride, sound, n, say, was) {
    Object.assign(this, { home, ride, sound, n, say });
    const p = home.at(BX - 0.3, STALL[n] + 0.86),
      q = home.at(BX - 0.3, STALL[n] + 0.3);
    this.a = home.herd.find(a => a.stall === n);
    this.time = TIME;
    this.fill = was ? was.fill : 0;
    this.left = was ? was.left : TIME;
    this.beat = 0.5; // the pace you keep, in seconds
    this.t = 9; // since the last pull
    this.side = null;
    this.even = 0; // good pulls one after the other
    this.pull = [0, 0];
    this.last = { x: ride.x, y: ride.y, ry: ride.ry };
    Object.assign(ride, { x: p.x, y: p.y, ry: home.b.r + Math.PI, v: 0, st: 0, lean: 0, h: home.y });
    ride.sit = { ph: 0.25, look: q, from: home.at(BX + 1.25, STALL[n] + 1.35), h: home.y, up: 1.3, to: 0.5 }; // seen from beside her head
    ride.camInit = false;
    ride.look.x = ride.look.y = 0;
    home.pail.visible = true;
    home.pail.position.set(q.x, home.y, -q.y);
    home.pail.fill(this.fill);
    if (this.a) this.a.clip = 'stand';
  }
  // s = 0 left, 1 right. How much milk comes: 1 = all
  press(s) {
    if (this.over) return;
    const t = this.t,
      first = this.side === null,
      same = this.side === s,
      hurry = t < 0.24,
      off = !first && t < 1.4 && Math.abs(t - this.beat) > 0.45 * this.beat;
    this.t = 0;
    this.side = s;
    let k = same ? 0.2 : hurry ? 0.3 : off || t > 1.4 ? 0.65 : 1;
    if (first) k = 0.8;
    else if (!same && !hurry && t < 1.4) this.beat += (t - this.beat) * 0.35;
    this.even = k === 1 ? this.even + 1 : 0;
    if (same || hurry) {
      // she does not like it
      this.left -= 1.1;
      this.fuss = (this.fuss || 0) + 1;
      if (this.fuss === 3) {
        this.fuss = 0;
        this.sound.moo && this.sound.on && this.sound.c && this.sound.moo(0.7);
        this.say('ધીમે, ધીમે!', same ? 'Left, then right, then left. One hand after the other' : 'Not so fast. Keep a slow, even beat', 2.4);
      }
    } else this.fuss = Math.max(0, (this.fuss || 0) - 0.34);
    this.fill = Math.min(1, this.fill + k / NEED);
    this.pull[s] = 0.2;
    this.thick = 0.35 + 0.65 * k;
    this.sound.squirt && this.sound.squirt(this.fill, k);
    if (this.fill >= 1) this.stop();
    return k;
  }
  stop() {
    this.over = 0.9;
  }
  // get up before she is milked; the pail stays as it is
  rise() {
    if (!this.over) (this.off(), (this.gone = 1));
  }
  // 1 when it is finished, 2 when you are no longer there
  update(dt) {
    const { home: g, ride: r } = this,
      S = r.sit;
    if (this.gone) return 2;
    if (!S) return (this.off(), 2);
    this.t += dt;
    if (this.side !== null && !this.over) this.left -= dt;
    if (this.left <= 0 && !this.over) this.stop();
    // the hand that pulls goes down
    const to = this.over ? 0.25 : this.side === null ? 0.25 : this.side ? 0.5 : 0;
    S.ph += (to - S.ph) * Math.min(1, dt * 16);
    g.pail.fill(this.fill, 1);
    for (const s of [0, 1]) {
      const j = g.jets[s];
      this.pull[s] -= dt;
      j.visible = this.pull[s] > 0;
      if (!j.visible) continue;
      const h = r.hero.hands.find(h => h.a === (s ? 9 : 6)),
        p = joint(
          r,
          h.a,
          h.d.map(v => v * h.R * 0.7),
        ),
        w = 0.0065 * this.thick;
      j.position.set(p[0], p[1] - 0.03, p[2]);
      j.scale.set(w, Math.max(0.02, p[1] - 0.03 - g.pail.position.y - 0.03 - 0.21 * this.fill), w);
    }
    if (!this.over) return false;
    this.over -= dt;
    if (this.over > 0) return false;
    this.off();
    return 1;
  }
  off() {
    const { home: g, ride: r } = this;
    g.pail.visible = false;
    g.jets.forEach(j => (j.visible = false));
    if (r.sit) Object.assign(r, this.last);
    r.sit = null;
    r.camInit = false;
    if (this.a) this.a.clip = 'graze';
  }
}
