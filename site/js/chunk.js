// What stands in one 80 m square of the map, turned into triangles. Runs in worker.js, or in the page itself where that is not allowed.
import { H, EXT, keyOf, b64 } from './core.js';
import { Mesher, rng } from './mesher.js';
import { T, signer, drawLandmark, drawWall } from './buildings.js';
import './street.js';
import { roadside } from './roadside.js';
import { yards } from './yard.js';
import { buildPoles } from './world.js';
import { Line, trackside, findStation } from './train.js';

const none = () => {};
// a slogan or an advert painted on a blank side of a house (bits 8, 16, 32 of side: left, right, back)
const mural = (m, b, sign, slogans) => {
  for (const [bit, x, z, a, l] of [
    [8, -b.w / 2, 0, -Math.PI / 2, b.d],
    [16, b.w / 2, 0, Math.PI / 2, b.d],
    [32, 0, -b.d / 2, Math.PI, b.w],
  ])
    if (b.side & bit) {
      const w = Math.min(l - 0.5, 5.6);
      m.sub(x, 0, z, a, () => sign('wall' + (((b.s * 13) >> 3) % slogans), 0, 0.75 + w * 0.21, 0.014, w, w * 0.415, m));
    }
};

// dry and green weeds along the foot of the walls where nobody walks: [picture, left, right, height for one metre of width]
const WEED = [
  [10, 0.01, 0.46, 1.5],
  [10, 0.53, 0.77, 1.15],
  [10, 0.82, 0.99, 1.0],
  [10, 0.01, 0.46, 1.2],
  [8, 0.02, 0.34, 1.05],
  [8, 0.4, 0.72, 0.9],
];
const weeds = (m, b, roads) => {
  const r = rng(b.s * 13 + 41),
    { P, N, T, E, I } = m.weeds,
    w = b.w / 2,
    d = b.d / 2,
    wild = 0.12 + r() * r() * 1.1;
  for (const [bit, x, z, a, l] of [
    [2, w, 0, Math.PI / 2, b.d],
    [1, -w, 0, -Math.PI / 2, b.d],
    [4, 0, -d, Math.PI, b.w],
  ]) {
    if (b.side & bit) continue;
    m.sub(x, 0, z, a, () => {
      for (let i = Math.round(l * wild * 1.3); i > 0; i--) {
        const u = (r() - 0.5) * l,
          v = 0.05 + r() * r() * 0.55,
          [k, u0, u1, tall] = WEED[(r() * WEED.length) | 0],
          W = 0.14 + r() * 0.26,
          h = W * 2 * tall * (0.6 + r() * 0.6),
          g = (r() - 0.5) * 1.5,
          c = Math.cos(g) * W,
          s = Math.sin(g) * W,
          A = m.w(u - c, 0, v - s),
          B = m.w(u + c, 0, v + s),
          e = roads.at((A[0] + B[0]) / 2, -(A[2] + B[2]) / 2);
        if (e && e.e < 0.25) continue;
        const n = P.length / 3,
          y = H((A[0] + B[0]) / 2, -(A[2] + B[2]) / 2) - 0.02,
          q = k + 0.05 + r() * 0.9;
        P.push(A[0], y, A[2], B[0], y, B[2], B[0], y + h, B[2], A[0], y + h, A[2]);
        T.push(u0, 0, u1, 0, u1, 1, u0, 1);
        for (let j = 0; j < 4; j++) (N.push(0, 127, 0, 0), E.push(q));
        I.push(n, n + 1, n + 2, n, n + 2, n + 3);
      }
    });
  }
};

// The triangles of a square with those first that throw a shadow worth drawing. Left out: specks and hair-thin bars, and flat tops
// (the sun always sees their front, and shadows are drawn from the backs). This halves what the shadow costs.
export const sorted = m => {
  const { P, I, I3 } = m,
    A = new (m.n > 65535 ? Uint32Array : Uint16Array)(I.length + I3.length);
  let a = 0,
    z = I.length;
  A.set(I3, z);
  for (let i = 0; i < I.length; i += 3) {
    const p = I[i] * 3,
      q = I[i + 1] * 3,
      r = I[i + 2] * 3,
      ux = P[q] - P[p],
      uy = P[q + 1] - P[p + 1],
      uz = P[q + 2] - P[p + 2],
      vx = P[r] - P[p],
      vy = P[r + 1] - P[p + 1],
      vz = P[r + 2] - P[p + 2],
      e = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2),
      ny = uz * vx - ux * vz,
      n = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx),
      o = e > 0.09 && n > 0.04 && ny < 0.95 * n ? (a += 3) - 3 : (z -= 3);
    A[o] = I[i];
    A[o + 1] = I[i + 1];
    A[o + 2] = I[i + 2];
  }
  return { I: A, cast: a };
};

