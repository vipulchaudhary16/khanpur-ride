// The rider: scooter, Bullet, tractor or on foot; steering, collisions, cameras and the self-riding tour.
import { riderMaterial } from './look.js';
import { THREE, H, U, b64, depth, into } from './core.js';
import { vehicleGeo } from './life.js';
import { onBridge, onMedian, kindAt } from './world.js';
import { BULLET, bulletGeo } from './bullet.js';
import { hero, holding } from './hero.js';
import { seatSkirt } from './pose.js';
const { Vector3: V3 } = THREE;
const PEOPLE = new Set(['man', 'woman', 'dada', 'kid', 'panihari']);
const clamp = (v, a, b) => Math.min(Math.max(v, a), b),
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a)),
  lin = h => {
    const c = new THREE.Color(h);
    return [c.r, c.g, c.b];
  };

export const SPEC = {
  // deep = fastest in deep sand
  scooter: { max: 16.7, deep: 6.6, acc: 2.7, brake: 6.5, base: 1.24, turn: 0.62, rad: 0.48, off: 5.5, cam: [4.1, 1.95, 1.05], eye: [0, 1.6, -0.27] },
  bullet: { max: 22.2, deep: 7.4, acc: 2.9, brake: 6.2, base: 1.37, turn: 0.6, rad: 0.5, off: 6.5, cam: [4.4, 2.0, 1.1], eye: [0, 1.6, -0.3] },
  tractor: { max: 8.0, deep: 6.4, acc: 1.4, brake: 4.5, base: 1.67, turn: 0.66, rad: 1.15, off: 6.0, cam: [6.6, 3.3, 1.5], eye: [0, 2.08, -0.86] },
  walk: { max: 1.75, run: 4.2, acc: 5, brake: 8, rad: 0.34, off: 4.2, cam: [3.1, 1.85, 1.35], eye: [0, 1.6, 0.05] },
};
// turns one frame of a jointed body into a plain mesh for the seat
// eyes: for the driver's view, without head and trunk. On the tractor the eyes are behind the shoulders, so there the arms end at the
// elbow and lead out of the picture
export function bakePose(m, clip, colours, eyes) {
  const on = m.seat && clip !== 'pillion' ? { ...m, ...m.seat } : m, // cloth lies differently on a seat, and the hands are closed
    p = b64(on.p, Int16Array),
    n = b64(on.n, Int8Array),
    c = b64(m.c, Uint8Array),
    k = b64(on.k, Uint8Array),
    w = b64(on.w, Uint8Array),
    q = m.q || b64(m.m, Int16Array),
    I = b64(on.i, Uint16Array);
  let f = 0;
  for (const [a, l] of Object.entries(m.clips)) {
    if (a === clip) break;
    f += l;
  }
  const skirt = m.name === 'woman' && clip === 'pillion';
  const N = p.length / 3,
    P = new Float32Array(N * 3),
    R = new Float32Array(N * 3),
    C = new Float32Array(N * 3),
    hide = new Uint8Array(N),
    T = f * (m.bones || 16) * 12,
    elbows = eyes && clip === 'drive';
  for (let i = 0; i < N; i++) {
    const x = p[i * 3] * on.s,
      y = p[i * 3 + 1] * on.s,
      z = p[i * 3 + 2] * on.s,
      a = n[i * 3] / 127,
      b = n[i * 3 + 1] / 127,
      d = n[i * 3 + 2] / 127;
    for (let j = 0; j < 3; j++) {
      const g = w[i * 3 + j] / 255,
        o = T + k[i * 3 + j] * 12;
      const bone = k[i * 3 + j];
      if (((bone < 4 || bone > 15) && g > 0.42) || (elbows && (bone === 4 || bone === 7) && g > 0.1)) hide[i] = 1;
      for (let r = 0; r < 3; r++) {
        const e = o + r * 4;
        P[i * 3 + r] += (g * (q[e] * x + q[e + 1] * y + q[e + 2] * z + q[e + 3])) / 8192;
        R[i * 3 + r] += (g * (q[e] * a + q[e + 1] * b + q[e + 2] * d)) / 8192;
      }
    }
    if (skirt && ![k[i * 3], k[i * 3 + 1], k[i * 3 + 2]].some((b, j) => b > 3 && b < 10 && w[i * 3 + j] > 90)) {
      const o = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]],
        e = [R[i * 3], R[i * 3 + 1], R[i * 3 + 2]];
      seatSkirt(o, e);
      P.set(o, i * 3);
      R.set(e, i * 3);
    } else if (skirt) P[i * 3 + 1] -= 0.25;
    if (Math.abs(x) < (m.near || 0) || (m.away && m.away[i])) hide[i] = 1; // this close to the eyes it only gets in the way
    const t = c[i * 4 + 3],
      u = t ? colours[t - 1] : [1, 1, 1];
    for (let r = 0; r < 3; r++) C[i * 3 + r] = Math.pow(c[i * 4 + r] / 255, 2.2) * u[r];
  }
  let J = I,
    ends = new Map(); // corner -> its visible neighbours
  const out = elbows ? [0, -0.3, -0.35] : [0, 0, 0],
    tuck = A => {
      for (const [v, s] of ends)
        for (let r = 0; r < 3; r++) {
          let a = 0;
          for (const u of s) a += A[u * 3 + r];
          A[v * 3 + r] = a / s.length + out[r];
        }
    };
  if (eyes) {
    // sleeves and trousers get a soft end: corners that hang over it are pulled back to their visible neighbours
    J = [];
    for (let i = 0; i < I.length; i += 3) {
      const t = [I[i], I[i + 1], I[i + 2]],
        seen = t.filter(v => !hide[v]);
      if (!seen.length) continue;
      J.push(...t);
      for (const v of t)
        if (hide[v]) {
          ends.has(v) || ends.set(v, []);
          ends.get(v).push(...seen);
        }
    }
    tuck(P);
  }
  const g = new THREE.BufferGeometry();
  g.userData = { ends, tuck };
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(R, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(J), 1));
  return g;
}

// keeps the hands of a baked rider on the bars: returns a function that moves the arms to an angle of the bars
function follow(m, clip, geo, bars) {
  const on = { ...m, ...m.seat },
    { p, n, k, w, s } = on,
    at = holding(on, clip, bars),
    N = p.length / 3,
    pos = geo.attributes.position,
    nor = geo.attributes.normal,
    { ends, tuck } = geo.userData,
    arm = b => b > 3 && b < 10,
    V = [],
    runs = []; // the parts of the buffers that change
  for (let i = 0; i < N; i++)
    if (ends.has(i) || [0, 1, 2].some(j => w[i * 3 + j] && arm(k[i * 3 + j]))) {
      V.push(i);
      const r = runs[runs.length - 1];
      if (r && i - r[1] < 60) r[1] = i;
      else runs.push([i, i]);
    }
  let was = null;
  return a => {
    if (was !== null && Math.abs(a - was) < 0.003) return;
    was = a;
    const F = at(a);
    for (const i of V)
      for (let r = 0; r < 3; r++) {
        let x = 0,
          y = 0;
        for (let j = i * 3; j < i * 3 + 3; j++)
          if (w[j]) {
            const e = k[j] * 12 + r * 4,
              g = w[j] / 255;
            x += g * ((F[e] * p[i * 3] + F[e + 1] * p[i * 3 + 1] + F[e + 2] * p[i * 3 + 2]) * s + F[e + 3]);
            y += (g * (F[e] * n[i * 3] + F[e + 1] * n[i * 3 + 1] + F[e + 2] * n[i * 3 + 2])) / 127;
          }
        pos.array[i * 3 + r] = x;
        nor.array[i * 3 + r] = y;
      }
    tuck(pos.array);
    for (const t of [pos, nor]) {
      if (!t.updateRanges.length) for (const [c, d] of runs) t.addUpdateRange(c * 3, (d - c + 1) * 3);
      t.needsUpdate = true;
    }
  };
}

