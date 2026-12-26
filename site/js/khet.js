// Work in the fields: a tractor that ploughs up and down with white egrets behind it, the water of the tube well with its little
// channels, and what the people in the field hold. Where it all happens is `work` in village.json (WORK in map/layout.py).
import { THREE, H, U, HAZE, patch } from './core.js';
import { Mesher, L } from './build.js';
import { BOR } from './yards.js';
import { Dust } from './sand.js';

const { Matrix4, Quaternion, Euler, Vector3: V3 } = THREE,
  mod = (a, n) => ((a % n) + n) % n,
  noise = (x, y) => 0.5 * Math.sin(x * 2.1 + y * 1.3) + 0.3 * Math.sin(x * 4.7 - y * 3.1 + 2) + 0.2 * Math.sin(x * 9.1 + y * 7.3);
const WIDE = 1.75, // metres that one pass of the plough turns over
  HEAD = 5.5; // room for turning at both ends

/* ---------- earth banks of the water channels; goes into the houses' meshes, so call it before those are made ---------- */
export function buildDrains(V, data) {
  const C = [[-0.98, -0.05, 0.8], [-0.62, 0.24, 1], [-0.42, 0.27, 1], [-0.3, 0.04, 0.6], [0.3, 0.04, 0.6], [0.42, 0.27, 1], [0.62, 0.24, 1], [0.98, -0.05, 0.8]];
  for (const line of data.work?.drain || []) {
    const P = walk(line, 1.6);
    let last = null,
      m0 = null;
    P.forEach((p, i) => {
      const m = V.get(p.x, p.y),
        put = (M, q, k) => {
          M.at(0, 0, 0, 0);
          return C.map(([o, y, ao], j) => {
            const x = q.x + q.nx * o,
              z = q.y + q.ny * o,
              t = 0.9 + 0.12 * noise(x, z),
              n = [[-0.6, 0.8], [-0.4, 0.9], [0.5, 0.85], [0.6, 0.8], [-0.6, 0.8], [-0.5, 0.85], [0.4, 0.9], [0.6, 0.8]][j];
            return M.v([x, H(x, z) + y + (j % 7 ? 0.05 * noise(x * 1.7, z * 1.7) : 0), -z], [n[0] * q.nx, n[1], -n[0] * q.ny], x / 3, z / 3, j > 2 && j < 5 ? [120, 92, 72] : [214 * t, 178 * t, 146 * t], ao, L.sand);
          });
        },
        O = put(m, p, i);
      if (last) {
        const A = m === m0 ? last.i : put(m, last.p, i - 1);
        for (let j = 0; j + 1 < C.length; j++) m.J.push(A[j], O[j + 1], A[j + 1], A[j], O[j], O[j + 1]);
      }
      last = { i: O, p };
      m0 = m;
    });
  }
}
// points every `step` metres along a line, with the way across it
function walk(line, step) {
  const o = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(d / step));
    for (let k = i ? 1 : 0; k <= n; k++) o.push({ x: a[0] + ((b[0] - a[0]) * k) / n, y: a[1] + ((b[1] - a[1]) * k) / n });
  }
  let s = 0;
  o.forEach((p, i) => {
    const a = o[Math.max(0, i - 1)],
      b = o[Math.min(o.length - 1, i + 1)],
      d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    p.nx = -(b.y - a.y) / d;
    p.ny = (b.x - a.x) / d;
    s += i ? Math.hypot(p.x - o[i - 1].x, p.y - o[i - 1].y) : 0;
    p.s = s;
  });
  return o;
}

