// Extra poses, bent from the ones in models.json: a hand raised for a lift, ringing a bell, sitting behind the rider.
import { b64 } from './core.js';
const S = 8192;
// how far each bone moves the body, one frame = 16 bones of 3 x 4 numbers
const ARM = [7, 8, 9], // right arm: upper, lower, hand (-x is the right side)
  LARM = [4, 5, 6],
  LEG = [10, 11, 12],
  RLEG = [13, 14, 15],
  TOP = [1, 2, 3, 4, 5, 6, 7, 8, 9]; // everything above the hips

const turn = (axis, a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return axis === 'x' ? [1, 0, 0, 0, c, -s, 0, s, c] : axis === 'y' ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1];
};
// where two bones meet, in the pose f: the middle of the skin that both of them pull
function joint(m, f, a, b) {
  const p = b64(m.p, Int16Array),
    k = b64(m.k, Uint8Array),
    w = b64(m.w, Uint8Array),
    o = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < p.length; i += 3) {
    let wa = 0,
      wb = 0;
    for (let j = 0; j < 3; j++) {
      if (k[i + j] === a) wa += w[i + j];
      if (k[i + j] === b) wb += w[i + j];
    }
    if (Math.min(wa, wb) < 50) continue;
    n++;
    for (let j = 0; j < 3; j++) {
      const e = k[i + j] * 12;
      for (let r = 0; r < 3; r++)
        o[r] += (w[i + j] / 255) * (f[e + r * 4] * p[i] * m.s + f[e + r * 4 + 1] * p[i + 1] * m.s + f[e + r * 4 + 2] * p[i + 2] * m.s + f[e + r * 4 + 3]);
    }
  }
  return o.map(v => v / (n || 1));
}
function bend(f, bones, c, axis, a) {
  const R = turn(axis, a);
  for (const b of bones) {
    const e = b * 12,
      q = f.slice(e, e + 12);
    for (let r = 0; r < 3; r++)
      for (let j = 0; j < 4; j++) {
        let v = 0;
        for (let i = 0; i < 3; i++) v += R[r * 3 + i] * (q[i * 4 + j] - (j === 3 ? c[i] : 0));
        f[e + r * 4 + j] = v + (j === 3 ? c[r] : 0);
      }
  }
}
// a long skirt has no legs to bend: fold everything below the hips along a seated line, forward and then down.
// p = one point, n = its normal; the hips come down to where a sitting man's are
const HIP = 0.8,
  LINE = [[0, 0, 0]];
for (let i = 0; i < 90; i++) {
  const t = i / 100,
    s = Math.min(t / 0.1, 1) - Math.min(Math.max((t - 0.36) / 0.14, 0), 1) * 0.94,
    [y, z] = LINE[i];
  LINE.push([y - Math.cos(s * 1.45) / 100, z + Math.sin(s * 1.45) / 100, s * 1.45]);
}
export function seatSkirt(p, n) {
  const t = HIP - p[1];
  if (t > 0) {
    const i = Math.min(t * 100, 89),
      [y, z, a] = LINE[Math.floor(i)],
      r = i % 1,
      [Y, Z] = LINE[Math.floor(i) + 1],
      c = Math.cos(a),
      s = Math.sin(a),
      w = 1 - 0.22 * Math.min(t / 0.4, 1),
      q = p[2] * w;
    p[0] *= w;
    p[1] = HIP + y + (Y - y) * r + q * s;
    p[2] = z + (Z - z) * r + q * c;
    [n[1], n[2]] = [n[1] * c + n[2] * s, n[2] * c - n[1] * s];
  }
  p[1] -= 0.25;
}