/* ---------- walls, trunks and vehicles you cannot pass through ---------- */
// where the left hand holds on, see holding in hero.js
export const GRIP = {
  scooter: { at: [0.3, 1.037, 0.197], up: [-0.12, -0.006, 0.037], f: [0, 0, 1], on: [0, 0.56, 0.49], ax: [0, 0.93, -0.36] },
  bullet: { at: [0.302, 1.025, 0.306], up: [-0.133, 0.017, 0.051], f: [0, 0, 1], on: [0, ...BULLET.pivot], ax: BULLET.ax },
  tractor: { at: [0.2, 0.3, 0.52], up: [0, 1, 1], f: [0.5, -0.6, 0.6], on: [0, 0.31, 0.53], ax: [0, 1, -1] },
};
const YARD = { w: 0.01, k: 'lane' }; // stands in for a road on the way out of a yard
// where a path comes nearest to x, y, looking from its piece k to piece m: [piece, metres along it]
const along = (P, k, m, x, y) => {
  let at = k,
    s = 0,
    bd = 1e9;
  for (let i = k; i < Math.min(m, P.length - 1); i++) {
    const dx = P[i + 1].x - P[i].x,
      dy = P[i + 1].y - P[i].y,
      l = Math.hypot(dx, dy) || 0.01,
      t = clamp(((x - P[i].x) * dx + (y - P[i].y) * dy) / l, 0, l),
      d = Math.hypot(P[i].x + (dx * t) / l - x, P[i].y + (dy * t) / l - y);
    if (d < bd - 0.02) [bd, at, s] = [d, i, t];
  }
  return [at, s];
};
export class Solids {
  constructor(list, trunks) {
    this.t = trunks;
    this.c = new Map();
    list.forEach(s => this.add(s));
  }
  add(s) {
    const r = Math.hypot(s.w, s.d) + 1.5;
    for (let X = Math.floor((s.x - r) / 14); X <= Math.floor((s.x + r) / 14); X++)
      for (let Z = Math.floor((s.z - r) / 14); Z <= Math.floor((s.z + r) / 14); Z++) {
        const k = X * 4096 + Z;
        this.c.has(k) || this.c.set(k, []);
        this.c.get(k).push(s);
      }
  }
  // how deep a rectangle b (half width w, half length d, turned by ry) stands in the solid things and trees here
  depth(b, foot) {
    let m = 0;
    const c = Math.cos(b.ry),
      s = Math.sin(b.ry),
      A = { x: b.x, z: -b.y, c, s, w: b.w, d: b.d };
    for (const o of this.c.get(Math.floor(b.x / 14) * 4096 + Math.floor(-b.y / 14)) || []) if (!(foot ? o.ride : o.foot)) m = Math.max(m, into(A, o));
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (const t of this.t.get((Math.floor(b.x / 12) + i) * 4096 + Math.floor(b.y / 12) + j) || [])
          m = Math.max(m, into(A, { x: t.x, z: -t.y, c: 1, s: 0, w: t.r, d: t.r }));
    return m;
  }
  // what stands at one spot: everything built there, and the vehicles parked about (life.still)
  near(x, z) {
    const a = this.c.get(Math.floor(x / 14) * 4096 + Math.floor(z / 14)),
      b = this.life?.still;
    return !b?.length ? a || [] : a ? a.concat(b) : b;
  }
  push(p, r, foot) {
    // p {x,y}: moves p out of anything solid, returns how hard it hit; steps and temple floors stop only vehicles
    let hit = 0;
    const z0 = -p.y;
    for (const s of this.near(p.x, z0)) {
      if (s.off || (foot ? s.ride : s.foot)) continue;
      const dx = p.x - s.x,
        dz = -p.y - s.z,
        lx = dx * s.c - dz * s.s,
        lz = dx * s.s + dz * s.c,
        ex = s.w + r - Math.abs(lx),
        ez = s.d + r - Math.abs(lz);
      if (ex > 0 && ez > 0) {
        let mx = 0,
          mz = 0;
        ex < ez ? (mx = Math.sign(lx || 1) * ex) : (mz = Math.sign(lz || 1) * ez);
        p.x += mx * s.c + mz * s.s;
        p.y -= -mx * s.s + mz * s.c;
        hit = Math.max(hit, Math.min(ex, ez));
        this.nx = mx * s.c + mz * s.s;
        this.ny = -(-mx * s.s + mz * s.c);
      }
    }
    const X = Math.floor(p.x / 12),
      Y = Math.floor(p.y / 12);
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (const t of this.t.get((X + i) * 4096 + Y + j) || []) {
          const d = Math.hypot(p.x - t.x, p.y - t.y),
            e = t.r + r - d;
          if (e > 0) {
            this.nx = (p.x - t.x) / (d || 1);
            this.ny = (p.y - t.y) / (d || 1);
            p.x += this.nx * e;
            p.y += this.ny * e;
            hit = Math.max(hit, e);
          }
        }
    return hit;
  }
  clear(x0, y0, x1, y1, r, foot) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.5);
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        x = x0 + (x1 - x0) * t,
        y = y0 + (y1 - y0) * t;
      for (const s of this.near(x, -y)) {
        if (s.off || (foot ? s.ride || (s.thin && foot < 2) : s.foot)) continue;
        const dx = x - s.x,
          dz = -y - s.z;
        if (Math.abs(dx * s.c - dz * s.s) < s.w + r && Math.abs(dx * s.s + dz * s.c) < s.d + r) return (i - 1) / n;
      }
    }
    return 1;
  }
}

/* ---------- finding the way along the roads ---------- */
export class Ways {
  constructor(roads, solids) {
    this.R = roads;
    this.N = []; // points of all roads
    this.E = []; // for each of them: [where you get from there, how far it is]
    this.G = []; // points that can be reached from each other lead to the same one here
    const id = new Map();
    for (const r of roads.list) {
      r.p.forEach((p, i) => {
        id.set(r.i * 4096 + i, this.N.length);
        this.G.push(this.N.push({ x: p[0], y: p[1], r, i }) - 1);
        this.E.push([]);
      });
      for (let i = 1; i < r.p.length; i++) this.link(id.get(r.i * 4096 + i - 1), id.get(r.i * 4096 + i), r.loop);
      if (r.loop) this.link(id.get(r.i * 4096 + r.p.length - 1), id.get(r.i * 4096), 1);
    }
    // points by 12 m cell, to find what is close without looking at every road
    this.c = new Map();
    this.N.forEach((n, i) => {
      const k = Math.floor(n.x / 12) * 4096 + Math.floor(n.y / 12);
      this.c.has(k) || this.c.set(k, []);
      this.c.get(k).push(i);
    });
    // the end of a road joins the roads close to it
    const shut = [];
    for (const r of roads.list)
      for (const e of [0, r.p.length - 1]) {
        const p = r.p[e],
          a = id.get(r.i * 4096 + e),
          best = new Map(); // other road -> its nearest point
        for (const b of this.around(p[0], p[1], 1)) {
          const n = this.N[b],
            d = Math.hypot(n.x - p[0], n.y - p[1]);
          if (n.r === r || d > 9) continue;
          if (solids.clear(p[0], p[1], n.x, n.y, 0.4) < 1) shut.push([a, b]);
          else if (d < (best.get(n.r)?.[0] ?? 1e9)) best.set(n.r, [d, b]);
        }
        for (const [, b] of best.values()) this.link(a, b);
      }
    // with a wall in between only when there is no other way at all
    for (const [a, b] of shut) if (this.group(a) !== this.group(b)) this.link(a, b);
  }
  group(i) {
    while (this.G[i] !== i) i = this.G[i] = this.G[this.G[i]];
    return i;
  }
  *around(x, y, w) {
    const X = Math.floor(x / 12),
      Y = Math.floor(y / 12);
    for (let i = -w; i <= w; i++)
      for (let j = -w; j <= w; j++) if (Math.max(Math.abs(i), Math.abs(j)) === w || w === 1) yield* this.c.get((X + i) * 4096 + Y + j) || [];
  }
  link(a, b, oneWay) {
    const d = Math.hypot(this.N[a].x - this.N[b].x, this.N[a].y - this.N[b].y) + 0.01;
    this.E[a].push([b, d]);
    if (!oneWay) this.E[b].push([a, d]);
    this.G[this.group(a)] = this.group(b);
  }
  close(x, y) {
    // rings of cells further and further out
    let b = -1,
      bd = 1e9;
    for (let w = 1; w < 90; w++) {
      for (const i of this.around(x, y, w)) {
        const n = this.N[i],
          d = Math.hypot(n.x - x, n.y - y);
        if (d < bd) {
          bd = d;
          b = i;
        }
      }
      if (b >= 0 && bd < w * 12) break;
    }
    return Math.max(b, 0);
  }
  // `sees(x, y)`: on foot the way may begin on any lane that lies open before you, not only on the nearest one
  route(x0, y0, x1, y1, sees) {
    const s = this.close(x0, y0),
      t = this.close(x1, y1),
      D = new Float64Array(this.N.length).fill(1e9),
      P = new Int32Array(this.N.length).fill(-1),
      Q = [], // a heap of [length so far, point]
      put = e => {
        let i = Q.push(e) - 1;
        while (i) {
          const p = (i - 1) >> 1;
          if (Q[p][0] <= e[0]) break;
          Q[i] = Q[p];
          i = p;
        }
        Q[i] = e;
      },
      take = () => {
        const top = Q[0],
          e = Q.pop(),
          n = Q.length;
        if (n) {
          let i = 0;
          for (;;) {
            let c = i * 2 + 1;
            if (c >= n) break;
            if (c + 1 < n && Q[c + 1][0] < Q[c][0]) c++;
            if (Q[c][0] >= e[0]) break;
            Q[i] = Q[c];
            i = c;
          }
          Q[i] = e;
        }
        return top;
      };
    const from = [s];
    if (sees)
      for (const i of this.around(x0, y0, 1))
        if (i !== s && Math.hypot(this.N[i].x - x0, this.N[i].y - y0) < 12 && sees(this.N[i].x, this.N[i].y)) from.push(i);
    for (const i of from) put([(D[i] = Math.hypot(this.N[i].x - x0, this.N[i].y - y0) * 1.2), i]);
    while (Q.length) {
      const [d, u] = take();
      if (u === t) break;
      if (d > D[u]) continue;
      for (const [v, w] of this.E[u])
        if (d + w < D[v]) {
          D[v] = d + w;
          P[v] = u;
          put([D[v], v]);
        }
    }
    const o = [];
    for (let u = t; u !== -1; u = P[u]) o.push(this.N[u]);
    o.reverse();
    // side roads join at the nearest point, which can lie just past the turn: leave out such a there-and-back
    for (let i = 1; i < o.length - 1; i++) {
      const a = o[i - 1],
        b = o[i],
        c = o[i + 1],
        ux = b.x - a.x,
        uy = b.y - a.y,
        vx = c.x - b.x,
        vy = c.y - b.y,
        m = Math.hypot(ux, uy),
        n = Math.hypot(vx, vy);
      if (Math.min(m, n) < 6 && ux * vx + uy * vy < -0.2 * m * n) {
        o.splice(i, 1);
        i = Math.max(0, i - 2);
      }
    }
    return o;
  }
}