/* ---------- running water ---------- */
// aF = metres along the stream, across it (-1 to 1), how fast it runs, how white it is
const stream = () =>
  new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: 'attribute vec4 aF; varying vec4 vF; varying vec3 vW; varying vec3 vN; void main(){ vF=aF; vN=normal; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec4 vF; varying vec3 vW,vN; uniform sampler2D uNoise; uniform vec3 uSkyUp; ${HAZE}
    void main(){ float t=uTime*vF.z; vec2 p=vec2(vF.x-t,vF.y*.5); vec3 a=texture2D(uNoise,p*vec2(.35,.5)).rgb,b=texture2D(uNoise,p*vec2(1.1,1.4)+.3).rgb; vec3 V=normalize(vW-cameraPosition);
      vec3 N=normalize(vN+vec3(a.r-.5,0.,b.g-.5)*(.7+vF.w)); if(dot(N,V)>0.) N=-N; float F=.04+.96*pow(1.-max(dot(-V,N),0.),5.); vec3 R=reflect(V,N); R.y=abs(R.y);
      vec3 li=uFog[0]+uSkyUp; vec3 dp=mix(vec3(.10,.085,.05),vec3(.20,.24,.22),vF.w)*li*1.1; vec3 col=mix(dp,mix(hazeCol(R),uSkyUp,smoothstep(0.,.7,R.y)),clamp(F+.07,0.,1.));
      float foam=smoothstep(.62-.5*vF.w,.95-.45*vF.w,a.g*.55+b.b*.55); col=mix(col,vec3(.82,.86,.86)*(li*.75+hazeCol(uSun)*.35),foam*(.25+.75*vF.w));
      col+=hazeCol(uSun)*pow(max(dot(R,uSun),0.),160.)*2.5*(1.-uDusk*.8);
      gl_FragColor=vec4(applyHaze(col,vW),(.78+.2*vF.w+.2*foam)*(1.-smoothstep(.82,1.,abs(vF.y))*.7));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
class Sheet {
  constructor() {
    this.P = [];
    this.N = [];
    this.F = [];
    this.I = [];
  }
  v(p, n, f) {
    this.P.push(...p);
    this.N.push(...n);
    this.F.push(...f);
    return this.P.length / 3 - 1;
  }
  strip(rows) {
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) this.I.push(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i][j], rows[i + 1][j + 1], rows[i + 1][j]);
  }
  // water that shoots out of a pipe: a tube that bends down as it falls
  jet(from, dir, v0, drop, r0, r1, white) {
    const rows = [],
      T = Math.sqrt((2 * drop) / 9.8);
    for (let i = 0; i <= 9; i++) {
      const t = (T * i) / 9,
        c = [from[0] + dir[0] * v0 * t, from[1] - 4.9 * t * t, from[2] + dir[1] * v0 * t],
        r = r0 + (r1 - r0) * (i / 9),
        row = [];
      for (let j = 0; j <= 8; j++) {
        const a = (j / 8) * 6.2832,
          n = [Math.cos(a) * dir[1], Math.sin(a), -Math.cos(a) * dir[0]];
        row.push(this.v([c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r], n, [i * 0.12 + j * 0.21, 0, 2.6, white * (0.55 + 0.45 * (i / 9))]));
      }
      rows.push(row);
    }
    this.strip(rows);
    return [from[0] + dir[0] * v0 * T, from[1] - drop, from[2] + dir[1] * v0 * T];
  }
  // rings running out from where the water falls in
  splash(c, r, white) {
    const rows = [];
    for (let i = 0; i <= 4; i++) {
      const row = [];
      for (let j = 0; j <= 14; j++) {
        const a = (j / 14) * 6.2832,
          R = (r * i) / 4;
        row.push(this.v([c[0] + Math.cos(a) * R, c[1] + (i < 2 ? 0.05 : 0.02), c[2] + Math.sin(a) * R], [0, 1, 0], [R * 1.4 + j * 0.31, i / 4, 1.2, white * (1 - i / 4)]));
      }
      rows.push(row);
    }
    this.strip(rows);
  }
  mesh(scene) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('aF', new THREE.Float32BufferAttribute(this.F, 4));
    g.setIndex(this.I);
    const m = new THREE.Mesh(g, stream());
    m.renderOrder = 2;
    m.name = 'stream';
    scene.add(m);
    return m;
  }
}

