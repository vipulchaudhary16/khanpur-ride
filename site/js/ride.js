// The rider: scooter, Bullet, tractor or on foot; steering, collisions, cameras and the self-riding tour.
import { THREE, H, U, b64, depth } from './core.js';
import { vehicleGeo } from './life.js';
import { onBridge, onMedian, kindAt } from './world.js';
import { BULLET, bulletGeo, helmetGeo } from './bullet.js';
const { Vector3: V3 } = THREE;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b),
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a)),
  lin = h => {
    const c = new THREE.Color(h);
    return [c.r, c.g, c.b];
  };

export const SPEC = {
  scooter: { max: 16.7, acc: 2.7, brake: 6.5, base: 1.24, turn: 0.62, rad: 0.48, off: 5.5, cam: [4.1, 1.95, 1.05], eye: [0, 1.53, -0.3] },
  bullet: { max: 22.2, acc: 2.9, brake: 6.2, base: 1.37, turn: 0.6, rad: 0.5, off: 6.5, cam: [4.4, 2.0, 1.1], eye: [0, 1.6, -0.3] },
  tractor: { max: 8.0, acc: 1.4, brake: 4.5, base: 1.67, turn: 0.66, rad: 1.15, off: 6.0, cam: [6.6, 3.3, 1.5], eye: [0, 2.0, -0.5] },
  walk: { max: 1.75, run: 4.2, acc: 5, brake: 8, rad: 0.34, off: 4.2, cam: [3.1, 1.85, 1.35], eye: [0, 1.6, 0.05] },
};
// turns one frame of a jointed body into a plain mesh for the seat
export function bakePose(m, clip, colours, noHead) {
  const p = b64(m.p, Int16Array),
    n = b64(m.n, Int8Array),
    c = b64(m.c, Uint8Array),
    k = b64(m.k, Uint8Array),
    w = b64(m.w, Uint8Array),
    q = b64(m.m, Int16Array),
    I = b64(m.i, Uint16Array);
  let f = 0;
  for (const [a, l] of Object.entries(m.clips)) {
    if (a === clip) break;
    f += l;
  }
  const N = p.length / 3,
    P = new Float32Array(N * 3),
    R = new Float32Array(N * 3),
    C = new Float32Array(N * 3),
    head = new Uint8Array(N),
    T = f * 192;
  for (let i = 0; i < N; i++) {
    const x = p[i * 3] * m.s,
      y = p[i * 3 + 1] * m.s,
      z = p[i * 3 + 2] * m.s,
      a = n[i * 3] / 127,
      b = n[i * 3 + 1] / 127,
      d = n[i * 3 + 2] / 127;
    for (let j = 0; j < 3; j++) {
      const g = w[i * 3 + j] / 255,
        o = T + k[i * 3 + j] * 12;
      if (![5, 6, 8, 9, 10, 11, 12, 13, 14, 15].includes(k[i * 3 + j]) && g > 0.42) head[i] = 1;
      for (let r = 0; r < 3; r++) {
        const e = o + r * 4;
        P[i * 3 + r] += (g * (q[e] * x + q[e + 1] * y + q[e + 2] * z + q[e + 3])) / 8192;
        R[i * 3 + r] += (g * (q[e] * a + q[e + 1] * b + q[e + 2] * d)) / 8192;
      }
    }
    const t = c[i * 4 + 3],
      u = t ? colours[t - 1] : [1, 1, 1];
    for (let r = 0; r < 3; r++) C[i * 3 + r] = Math.pow(c[i * 4 + r] / 255, 2.2) * u[r];
  }
  const J = noHead
      ? I.filter((_, i) => {
          const t = i - (i % 3);
          return !(head[I[t]] || head[I[t + 1]] || head[I[t + 2]]);
        })
      : I,
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(R, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(J), 1));
  return g;
}