export class Rider {
  // limits: [west, south, east, north] of the made part of the map
  constructor(scene, models, roads, solids, life, vmat, canals, floors, limits) {
    Object.assign(this, { scene, roads, solids, life, canals, limits });
    this.floors = new Map(); // temple platforms and steps, for people on foot
    for (const f of floors) {
      const r = Math.hypot(f.w, f.d);
      for (let X = Math.floor((f.x - r) / 14); X <= Math.floor((f.x + r) / 14); X++)
        for (let Z = Math.floor((f.z - r) / 14); Z <= Math.floor((f.z + r) / 14); Z++) {
          const k = X * 4096 + Z;
          this.floors.has(k) || this.floors.set(k, []);
          this.floors.get(k).push(f);
        }
    }
    this.park = null; // the vehicle you got down from
    this.up = null; // on the water tank's stair or roof
    this.arm = 0;
    this.x = this.y = 0;
    this.ry = 0;
    this.v = 0;
    this.st = 0;
    this.lean = 0;
    this.pit = 0;
    this.rol = 0;
    this.h = 0;
    this.vh = 0;
    this.odo = 0;
    this.in = { go: 0, stop: 0, turn: 0, run: 0 };
    this.mode = 'scooter';
    this.view = 0;
    this.auto = null;
    this.ways = new Ways(roads, solids);
    this.camP = new V3();
    this.camL = new V3();
    this.camInit = false;
    this.look = { x: 0, y: 0, t: 0 };
    this.shake = 0;
    const by = Object.fromEntries(models.vehicles.map(m => [m.name, m])),
      bm = riderMaterial(THREE.FrontSide);
    this.bodyMat = bm;
    this.armMat = riderMaterial(THREE.DoubleSide); // sleeves are open at the top
    const mk = (g, t1, t2) => {
        const n = g.getAttribute('position').count,
          q = g.clone();
        for (const [k, v] of [
          ['iT1', t1],
          ['iT2', t2],
        ]) {
          const a = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) a.set(v, i * 3);
          q.setAttribute(k, new THREE.BufferAttribute(a, 3));
        }
        this.lampA = this.lampA || [];
        const l = new THREE.BufferAttribute(new Float32Array(n), 1);
        q.setAttribute('iL', l);
        this.lampA.push(l);
        const m = new THREE.Mesh(q, vmat);
        m.castShadow = m.receiveShadow = true;
        return m;
      },
      // the rider, whole and without the head for the view from the eyes; setWho gives them a shape
      body = () => {
        const m = new THREE.Mesh(new THREE.BufferGeometry(), bm);
        m.castShadow = m.receiveShadow = true;
        return m;
      };
    // two wheels: everything leans, fork and front wheel turn with the bars. Wheels as [height, z], pivot = a point on the fork's axis
    const cycle = (G, t1, t2, { rear, front, pivot, ax, R }) => {
      const s = new THREE.Group(),
        put = (to, g, y, z) => {
          const m = mk(g, t1, t2);
          m.position.set(0, -y, -z);
          to.add(m);
        };
      s.lean = new THREE.Group();
      s.add(s.lean);
      s.lean.add(mk(G.body, t1, t2));
      s.rear = new THREE.Group();
      s.rear.position.set(0, ...rear);
      put(s.rear, G.rear, ...rear);
      s.steer = new THREE.Group();
      s.steer.position.set(0, ...pivot);
      put(s.steer, G.steer, ...pivot);
      s.front = new THREE.Group();
      s.front.position.set(0, front[0] - pivot[0], front[1] - pivot[1]);
      put(s.front, G.front, ...front);
      s.steer.add(s.front);
      s.ax = new V3(...ax).normalize();
      s.R = R;
      s.man = body();
      s.arms = body();
      s.lean.add(s.rear, s.steer, s.man, s.arms);
      scene.add(s);
      return s;
    };
    this.sc = cycle(vehicleGeo(by.scooter), lin(0x8f9aa6), lin(0x888888), {
      rear: [0.228, -0.6],
      front: [0.235, 0.64],
      pivot: [0.56, 0.49],
      ax: [0, 0.93, -0.36],
      R: [0.228, 0.235],
    });
    {
      const w = [1, 1, 1];
      this.bu = cycle(bulletGeo(), w, w, BULLET);
    }
    {
      const s = (this.tr = new THREE.Group()),
        G = vehicleGeo(by.tractor),
        a = lin(0xb3201a),
        b = a;
      // the steering wheel turns by itself: everything round the head of its column
      const P = G.body.attributes.position,
        wheel = [],
        rest = [],
        ix = G.body.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        const t = [ix[i], ix[i + 1], ix[i + 2]],
          x = t.map(j => Math.abs(P.getX(j))),
          y = t.map(j => P.getY(j) - 1.41),
          z = t.map(j => P.getZ(j) - 0.01);
        (Math.max(...x) > 0.019 && t.every((_, j) => Math.hypot(x[j], y[j], z[j]) < 0.23) ? wheel : rest).push(...t);
      }
      const rim = G.body.clone();
      rim.setIndex(wheel);
      G.body.setIndex(rest);
      s.add(mk(G.body, a, b));
      s.wheel = new THREE.Group();
      s.wheel.position.set(0, 1.41, 0.01);
      const r = mk(rim, a, b);
      r.position.set(0, -1.41, -0.01);
      s.wheel.add(r);
      s.add(s.wheel);
      s.ax = new V3(0, 1, -1).normalize();
      s.w = {};
      for (const [k, [x, y, z]] of Object.entries({
        fl: [0.56, 0.36, 1.12],
        fr: [-0.56, 0.36, 1.12],
        rl: [0.68, 0.7, -0.55],
        rr: [-0.68, 0.7, -0.55],
      })) {
        const o = new THREE.Group(),
          i = new THREE.Group(),
          m = mk(G[k], a, b);
        o.position.set(x, y, z);
        m.position.set(-x, -y, -z);
        i.add(m);
        o.add(i);
        s.add(o);
        s.w[k] = [o, i];
      }
      s.man = body();
      s.arms = body();
      for (const m of [s.man, s.arms]) {
        m.position.set(0, 1.1, -0.52);
        s.add(m);
      }
      scene.add(s);
    }
    this.step = 0; // strides walked
    this.trod = 0;
    this.crowd = models.crowd;
    this.setWho('boy');
  }
  // who rides and walks: 'boy', 'girl' or 'uncle'
  setWho(who) {
    if (this.who === who) return;
    this.who = who;
    const m = (this.hero = hero(who, this.crowd)),
      w = [1, 1, 1];
    this.life.cast(m);
    for (const [s, clip, grip] of [
      [this.sc, 'ride', GRIP.scooter],
      [this.bu, 'bullet', GRIP.bullet],
      [this.tr, 'drive', GRIP.tractor],
    ]) {
      for (const [b, eyes] of [
        [s.man, false],
        [s.arms, true],
      ]) {
        b.geometry.dispose();
        b.geometry = bakePose(m, clip, [w, w, w], eyes);
        b.hold = follow(m, clip, b.geometry, grip);
        b.hold(0);
      }
      s.arms.material = this.armMat;
    }
    this.me = this.life.agent(who, { c1: w, c2: w, c3: w, s: 1, ph: 0 });
  }
  place(x, y, ry) {
    this.x = x;
    this.y = y;
    this.ry = ry;
    this.v = 0;
    this.h = this.roads.ground(x, y).y;
    this.look.x = this.look.y = 0;
    this.camInit = false;
    this.up = this.sit = null;
    this.halt = 0;
  }
  toRoad(id, s, dir = 1, lane = 1) {
    const r = this.roads.by[id],
      p = this.roads.pos(r, s),
      l = dir * r.w * 0.22 * lane;
    this.place(p.x - p.dy * l, p.y + p.dx * l, Math.atan2(p.dx * dir, -p.dy * dir));
  }
  setMode(m) {
    this.mode = m;
    this.v = 0;
    this.camInit = false;
    this.park = this.sit = null;
    this.halt = 0;
  }
  canalAt(x, y) {
    // metres from the nearest canal's inner edge; negative = in the canal
    let best = 1e9;
    for (const { p: C, hw } of this.canals)
      for (let i = 0; i < C.length - 1; i++) {
        const [ax, ay] = C[i],
          dx = C[i + 1][0] - ax,
          dy = C[i + 1][1] - ay,
          t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1),
          d = Math.hypot(x - ax - dx * t, y - ay - dy * t) - hw;
        if (d < best) best = d;
      }
    return best;
  }
  floorAt(x, y) {
    let o = null;
    for (const f of this.floors.get(Math.floor(x / 14) * 4096 + Math.floor(-y / 14)) || []) {
      const dx = x - f.x,
        dz = -y - f.z,
        lx = dx * f.c - dz * f.s,
        lz = dx * f.s + dz * f.c;
      if (Math.abs(lx) > f.w || Math.abs(lz) > f.d) continue;
      const h = f.yb + ((f.yf - f.yb) * (lz + f.d)) / (2 * f.d);
      if (!o || h > o.y) o = { y: h, top: f.top };
    }
    return o;
  }
  land(x, y) {
    const g = this.roads.ground(x, y);
    if (this.mode === 'walk') {
      const f = this.floorAt(x, y);
      if (f) {
        g.y = Math.max(g.y, f.y);
        g.top = f.top;
        return g;
      }
    }
    if (!g.on) {
      const d = this.canalAt(x, y);
      if (d < 12.6) g.y = Math.max(g.y, H(x, y) + (d < 6.4 ? 2.95 : (2.95 * (12.6 - d)) / 6.2));
    } else if (g.h.r.med && Math.abs(g.h.lat) < (g.h.r.mw || 1.2) && onMedian(g.h.r, g.h.s)) g.y += 0.22;
    return g;
  }
  // can a walker stand here? (people who sit or stand still count too)
  room(x, y, r) {
    if (this.solids.push({ x, y }, r, 1) > 0.01) return false;
    const P = this.park;
    if (P) {
      // the vehicle you got down from
      const big = P.m === 'tractor';
      for (const o of big ? [-1, 0, 1] : [-0.4, 0, 0.4])
        if (Math.hypot(P.x + Math.sin(P.ry) * o - x, P.y - Math.cos(P.ry) * o - y) < r + (big ? 1 : 0.3)) return false;
    }
    for (const q of this.life.near)
      if (q.fix && Math.hypot(q.x - x, q.y - y) < r + (q.k === 'cow' || q.k === 'buffalo' || q.k === 'camel' ? 0.75 : 0.32)) return false;
    const w = depth(x, y) > 0.1 || this.canalAt(x, y) < 0.7;
    return !w || this.roads.ground(x, y).on;
  }
  open(x0, y0, x1, y1, r) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.25);
    for (let i = 1; i <= n; i++) if (!this.room(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r)) return false;
    return true;
  }
  // on foot, out of a temple or a yard: a way round walls and through doors towards x1, y1, up to 45 m at a time
  wayOut(x0, y0, x1, y1) {
    const G = 0.25,
      N = 360, // cells each way
      R = 0.37,
      at = k => [x0 + ((k % N) - N / 2) * G, y0 + (((k / N) | 0) - N / 2) * G],
      D = new Float32Array(N * N).fill(1e9),
      P = new Int32Array(N * N).fill(-1),
      F = new Uint8Array(N * N),
      C = new Uint8Array(N * N),
      ti = N / 2 + (x1 - x0) / G,
      tj = N / 2 + (y1 - y0) / G,
      s = (N / 2) * N + N / 2,
      rest = k => Math.hypot((k % N) - ti, ((k / N) | 0) - tj),
      free = k => {
        if (!F[k]) {
          const [x, y] = at(k);
          F[k] = this.room(x, y, Math.hypot(x - x0, y - y0) < 0.8 ? 0.33 : R) ? 2 : 1;
        }
        return F[k] === 2;
      },
      Q = [], // open cells, in buckets by length
      add = k => {
        const b = Math.round(D[k] + rest(k) * 1.15);
        (Q[b] = Q[b] || []).push(k);
        return b;
      };
    D[s] = 0;
    F[s] = 2;
    let end = -1,
      left = 26000; // give up rather than hold up the picture
    for (let b = add(s); b < Q.length && end < 0 && left > 0; b++)
      while (Q[b] && Q[b].length) {
        const k = Q[b].pop(),
          i = k % N,
          j = (k / N) | 0;
        if (C[k]) continue;
        C[k] = 1;
        if (rest(k) < 3 || i < 3 || j < 3 || i > N - 4 || j > N - 4) {
          end = k;
          break;
        }
        if (--left < 0) break;
        for (let a = -1; a < 2; a++)
          for (let c = -1; c < 2; c++) {
            const n = k + a + c * N,
              d = D[k] + (a && c ? 1.414 : 1);
            if ((!a && !c) || d >= D[n] - 0.01 || !free(n)) continue;
            D[n] = d;
            P[n] = k;
            b = Math.min(b, add(n));
          }
      }
    if (end < 0) return null;
    const o = [];
    for (let k = end; k >= 0; k = P[k]) o.push(at(k));
    o.reverse();
    // keep only the corners
    const w = [];
    for (let i = 0; i < o.length - 1;) {
      let j = Math.min(o.length - 1, i + 60);
      while (j > i + 1 && !this.open(...o[i], ...o[j], R)) j--;
      w.push(o[j]);
      i = j;
    }
    return w;
  }
  // the whole way out to the road, as path points; null when there is none
  toWay(p) {
    let x = this.x,
      y = this.y;
    const o = [{ x, y, r: YARD, i: 0 }];
    for (let n = 0; n < 5 && !this.open(x, y, p.x, p.y, 0.35); n++) {
      const w = this.wayOut(x, y, p.x, p.y);
      if (!w || !w.length) return null;
      for (const [X, Y] of w) o.push({ x: X, y: Y, r: YARD, i: 0 });
      [x, y] = w[w.length - 1];
      if (Math.hypot(p.x - x, p.y - y) < 1.5) break;
    }
    return o;
  }
  goTo(list, done) {
    this.auto = { list, i: 0, k: 0, path: null, wait: 0, done };
  }
  // on foot straight to a point off the road; false when there is no way
  goBy(p, done) {
    this.goTo([{ x: p.x, y: p.y }], done);
    this.auto.near = 1;
    this.auto.tries = 0;
    if (!this.walkWay(this.auto)) this.auto = null;
    return !!this.auto;
  }
  walkWay(A) {
    const p = A.list[0],
      w = A.tries++ < 6 && this.toWay(p);
    if (!w) return false;
    A.path = [...w, { x: p.x, y: p.y, r: YARD, i: 0 }];
    A.k = 0;
    return true;
  }
  // on foot onto the lane, a little ahead of here: the route's own first point can lie behind. false when there is no way
  join(A) {
    const P = A.path,
      me = { x: this.x, y: this.y, r: YARD, i: 0 },
      [k0, s0] = along(P, 0, 6, this.x, this.y);
    if (P.length < 2) return true;
    // straight to a spot 6 m on when nothing is between, else round the walls to a nearer one, on the lane or in the middle of the road
    for (const [on, lane] of [
      [6, 0.21],
      [2.5, 0.21],
      [2.5, 0],
    ]) {
      let k = k0,
        s = s0 + on,
        l;
      while (s > (l = Math.hypot(P[k + 1].x - P[k].x, P[k + 1].y - P[k].y) || 0.01) && k < P.length - 2) {
        s -= l;
        k++;
      }
      const a = P[k],
        dx = (P[k + 1].x - a.x) / l,
        dy = (P[k + 1].y - a.y) / l,
        o = a.r.w * lane,
        q = { ...a, x: a.x + dx * Math.min(s, l) - dy * o, y: a.y + dy * Math.min(s, l) + dx * o, lane: 1 },
        w = on < 3 ? this.toWay(q) : this.open(this.x, this.y, q.x, q.y, 0.35) && [me];
      if (!w) continue;
      A.path = [...w, q, ...P.slice(k + 1)];
      return true;
    }
    return false;
  }
  steerAuto(dt) {
    const A = this.auto,
      S = SPEC[this.mode];
    if (this.foot.board) return { go: 0, stop: 1, turn: 0 }; // somebody is getting on
    if (A.rev > 0) {
      A.rev -= dt;
      return { go: 0, stop: 0, rev: 1, turn: A.rt };
    }
    if (A.wait > 0) {
      A.wait -= dt;
      return { go: 0, stop: 1, turn: 0 };
    }
    if (!A.path) {
      const t = A.list[A.i];
      if (!t || (A.near && !this.walkWay(A))) {
        this.auto = null;
        A.done && A.done();
        return { go: 0, stop: 1, turn: 0 };
      }
      if (A.near) return { go: 0, stop: 0, turn: 0 };
      A.path = this.ways.route(this.x, this.y, t.x, t.y, this.mode === 'walk' && ((x, y) => this.open(this.x, this.y, x, y, 0.35)));
      A.k = 0;
      if (this.mode === 'walk' && !this.join(A)) {
        // a closed yard: start from the road
        const p = A.path[0];
        this.toRoad(p.r.id, this.roads.near(p.r, p.x, p.y).s, 1);
        this.auto = A;
      }
    }
    const P = A.path,
      n = P.length;
    const [k, r0] = along(P, Math.min(A.k, Math.max(n - 2, 0)), A.k + 14, this.x, this.y);
    A.k = k;
    let left = -r0;
    for (let i = k + 1; i < n && left < 60; i++) left += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
    A.left = left; // where we are along the way
    if (left < (A.near || 3.2) || (!A.near && left < 16 && Math.hypot(P[n - 1].x - this.x, P[n - 1].y - this.y) < 3.7)) {
      const t = A.list[A.i];
      A.i++;
      A.path = null;
      A.last = t;
      A.wait = t.wait || 0;
      A.at && A.at(t);
      return { go: 0, stop: 0.6, turn: 0 };
    }
    let pass = null,
      meet = 0;
    {
      const s = Math.sin(this.ry),
        c = -Math.cos(this.ry);
      if (this.road)
        for (const q of this.life.V) {
          if (q.d > 60 || q.road !== this.road) continue;
          const f = (q.x - this.x) * s + (q.y - this.y) * c,
            same = Math.sin(q.ry) * s - Math.cos(q.ry) * c > 0.3;
          if (same ? f > -5 && f < 24 && q.v < 5.2 : 0) pass = q;
          else if (!same && f > -3 && f < 26 + (this.v + q.v) * 3.2) {
            pass = 0;
            meet = f < 30 && this.road.w < 6 ? Math.max(0, S.rad - 0.35) : 0;
            break;
          }
        }
    }
    const walk = this.mode === 'walk',
      half = P[k].r.w / 2,
      base = walk ? half * 0.42 : Math.min(half * 0.42, Math.max(0, half - S.rad - 0.12));
    let goal = pass
      ? Math.min(
          pass.o *
            pass.dir *
            Math.sign(
              (P[Math.min(k + 1, n - 1)].x - P[Math.min(k, n - 2)].x) * Math.sin(pass.ry) -
                (P[Math.min(k + 1, n - 1)].y - P[Math.min(k, n - 2)].y) * Math.cos(pass.ry) || 1,
            ) -
            1.62 -
            S.rad,
          base,
        )
      : base + meet;
    if (!walk) {
      // what stands in the way: parked vehicles, cattle, people. Each one closes a stretch across the lane; take the nearest open spot
      const shut = [],
        close = (x, y, r, box) => {
          let bd = half + r + 0.4,
            at = -9,
            lat = 0,
            wide = r,
            l0 = -r0;
          for (let i = k; i < n - 1 && l0 < 12 + this.v; i++) {
            const dx = P[i + 1].x - P[i].x,
              dy = P[i + 1].y - P[i].y,
              l = Math.hypot(dx, dy) || 0.01,
              t = clamp(((x - P[i].x) * dx + (y - P[i].y) * dy) / l, 0, l),
              d = Math.hypot(P[i].x + (dx * t) / l - x, P[i].y + (dy * t) / l - y);
            if (d < bd) {
              bd = d;
              at = l0 + t;
              lat = ((y - P[i].y) * dx - (x - P[i].x) * dy) / l;
              if (box) wide = (Math.abs(box.w * (box.s * dx - box.c * dy)) + Math.abs(box.d * (box.c * dx + box.s * dy))) / l;
            }
            l0 += l;
          }
          if (at > -1.2 && at < 9 + this.v) shut.push([lat - wide - S.rad - 0.15, lat + wide + S.rad + 0.15]);
        };
      for (const q of this.life.near)
        if (Math.abs(q.x - this.x) + Math.abs(q.y - this.y) < 22)
          q.k === 'cow' || q.k === 'buffalo' || q.k === 'camel' ? close(q.x, q.y, 0.75) : !q.road && q.clip !== 'sit' && close(q.x, q.y, 0.12);
      for (const b of this.life.still) if (Math.abs(b.x - this.x) + Math.abs(-b.z - this.y) < 22) close(b.x, -b.z, Math.max(b.w, b.d), b);
      if (shut.length) {
        const most = half - S.rad + 0.35,
          least = pass === 0 ? Math.min(base - 0.3, 0.2) : -most,
          open = o => o <= most && o >= least && !shut.some(([a, b]) => o > a + 0.01 && o < b - 0.01),
          L = [goal, base, ...shut.flat()].filter(open);
        if (L.length) goal = L.reduce((a, b) => (Math.abs(b - goal) < Math.abs(a - goal) ? b : a));
      }
    }
    const yard = P[k].r === YARD;
    this.ov = yard ? undefined : this.ov === undefined ? base : this.ov + clamp(goal - this.ov, -1.6 * dt, 1.6 * dt);
    const off = yard ? 0 : this.ov - base,
      la = yard ? 0.75 : 3.6 + Math.abs(this.v) * 0.75, // close behind the corners on the way out of a yard
      pt = s => {
        let i = k,
          r = s + r0;
        while (i < n - 1) {
          const d = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y) || 0.01;
          if (r <= d) {
            const ux = (P[i + 1].x - P[i].x) / d,
              uy = (P[i + 1].y - P[i].y) / d,
              o = (off + P[i].r.w * 0.21) * (P[i].lane ? r / d : 1); // `lane`: this point lies on the lane already, not in the middle
            return [P[i].x + ux * r - uy * o, P[i].y + uy * r + ux * o, P[i].r];
          }
          r -= d;
          i++;
        }
        const q = P[n - 1];
        return [q.x, q.y, q.r];
      };
    const [tx, ty, rd] = pt(la),
      [fx, fy] = pt(la + 11),
      a = wrap(Math.atan2(tx - this.x, -(ty - this.y)) - this.ry + (A.dodge > 0 ? A.side * 1.2 : 0)),
      b = wrap(Math.atan2(fx - tx, -(fy - ty)) - Math.atan2(tx - this.x, -(ty - this.y)));
    const lim = { hwy: 13, rural: 11.5, village: 7.2, cc: 5.6, lane: 4.4, dirt: 6.2 }[rd === this.road ? kindAt(rd, this.s) : rd.k];
    let want =
      Math.min(lim, this.mode === 'walk' ? this.hero.pace * 1.1 : S.max * 0.92) *
      (1 - (walk && !yard ? 0.2 : 0.62) * Math.min(Math.abs(b) / 0.9, 1)) *
      (1 - 0.5 * Math.min(Math.abs(a) / 0.8, 1));
    if (this.sand.deep > 0.15 && this.mode !== 'walk') want = Math.min(want, this.mode === 'tractor' ? 5.2 : 6.2 - 2.6 * Math.min(1, this.sand.deep * 1.6));
    if (A.i === A.list.length - 1 || A.list[A.i].wait) want = Math.min(want, 0.8 + left * 0.45);
    const s = Math.sin(this.ry),
      c = -Math.cos(this.ry),
      look = 4 + this.v * 1.1;
    const ahead = (x, y, r, sp) => {
      const dx = x - this.x,
        dy = y - this.y,
        f = dx * s + dy * c,
        l = Math.abs(dx * c - dy * s);
      if (f > 0.5 && f < look + r && l < 0.75 + r) want = Math.min(want, Math.max(sp, (f - r - 1.2) * 0.8, 0.9));
    };
    for (const q of this.life.near) if (!q.fix || q.k !== 'man') ahead(q.x, q.y, q.k === 'cow' || q.k === 'buffalo' ? 1.0 : 0.45, 1.2);
    for (const q of this.life.V) if (q.d < 30 && q.road === rd) ahead(q.x, q.y, 1.1, q.v);
    // over a speed breaker slowly
    if (this.road?.hump && this.hinfo && this.mode !== 'walk')
      for (const b of this.road.hump) {
        const f = (b - this.s) * Math.sign(this.hinfo.dx * s + this.hinfo.dy * c);
        if (f > -1.5 && f < 15) want = Math.min(want, 2.8 + Math.max(f, 0) * 0.55);
      }
    // wait at a closed railway gate
    for (const g of this.gates || []) {
      const dx = g.x - this.x,
        dy = g.y - this.y,
        f = dx * s + dy * c;
      if (g.shut && f > 0 && f < 26 && Math.abs(dx * c - dy * s) < 6 && s * g.nx + c * g.ny < 0)
        want = Math.min(want, Math.max(0, (f - (this.mode === 'tractor' ? 3.4 : 2.6)) * 0.7));
    }
    if (walk) {
      A.dodge -= dt;
      // no way on for a while: look for another one
      A.t = (A.t || 0) + dt;
      if (!A.px || Math.hypot(this.x - A.px, this.y - A.py) > 0.7) [A.px, A.py, A.t] = [this.x, this.y, 0];
      else if (A.t > 3.5) {
        A.t = 0;
        A.path = null;
        return { go: 0, stop: 0, turn: 0 };
      }
    }
    if (this.mode !== 'walk') {
      // shut in, among a crowd or in a corner: after a while, back on the road
      if (!A.at0 || Math.hypot(this.x - A.at0.x, this.y - A.at0.y) > 5) A.at0 = { x: this.x, y: this.y, t: 0 };
      else if ((A.at0.t += dt) > 13) {
        const h = this.roads.near(P[k].r, this.x, this.y),
          e = P[Math.min(k + 1, n - 1)];
        this.toRoad(h.r.id, h.s, h.dx * (e.x - P[Math.max(k, 0)].x) + h.dy * (e.y - P[Math.max(k, 0)].y) >= 0 ? 1 : -1);
        A.at0 = A.path = null;
        return { go: 0, stop: 0, turn: 0 };
      }
    }
    const turn = clamp(-a * 1.9, -1, 1);
    if (!walk) {
      // turning round: to the right as people do here, and in a narrow lane with a bit of backing up
      if (!A.round && Math.abs(a) > 1.45) A.round = Math.abs(a) > 2.2 ? 1 : Math.sign(turn);
      if (A.round) {
        const rest = (-a * A.round + 6.2832) % 6.2832; // how far there is still to turn
        if (rest < 0.75 || rest > 5.6) A.round = A.back = 0;
        else {
          A.bt = (A.bt || 0) + dt;
          if (!A.back && A.bt > 0.25 && !this.space(S.base + 0.5)) [A.back, A.bt] = [1, 0];
          else if (A.back && (A.bt > 2.8 || (A.bt > 0.35 && !this.space(-0.75)))) [A.back, A.bt] = [0, 0];
          A.slow = A.sx === undefined ? 0 : A.slow;
          want = 1.9;
        }
      }
      // something in the way: no metre gained in two seconds, so back up and try beside it
      if (A.sx === undefined || Math.hypot(this.x - A.sx, this.y - A.sy) > 1) [A.sx, A.sy, A.slow] = [this.x, this.y, 0];
      else if (want > 0.5) A.slow += dt;
      if (A.tx === undefined || Math.hypot(this.x - A.tx, this.y - A.ty) > 9) [A.tx, A.ty, A.tries] = [this.x, this.y, 0];
      if (A.slow > (A.round ? 5 : 2)) {
        A.sx = undefined;
        A.round = A.back = 0;
        A.rev = 1.7;
        A.rt = Math.abs(turn) > 0.15 ? -Math.sign(turn) : (A.fl = -(A.fl || 1));
        // it does not work at all: set down a little further on instead of standing here for good
        if (++A.tries > 5) {
          const q = pt(9);
          this.place(q[0], q[1], Math.atan2(fx - q[0], -(fy - q[1])));
          this.auto = A;
          A.tx = undefined;
          A.rev = 0;
          A.hops = (A.hops || 0) + 1;
        }
      }
    }
    if (A.back) return { go: 0, stop: 0, rev: 1, turn: -A.round };
    return { go: clamp((want - this.v) * 0.9, 0, 1), stop: clamp((this.v - want - 0.4) * 0.5, 0, 1), turn: A.round || turn };
  }
  // is there room this many metres ahead (behind, if negative)?
  space(d) {
    const p = { x: this.x + Math.sin(this.ry) * d, y: this.y - Math.cos(this.ry) * d },
      h = this.roads.at(p.x, p.y),
      here = this.roads.at(this.x, this.y);
    if ((!h || h.e > 1.5) && here && here.e < 1.4) return false;
    return !(this.solids.push(p, SPEC[this.mode].rad * 0.85) > 0.02) && !(depth(p.x, p.y) > 0.1);
  }
  // vehicles, people and animals cannot be ridden through. s, c = the way you face; returns how hard it hit
  others(dt, s, c) {
    const S = SPEC[this.mode],
      walk = this.mode === 'walk';
    let hit = 0;
    // out of the way of q, which is at X, Y and takes up r: straight away from it, but to the side of what comes at you, or it would
    // take you along
    const off = (q, X, Y, r, going) => {
      const dx = this.x - X,
        dy = this.y - Y,
        d = Math.hypot(dx, dy) || 1;
      if (d >= r) return 0;
      const a = Math.sin(q.ry),
        b = -Math.cos(q.ry),
        l = dy * a - dx * b; // how far left of its line you are
      if (going > 0.3 && Math.abs(this.v) < 0.6 && dx * a + dy * b > 0) {
        const k = Math.sign(l || 1) * Math.min(Math.sqrt(r * r - (d * d - l * l)) - Math.abs(l), 4 * dt);
        this.x -= b * k;
        this.y += a * k;
      } else {
        this.x += (dx / d) * (r - d);
        this.y += (dy / d) * (r - d);
      }
      return r - d;
    };
    // on foot you slide along what you touch, and the self-walker goes round it on the shorter side
    const touch = (q, deep, hard) => {
      if (!deep) return;
      hit = Math.max(hit, walk ? Math.min(deep, hard) : hard);
      const A = walk && this.auto;
      if (!A) return;
      if (!(A.dodge > 0)) A.side = (q.x - this.x) * -c + (q.y - this.y) * s > 0 ? -1 : 1;
      A.dodge = 0.5;
    };
    for (const q of walk && this.park ? [...this.life.V, this.park] : this.life.V) {
      if (q.d > 40) continue;
      const k = q.kind || q.m,
        r =
          (k === 'bus' || k === 'truck' ? 1.5 : k === 'bike' ? 0.5 : k === 'rick' || k === 'chhakdo' ? 0.75 : q === this.park && k !== 'tractor' ? 0.3 : 1.0) +
          S.rad,
        L = { bus: 4.2, truck: 3.4, tractor: 1.0, car: 1.3, jeep: 1.4, cart: 1.6, rick: 0.8, chhakdo: 1.1, van: 1.1, pickup: 1.6 }[k] || 0.4;
      for (const o of [-L, 0, L]) touch(q, off(q, q.x + Math.sin(q.ry) * o, q.y - Math.cos(q.ry) * o, r, q.v), 0.1);
    }
    for (const q of this.life.near) {
      if (q.board) continue;
      const big = q.k === 'cow' || q.k === 'buffalo' || q.k === 'camel',
        r = (big ? 0.75 : 0.32) + S.rad,
        d = Math.hypot(this.x - q.x, this.y - q.y);
      // people standing at the edge of the lane take a step back
      if (!q.road && !big && PEOPLE.has(q.k) && q.clip !== 'sit' && this.v > 0.3 && d < (walk ? 1.4 : 5 + this.v)) {
        const e = (q.x - this.x) * s + (q.y - this.y) * c,
          l = (q.x - this.x) * -c + (q.y - this.y) * s, // how far left of our line
          need = S.rad + (walk ? 0.38 : 0.55) - Math.abs(l);
        if (e > -0.6 && need > 0) this.life.aside(q, -c * Math.sign(l || 1), s * Math.sign(l || 1), Math.min(need, 1.5 * dt), this.solids);
      }
      if (q.road) {
        const e = (q.x - this.x) * s + (q.y - this.y) * c;
        if (d < 9 + this.v && e > 0) {
          const w = q.road.w / 2 + (big ? 1.6 : 0.9);
          q.lat += (Math.sign(q.lat || 1) * w - q.lat) * dt * (big ? 0.5 : 1.4);
        }
      }
      touch(q, off(q, q.x, q.y, r, q.road ? q.sp : 0), 0.06);
    }
    return hit;
  }
  update(dt) {
    if (this.up) return this.foot.aloft(dt);
    if (this.sit) {
      // milking: nothing moves but the hands
      this.v = this.st = 0;
      return this.pose(dt);
    }
    if (this.sand.fall) this.sand.step(dt);
    if (this.sand.fall) return;
    const S = SPEC[this.mode],
      I = this.halt ? { go: 0, stop: Math.abs(this.v) > 0.15 ? 1 : 0, turn: this.in.turn } : this.auto ? this.steerAuto(dt) : this.in,
      walk = this.mode === 'walk';
    const g0 = this.land(this.x, this.y),
      on = g0.on,
      soft = this.sand.under();
    const top = walk
      ? (this.auto ? S.max : this.in.run ? S.run : this.hero.pace) * (1 - 0.3 * soft)
      : on
        ? S.max + (S.deep - S.max) * Math.min(1, soft * 1.6)
        : S.off;
    let a = I.go * S.acc * (1 - Math.pow(clamp(this.v / top, 0, 1), 2));
    if (this.v > top) a -= 3.2;
    if (soft && !walk && this.v > 0) a -= (soft * (this.mode === 'tractor' ? 0.4 : 1.35) * this.v) / (this.v + 1.2); // the wheels plough
    if (I.stop > 0) a -= (this.v > 0.15 ? S.brake : S.acc * 0.7) * I.stop;
    else if (I.rev) a = this.v > -1.3 ? -2.2 : 0;
    else if (!I.go) a -= Math.sign(this.v) * Math.min(Math.abs(this.v) * (walk ? 6 : 0.35) + 0.35, Math.abs(this.v) / dt);
    this.v += a * dt;
    if (this.v < 0) this.v = (I.stop > 0 && !this.auto) || I.rev ? Math.max(this.v, -1.7) : Math.min(0, this.v + 2 * dt);
    const lim = walk ? 1 : S.turn / (1 + Math.pow(Math.abs(this.v) / 5.2, 1.55));
    this.st += (I.turn * lim - this.st) * Math.min(1, dt * (walk ? 12 : 5.5));
    const sway = walk ? 0 : this.sand.shake(dt, I);
    const yaw = walk ? this.st * 2.4 : (this.v * Math.tan(this.st)) / S.base;
    this.ry += -yaw * dt * 1;
    this.yaw = yaw;
    const px = this.x,
      py = this.y,
      s = Math.sin(this.ry),
      c = -Math.cos(this.ry);
    // at speed in short pieces, so that no wall is jumped over when the picture runs slowly
    const p = { x: this.x, y: this.y },
      steps = Math.max(1, Math.ceil(Math.abs(this.v * dt) / 0.3));
    let hit = 0;
    for (let i = 0; i < steps; i++) {
      p.x += (s * this.v * dt) / steps;
      p.y += (c * this.v * dt) / steps;
      hit = Math.max(hit, this.solids.push(p, S.rad, walk));
    }
    this.x = p.x;
    this.y = p.y;
    hit = Math.max(hit, this.others(dt, s, c));
    const b = this.roads.at(this.x, this.y),
      dry = b && b.e < 0.2,
      deck = dry && onBridge(b.r, b.s, 14);
    if ((!dry && depth(this.x, this.y) > 0.12) || (!deck && this.canalAt(this.x, this.y) < 0.6)) {
      this.x = px;
      this.y = py;
      this.v *= -0.2;
      hit = 0.1;
    }
    const [x0, y0, x1, y1] = this.limits,
      x = Math.min(Math.max(this.x, x0), x1),
      y = Math.min(Math.max(this.y, y0), y1);
    if (x !== this.x || y !== this.y) {
      this.x = x;
      this.y = y;
      this.v *= 0.9;
      this.edge = 1;
    }
    if (hit > 0.02) {
      this.bump = Math.min(1, Math.abs(this.v) / 6);
      this.v *= hit > 0.05 ? Math.max(0, 1 - dt * 14) : 0.97;
    }
    const g = this.land(this.x, this.y),
      ex = S.base ? S.base / 2 : 0.3,
      gf = this.land(this.x + s * ex, this.y + c * ex).y,
      gb = this.land(this.x - s * ex, this.y - c * ex).y,
      gl = this.land(this.x + c * 0.5, this.y - s * 0.5).y,
      gr = this.land(this.x - c * 0.5, this.y + s * 0.5).y;
    const now = g.on && g.h,
      rough = now ? { hwy: 0.1, rural: 0.28, village: 0.4, cc: 0.5, lane: 0.8, dirt: 1 }[kindAt(g.h.r, g.h.s)] : 1.6;
    this.rough = rough;
    this.kind = now ? kindAt(g.h.r, g.h.s) : 'field';
    this.road = now ? g.h.r : null;
    this.s = now ? g.h.s : 0;
    this.latr = now ? g.h.lat : 0;
    this.hinfo = g.h;
    this.odo += this.v * dt;
    if (this.mode === 'walk') this.stride();
    else this.last = undefined;
    const t = this.odo,
      amp = Math.min(Math.abs(this.v) / 7, 1) * rough,
      bob = amp * (0.012 * Math.sin(t * 3.7) + 0.009 * Math.sin(t * 8.3 + 1) + 0.005 * Math.sin(t * 17));
    const ty = Math.max(g.y, (gf + gb) / 2) + bob - (walk ? 0.03 : 0.055) * soft; // sinks in
    this.h += (ty - this.h) * Math.min(1, dt * (walk ? 14 : 18));
    this.pit += (Math.atan2(gb - gf, ex * 2) + (walk ? 0 : -a * 0.006) + amp * 0.006 * Math.sin(t * 6.1) - this.pit) * Math.min(1, dt * 9);
    if (this.halt && this.v < 0) this.v = 0;
    const lt = this.mode === 'scooter' || this.mode === 'bullet' ? clamp(Math.atan((this.v * yaw) / 9.81) * 0.95, -0.62, 0.62) + sway : 0;
    this.lean += (lt - this.lean) * Math.min(1, dt * 7);
    this.rol += (Math.atan2(gr - gl, 1) + amp * 0.008 * Math.sin(t * 4.3) - this.rol) * Math.min(1, dt * 6);
    this.acc = a;
    this.pose(dt);
  }
  // counts the strides, longer ones when hurrying. On the tank's stair each foot takes one step
  stride() {
    const H = this.hero,
      v = Math.abs(this.v);
    this.step += (this.odo - (this.last ?? this.odo)) / (this.up?.on === 'stair' ? 1.42 : H.cyc * (1 + 0.5 * Math.max(0, v / H.pace - 1)));
    const n = Math.floor((this.step - H.plant[0]) * 2);
    if (n !== this.trod && v > 0.3 && this.tread) this.tread(v);
    this.trod = n;
    this.last = this.odo;
  }
  pose(dt) {
    const m = this.mode,
      sc = m === 'bullet' ? this.bu : this.sc,
      tr = this.tr,
      eye = this.view === 1;
    const pk = m === 'walk' ? this.park : null,
      on = pk ? pk.m : m;
    this.sc.visible = on === 'scooter';
    this.bu.visible = on === 'bullet';
    tr.visible = on === 'tractor';
    if (pk) {
      // left standing, two wheels on the side stand
      const g = on === 'tractor' ? tr : on === 'bullet' ? this.bu : this.sc;
      g.position.set(pk.x, pk.h, -pk.y);
      g.rotation.set(pk.pit, pk.ry, on === 'tractor' ? pk.rol : 0, 'YXZ');
      if (g.lean) {
        g.lean.rotation.z = pk.down ?? -0.13; // down = it fell over
        g.lean.position.y = pk.lift || 0;
        g.steer.quaternion.setFromAxisAngle(g.ax, pk.st);
      }
      g.man.visible = g.arms.visible = false;
    }
    if (m === 'scooter' || m === 'bullet') {
      sc.position.set(this.x, this.h, -this.y);
      sc.rotation.set(this.pit, this.ry, 0, 'YXZ');
      sc.lean.rotation.z = this.lean;
      // a standing Bullet shakes with every beat of its engine
      sc.lean.position.y = this.sand.fall ? this.sand.lift : m === 'bullet' ? (0.0016 / (1 + Math.abs(this.v))) * Math.sin(U.uTime.value * 44) : 0;
      sc.rear.rotation.x = this.odo / sc.R[0];
      sc.front.rotation.x = this.odo / sc.R[1];
      sc.steer.quaternion.setFromAxisAngle(sc.ax, -this.st * 0.9);
      (eye ? sc.arms : sc.man).hold(-this.st * 0.9);
      sc.man.visible = !eye;
      sc.arms.visible = eye;
    }
    if (m === 'tractor') {
      tr.position.set(this.x, this.h, -this.y);
      tr.rotation.set(this.pit, this.ry, this.rol, 'YXZ');
      for (const k in tr.w) {
        const [o, i] = tr.w[k];
        if (k[0] === 'f') o.rotation.y = -this.st;
        i.rotation.x = this.odo / (k[0] === 'f' ? 0.36 : 0.7);
      }
      tr.wheel.quaternion.setFromAxisAngle(tr.ax, -this.st * 0.9);
      (eye ? tr.arms : tr.man).hold(-this.st * 0.9);
      tr.man.visible = !eye;
      tr.arms.visible = eye;
    }
    if (m === 'walk' && (!eye || this.sit || (this.up && this.up.on !== 'roof'))) {
      const w = Math.abs(this.v) > 0.12;
      Object.assign(this.me, { x: this.x, y: this.y, h: this.h, ry: this.ry, clip: this.arm > 0 && !w ? 'bell' : w ? 'walk' : 'stand', rate: 0 });
      this.me.ph = w ? ((this.step % 1) + 1) % 1 : (U.uTime.value * 0.2) % 1;
      Object.assign(this.me, this.sand.clip, this.sit && { clip: 'doh', ph: this.sit.ph });
      this.avatar = this.me;
    } else this.avatar = null;
    if (this.lampA) {
      const l = Math.max(U.uDusk.value, 0);
      if (l !== this.ll) {
        this.ll = l;
        this.lampA.forEach(a => {
          a.array.fill(l);
          a.needsUpdate = true;
        });
      }
    }
  }
  camera(cam, dt, portrait) {
    const S = SPEC[this.mode],
      s = Math.sin(this.ry),
      c = -Math.cos(this.ry),
      L = this.look;
    const A = this.auto;
    let to = 0,
      ty = 0,
      kk = 2.4;
    if (A && this.view !== 2) {
      const t = A.wait > 0 ? A.last : A.path && A.left < 26 ? A.list[A.i] : null;
      if (t && t.look) {
        const dx = t.look[0] - this.x,
          dy = t.look[1] - this.y;
        if (Math.hypot(dx, dy) > 4) {
          to = clamp(wrap(this.ry - Math.atan2(dx, -dy)), -2.5, 2.5);
          kk = 1.3;
        }
        ty = t.tilt || 0;
      }
    } // on a tour, look at the place while stopping there
    if (!L.hold) {
      L.t -= dt;
      L.x = wrap(L.x);
      // the view stays where you turned it while you stand, and comes back once you ride on
      if (L.t < 0 && (A || Math.abs(this.v) > 0.8)) {
        L.x += wrap(to - L.x) * (1 - Math.exp(-dt * kk));
        L.y += (ty - L.y) * (1 - Math.exp(-dt * (ty ? 1.3 : 2.4)));
      }
    }
    const sp = Math.abs(this.v);
    const ey1 = this.view === 1 && this.mode !== 'walk' ? (portrait ? 14 : 14) : 0;
    if (this.up && this.up.top) {
      // high above the tank: north is up until you turn it
      const [mx, my] = this.foot.mid,
        D = (portrait ? 470 : 320) * this.up.zoom,
        el = clamp(0.95 + L.y * 0.75, 0.3, 1.52),
        a = Math.PI - L.x,
        h0 = this.foot.tank.y,
        e = Math.min(1, dt * 2.6);
      this.camP.lerp(new V3(mx - Math.sin(a) * Math.cos(el) * D, h0 + Math.sin(el) * D, -(my + Math.cos(a) * Math.cos(el) * D)), this.camInit ? e : 1);
      this.camL.lerp(new V3(mx, h0, -my), this.camInit ? e : 1);
      this.camInit = true;
      cam.fov += ((portrait ? 66 : 54) - cam.fov) * e;
      cam.position.copy(this.camP);
      cam.up.set(0, 1, 0);
      cam.lookAt(this.camL);
      cam.updateProjectionMatrix();
      return;
    }
    if (this.sit) {
      // low beside the buffalo, looking at the hands and the pail
      const { from: f, look: q, h, up = 1.25, to = 0.62 } = this.sit,
        dx = f.x - q.x,
        dy = f.y - q.y,
        cs = Math.cos(L.x),
        sn = Math.sin(L.x),
        k = portrait ? 1.25 : 1,
        P = new V3(q.x + (dx * cs - dy * sn) * k, h + up + L.y * 1.5, -(q.y + (dx * sn + dy * cs) * k)),
        e = this.camInit ? Math.min(1, dt * 5) : 1;
      P.y = Math.max(P.y, h + 0.4);
      this.camP.lerp(P, e);
      this.camL.lerp(new V3(q.x, h + to, -q.y), e);
      this.camInit = true;
      cam.fov += ((portrait ? 62 : 48) - cam.fov) * e;
      cam.position.copy(this.camP);
      cam.up.set(0, 1, 0);
      cam.lookAt(this.camL);
      cam.updateProjectionMatrix();
      return;
    }
    if (this.up && this.up.on !== 'roof') {
      // beside the winding stair, rising with the climber
      const T = this.foot.tank,
        k = clamp((this.h - T.y) / T.top, 0, 1),
        w = Math.atan2(T.x - T.X, T.z - T.Z) + 1.25 - 0.75 * k - L.x,
        D = portrait ? 6.6 : 5.6,
        P = new V3(T.x + Math.sin(w) * D, this.h + 1.75 + L.y * 4, T.z + Math.cos(w) * D),
        Q = new V3(this.x, this.h + 1.0, -this.y);
      P.y = Math.max(P.y, this.roads.ground(P.x, -P.z).y + 0.6);
      const e = this.camInit ? Math.min(1, dt * 4) : 1;
      this.camP.lerp(P, e);
      this.camL.lerp(Q, this.camInit ? Math.min(1, dt * 7) : 1);
      this.camInit = true;
      cam.fov += ((portrait ? 66 : 54) - cam.fov) * Math.min(1, dt * 2);
      cam.position.copy(this.camP);
      cam.up.set(0, 1, 0);
      cam.lookAt(this.camL);
      cam.updateProjectionMatrix();
      return;
    }
    cam.fov += ((portrait ? 66 : 54) + ey1 + sp * (portrait ? 0.35 : 0.45) - cam.fov) * Math.min(1, dt * (this.camInit ? 2 : 30));
    const g0 = this.mode === 'walk' && this.floorAt(this.x, this.y);
    if (this.view === 1) {
      const [ex, ey, ez] = S.eye,
        a = this.ry + -L.x,
        r = -this.lean * 0.55,
        bob = this.mode === 'walk' ? 0.035 * Math.sin(this.step * Math.PI * 4) * Math.min(sp, 1) : 0;
      cam.position.set(
        this.x + s * ez - Math.cos(this.ry) * Math.sin(-r) * ey * 0.9,
        this.h + ey * Math.cos(r) + bob,
        -(this.y + c * ez) + Math.sin(this.ry) * Math.sin(-r) * ey * 0.9,
      );
      cam.up.set(0, 1, 0);
      cam.lookAt(
        cam.position.x + Math.sin(a) * 10,
        cam.position.y - (this.mode === 'walk' ? 1.0 : portrait ? 2.15 : 2.75) + -L.y * 8 - this.pit * 6,
        cam.position.z + Math.cos(a) * 10,
      );
      cam.rotateZ(r * 0.8);
      this.camInit = false;
    } else if (this.view === 2 && !L.hold && !(L.t > 0) && !this.up && !g0) {
      L.x = L.y = 0;
      const q = (this.cine = this.cine || { t: 0 });
      q.t -= dt;
      const d = q.p ? Math.hypot(q.p.x - this.x, -q.p.z - this.y) : 99;
      if (q.t < 0 || d > 34 || !q.p) {
        const k = 9 + sp * 1.6,
          sd = Math.random() < 0.5 ? 1 : -1;
        let best = null;
        for (const [f, l, h] of [
          [k, sd * 4.2, 1.5],
          [k, -sd * 4.2, 1.5],
          [k * 0.7, sd * 3, 2.6],
          [k * 0.8, -sd * 6, 3.6],
          [k * 0.5, sd * 2.4, 1.2],
        ]) {
          const X = this.x + s * f + c * l,
            Y = this.y + c * f - s * l,
            o = { x: X, y: Y };
          if (this.solids.push(o, 0.5) > 0) continue;
          if (this.solids.clear(X, Y, this.x + s * 3, this.y + c * 3, 0.2) < 1) continue;
          best = [X, this.land(X, Y).y + h, -Y];
          break;
        }
        if (!best) {
          const X = this.x - s * 5 + c * 0.8,
            Y = this.y - c * 5 - s * 0.8,
            k = Math.max(this.solids.clear(this.x, this.y, X, Y, 0.4), 0.25);
          best = [this.x + (X - this.x) * k, this.h + 2.6 + (1 - k) * 1.6, -(this.y + (Y - this.y) * k)];
        }
        q.p = new V3(...best);
        q.t = 7.5;
      }
      cam.position.copy(q.p);
      this.camL.lerp(new V3(this.x + s * 1.0, this.h + 1.05, -(this.y + c * 1.0)), this.camInit2 ? Math.min(1, dt * 7) : 1);
      this.camInit2 = 1;
      cam.up.set(0, 1, 0);
      cam.lookAt(this.camL);
      cam.fov = clamp(1050 / Math.max(d, 8), 34, portrait ? 72 : 58);
      this.camInit = false;
    } else {
      const [D, hh, ly] = S.cam,
        back = D * (portrait ? 1.12 : 1) + sp * 0.05,
        a = this.ry + this.yaw * -0.1 - L.x,
        el = clamp(0.0 + L.y, -0.35, 0.9),
        X = this.x - Math.sin(a) * back * Math.cos(el),
        Y = this.y + Math.cos(a) * back * Math.cos(el),
        k = this.up ? 1 : this.solids.clear(this.x, this.y, X, Y, 0.35, this.mode === 'walk'),
        X2 = this.x + (X - this.x) * Math.max(k, 0.22),
        Y2 = this.y + (Y - this.y) * Math.max(k, 0.22),
        lb = this.land(X2, Y2);
      let base = Math.max(lb.y + 0.5, this.h + hh * (k < 1 ? 1 + (1 - k) * 0.55 : 1) + Math.sin(el) * back);
      // under a temple roof the view stays below the ceiling
      if (g0 && g0.top) base = Math.min(base, g0.top - 0.22);
      const P = new V3(X2, base, -Y2),
        T = new V3(this.x + Math.sin(a) * 2.2, this.h + ly + 0.15 + Math.max(0, -L.y - 0.2) * 8, -(this.y - Math.cos(a) * 2.2));
      if (g0 && g0.top) {
        // and looks past your shoulder at the shrine
        const o = 0.62;
        P.x -= Math.cos(a) * o;
        P.z += Math.sin(a) * o;
        T.x -= Math.cos(a) * o;
        T.z += Math.sin(a) * o;
      }
      if (!this.camInit) {
        this.camP.copy(P);
        this.camL.copy(T);
        this.camInit = true;
      } else {
        this.camP.x += (P.x - this.camP.x) * Math.min(1, dt * 7);
        this.camP.z += (P.z - this.camP.z) * Math.min(1, dt * 7);
        this.camP.y += (P.y - this.camP.y) * Math.min(1, dt * 4);
        this.camL.lerp(T, Math.min(1, dt * 11));
      }
      cam.position.copy(this.camP);
      cam.up.set(0, 1, 0);
      cam.lookAt(this.camL);
      cam.rotateZ(-this.lean * 0.14);
    }
    cam.updateProjectionMatrix();
  }
}