/* ---------- white egrets: one shape for walking, one for flying ---------- */
function egret(fly) {
  const P = [],
    N = [],
    C = [],
    I = [],
    W = [246, 246, 240],
    ring = (pts, col, n = 6) => {
      // pts = [x, y, z, half width, half height]
      const rows = pts.map(([x, y, z, a, b]) =>
        Array.from({ length: n }, (_, j) => {
          const t = (j / n) * 6.2832;
          P.push(x + Math.cos(t) * a, y + Math.sin(t) * b, z);
          N.push(Math.cos(t), Math.sin(t), 0);
          C.push(...col, 0);
          return P.length / 3 - 1;
        }),
      );
      for (let i = 0; i + 1 < rows.length; i++)
        for (let j = 0; j < n; j++) {
          const k = (j + 1) % n;
          I.push(rows[i][j], rows[i][k], rows[i + 1][k], rows[i][j], rows[i + 1][k], rows[i + 1][j]);
        }
    };
  if (!fly) {
    ring([[0, 0.3, -0.24, 0.005, 0.01], [0, 0.31, -0.13, 0.06, 0.05], [0, 0.34, 0, 0.075, 0.075], [0, 0.38, 0.1, 0.05, 0.06], [0, 0.46, 0.13, 0.022, 0.03], [0, 0.54, 0.1, 0.018, 0.025], [0, 0.6, 0.13, 0.024, 0.026], [0, 0.605, 0.18, 0.018, 0.018]], W);
    ring([[0, 0.6, 0.18, 0.012, 0.012], [0, 0.59, 0.27, 0.002, 0.002]], [236, 178, 50], 4);
    for (const s of [-1, 1]) {
      const k = P.length / 3;
      P.push(s * 0.03, 0.29, 0.01, s * 0.045, 0.29, 0.01, s * 0.045, 0, 0.03, s * 0.03, 0, 0.03);
      N.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1);
      for (let i = 0; i < 4; i++) C.push(60, 60, 50, 0);
      I.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  } else {
    ring([[0, 0, -0.2, 0.005, 0.01], [0, 0, -0.08, 0.05, 0.05], [0, 0.01, 0.06, 0.06, 0.06], [0, 0.03, 0.15, 0.035, 0.045], [0, 0.05, 0.22, 0.02, 0.02]], W);
    ring([[0, 0.05, 0.22, 0.01, 0.01], [0, 0.045, 0.3, 0.002, 0.002]], [236, 178, 50], 4);
    ring([[0, -0.02, -0.42, 0.008, 0.008], [0, -0.01, -0.16, 0.012, 0.012]], [60, 60, 50], 3);
    for (const s of [-1, 1]) {
      // wings: the last colour number says how far the tip beats
      const k = P.length / 3;
      for (const [x, z, f] of [[0.03, 0.1, 0], [0.26, 0.14, 110], [0.52, -0.02, 255], [0.24, -0.12, 110], [0.03, -0.1, 0]]) {
        P.push(s * x, 0.03, z);
        N.push(0, 1, 0);
        C.push(...W, f);
      }
      I.push(k, k + 1, k + 3, k, k + 3, k + 4, k + 1, k + 2, k + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('aC', new THREE.Uint8BufferAttribute(C, 4, true));
  g.setIndex(I);
  return g;
}
const feathers = fly =>
  patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
    key: 'egret' + fly,
    vpars: 'attribute vec4 aC; varying vec3 vC; uniform float uTime;',
    vbegin: `vC=pow(aC.rgb,vec3(2.2)); ${fly ? 'transformed.y+=aC.a*.26*sin(uTime*15.+float(gl_InstanceID)*1.7);' : ''}`,
    fpars: 'varying vec3 vC;',
    fmap: 'diffuseColor.rgb=vC;',
    flight: 'reflectedLight.indirectDiffuse*=1.15;',
  });

export class Khet {
  constructor(scene, data, life, arch, q) {
    const w = data.work;
    this.life = life;
    this.off = !w;
    if (!w) return;
    this.M = new Matrix4();
    this.Q = new Quaternion();
    this.E = new Euler(0, 0, 0, 'YXZ');
    this.one = new V3(1, 1, 1);
    this.water(scene, data, w);
    this.plough(scene, w.plough, arch, q);
    for (const [k, what, x, y, ry] of w.folk) life.put(k, x, y, ry, what, { day: 1, rate: what === 'stand' ? 0.16 : 0.2 + Math.random() * 0.12, ph: Math.random() });
    this.spade(scene, arch);
  }
  water(scene, data, w) {
    const b = data.b.find(b => b.t === 'bor');
    if (!b) return;
    const g = new Sheet(),
      c = Math.cos(b.r),
      s = Math.sin(b.r),
      base = Math.min(H(b.x, b.y), H(b.x + 4, b.y + 4), H(b.x - 4, b.y - 4)) + 0.04,
      at = (x, y, z) => [b.x + c * x + s * z, base + y, -(b.y + s * x - c * z)],
      dir = [s, c]; // the way the pipe points, as x and z of the picture
    this.life.flow = { x: b.x + s * 6, y: b.y - c * 6 }; // where the water is heard, see sound.js
    const [x0, x1, z0, z1] = BOR.tank,
      l = BOR.level,
      row = [];
    for (let i = 0; i <= 4; i++) row.push([0, 1, 2, 3, 4].map(j => g.v(at(x0 + 0.16 + ((x1 - x0 - 0.32) * j) / 4, l, z0 + 0.16 + ((z1 - z0 - 0.2) * i) / 4), [0, 1, 0], [i * 0.8, (j / 2 - 1) * 0.8, 0.35, 0])));
    g.strip(row);
    const [px, py, pz] = BOR.pipe,
      hit = g.jet(at(px, py, pz), dir, 2.6, py - l, 0.078, 0.15, 1);
    g.splash(hit, 0.6, 0.8);
    // over the lip of the tank into the channel
    const [ox, oz] = BOR.out,
      lip = at(ox, l - 0.02, oz + 0.28);
    g.strip([0, 1].map(i => [-1, 0, 1].map(j => g.v(at(ox + j * 0.18, l + 0.02 - i * 0.03, oz - 0.2 + i * 0.5), [0, 1, 0], [i * 0.5, j * 0.7, 1.4, 0.35]))));
    const d0 = w.drain[0][0],
      dx = d0[0] - lip[0],
      dz = -d0[1] - lip[2],
      dd = Math.hypot(dx, dz) || 1,
      drop = lip[1] - H(...d0) - 0.17,
      T = Math.sqrt((2 * drop) / 9.8),
      end = g.jet(lip, [dx / dd, dz / dd], Math.min(dd / T, 3), drop, 0.13, 0.2, 0.75);
    g.splash([end[0], end[1] + 0.01, end[2]], 0.42, 0.9);
    w.drain.forEach((line, n) => {
      const rows = walk(line, 1.6).map(p =>
        [-1, 0, 1].map(j => {
          const x = p.x + p.nx * j * 0.345,
            y = p.y + p.ny * j * 0.345;
          return g.v([x, H(p.x, p.y) + 0.165, -y], [0, 1, 0], [p.s, j, n ? 0.7 : 0.95, 0.12 + (p.s < 3 && !n ? 0.4 : 0)]);
        }),
      );
      g.strip(rows);
    });
    this.sheet = g.mesh(scene);
  }
  plough(scene, { p, a }, arch, q) {
    // the field in its own directions: u along the furrows, v across them
    const c = Math.cos(a),
      s = Math.sin(a),
      R = p.map(([x, y]) => [x * c + y * s, -x * s + y * c]),
      lo = Math.min(...R.map(r => r[1])),
      hi = Math.max(...R.map(r => r[1])),
      rows = [];
    for (let v = lo + 1.6; v < hi - 1.4; v += WIDE) {
      const X = [];
      R.forEach((A, i) => {
        const B = R[(i + 1) % R.length];
        if (A[1] > v !== B[1] > v) X.push(A[0] + ((v - A[1]) / (B[1] - A[1])) * (B[0] - A[0]));
      });
      if (X.length < 2) continue;
      const u0 = Math.min(...X) + HEAD,
        u1 = Math.max(...X) - HEAD;
      if (u1 - u0 > 12) rows.push([v, u0, u1]);
    }
    // a tractor cannot turn into the next furrow: it takes the fourth one and comes back
    const order = [];
    for (let i = 0; i < rows.length; i += 8) for (let k = 0; k < 4; k++) for (const j of [i + k, i + k + 4]) j < rows.length && order.push(j);
    const pts = [],
      add = (u, v, on) => pts.push({ x: u * c - v * s, y: u * s + v * c, on });
    order.forEach((j, n) => {
      const [v, u0, u1] = rows[j],
        fw = n % 2 === 0,
        [e0, e1] = fw ? [u0, u1] : [u1, u0],
        k = Math.max(1, Math.round(Math.abs(e1 - e0) / (q.small ? 1.5 : 0.8)));
      for (let i = 0; i <= k; i++) add(e0 + ((e1 - e0) * i) / k, v, i < k ? 1 : 0);
      const nx = rows[order[n + 1]];
      if (!nx) return;
      // half a circle to the next one
      const r = (nx[0] - v) / 2,
        f = fw ? 1 : -1,
        m0 = e1,
        m1 = fw ? nx[2] : nx[1];
      for (let i = 1; i < 9; i++) {
        const t = (i / 9) * Math.PI;
        add(m0 + (m1 - m0) * (i / 9) + f * Math.sin(t) * Math.abs(r) * 1.1, v + r - Math.cos(t) * r, 0);
      }
    });
    let d = 0;
    pts.forEach((o, i) => (o.s = d += i ? Math.hypot(o.x - pts[i - 1].x, o.y - pts[i - 1].y) : 0));
    this.pts = pts;
    this.len = d;
    // the turned earth, laid down as the tractor goes
    const m = new Mesher(),
      n = q.small ? 2 : 4,
      col = [172, 130, 104],
      tie = [];
    m.at(0, 0, 0, 0);
    let last = null;
    pts.forEach((o, i) => {
      const e = pts[i + 1],
        b = pts[i - 1],
        on = o.on || (b && b.on);
      if (!on) return void (last = null);
      const A = b && b.on ? b : o,
        B = b && b.on ? o : e,
        l = Math.hypot(B.x - A.x, B.y - A.y) || 1,
        nx = -(B.y - A.y) / l,
        ny = (B.x - A.x) / l,
        edge = !(b && b.on) || !o.on,
        O = [];
      for (let j = 0; j <= n; j++) {
        const w = (j / n - 0.5) * (WIDE + 0.12),
          x = o.x + nx * w,
          y = o.y + ny * w,
          r = noise(x * 1.9, y * 1.9),
          t = 0.86 + 0.16 * noise(x * 0.8, y * 0.8) + 0.08 * r;
        O.push(m.v([x, H(x, y) + (j === 0 || j === n || edge ? 0.02 : 0.05 + 0.05 * r + 0.03 * (j % 2)), -y], [0.35 * r, 1, 0.35 * noise(y * 2.3, x * 2.1)], (x * c + y * s) / 2.4, (-x * s + y * c) / 2.4, col.map(v => v * t), 0.92, L.furrow));
      }
      if (last && b && b.on) {
        for (let j = 0; j < n; j++) m.J.push(last[j], O[j + 1], last[j + 1], last[j], O[j], O[j + 1]);
        tie.push([o.s, m.I.length]);
      }
      last = O;
    });
    const g = m.geometry();
    this.earth = new THREE.Mesh(g, arch);
    this.earth.receiveShadow = true;
    this.earth.matrixAutoUpdate = false;
    this.earth.name = 'furrow';
    scene.add(this.earth);
    this.tie = tie;
    // cultivator behind the tractor: two bars, nine bent tines, the arms that lift it
    const k = new Mesher(),
      Rd = [178, 44, 34],
      St = [120, 112, 106];
    k.at(0, 0, 0, 0);
    k.dust = false;
    for (const z of [-0.32, 0.12]) k.box(-0.86, 0.86, 0.5, 0.58, z - 0.04, z + 0.04, L.flat, Rd);
    for (const x of [-0.8, 0, 0.8]) k.box(x - 0.03, x + 0.03, 0.5, 0.58, -0.32, 0.12, L.flat, Rd);
    for (let i = 0; i < 9; i++) {
      const x = -0.8 + i * 0.2,
        z = i % 2 ? 0.12 : -0.32,
        P = [[x, 0.52, z], [x, 0.36, z - 0.13], [x, 0.16, z - 0.1], [x, -0.07, z + 0.06]];
      for (let j = 0; j < 3; j++) k.pole(P[j], P[j + 1], 0.02, L.flat, St, 4);
    }
    for (const s of [-1, 1]) {
      k.pole([s * 0.4, 0.54, 0.12], [s * 0.3, 0.6, 0.95], 0.03, L.flat, Rd, 5);
      k.pole([s * 0.2, 0.55, 0.1], [0, 1.1, 0.16], 0.028, L.flat, Rd, 5);
    }
    k.pole([0, 1.1, 0.16], [0, 1.0, 0.95], 0.026, L.flat, St, 5);
    this.tool = new THREE.Mesh(k.geometry(), arch);
    this.tool.castShadow = true;
    this.tool.matrixAutoUpdate = false;
    this.tool.name = 'tool';
    scene.add(this.tool);
    this.s = this.len * 0.46;
    this.lift = 0;
    this.v = this.life.free('tractor', { p: 0, sp: 1.7, move: (v, dt, me) => this.drive(v, dt, me) });
    this.drive(this.v, 0);
    this.dust = new Dust(scene, q.small ? 40 : 110);
    this.t = 0;
    // egrets
    const N = (this.n = q.small ? 6 : 11);
    this.stand = new THREE.InstancedMesh(egret(0), feathers(0), N);
    this.fly = new THREE.InstancedMesh(egret(1), feathers(1), N);
    for (const o of [this.stand, this.fly]) {
      o.frustumCulled = false;
      o.castShadow = o === this.stand;
      o.name = 'egret';
      scene.add(o);
    }
    this.birds = Array.from({ length: N }, () => {
      const [x, y] = this.spot();
      return { x, y, h: 0, ry: Math.random() * 6.28, t: Math.random() * 4, go: 0, k: 0 };
    });
  }
  // where something is, `s` metres along the tractor's way
  pos(s) {
    const P = this.pts;
    let a = 0,
      b = P.length - 1;
    s = mod(s, this.len);
    while (b - a > 1) {
      const m = (a + b) >> 1;
      P[m].s > s ? (b = m) : (a = m);
    }
    const p = P[a],
      q = P[b],
      t = Math.min(1, Math.max(0, (s - p.s) / (q.s - p.s || 1)));
    return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, ry: Math.atan2(q.x - p.x, -(q.y - p.y)), on: p.on };
  }
  // a place on the fresh earth not far behind the tractor
  spot() {
    const p = this.pos(Math.max(1, this.s - 4 - Math.random() * 13)),
      w = (Math.random() - 0.5) * 3.4,
      f = (Math.random() - 0.5) * 2;
    return [p.x + Math.cos(p.ry) * w + Math.sin(p.ry) * f, p.y + Math.sin(p.ry) * w - Math.cos(p.ry) * f];
  }
  drive(v, dt, me) {
    const near = me && Math.hypot(me.x - v.x, me.y - v.y) < 60,
      a = this.pos(this.s + 0.9),
      b = this.pos(this.s - 0.9);
    let want = a.on && b.on ? 1.7 : 1.25;
    if (near && me) {
      // stops for you
      const f = (me.x - v.x) * Math.sin(v.ry) - (me.y - v.y) * Math.cos(v.ry),
        r = Math.abs((me.x - v.x) * Math.cos(v.ry) + (me.y - v.y) * Math.sin(v.ry));
      if (f > 0 && f < 8 && r < 2.2) want = 0;
    }
    v.v = (v.v || 0) + Math.max(-4 * dt, Math.min(1.2 * dt, want - (v.v || 0)));
    this.s += v.v * dt;
    if (this.s > this.len) this.s = 1; // the whole field is done: it starts over
    v.roll_ = (v.roll_ || 0) + v.v * dt;
    v.x = (a.x + b.x) / 2;
    v.y = (a.y + b.y) / 2;
    v.ry = Math.atan2(a.x - b.x, -(a.y - b.y));
    v.h = H(v.x, v.y) + (a.on ? 0.03 : 0);
    v.pitch = a.on ? 0.012 * Math.sin(this.s * 1.7) : 0;
  }
  update(dt, eye, me, shown) {
    if (this.off) return;
    const v = this.v,
      d = Math.hypot(v.x - eye.x, v.y - eye.y),
      on = shown && d < 420;
    this.tool.visible = on;
    this.earth.visible = d < 700;
    this.stand.visible = this.fly.visible = on && d < 260;
    // the plough comes 2.1 m behind the back axle; it is out of the ground while turning
    const p = this.pos(this.s - 2.6);
    this.lift += ((p.on ? 0 : 0.34) - this.lift) * Math.min(1, dt * 2.5);
    const bx = v.x - Math.sin(v.ry) * 2.15,
      by = v.y + Math.cos(v.ry) * 2.15;
    this.tool.matrix.compose(new V3(bx, H(bx, by) + 0.04 + this.lift, -by), this.Q.setFromEuler(this.E.set(-this.lift * 0.25, v.ry, 0)), this.one);
    this.tool.matrixWorldNeedsUpdate = true;
    let a = 0,
      b = this.tie.length;
    const cut = this.s - 1.9;
    while (a < b) {
      const m = (a + b) >> 1;
      this.tie[m][0] <= cut ? (a = m + 1) : (b = m);
    }
    this.earth.geometry.setDrawRange(0, a ? this.tie[a - 1][1] : 0);
    this.dust.update(dt);
    if (!on || !dt) return this.spadeMove(eye);
    if (d < 130 && p.on && v.v > 0.5 && (this.t += dt) > 0.13) {
      this.t = 0;
      const o = (Math.random() - 0.5) * 1.7;
      this.dust.puff(bx + Math.cos(v.ry) * o, H(bx, by) + 0.1, -(by + Math.sin(v.ry) * o), (Math.random() - 0.5) * 0.7, 0.5 + Math.random() * 0.5, (Math.random() - 0.5) * 0.7, 0.5 + Math.random() * 0.5, 1.6 + Math.random());
    }
    if (d < 260) this.flock(dt, me);
    this.spadeMove(eye);
  }
  flock(dt, me) {
    let n = 0,
      f = 0;
    for (const b of this.birds) {
      const far = Math.hypot(b.x - this.v.x, b.y - this.v.y),
        scare = me && Math.hypot(b.x - me.x, b.y - me.y) < 5;
      b.t -= dt;
      if (!b.go && (far > 19 || far < 2.4 || scare)) {
        // up, and down again nearer to the plough
        const [x, y] = this.spot();
        b.a = [b.x, b.y];
        b.b = [x, y];
        b.l = Math.max(1.4, Math.hypot(x - b.x, y - b.y) / 6.5);
        b.go = 0.0001;
      }
      if (b.go) {
        b.go += dt / b.l;
        const t = Math.min(b.go, 1),
          e = t * t * (3 - 2 * t);
        b.x = b.a[0] + (b.b[0] - b.a[0]) * e;
        b.y = b.a[1] + (b.b[1] - b.a[1]) * e;
        b.ry = Math.atan2(b.b[0] - b.a[0], -(b.b[1] - b.a[1]));
        b.h = H(b.x, b.y) + 0.35 + Math.sin(Math.PI * t) * (1.1 + b.l * 0.35);
        if (b.go >= 1) b.go = 0;
        this.M.compose(new V3(b.x, b.h, -b.y), this.Q.setFromEuler(this.E.set(-0.1, b.ry, 0)), this.one);
        this.fly.setMatrixAt(f++, this.M);
        continue;
      }
      if (b.t < 0) {
        // a few steps, then it stands and looks for worms
        b.k = b.k ? 0 : 1;
        b.t = b.k ? 0.6 + Math.random() * 1.4 : 0.8 + Math.random() * 2.6;
        b.ry += (Math.random() - 0.5) * 1.9;
      }
      if (b.k) {
        b.x += Math.sin(b.ry) * 0.5 * dt;
        b.y -= Math.cos(b.ry) * 0.5 * dt;
      }
      const peck = b.k ? 0.06 * Math.sin(U.uTime.value * 9 + b.ry) : b.t > 0.5 && b.t < 0.85 ? 0.75 : 0;
      this.M.compose(new V3(b.x, H(b.x, b.y) + 0.04, -b.y), this.Q.setFromEuler(this.E.set(peck, b.ry, 0)), this.one);
      this.stand.setMatrixAt(n++, this.M);
    }
    this.stand.count = n;
    this.fly.count = f;
    this.stand.instanceMatrix.needsUpdate = this.fly.instanceMatrix.needsUpdate = true;
  }
  // the spade (pavdo) of the man who lets the water into the field
  spade(scene, arch) {
    this.man = this.life.A.find(a => a.clip === 'dig');
    if (!this.man) return;
    const k = new Mesher();
    k.at(0, 0, 0, 0);
    k.dust = false;
    k.pole([0, 0, 0], [0, -1.18, 0.34], 0.018, L.flat, [156, 116, 76], 6);
    k.quad([-0.13, -1.14, 0.35], [0.13, -1.14, 0.35], [0.11, -1.22, 0.06], [-0.11, -1.22, 0.06], L.metal, [150, 146, 142]);
    k.quad([0.13, -1.145, 0.35], [-0.13, -1.145, 0.35], [-0.11, -1.225, 0.06], [0.11, -1.225, 0.06], L.metal, [120, 116, 112]);
    this.pavdo = new THREE.Mesh(k.geometry(), arch);
    this.pavdo.castShadow = true;
    this.pavdo.matrixAutoUpdate = false;
    this.pavdo.name = 'tool';
    scene.add(this.pavdo);
  }
  spadeMove(eye) {
    const m = this.man;
    if (!m) return;
    const d = Math.hypot(m.x - eye.x, m.y - eye.y);
    this.pavdo.visible = d < 120 && U.uNight.value.w < 0.95;
    if (!this.pavdo.visible) return;
    // in step with the clip 'dig' in pose.js
    const w = Math.sin(((U.uTime.value * m.rate + m.ph) % 1) * 6.2832),
      s = Math.sin(m.ry),
      c = -Math.cos(m.ry),
      f = 0.5 + 0.05 * w;
    this.pavdo.matrix.compose(new V3(m.x + s * f, m.h + (1.0 + 0.17 * w) * m.s, -(m.y + c * f)), this.Q.setFromEuler(this.E.set(-0.28 * w, m.ry, 0)), this.one);
    this.pavdo.matrixWorldNeedsUpdate = true;
  }
}