// the packed list of ordinary buildings; get(i) gives one of them. zone(x, y) comes from place.js of the village
export class Houses {
  constructor(d, zone) {
    this.zone = zone;
    const u = k => b64(d[k], Uint8Array);
    this.d = d;
    this.n = d.n;
    this.T = u('t');
    this.F = u('f');
    this.S = u('s');
    this.Q = u('q');
    this.E = u('e');
    this.P = b64(d.p, Int32Array);
    this.M = b64(d.m, Uint16Array);
    this.R = b64(d.r, Int16Array);
    this.K = d.k && b64(d.k, Uint32Array); // number that decides colours and details, where it does not simply follow from the spot
    this.own = d.own || {}; // colours and signboards that are known, not guessed
    // the list is sorted by square: from[k] .. from[k + 1] stand in square k
    this.from = new Uint32Array(EXT.nx * EXT.ny + 1);
    const at = [];
    for (let i = 0; i < this.n; i++) at.push(keyOf(this.P[i * 2] / 100, this.P[i * 2 + 1] / 100));
    this.count = new Uint16Array(EXT.nx * EXT.ny);
    for (let i = this.n - 1; i >= 0; i--) {
      this.from[at[i]] = i;
      this.count[at[i]]++;
    }
  }
  get(i) {
    const { d, P, M, K } = this,
      x = P[i * 2] / 100,
      y = P[i * 2 + 1] / 100,
      free = this.E[i] / 10,
      k = d.trades[this.Q[i]],
      own = this.own[i],
      // made from the spot, so that a house keeps its look when others come or go
      s = K ? K[i] : (Math.imul(P[i * 2], 73856093) ^ Math.imul(P[i * 2 + 1], 19349663)) >>> 12,
      n = K ? i : s;
    return {
      t: d.types[this.T[i]],
      x,
      y,
      r: this.R[i] / 1e4,
      w: M[i * 2] / 100,
      d: M[i * 2 + 1] / 100,
      f: this.F[i],
      s,
      side: this.S[i],
      free,
      k,
      board: own?.board || k + (n % 3),
      yard: n % 3 !== 0,
      zone: this.zone(x, y),
      own,
    };
  }
}
export const baseOf = b => Math.min(H(b.x, b.y), H(b.x + 3, b.y + 3), H(b.x - 3, b.y - 3)) + 0.04;

// place = the files of the village, see villages.js
export class Maker {
  constructor(data, rects, roads, walls, place) {
    this.rects = rects;
    this.roads = roads;
    this.houses = new Houses(data.houses, place.zone);
    this.slogans = Object.keys(rects).filter(k => /^wall\d/.test(k)).length;
    this.more = new Map(); // square -> things to draw there, each a function of (mesher, sign, wires)
    const add = (x, y, f) => {
      const k = keyOf(x, y);
      this.more.has(k) || this.more.set(k, []);
      this.more.get(k).push(f);
    };
    for (const b of data.b) add(b.x, b.y, (m, sign) => drawLandmark(m, b, sign));
    for (const w of walls) add(w.x, w.y, (m, sign) => drawWall(m, w, sign));
    this.lamps = buildPoles(data, { add }, roads);
    roadside(data, roads, add);
    place.roadside(data, roads, add);
    yards(data, add);
    if (data.rail) {
      const line = new Line(data.rail, roads);
      trackside(data, line, findStation(data, line), add);
    }
  }
  has(k) {
    return this.houses.count[k] > 0 || this.more.has(k);
  }
  // hands back control after every building, so that the page can stop in between
  *make(k) {
    const { houses } = this,
      n = houses.count[k],
      m = new Mesher(Math.max(n * 1400, 2048)),
      st = { P: [], N: [], T: [], I: [] },
      tw = (m.twigs = { P: [], N: [], T: [], E: [], I: [] }),
      we = (m.weeds = { P: [], N: [], T: [], E: [], I: [] }),
      wires = [],
      sign = signer(this.rects, st);
    for (let i = houses.from[k]; i < houses.from[k] + n; i++) {
      const b = houses.get(i);
      m.at(b.x, baseOf(b), -b.y, b.r);
      (T[b.t] || T.pucca)(m, b, rng(b.s), sign, none, []);
      if (b.side > 7) mural(m, b, sign, this.slogans);
      weeds(m, b, this.roads);
      yield;
    }
    for (const f of this.more.get(k) || []) {
      f(m, sign, wires);
      yield;
    }
    const w = m.n > 65535 ? Uint32Array : Uint16Array,
      q = m.n;
    return {
      n: q,
      P: m.P.slice(0, q * 3),
      N: m.N.slice(0, q * 4),
      T: m.T.slice(0, q * 2),
      C: m.C.slice(0, q * 4),
      L: m.L.slice(0, q * 2),
      ...sorted(m),
      I2: new w(m.I2),
      sP: new Float32Array(st.P),
      sN: new Float32Array(st.N),
      sT: new Float32Array(st.T),
      sI: new Uint16Array(st.I),
      W: new Float32Array(wires),
      tP: new Float32Array(tw.P),
      tN: new Int8Array(tw.N),
      tT: new Float32Array(tw.T),
      tE: new Float32Array(tw.E),
      tI: new Uint16Array(tw.I),
      gP: new Float32Array(we.P),
      gN: new Int8Array(we.N),
      gT: new Float32Array(we.T),
      gE: new Float32Array(we.E),
      gI: new Uint16Array(we.I),
    };
  }
}