export function morePoses(crowd) {
  for (const m of crowd) {
    if (!['man', 'dada', 'woman'].includes(m.name) || m.q) continue;
    const q = b64(m.m, Int16Array),
      add = [],
      start = {};
    let n = 0;
    for (const [c, l] of Object.entries(m.clips)) {
      start[c] = n;
      n += l;
    }
    const frame = (c, i = 0) => Array.from(q.subarray((start[c] + i) * 192, (start[c] + i + 1) * 192), v => v / S),
      clip = (name, list) => {
        m.clips[name] = list.length;
        add.push(...list);
      };
    // a hand up and moving, to stop a passing vehicle
    clip(
      'hail',
      Array.from({ length: 8 }, (_, i) => {
        const f = frame('stand', i % m.clips.stand),
          w = Math.sin((i / 8) * 2 * Math.PI);
        bend(f, ARM, joint(m, f, 2, 7), 'z', -2.35 - 0.12 * w);
        bend(f, ARM, joint(m, f, 2, 7), 'x', -0.35);
        bend(f, [8, 9], joint(m, f, 7, 8), 'z', 0.25 - 0.35 * w);
        return f;
      }),
    );
    // bent over in the field, one hand cutting or pulling weeds
    clip(
      'weed',
      Array.from({ length: 10 }, (_, i) => {
        const f = frame('stand', i % m.clips.stand),
          w = Math.sin((i / 10) * 2 * Math.PI),
          u = Math.cos((i / 10) * 2 * Math.PI);
        for (const [L, k] of m.name === 'woman'
          ? []
          : [
              [LEG, 10],
              [RLEG, 13],
            ]) {
          bend(f, L, joint(m, f, 0, k), 'x', -0.16);
          bend(f, [k + 1, k + 2], joint(m, f, k, k + 1), 'x', 0.3);
        }
        bend(f, TOP, joint(m, f, 0, 1), 'x', 0.8 + 0.04 * w);
        bend(f, TOP.slice(1), joint(m, f, 1, 2), 'x', 0.78);
        bend(f, [3], joint(m, f, 2, 3), 'x', -0.5);
        bend(f, LARM, joint(m, f, 2, 4), 'x', -1.78 - 0.05 * w);
        bend(f, ARM, joint(m, f, 2, 7), 'x', -1.86 + 0.24 * w);
        bend(f, ARM, joint(m, f, 2, 7), 'y', 0.22 * u);
        bend(f, [8, 9], joint(m, f, 7, 8), 'x', -0.2 - 0.2 * w);
        return f;
      }),
    );
    // both hands on the long handle of a spade, up and down (the spade itself is in khet.js)
    clip(
      'dig',
      Array.from({ length: 10 }, (_, i) => {
        const f = frame('stand', i % m.clips.stand),
          w = Math.sin((i / 10) * 2 * Math.PI);
        bend(f, TOP, joint(m, f, 0, 1), 'x', 0.3 - 0.1 * w);
        bend(f, TOP.slice(1), joint(m, f, 1, 2), 'x', 0.3 - 0.06 * w);
        for (const [A, c, l, e] of [
          [LARM, 4, 5, 1],
          [ARM, 7, 8, -1],
        ]) {
          bend(f, A, joint(m, f, 2, c), 'x', -0.95 - 0.2 * w);
          bend(f, A, joint(m, f, 2, c), 'y', -0.3 * e);
          bend(f, [l, l + 1], joint(m, f, c, l), 'x', -0.55);
        }
        return f;
      }),
    );
    // picking pods from tall castor plants
    clip(
      'pick',
      Array.from({ length: 12 }, (_, i) => {
        const f = frame('stand', i % m.clips.stand),
          w = Math.sin((i / 12) * 2 * Math.PI);
        for (const [A, c, l, e, a] of [
          [LARM, 4, 5, 1, w],
          [ARM, 7, 8, -1, -w],
        ]) {
          bend(f, A, joint(m, f, 2, c), 'x', -0.85 - 0.35 * a);
          bend(f, A, joint(m, f, 2, c), 'y', -0.2 * e);
          bend(f, [l, l + 1], joint(m, f, c, l), 'x', -0.8 + 0.3 * a);
        }
        return f;
      }),
    );
    // an arm stretched up to the bell
    {
      const f = frame('stand');
      bend(f, ARM, joint(m, f, 2, 7), 'x', -2.55);
      bend(f, ARM, joint(m, f, 2, 7), 'z', 0.12);
      clip('bell', [f]);
    }
    // behind the rider: men astride with the knees out, women sideways with both feet on the left
    if (m.clips.sit) {
      const f = frame('sit');
      bend(f, LEG, joint(m, f, 0, 10), 'y', 0.5);
      bend(f, RLEG, joint(m, f, 0, 13), 'y', -0.5);
      for (const [A, c, a] of [
        [LARM, 4, 0.55],
        [ARM, 7, -0.55],
      ])
        bend(f, A, joint(m, f, 2, c), 'y', a);
      clip('pillion', [f]);
    } else {
      const f = frame('stand');
      for (const [A, c, l] of [
        [LARM, 4, 5],
        [ARM, 7, 8],
      ]) {
        bend(f, A, joint(m, f, 2, c), 'x', -0.3);
        bend(f, [l, l + 1], joint(m, f, c, l), 'x', -0.7);
      }
      clip('pillion', [f]);
    }
    const Q = new Int16Array(q.length + add.length * 192);
    Q.set(q);
    add.forEach((f, i) =>
      Q.set(
        f.map(v => Math.max(-32767, Math.min(32767, Math.round(v * S)))),
        q.length + i * 192,
      ),
    );
    m.q = Q;
  }
}

// a woman who sits, as a shape of its own: bones cannot fold a long skirt, so the seated pose is worked out once, corner by corner
export function sitting(m) {
  let f = 0;
  for (const [c, l] of Object.entries(m.clips)) {
    if (c === 'pillion') break;
    f += l;
  }
  const T = m.q.subarray(f * 192, (f + 1) * 192),
    one = new Int16Array(192),
    shape = g => {
      const p = b64(g.p, Int16Array),
        n = b64(g.n, Int8Array),
        k = b64(g.k, Uint8Array),
        w = b64(g.w, Uint8Array),
        P = new Int16Array(p.length),
        N = new Int8Array(n.length),
        W = new Uint8Array(w.length);
      for (let i = 0; i < p.length; i += 3) {
        const a = [0, 0, 0],
          b = [0, 0, 0];
        for (let j = 0; j < 3; j++) {
          const v = w[i + j] / 255 / S,
            o = k[i + j] * 12;
          for (let r = 0; r < 3; r++) {
            const e = o + r * 4;
            a[r] += v * ((T[e] * p[i] + T[e + 1] * p[i + 1] + T[e + 2] * p[i + 2]) * g.s + T[e + 3]);
            b[r] += v * (T[e] * n[i] + T[e + 1] * n[i + 1] + T[e + 2] * n[i + 2]);
          }
        }
        // the arms stay as they are, the rest folds at the hips
        if (![0, 1, 2].some(j => k[i + j] > 3 && k[i + j] < 10 && w[i + j] > 90)) seatSkirt(a, b);
        else a[1] -= 0.25;
        const l = Math.hypot(...b) || 1;
        for (let r = 0; r < 3; r++) {
          P[i + r] = Math.round(a[r] / g.s);
          N[i + r] = Math.round((b[r] / l) * 127);
        }
        W[i] = 255;
      }
      return { ...g, p: P, n: N, k: new Uint8Array(k.length), w: W };
    };
  for (let b = 0; b < 16; b++) one[b * 12] = one[b * 12 + 5] = one[b * 12 + 10] = S;
  return { ...shape(m), name: 'sitter', lo: shape(m.lo), m: one, q: null, clips: { sit: 1 } };
}