/* ---------- walls, trunks and vehicles you cannot pass through ---------- */
export class Solids {
  constructor(list, trunks) {
    this.t = trunks;
    this.c = new Map();
    list.forEach(s => {
      const r = Math.hypot(s.w, s.d) + 1.5;
      for (let X = Math.floor((s.x - r) / 14); X <= Math.floor((s.x + r) / 14); X++)
        for (let Z = Math.floor((s.z - r) / 14); Z <= Math.floor((s.z + r) / 14); Z++) {
          const k = X * 4096 + Z;
          this.c.has(k) || this.c.set(k, []);
          this.c.get(k).push(s);
        }
    });
  }
  push(p, r) {
    // p {x,y}: moves p out of anything solid, returns how hard it hit
    let hit = 0;
    const z0 = -p.y;
    for (const s of this.c.get(Math.floor(p.x / 14) * 4096 + Math.floor(z0 / 14)) || []) {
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
  clear(x0, y0, x1, y1, r) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.5);
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        x = x0 + (x1 - x0) * t,
        y = y0 + (y1 - y0) * t;
      for (const s of this.c.get(Math.floor(x / 14) * 4096 + Math.floor(-y / 14)) || []) {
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
  constructor(roads) {
    this.R = roads;
    this.N = [];
    this.E = [];
    const id = new Map();
    for (const r of roads.list) {
      r.p.forEach((p, i) => {
        id.set(r.i * 4096 + i, this.N.length);
        this.N.push({ x: p[0], y: p[1], r, i });
        this.E.push([]);
      });
      for (let i = 1; i < r.p.length; i++) this.link(id.get(r.i * 4096 + i - 1), id.get(r.i * 4096 + i));
    }
    for (const r of roads.list)
      for (const e of [0, r.p.length - 1]) {
        const p = r.p[e],
          a = id.get(r.i * 4096 + e);
        for (const q of roads.list)
          if (q !== r) {
            let b = -1,
              bd = 9;
            q.p.forEach((o, i) => {
              const d = Math.hypot(o[0] - p[0], o[1] - p[1]);
              if (d < bd) {
                bd = d;
                b = i;
              }
            });
            if (b >= 0) this.link(a, id.get(q.i * 4096 + b));
          }
      }
  }
  link(a, b) {
    const d = Math.hypot(this.N[a].x - this.N[b].x, this.N[a].y - this.N[b].y) + 0.01;
    this.E[a].push([b, d]);
    this.E[b].push([a, d]);
  }
  close(x, y) {
    let b = 0,
      bd = 1e9;
    this.N.forEach((n, i) => {
      const d = (n.x - x) ** 2 + (n.y - y) ** 2;
      if (d < bd) {
        bd = d;
        b = i;
      }
    });
    return b;
  }
  route(x0, y0, x1, y1) {
    const s = this.close(x0, y0),
      t = this.close(x1, y1),
      D = new Float64Array(this.N.length).fill(1e9),
      P = new Int32Array(this.N.length).fill(-1),
      Q = [[0, s]];
    D[s] = 0;
    while (Q.length) {
      let m = 0;
      for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i;
      const [d, u] = Q[m];
      Q[m] = Q[Q.length - 1];
      Q.pop();
      if (u === t) break;
      if (d > D[u]) continue;
      for (const [v, w] of this.E[u])
        if (d + w < D[v]) {
          D[v] = d + w;
          P[v] = u;
          Q.push([D[v], v]);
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
  constructor(scene, models, roads, solids, life, vmat, canals) {
    Object.assign(this, { scene, roads, solids, life, canals });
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
    this.ways = new Ways(roads);
    this.camP = new V3();
    this.camL = new V3();
    this.camInit = false;
    this.look = { x: 0, y: 0, t: 0 };
    this.shake = 0;
    const by = Object.fromEntries(models.vehicles.map(m => [m.name, m])),
      cr = Object.fromEntries(models.crowd.map(m => [m.name, m])),
      bm = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.bodyMat = bm;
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
      body = g => {
        const m = new THREE.Mesh(g, bm);
        m.castShadow = m.receiveShadow = true;
        return m;
      };
    // two wheels: everything leans, fork and front wheel turn with the bars. Wheels as [height, z], pivot = a point on the fork's axis
    const cycle = (G, t1, t2, { rear, front, pivot, ax, R }, who, clip, col) => {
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
      s.man = body(bakePose(who, clip, col));
      s.arms = body(bakePose(who, clip, col, true));
      s.lean.add(s.rear, s.steer, s.man, s.arms);
      scene.add(s);
      return s;
    };
    this.sc = cycle(
      vehicleGeo(by.scooter),
      lin(0x8f9aa6),
      lin(0x888888),
      { rear: [0.228, -0.6], front: [0.235, 0.64], pivot: [0.56, 0.49], ax: [0, 0.93, -0.36], R: [0.228, 0.235] },
      cr.rider,
      'ride',
      [lin(0x3d6a7c), lin(0x3b4152), lin(0xe9e9e6)],
    );
    {
      const w = [1, 1, 1];
      this.bu = cycle(bulletGeo(), w, w, BULLET, cr.man, 'ride', [lin(0xe6e0d0), lin(0x2f3a52), lin(0x5a4c3c)]);
      this.bu.man.add(mk(helmetGeo([0, 1.585, -0.132]), w, w));
    }
    {
      const s = (this.tr = new THREE.Group()),
        G = vehicleGeo(by.tractor),
        a = lin(0xb3201a),
        b = a;
      s.add(mk(G.body, a, b));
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
      const col = [lin(0xd8432e), lin(0xffffff), lin(0xffffff)];
      s.man = body(bakePose(cr.dada, 'drive', col));
      s.arms = body(bakePose(cr.dada, 'drive', col, true));
      for (const m of [s.man, s.arms]) {
        m.position.set(0, 1.1, -0.52);
        s.add(m);
      }
      scene.add(s);
    }
    this.me = life.agent('man', { clip: 'stand', c1: lin(0x3d6a7c), c2: lin(0x3b4152), s: 1, ph: 0 });
  }
  place(x, y, ry) {
    this.x = x;
    this.y = y;
    this.ry = ry;
    this.v = 0;
    this.h = this.roads.ground(x, y).y;
    this.look.x = this.look.y = 0;
    this.camInit = false;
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
  land(x, y) {
    const g = this.roads.ground(x, y);
    if (!g.on) {
      const d = this.canalAt(x, y);
      if (d < 12.6) g.y = Math.max(g.y, H(x, y) + (d < 6.4 ? 2.95 : (2.95 * (12.6 - d)) / 6.2));
    } else if (g.h.r.med && Math.abs(g.h.lat) < 1.2 && onMedian(g.h.r, g.h.s)) g.y += 0.22;
    return g;
  }
  goTo(list, done) {
    this.auto = { list, i: 0, k: 0, path: null, wait: 0, done };
  }
  steerAuto(dt) {
    const A = this.auto,
      S = SPEC[this.mode];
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
      if (!t) {
        this.auto = null;
        A.done && A.done();
        return { go: 0, stop: 1, turn: 0 };
      }
      A.path = this.ways.route(this.x, this.y, t.x, t.y);
      A.k = 0;
      A.rem = 0;
      for (let i = 1; i < A.path.length; i++) A.rem += Math.hypot(A.path[i].x - A.path[i - 1].x, A.path[i].y - A.path[i - 1].y);
    }
    const P = A.path,
      n = P.length;
    let k = Math.min(A.k, Math.max(n - 2, 0)),
      bd = 1e9,
      r0 = 0;
    for (let i = k; i < Math.min(A.k + 14, n - 1); i++) {
      const dx = P[i + 1].x - P[i].x,
        dy = P[i + 1].y - P[i].y,
        l = Math.hypot(dx, dy) || 0.01,
        t = clamp(((this.x - P[i].x) * dx + (this.y - P[i].y) * dy) / l, 0, l),
        d = Math.hypot(P[i].x + (dx * t) / l - this.x, P[i].y + (dy * t) / l - this.y);
      if (d < bd - 0.02) {
        bd = d;
        k = i;
        r0 = t;
      }
    }
    A.k = k;
    let left = -r0;
    for (let i = k + 1; i < n && left < 60; i++) left += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
    A.left = left; // where we are along the way
    if (left < 3.2 || (left < 16 && Math.hypot(P[n - 1].x - this.x, P[n - 1].y - this.y) < 3.7)) {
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
        c = -Math.cos(this.ry),
        me = this.hinfo;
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
    const base = P[k].r.w * 0.21,
      goal = pass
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
    this.ov = this.ov === undefined ? base : this.ov + clamp(goal - this.ov, -1.6 * dt, 1.6 * dt);
    const la = 3.6 + Math.abs(this.v) * 0.75,
      pt = s => {
        let i = k,
          r = s + r0;
        while (i < n - 1) {
          const d = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y) || 0.01;
          if (r <= d) {
            const t = r / d,
              ux = (P[i + 1].x - P[i].x) / d,
              uy = (P[i + 1].y - P[i].y) / d,
              o = this.ov + P[i].r.w * 0.21 - base;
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
      a = wrap(Math.atan2(tx - this.x, -(ty - this.y)) - this.ry),
      b = wrap(Math.atan2(fx - tx, -(fy - ty)) - Math.atan2(tx - this.x, -(ty - this.y)));
    const lim = { hwy: 13, rural: 11.5, village: 7.2, cc: 5.6, lane: 4.4, dirt: 6.2 }[rd === this.road ? kindAt(rd, this.s) : rd.k];
    let want =
      Math.min(lim, S.max * (this.mode === 'walk' ? 1 : 0.92)) *
      (1 - 0.62 * Math.min(Math.abs(b) / 0.9, 1)) *
      (1 - 0.5 * Math.min(Math.abs(a) / 0.8, 1));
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
    const turn = clamp(-a * 1.9, -1, 1);
    A.slow = this.mode !== 'walk' && want > 0.5 && Math.abs(this.v) < 0.32 ? (A.slow || 0) + dt : 0;
    if (A.slow > 1.5) {
      A.slow = 0;
      A.rev = 1.9;
      A.rt = Math.abs(turn) > 0.15 ? -Math.sign(turn) : (A.fl = -(A.fl || 1));
    }
    return { go: clamp((want - this.v) * 0.9, 0, 1), stop: clamp((this.v - want - 0.4) * 0.5, 0, 1), turn };
  }
  update(dt) {
    const S = SPEC[this.mode],
      I = this.auto ? this.steerAuto(dt) : this.in,
      walk = this.mode === 'walk';
    const g0 = this.land(this.x, this.y),
      on = g0.on;
    const top = walk ? (this.in.run && !this.auto ? S.run : S.max) : on ? S.max : S.off;
    let a = I.go * S.acc * (1 - Math.pow(clamp(this.v / top, 0, 1), 2));
    if (this.v > top) a -= 3.2;
    if (I.stop > 0) a -= (this.v > 0.15 ? S.brake : S.acc * 0.7) * I.stop;
    else if (I.rev) a = this.v > -1.3 ? -2.2 : 0;
    else if (!I.go) a -= Math.sign(this.v) * Math.min(Math.abs(this.v) * (walk ? 6 : 0.35) + 0.35, Math.abs(this.v) / dt);
    this.v += a * dt;
    if (this.v < 0) this.v = (I.stop > 0 && !this.auto) || I.rev ? Math.max(this.v, -1.7) : Math.min(0, this.v + 2 * dt);
    const lim = walk ? 1 : S.turn / (1 + Math.pow(Math.abs(this.v) / 5.2, 1.55));
    this.st += (I.turn * lim - this.st) * Math.min(1, dt * (walk ? 12 : 5.5));
    const yaw = walk ? this.st * 2.4 : (this.v * Math.tan(this.st)) / S.base;
    this.ry += -yaw * dt * 1;
    this.yaw = yaw;
    const px = this.x,
      py = this.y,
      s = Math.sin(this.ry),
      c = -Math.cos(this.ry);
    this.x += s * this.v * dt;
    this.y += c * this.v * dt;
    const p = { x: this.x, y: this.y };
    let hit = this.solids.push(p, S.rad);
    this.x = p.x;
    this.y = p.y;
    if (!this.auto || true) {
      for (const q of this.life.V) {
        if (q.d > 40) continue;
        const r = (q.kind === 'bus' || q.kind === 'truck' ? 1.5 : q.kind === 'bike' ? 0.5 : 1.0) + S.rad,
          L = { bus: 4.2, truck: 3.4, tractor: 1.0, car: 1.3, jeep: 1.4, cart: 1.6 }[q.kind] || 0.4;
        for (const o of [-L, 0, L]) {
          const X = q.x + Math.sin(q.ry) * o,
            Y = q.y - Math.cos(q.ry) * o,
            d = Math.hypot(this.x - X, this.y - Y);
          if (d < r) {
            this.x += ((this.x - X) / (d || 1)) * (r - d);
            this.y += ((this.y - Y) / (d || 1)) * (r - d);
            hit = Math.max(hit, 0.1);
          }
        }
      }
      for (const q of this.life.near) {
        const big = q.k === 'cow' || q.k === 'buffalo' || q.k === 'camel',
          r = (big ? 0.75 : 0.32) + S.rad,
          d = Math.hypot(this.x - q.x, this.y - q.y);
        if (q.road) {
          const e = (q.x - this.x) * s + (q.y - this.y) * c;
          if (d < 9 + this.v && e > 0) {
            const w = q.road.w / 2 + (big ? 1.6 : 0.9);
            q.lat += (Math.sign(q.lat || 1) * w - q.lat) * dt * (big ? 0.5 : 1.4);
          }
        }
        if (d < r) {
          this.x += ((this.x - q.x) / (d || 1)) * (r - d);
          this.y += ((this.y - q.y) / (d || 1)) * (r - d);
          hit = Math.max(hit, 0.06);
        }
      }
    }
    const b = this.roads.at(this.x, this.y),
      dry = b && b.e < 0.2,
      deck = dry && onBridge(b.r, b.s, 14);
    if ((!dry && depth(this.x, this.y) > 0.12) || (!deck && this.canalAt(this.x, this.y) < 0.6)) {
      this.x = px;
      this.y = py;
      this.v *= -0.2;
      hit = 0.1;
    }
    for (const [k, lo, hi] of [
      ['x', -1220, 1600],
      ['y', -1150, 1980],
    ]) {
      if (this[k] < lo) {
        this[k] = lo;
        this.v *= 0.9;
        this.edge = 1;
      }
      if (this[k] > hi) {
        this[k] = hi;
        this.v *= 0.9;
        this.edge = 1;
      }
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
    const t = (this.odo += this.v * dt),
      amp = Math.min(Math.abs(this.v) / 7, 1) * rough,
      bob = amp * (0.012 * Math.sin(t * 3.7) + 0.009 * Math.sin(t * 8.3 + 1) + 0.005 * Math.sin(t * 17));
    const ty = Math.max(g.y, (gf + gb) / 2) + bob;
    this.h += (ty - this.h) * Math.min(1, dt * (walk ? 14 : 18));
    this.pit += (Math.atan2(gb - gf, ex * 2) + (walk ? 0 : -a * 0.006) + amp * 0.006 * Math.sin(t * 6.1) - this.pit) * Math.min(1, dt * 9);
    const lt = this.mode === 'scooter' || this.mode === 'bullet' ? clamp(Math.atan((this.v * yaw) / 9.81) * 0.95, -0.62, 0.62) : 0;
    this.lean += (lt - this.lean) * Math.min(1, dt * 7);
    this.rol += (Math.atan2(gr - gl, 1) + amp * 0.008 * Math.sin(t * 4.3) - this.rol) * Math.min(1, dt * 6);
    this.acc = a;
    this.pose(dt);
  }
  pose(dt) {
    const m = this.mode,
      sc = m === 'bullet' ? this.bu : this.sc,
      tr = this.tr,
      eye = this.view === 1;
    this.sc.visible = m === 'scooter';
    this.bu.visible = m === 'bullet';
    tr.visible = m === 'tractor';
    if (m === 'scooter' || m === 'bullet') {
      sc.position.set(this.x, this.h, -this.y);
      sc.rotation.set(this.pit, this.ry, 0, 'YXZ');
      sc.lean.rotation.z = this.lean;
      // a standing Bullet shakes with every beat of its engine
      sc.lean.position.y = m === 'bullet' ? (0.0016 / (1 + Math.abs(this.v))) * Math.sin(U.uTime.value * 44) : 0;
      sc.rear.rotation.x = this.odo / sc.R[0];
      sc.front.rotation.x = this.odo / sc.R[1];
      sc.steer.quaternion.setFromAxisAngle(sc.ax, -this.st * 0.9);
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
      tr.man.visible = !eye;
      tr.arms.visible = eye;
    }
    if (m === 'walk' && !eye) {
      const w = Math.abs(this.v) > 0.12;
      Object.assign(this.me, { x: this.x, y: this.y, h: this.h, ry: this.ry, clip: w ? 'walk' : 'stand', rate: 0 });
      this.me.ph = w ? (this.odo / 1.42) % 1 : (U.uTime.value * 0.2) % 1;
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
      }
    } // on a tour, look at the place while stopping there
    if (!L.hold) {
      L.t -= dt;
      L.x = wrap(L.x);
      // the view stays where you turned it while you stand, and comes back once you ride on
      if (L.t < 0 && (A || Math.abs(this.v) > 0.8)) {
        L.x += wrap(to - L.x) * (1 - Math.exp(-dt * kk));
        L.y *= Math.exp(-dt * 2.4);
      }
    }
    const sp = Math.abs(this.v);
    const ey1 = this.view === 1 && this.mode !== 'walk' ? (portrait ? 14 : 14) : 0;
    cam.fov += ((portrait ? 66 : 54) + ey1 + sp * (portrait ? 0.35 : 0.45) - cam.fov) * Math.min(1, dt * (this.camInit ? 2 : 30));
    if (this.view === 1) {
      const [ex, ey, ez] = S.eye,
        a = this.ry + -L.x,
        r = -this.lean * 0.55,
        bob = this.mode === 'walk' ? 0.035 * Math.sin(this.odo * 8.8) * Math.min(sp, 1) : 0;
      cam.position.set(
        this.x + s * ez - Math.cos(this.ry) * Math.sin(-r) * ey * 0.9,
        this.h + ey * Math.cos(r) + bob,
        -(this.y + c * ez) + Math.sin(this.ry) * Math.sin(-r) * ey * 0.9,
      );
      cam.up.set(0, 1, 0);
      cam.lookAt(
        cam.position.x + Math.sin(a) * 10,
        cam.position.y - (this.mode === 'walk' ? 1.0 : 2.15) + -L.y * 8 - this.pit * 6,
        cam.position.z + Math.cos(a) * 10,
      );
      cam.rotateZ(r * 0.8);
      this.camInit = false;
    } else if (this.view === 2 && !L.hold && !(L.t > 0)) {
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
        k = this.solids.clear(this.x, this.y, X, Y, 0.35),
        X2 = this.x + (X - this.x) * Math.max(k, 0.22),
        Y2 = this.y + (Y - this.y) * Math.max(k, 0.22),
        base = Math.max(this.land(X2, Y2).y + 0.5, this.h + hh * (k < 1 ? 1 + (1 - k) * 0.55 : 1) + Math.sin(el) * back);
      const P = new V3(X2, base, -Y2),
        T = new V3(this.x + Math.sin(a) * 2.2, this.h + ly + 0.15 + Math.max(0, -L.y - 0.2) * 8, -(this.y - Math.cos(a) * 2.2));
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
