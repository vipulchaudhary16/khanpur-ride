// Everything that moves by itself: villagers, animals, traffic, birds, flags.
import { THREE, H, U, C, EXT, keyOf, patch, depthMat, b64, WATER_Y, inside, into, rnd, pick } from './core.js';
import { BODY, Contact } from './look.js';
import { rng } from './mesher.js';
import { paint } from './street.js';
import { baseOf } from './chunk.js';
import { morePoses, sitting } from './pose.js';
import { RICK, CHHAKDO, VAN, PICKUP, rickGeo, chhakdoGeo, vanGeo, pickupGeo } from './auto.js';
import { things } from './yard.js';
const { Vector3: V3, Matrix4, Quaternion, Color } = THREE;
const lin = h => {
  const c = new Color(h);
  return [c.r, c.g, c.b];
};

const geo = (m, extra) => {
  const p = b64(m.p, Int16Array),
    P = new Float32Array(p.length);
  for (let i = 0; i < p.length; i++) P[i] = p[i] * m.s;
  const n = b64(m.n, Int8Array),
    c = P.length / 3,
    N = new Int8Array(c * 4);
  for (let i = 0; i < c; i++) {
    N[i * 4] = n[i * 3];
    N[i * 4 + 1] = n[i * 3 + 1];
    N[i * 4 + 2] = n[i * 3 + 2];
  }
  const g = extra || new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
  g.setAttribute('aC', new THREE.BufferAttribute(b64(m.c, Uint8Array), 4));
  g.setIndex(new THREE.BufferAttribute(m.i.buffer ? m.i : b64(m.i, Uint16Array), 1));
  return g;
};

/* ---------- plainer shapes for further away ---------- */
// puts all corners of one colour that lie in the same small cube together; triangles that vanish are left out.
// P = numbers per corner, tag(i) = what must not be mixed. Gives [new number of each corner, count]
const gather = (P, n, cell, tag) => {
  const at = new Map(),
    to = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(P[i * 3] / cell)},${Math.round(P[i * 3 + 1] / cell)},${Math.round(P[i * 3 + 2] / cell)},${tag(i)}`;
    at.has(k) || at.set(k, at.size);
    to[i] = at.get(k);
  }
  return [to, at.size];
};
const kept = (I, to) => {
  const O = [],
    seen = new Set();
  for (let i = 0; i < I.length; i += 3) {
    const t = [to[I[i]], to[I[i + 1]], to[I[i + 2]]];
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
    const k = [...t].sort((a, b) => a - b).join();
    if (seen.has(k)) continue;
    seen.add(k);
    O.push(...t);
  }
  return O;
};
// a person or animal: the same corners, fewer triangles between them
const thin = (m, cell) => {
  const p = b64(m.p, Int16Array),
    c = b64(m.c, Uint8Array),
    n = p.length / 3,
    P = Float32Array.from(p, v => v * m.s),
    [to, N] = gather(P, n, cell, i => (c[i * 4] >> 6) + ',' + (c[i * 4 + 1] >> 6) + ',' + c[i * 4 + 3]),
    // each group is stood for by the corner nearest to its middle
    M = new Float32Array(N * 4),
    best = new Float32Array(N).fill(1e9),
    who = new Uint16Array(N);
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) M[to[i] * 4 + j] += j < 3 ? P[i * 3 + j] : 1;
  for (let i = 0; i < n; i++) {
    const g = to[i] * 4,
      d = Math.hypot(P[i * 3] - M[g] / M[g + 3], P[i * 3 + 1] - M[g + 1] / M[g + 3], P[i * 3 + 2] - M[g + 2] / M[g + 3]);
    if (d < best[to[i]]) {
      best[to[i]] = d;
      who[to[i]] = i;
    }
  }
  return { ...m, i: Uint16Array.from(kept(b64(m.i, Uint16Array), to), g => who[g]) };
};
// a whole vehicle in one piece
const plainer = (parts, cell) => {
  const list = Object.values(parts),
    n = list.reduce((s, g) => s + g.attributes.position.count, 0),
    P = new Float32Array(n * 3),
    I = [],
    src = [];
  let o = 0;
  for (const g of list) {
    const a = g.attributes;
    for (let i = 0; i < a.position.count; i++) {
      P.set([a.position.getX(i), a.position.getY(i), a.position.getZ(i)], (o + i) * 3);
      src.push([a, i]);
    }
    if (g.index) for (const i of g.index.array) I.push(o + i);
    else for (let i = 0; i < a.position.count; i++) I.push(o + i);
    o += a.position.count;
  }
  const raw = (b, i, j) => b.array[i * b.itemSize + j],
    [to, N] = gather(P, n, cell, i => {
      const [a, k] = src[i];
      return (
        (raw(a.aC, k, 0) >> 6) +
        ',' +
        (raw(a.aC, k, 1) >> 6) +
        ',' +
        raw(a.aC, k, 3) +
        ',' +
        raw(a.aM, k, 2) +
        ',' +
        Math.round(a.normal.getY(k)) +
        ',' +
        Math.round(a.normal.getX(k))
      );
    }),
    Q = new Float32Array(N * 3),
    R = new Float32Array(N * 3),
    C = new Uint8Array(N * 4),
    M = new Uint8Array(N * 3),
    W = new Float32Array(N);
  for (let i = 0; i < n; i++) {
    const g = to[i],
      [a, k] = src[i];
    for (let j = 0; j < 3; j++) Q[g * 3 + j] += P[i * 3 + j];
    R[g * 3] += a.normal.getX(k);
    R[g * 3 + 1] += a.normal.getY(k);
    R[g * 3 + 2] += a.normal.getZ(k);
    if (!W[g]) {
      for (let j = 0; j < 4; j++) C[g * 4 + j] = raw(a.aC, k, j);
      for (let j = 0; j < 3; j++) M[g * 3 + j] = raw(a.aM, k, j);
    }
    W[g]++;
  }
  for (let g = 0; g < N; g++) for (let j = 0; j < 3; j++) Q[g * 3 + j] /= W[g];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Q, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(R, 3));
  g.setAttribute('aC', new THREE.BufferAttribute(C, 4));
  g.setAttribute('aM', new THREE.BufferAttribute(M, 3));
  g.setIndex(kept(I, to));
  g.computeVertexNormals();
  return { body: g };
};

/* ---------- crowds: one draw per kind, bones in a small texture ---------- */
const SKIN = `attribute vec4 aC,aK,aW,iM,iA; attribute vec3 iC1,iC2,iC3; attribute float iS; uniform sampler2D tBone; varying vec3 vC; mat3 sk_; vec3 st_;
void bone_(float f0,float f1,float t){ vec4 R0=vec4(0.),R1=vec4(0.),R2=vec4(0.); for(int i=0;i<3;i++){ float w=i==0?aW.x:i==1?aW.y:aW.z; int x=int((i==0?aK.x:i==1?aK.y:aK.z)+.5)*3; int a=int(f0),b=int(f1); R0+=w*mix(texelFetch(tBone,ivec2(x,a),0),texelFetch(tBone,ivec2(x,b),0),t); R1+=w*mix(texelFetch(tBone,ivec2(x+1,a),0),texelFetch(tBone,ivec2(x+1,b),0),t); R2+=w*mix(texelFetch(tBone,ivec2(x+2,a),0),texelFetch(tBone,ivec2(x+2,b),0),t); }
 float c=cos(iM.w),s=sin(iM.w); mat3 Y=mat3(c,0.,-s,0.,1.,0.,s,0.,c); mat3 B=mat3(R0.x,R1.x,R2.x,R0.y,R1.y,R2.y,R0.z,R1.z,R2.z); sk_=Y*B; st_=Y*(vec3(R0.w,R1.w,R2.w)*iS)+iM.xyz; }`;
const SKB = 'float fr_=fract(uTime*iA.w+iA.z)*iA.y; float f0_=floor(fr_); bone_(iA.x+min(f0_,iA.y-1.),iA.x+mod(f0_+1.,iA.y),fr_-f0_);';
// the movements of one kind, for all its shapes
const moves = m => {
  const q = m.q || b64(m.m, Int16Array),
    bones = m.bones || 16,
    F = q.length / (bones * 12),
    T = new Float32Array(q.length),
    clips = {};
  for (let i = 0; i < q.length; i++) T[i] = q[i] / 8192;
  const t = new THREE.DataTexture(T, bones * 3, F, THREE.RGBAFormat, THREE.FloatType);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  let o = 0;
  for (const [c, l] of Object.entries(m.clips)) {
    clips[c] = [o, l];
    o += l;
  }
  return { t, clips };
};
const WOMEN = ['woman', 'panihari', 'sitter'],
  BEASTS = ['cow', 'buffalo', 'camel', 'goat', 'dog', 'mor'];
class Kind {
  // shade: this one is only seen by the sun
  constructor(scene, kind, m, cap, { t, clips }, shade) {
    const g = geo(m, new THREE.InstancedBufferGeometry()),
      k = b64(m.k, Uint8Array),
      w = b64(m.w, Uint8Array),
      n = k.length / 3,
      K = new Uint8Array(n * 4),
      W = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 3; j++) {
        K[i * 4 + j] = k[i * 3 + j];
        W[i * 4 + j] = w[i * 3 + j];
      }
    g.setAttribute('aK', new THREE.BufferAttribute(K, 4));
    g.setAttribute('aW', new THREE.BufferAttribute(W, 4, true));
    this.at = {};
    for (const [a, s] of [
      ['iM', 4],
      ['iA', 4],
      ['iC1', 3],
      ['iC2', 3],
      ['iC3', 3],
      ['iS', 1],
    ]) {
      const b = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s);
      b.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(a, b);
      this.at[a] = b;
    }
    this.clips = clips;
    this.name = kind;
    const u = { tBone: { value: t }, uKind: { value: WOMEN.includes(kind) ? 1 : BEASTS.includes(kind) ? 2 : 0 } },
      h = {
        key: 'crowd',
        vpars: 'uniform float uTime; varying vec3 vP; varying float vQ;' + SKIN,
        vnormal: SKB + ' objectNormal=normalize(sk_*normal);',
        vbegin:
          'vec3 tc_=aC.a<.5?vec3(1.):aC.a<1.5?iC1:aC.a<2.5?iC2:iC3; vC=pow(aC.rgb/255.,vec3(2.2))*tc_; vP=position; vQ=aC.a; transformed=sk_*(position*iS)+st_;',
        ...BODY,
      };
    this.mesh = new THREE.Mesh(g, patch(new THREE.MeshLambertMaterial(), h, u));
    this.mesh.customDepthMaterial = depthMat(
      { key: 'crowd', vpars: h.vpars.replace(/varying \w+ v[CPQ];/g, ''), vbegin: SKB + ' transformed=sk_*(position*iS)+st_;' },
      u,
    );
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = !!shade;
    this.mesh.receiveShadow = !shade;
    this.mesh.name = 'crowd';
    this.shade = shade;
    if (shade) {
      this.mesh.onBeforeShadow = () => (g.instanceCount = this.n);
      this.mesh.onAfterShadow = () => (g.instanceCount = 0);
    }
    this.mesh.renderOrder = -3;
    this.cap = cap;
    this.n = 0;
    this.g = g;
    scene.add(this.mesh);
  }
  begin() {
    this.n = 0;
  }
  add(a) {
    if (this.n >= this.cap) return;
    const i = this.n++,
      A = this.at,
      c = this.clips[a.clip] || Object.values(this.clips)[0];
    A.iM.array.set([a.x, a.h, -a.y, a.ry], i * 4);
    A.iA.array.set([c[0], c[1], a.ph, a.rate], i * 4);
    A.iC1.array.set(a.c1, i * 3);
    A.iC2.array.set(a.c2, i * 3);
    A.iC3.array.set(a.c3, i * 3);
    A.iS.array[i] = a.s;
    if (this.feet && !a.up_ && a.clip !== 'ride' && a.clip !== 'drive') this.feet.add(this.name, a.x, a.h, a.y, a.ry);
  }
  end() {
    this.g.instanceCount = this.shade ? 0 : this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) for (const k in this.at) this.at[k].needsUpdate = true;
  }
}
const SHIRT = [0x8fa9bd, 0xd9d2c0, 0x9c5a48, 0x6f8a72, 0xbfae78, 0x8a7c93, 0xe6e3da, 0x5d7088, 0xb98a8e, 0x8b979f].map(lin),
  PANT = [0x3a3f52, 0x5a4c3c, 0x2c2d33, 0x6b6354, 0x46536b].map(lin),
  TURB = [0xd23a2a, 0xf2efe6, 0xe58a1f, 0xd8406a, 0xf0c23a, 0xb5281f].map(lin),
  SARI = [0xa82a3c, 0xc4672a, 0x2f7258, 0x743a66, 0xb8456a, 0x35598a, 0xd09c34, 0x862a30, 0x35807f].map(lin);
const CYCLE = {
  man: 1.42,
  dada: 1.12,
  woman: 0.98,
  panihari: 0.98,
  kid: 0.95,
  cow: 1.25,
  buffalo: 1.25,
  camel: 2.1,
  goat: 0.92,
  dog: 0.75,
  mor: 0.55,
};

/* ---------- vehicles ---------- */
export function vehicleMaterial(env) {
  const m = new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: 0.8, side: THREE.DoubleSide });
  return patch(m, {
    key: 'veh',
    vpars: `attribute vec4 aC; attribute vec3 aM; varying vec3 vC,vM,vP; attribute vec3 iT1,iT2; attribute float iL; varying float vL;`,
    vbegin: 'vP=position; vC=pow(aC.rgb/255.,vec3(2.2))*(aC.a<.5?vec3(1.):aC.a<1.5?iT1:iT2); vM=aM; vL=iL;',
    fpars: 'uniform sampler2D uNoise; varying vec3 vC,vM,vP; varying float vL;',
    // road dust: thick low down, thin above, with wiped places
    fmap: `vec2 du_=vec2(vP.z+vP.x*.6,vP.y); float dn_=texture2D(uNoise,du_*.7).r*.6+texture2D(uNoise,du_*2.9).g*.4; float ds_=clamp(smoothstep(.95,.05,vP.y)*(.25+1.1*dn_)*.62+smoothstep(.42,.75,dn_)*.10,0.,.75)*(1.-step(.5,vM.z)); diffuseColor.rgb=mix(vC,vec3(.40,.30,.20),ds_);`,
    frough: 'roughnessFactor=mix(max(vM.x/255.,.16),.95,min(ds_*1.25,1.));',
    fmetal: 'metalnessFactor=vM.y/255.*(1.-ds_);',
    femit: 'if(vM.z>.5) totalEmissiveRadiance+=vM.z<1.5?vec3(1.,.93,.78)*vL*3.:vec3(1.,.05,.03)*vL*1.2;',
  });
}
export function vehicleGeo(m) {
  const G = {};
  for (const [k, v] of Object.entries(m.g)) {
    const g = geo(v),
      c = v.m,
      a = b64(c, Uint8Array);
    g.setAttribute('aM', new THREE.BufferAttribute(a, 3));
    if (m.name === 'tractor' && k === 'body') {
      // the steering wheel was drawn along its column; here it is turned square to it
      const P = g.attributes.position,
        N = g.attributes.normal;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i),
          y = P.getY(i) - 1.41,
          z = P.getZ(i) - 0.01;
        if (Math.abs(x) < 0.019 || Math.hypot(x, y, z) > 0.23 || Math.abs(y + z) > 0.09) continue;
        P.setXYZ(i, x, 1.41 + z, 0.01 - y);
        N.setXYZ(i, N.getX(i), N.getZ(i), -N.getY(i));
      }
    }
    G[k] = g;
  }
  return G;
}
const WHEEL = {
  // wheel centre and radius, used to spin them
  bike: { rear: [0, 0.305, -0.62, 0.305], front: [0, 0.305, 0.66, 0.305], steer: null },
  scooter: { rear: [0, 0.228, -0.6, 0.228], front: [0, 0.235, 0.64, 0.235], steer: null },
  tractor: { fl: [0.56, 0.36, 1.12, 0.36], fr: [-0.56, 0.36, 1.12, 0.36], rl: [0.68, 0.7, -0.55, 0.7], rr: [-0.68, 0.7, -0.55, 0.7] },
  trolley: { l: [0.82, 0.42, -0.25, 0.42], r: [-0.82, 0.42, -0.25, 0.42] },
  cart: { l: [0.8, 0.4, -0.25, 0.4], r: [-0.8, 0.4, -0.25, 0.4] },
  jeep: { fl: [0.765, 0.365, 1.22, 0.365], fr: [-0.765, 0.365, 1.22, 0.365], rl: [0.765, 0.365, -1.18, 0.365], rr: [-0.765, 0.365, -1.18, 0.365] },
  car: { fl: [0.715, 0.295, 1.18, 0.295], fr: [-0.715, 0.295, 1.18, 0.295], rl: [0.715, 0.295, -1.18, 0.295], rr: [-0.715, 0.295, -1.18, 0.295] },
  bus: { fl: [1.135, 0.5, 2.85, 0.5], fr: [-1.135, 0.5, 2.85, 0.5], rl: [1.135, 0.5, -2.75, 0.5], rr: [-1.135, 0.5, -2.75, 0.5] },
  truck: {
    fl: [1.08, 0.5, 2.75, 0.5],
    fr: [-1.08, 0.5, 2.75, 0.5],
    rl: [1.08, 0.5, -1.9, 0.5],
    rr: [-1.08, 0.5, -1.9, 0.5],
    sl: [1.08, 0.5, -3, 0.5],
    sr: [-1.08, 0.5, -3, 0.5],
  },
  rick: RICK,
  chhakdo: CHHAKDO,
  van: VAN,
  pickup: PICKUP,
};
const PAINTS = {
    car: [0xd9dadb, 0x9aa0a6, 0x7c1f22, 0x2d4a72, 0xf1f1ee, 0x555a60],
    jeep: [0xf4f4f1, 0xeeeeea, 0x8d9296, 0xf4f4f1],
    bike: [0x15151a, 0x7d1414, 0x1c2c4d, 0x15151a],
    scooter: [0xd8dadd, 0x7a1c22, 0x2f4d7a, 0x4a4d52],
    tractor: [0xb3201a, 0x1d4e9c, 0xb3201a, 0x1f6b35],
    trolley: [0x1f4f96, 0x9c3a1a, 0x2d6a3f],
    bus: [0xe6dfcb],
    truck: [0xd9741a, 0xc23b22, 0xd8b23a],
    cart: [0xffffff],
    rick: [0x1c1c1f, 0x2c7a3c, 0x1c1c1f, 0x2c7a3c, 0x24406e],
    chhakdo: [0xa3201c, 0x1d4e9c, 0x1f6b35, 0xc7571a],
    van: [0xf3f3ef, 0xf3f3ef, 0xecebe5, 0xf3f3ef, 0xb9bdc1],
    pickup: [0xf4f4f0, 0xecebe5, 0xf4f4f0],
  },
  SECOND = { bus: 0xb23a1e, truck: 0x23508f, bike: 0x8f1d1d, rick: 0xeeb01e, chhakdo: 0xe8b83a },
  // how many of each can be drawn at once
  CAP = { bike: 46, scooter: 26, rick: 18, chhakdo: 10, tractor: 12, trolley: 10, truck: 10, bus: 9, car: 14, jeep: 14, cart: 5, van: 18, pickup: 12 };
class Fleet {
  // instanced vehicles: in full with turning wheels close by, plainer and in one piece further off, and one that only the sun sees
  constructor(scene, models, mat, more, q) {
    this.k = {};
    this.far = q.vehicles; // where the plainer shapes begin
    this.shade = q.span * 1.6 + 6;
    for (const [name, G] of [...models.map(m => [m.name, vehicleGeo(m)]), ...Object.entries(more)]) {
      const cap = CAP[name] || 12,
        big = name === 'bus' || name === 'truck' ? 1.6 : 1,
        mid = plainer(G, 0.07 * big);
      this.k[name] = [
        [G, Math.ceil(cap * 0.6)],
        [mid, cap],
        [plainer(G, 0.2 * big), cap],
        [q.shadow > 1024 ? mid : plainer(G, 0.12 * big), cap, 1],
      ].map(([G, cap, shade]) => this.level(scene, G, mat, cap, shade));
    }
    this.M = new Matrix4();
    this.W = new Matrix4();
    this.R = new Matrix4();
    this.Q = new Quaternion();
    this.E = new THREE.Euler(0, 0, 0, 'YXZ');
    this.one = new V3(1, 1, 1);
    this.p = new V3();
  }
  level(scene, G, mat, cap, shade) {
    const parts = {},
      K = { parts, n: 0, G, cap, shade };
    for (const [n, g] of Object.entries(G)) {
      const T1 = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3),
        T2 = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3),
        Lt = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1),
        gi = g.clone();
      gi.setAttribute('iT1', T1);
      gi.setAttribute('iT2', T2);
      gi.setAttribute('iL', Lt);
      const q = new THREE.InstancedMesh(gi, mat, cap);
      q.name = 'veh';
      q.renderOrder = -3;
      q.castShadow = !!shade;
      q.receiveShadow = !shade;
      q.frustumCulled = false;
      q.count = 0;
      if (shade) {
        q.onBeforeShadow = () => (q.count = K.n);
        q.onAfterShadow = () => (q.count = 0);
      }
      scene.add(q);
      parts[n] = { q, T1, T2, Lt };
    }
    return K;
  }
  begin() {
    for (const k in this.k) for (const K of this.k[k]) K.n = 0;
  }
  // d = metres from the eye
  add(kind, v, d) {
    if (d < 90) this.feet?.add(kind, v.x, v.h, v.y, v.ry);
    this.M.compose(this.p.set(v.x, v.h, -v.y), this.Q.setFromEuler(this.E.set(v.pitch || 0, v.ry, v.roll || 0)), this.one);
    const L = this.k[kind];
    this.put(L[d < this.far[0] ? 0 : d < this.far[1] ? 1 : 2], WHEEL[kind] || {}, v);
    if (d < this.shade) this.put(L[3], {}, v);
  }
  put(K, W, v) {
    const i = K.n;
    if (i >= K.cap) return;
    K.n++;
    for (const n in K.parts) {
      const P = K.parts[n],
        w = W[n];
      if (w) {
        this.W.makeTranslation(w[0], w[1], w[2])
          .multiply(this.R.makeRotationX((v.roll_ || 0) / w[3]))
          .multiply(this.R.makeTranslation(-w[0], -w[1], -w[2]));
        this.W.premultiply(this.M);
        P.q.setMatrixAt(i, this.W);
      } else P.q.setMatrixAt(i, this.M);
      P.T1.array.set(v.t1, i * 3);
      P.T2.array.set(v.t2, i * 3);
      P.Lt.array[i] = v.light || 0;
    }
  }
  end() {
    for (const K of Object.values(this.k).flat()) {
      for (const n in K.parts) {
        const P = K.parts[n];
        P.q.count = K.shade ? 0 : K.n;
        P.q.visible = K.n > 0;
        if (K.n) {
          P.q.instanceMatrix.needsUpdate = P.T1.needsUpdate = P.T2.needsUpdate = P.Lt.needsUpdate = true;
        }
      }
    }
  }
}
const tint = (k, i) => {
  const a = PAINTS[k];
  return { t1: lin(a[(i ?? (Math.random() * 99) | 0) % a.length]), t2: lin(SECOND[k] || 0x888888) };
};

/* ---------- who lives where ---------- */
const FIRST = {
    town: ['man', 'man', 'man', 'man', 'woman', 'woman', 'dada', 'kid', 'kid', 'cow', 'dog', 'goat'],
    village: ['man', 'man', 'dada', 'dada', 'woman', 'woman', 'panihari', 'kid', 'kid', 'cow', 'buffalo', 'dog', 'goat'],
    land: ['man', 'dada', 'dada', 'woman', 'panihari', 'cow', 'buffalo', 'man', 'goat'],
  },
  // what drives on each kind of road
  ON = {
    hwy: ['truck', 'truck', 'truck', 'bus', 'bus', 'car', 'car', 'jeep', 'van', 'pickup', 'bike', 'bike', 'bike', 'tractor', 'rick'],
    rural: ['bike', 'bike', 'bike', 'bike', 'tractor', 'tractor', 'jeep', 'pickup', 'van', 'car', 'cart', 'rick', 'chhakdo', 'bus'],
    street: ['bike', 'bike', 'bike', 'bike', 'scooter', 'rick', 'rick', 'rick', 'chhakdo', 'car', 'van', 'tractor', 'cart'],
    lane: ['bike', 'bike', 'bike', 'scooter', 'rick'],
  },
  TOP = { truck: 14.5, bus: 16, car: 20, jeep: 18.5, bike: 15, scooter: 12, tractor: 6.4, rick: 11.5, chhakdo: 10.5, cart: 1.35, van: 17, pickup: 16 },
  LIMIT = { hwy: 1, rural: 0.82, village: 0.55, cc: 0.42, lane: 0.33, dirt: 0.4 },
  WIDE = {
    truck: 1.25,
    bus: 1.25,
    tractor: 0.95,
    car: 0.9,
    jeep: 0.9,
    cart: 0.9,
    rick: 0.72,
    chhakdo: 0.8,
    bike: 0.45,
    scooter: 0.45,
    van: 0.86,
    pickup: 0.92,
  },
  LONG = { truck: 4.2, bus: 5, tractor: 3.2, car: 2.1, jeep: 2.2, cart: 3.2, rick: 1.4, chhakdo: 1.7, bike: 1, scooter: 0.9, van: 1.85, pickup: 2.45 };
// the narrowest road each kind drives on; the lanes of a bazaar are left to what is small
const needs = (kind, bazaar) =>
    WIDE[kind] > 1 ? 5.5 : WIDE[kind] < 0.5 ? 0 : WIDE[kind] < 0.85 ? 3.2 : !bazaar && (kind === 'tractor' || kind === 'cart') ? 3.5 : 4.3,
  // how far from the middle of the road the traffic keeps; beside a narrow kerb in the middle of its own half
  lane = r => (r.mw ? (r.w / 2 + r.mw) / 2 : Math.min(r.w * 0.25, 2.4)),
  kindOfRoad = r => (r.k === 'hwy' ? 'hwy' : r.k === 'rural' || r.k === 'dirt' ? 'rural' : r.k === 'lane' ? 'lane' : 'street'),
  HOME = new Set(['ghar', 'juno', 'pucca', 'tiled', 'tall', 'kuti', 'flats']);

// half the width and half the length that a parked vehicle, a person and an animal take
const ROOM = { bike: [0.36, 1.02], scooter: [0.34, 0.92], car: [0.86, 2.05], jeep: [0.92, 2.05], tractor: [1.0, 1.75], trolley: [1.0, 1.9] },
  SIZE = {
    man: [0.27, 0.24],
    dada: [0.27, 0.24],
    woman: [0.27, 0.26],
    kid: [0.2, 0.2],
    dog: [0.16, 0.42],
    goat: [0.18, 0.44],
    cow: [0.36, 1.08],
    buffalo: [0.42, 1.2],
    mor: [0.2, 0.45],
  },
  d0_ = (a, e) => Math.abs(a.x - e.x) + Math.abs(a.y - e.y);
export class Life {
  // from place.js of the village: zone(x, y) = what kind of place that is, people(life, data) puts everybody at its landmarks
  constructor(scene, data, models, roads, town, env, q, { zone, people, ALWAYS }) {
    Object.assign(this, { scene, roads, q, data, town, zone, roost: data.b.filter(b => ALWAYS.includes(b.t)) }); // pigeons circle round the high landmarks
    this.K = {};
    morePoses(models.crowd);
    if (!models.crowd.some(m => m.name === 'sitter')) models.crowd.push(sitting(models.crowd.find(m => m.name === 'woman')));
    const caps = { sitter: 14, man: 60, rider: 2, dada: 34, woman: 34, panihari: 10, kid: 26, cow: 40, buffalo: 34, camel: 6, goat: 30, dog: 12, mor: 8 };
    // each kind in four shapes: close by, a little further, far off, and the one that throws the shadow
    this.Q = {};
    this.Z = {};
    this.D = {};
    for (const m of models.crowd) {
      const c = caps[m.name] || 16,
        b = moves(m),
        small = thin(m.lo, m.name === 'dog' || m.name === 'goat' || m.name === 'mor' ? 0.07 : 0.1);
      this.K[m.name] = new Kind(scene, m.name, m, Math.ceil(c * 0.6), b);
      this.Q[m.name] = new Kind(scene, m.name, m.lo, c, b);
      this.Z[m.name] = new Kind(scene, m.name, small, c, b);
      this.D[m.name] = new Kind(scene, m.name, small, c, b, true);
    }
    this.vmat = vehicleMaterial(env);
    this.fleet = new Fleet(scene, models.vehicles, this.vmat, { rick: rickGeo(), chhakdo: chhakdoGeo(), van: vanGeo(), pickup: pickupGeo() }, q);
    // soft shade where feet and wheels touch the ground
    this.feet = this.fleet.feet = new Contact(scene, q.ao ? 0.42 : 0.6);
    for (const k in this.K) this.K[k].feet = this.Q[k].feet = this.feet;
    this.A = []; // people and animals that walk, or stand at one fixed place
    this.V = []; // traffic
    this.sq = new Map(); // 80 m square -> who stands there and what is parked there
    this.still = []; // the parked vehicles close by, as things to bump into
    this.stuff = new Map(); // 80 m square -> the things in its yards and streets
    for (const t of things(data)) {
      const k = keyOf(t.x, t.y);
      this.stuff.has(k) || this.stuff.set(k, []);
      this.stuff.get(k).push(t);
    }
    this.parked = []; // vehicles at the landmarks
    this.near = [];
    this.walkers = [];
    this.landmarks(data);
    people(this, data);
    this.birds(scene);
    this.flag(scene, town.flags);
    for (let i = 0; i < q.cars; i++) this.V.push({ x: 1e9, y: 1e9, d: 1e9, off: 1, v: 0, kind: 'bike', road: null, ...tint('bike'), roll_: 0 });
    for (let i = 0; i < q.people; i++) {
      const a = this.agent('man', { x: 1e9, y: 1e9, wk: 1, out: 1 });
      this.walkers.push(a);
      this.A.push(a);
    }
  }
  /* ---------- people at the landmarks ---------- */
  landmarks(data) {
    const bl = t => data.b.filter(b => b.t === t),
      loc = this.loc;
    for (const te of bl('temple'))
      this.wait(te, [
        ['woman', -3.6, 8.4, 3.1],
        ['dada', -2.4, 7.9, 3],
        ['man', 2.3, 8.4, 3.3],
        ['woman', 3.5, 7.9, 3.1],
        ['dada', -6, te.d / 2 + 1.6, 0.3],
        ['woman', 5.4, te.d / 2 + 1.9, 2.8],
      ]);
    for (const te of [...bl('mandir'), ...bl('dehri')])
      this.wait(te, [
        ['dada', -2.1, te.d / 2 + 2.2, 3],
        ['woman', 2.3, te.d / 2 + 2.7, 3.2],
      ]);
    for (const pg of bl('panchayat')) {
      for (let i = 0; i < 4; i++) this.put(i === 1 ? 'man' : 'dada', ...loc(pg, -1.25 + i * 0.85, pg.d / 2 + 0.72), pg.r + rnd(-0.35, 0.35), 'sit');
      this.put('man', ...loc(pg, -2.6, pg.d / 2 + 1.8), pg.r + 0.6, 'stand');
      this.park('bike', ...loc(pg, 7.2, pg.d / 2 + 0.9), pg.r + 1.3, 1);
    }
    for (const bs of bl('shelter')) {
      for (let i = 0; i < 3; i++) this.put(i === 1 ? 'dada' : 'man', ...loc(bs, -2.9 + i * 1.2, -bs.d / 2 + 0.75), bs.r, 'sit', { up: 0.32 });
      this.put('woman', ...loc(bs, -0.6, bs.d / 2 + 1.6), bs.r, 'stand');
      this.put('dada', ...loc(bs, 0.95, bs.d / 2 + 4.2), bs.r - 0.35, 'sit', { up: 0.2 }); // on the bench under the tree
    }
    for (const [k, x, y] of data.herd || []) {
      if (k === 'wade') {
        // cooling off: only head and back above the water
        this.put('buffalo', x, y, rnd(0, 6.28), 'stand', { up: 0.01, s: rnd(0.92, 1.05), rate: 0.06 }).h = WATER_Y - rnd(0.72, 1.02);
        continue;
      }
      const n = k === 'buff' ? 'buffalo' : k,
        grazes = (n === 'cow' || n === 'buffalo') && Math.random() < 0.4;
      this.put(n, x, y, rnd(0, 6.28), grazes ? 'graze' : 'stand', { s: rnd(0.9, 1.05) });
    }
    // cattle in the sheds: side by side, heads to the open front
    this.town.cattle.slice(0, 90).forEach(([x, y, ry, shed], i) => {
      for (let k = 0; k < 1 + (i % 3 === 0); k++)
        this.put(
          i % 5 < 3 ? 'buffalo' : 'cow',
          x + Math.cos(ry) * (k * 1.45 - 0.4),
          y + Math.sin(ry) * (k * 1.45 - 0.4),
          ry + rnd(-0.16, 0.16),
          i % 2 ? 'stand' : 'graze',
          { s: rnd(0.86, 1.0), in: shed },
        );
    });
  }
  // somebody with goats, s metres along a road
  shepherd(road, s, goats) {
    this.walker('dada', road, s, { lat: 0, speed: 0.75, dir: 1, tag: 'shep' });
    for (let i = 0; i < goats; i++)
      this.walker('goat', road, s + 2.5 + (i % 6) * 1.15 + rnd(-0.3, 0.3), {
        lat: -1.7 + (i % 4) * 1.1 + rnd(-0.2, 0.2),
        speed: 0.75,
        dir: 1,
        tag: 'shep',
        wob: rnd(0, 6),
      });
  }
  peacock(x, y) {
    this.put('mor', x, y, rnd(0, 6.28), pick(['graze', 'stand', 'walk']), { mor: 1, roam: 1 });
  }
  // people who wait at a building: [who, right, forward, turned by, how they stand, how high, 1 = belongs inside]
  wait(b, list) {
    for (const [k, x, z, a, clip = 'stand', up = 0, inside] of list) this.put(k, ...this.loc(b, x, z), b.r + a, clip, { up, in: inside });
  }
  loc = (b, lx, lz) => [b.x + Math.cos(b.r) * lx + Math.sin(b.r) * lz, b.y + Math.sin(b.r) * lx - Math.cos(b.r) * lz];
  park(kind, x, y, ry, p, list = this.parked) {
    // not where it would leave less than 2.6 m of the lane open
    const h = this.roads.at(x, y);
    if (h) {
      const c = Math.cos(ry),
        s = Math.sin(ry),
        a = WIDE[kind] || 1,
        l = kind === 'tractor' ? 1.9 : LONG[kind] || 1.9;
      let lo = 1e9,
        hi = -1e9;
      for (const [u, v] of [
        [-a, -l],
        [a, -l],
        [-a, l],
        [a, l],
      ]) {
        const { lat } = this.roads.seg(h.r, h.i, x + c * u + s * v, y + s * u - c * v);
        lo = Math.min(lo, lat);
        hi = Math.max(hi, lat);
      }
      const half = h.r.w / 2;
      if (Math.max(half + Math.min(lo, half), half - Math.max(hi, -half)) < Math.min(2.6, h.r.w - 0.4)) return;
    }
    list.push({ kind, x, y, ry, h: this.roads.ground(x, y).y, ...tint(kind, p), roll: kind === 'bike' || kind === 'scooter' ? 0.13 : 0 });
  }
  /* ---------- people at ordinary doors: the same ones every time you come by ---------- */
  folk(k) {
    const o = { a: [], p: [] },
      H = this.town.houses,
      loc = this.loc,
      clear = (x, y, m) => {
        const e = this.roads.at(x, y);
        return !e || e.e > m;
      },
      put = (t, b, x, z, a, clip, h, more) => {
        const p = loc(b, x, z),
          [X, Y] = h === undefined && clip !== 'sit' ? this.beside(...p, 0.12) : p,
          c = this.agent(t, { x: X, y: Y, ry: b.r + a, clip, rate: 0.16, fix: 1, ...more });
        c.h = h ?? this.roads.ground(X, Y).y;
        o.a.push(c);
      };
    for (let i = H.from[k], n = i + H.count[k]; i < n; i++) {
      const b = H.get(i),
        r = rng(b.s * 31 + 7),
        w = b.w / 2,
        d = b.d / 2,
        one = L => L[(r() * L.length) | 0],
        farm = b.zone === 'farm';
      if (b.t === 'dukan') {
        const c = paint(b);
        if (!c.shut) {
          if (r() < 0.62)
            put(
              r() < 0.75 ? 'man' : 'dada',
              b,
              -w + 0.7 + r() * Math.max(0.1, b.w - 2),
              d - 1.42,
              (r() - 0.5) * 0.7,
              'stand',
              baseOf(b) + 0.22 + c.q * 0.25 + (b.k === 'kapad' ? 0.3 : 0),
            );
          const busy = b.k === 'cha' ? 3 : b.k === 'farsan' || b.k === 'shak' || b.k === 'kirana' ? 2 : 1;
          if (b.free > 1)
            for (let j = 0; j < busy; j++) {
              if (r() > 0.42) continue;
              const x = (r() - 0.5) * (b.w - 0.9),
                z = d + 0.85 + r() * Math.min(1, b.free - 0.9),
                [X, Y] = loc(b, x, z);
              if (clear(X, Y, -0.5))
                put(
                  one(b.k === 'shak' || b.k === 'kapad' || b.k === 'vasan' ? ['woman', 'woman', 'man'] : ['man', 'man', 'dada', 'woman', 'kid']),
                  b,
                  x,
                  z,
                  r() < 0.75 ? Math.PI + (r() - 0.5) : r() * 6,
                  'stand',
                );
            }
        }
        if (b.free > 1.9 && r() < 0.34) {
          const x = (r() < 0.5 ? -1 : 1) * (w - 0.6),
            z = d + 1.35 + r() * 0.3,
            [X, Y] = loc(b, x, z);
          if (clear(X, Y, 0.15)) this.park(r() < 0.65 ? 'bike' : 'scooter', X, Y, b.r + (r() < 0.5 ? 1 : -1) * (1.2 + r() * 0.5), (r() * 9) | 0, o.p);
        }
      } else if (HOME.has(b.t)) {
        if (b.free > 0.9 && r() < (farm ? 0.17 : 0.11)) {
          const x = (r() - 0.5) * w,
            z = d + 0.9 + r() * Math.min(1.5, b.free - 0.6),
            [X, Y] = loc(b, x, z);
          if (clear(X, Y, 0)) put(one(['dada', 'woman', 'kid', 'man', 'woman', 'kid']), b, x, z, (r() - 0.5) * 2, 'stand');
        }
        if (b.free > 2 && r() < 0.17) {
          const x = (r() < 0.5 ? -1 : 1) * (w - 0.9),
            [X, Y] = loc(b, x, d + 1.3);
          if (clear(X, Y, 0.2)) this.park(r() < 0.6 ? 'bike' : 'scooter', X, Y, b.r + 1.25 + r() * 0.4, (r() * 9) | 0, o.p);
        } else if (b.free > 4.4 && r() < (farm ? 0.09 : 0.06)) {
          const [X, Y] = loc(b, (r() - 0.5) * Math.max(0, w - 1.5), d + 2.6);
          if (clear(X, Y, 1.2))
            this.park(
              farm ? one(['tractor', 'tractor', 'pickup', 'chhakdo']) : one(['car', 'jeep', 'van', 'rick']),
              X,
              Y,
              b.r + 1.5 + r() * 0.2,
              (r() * 9) | 0,
              o.p,
            );
        }
        if (farm && b.free > 3.4 && b.yard && r() < 0.3) {
          const x = -w + 0.6 + r() * 1.5,
            [X, Y] = loc(b, x, d + 2.9);
          if (clear(X, Y, 1)) put(r() < 0.6 ? 'buffalo' : 'cow', b, x, d + 2.9, r() * 6.28, r() < 0.5 ? 'stand' : 'graze', undefined, { rate: 0.09 });
        }
      } else if (b.t === 'market') {
        const cows = b.zone === 'gaushala',
          n = cows ? Math.min(9, Math.round((b.w * b.d) / 40)) : 2;
        for (let j = 0; j < n; j++)
          put(
            cows ? (r() < 0.8 ? 'cow' : 'buffalo') : one(['man', 'dada']),
            b,
            (r() - 0.5) * (b.w - 2.5),
            (r() - 0.5) * (b.d - 2.5),
            r() * 6.28,
            r() < 0.5 ? 'stand' : cows ? 'graze' : 'stand',
            undefined,
            cows ? { rate: 0.09, s: 0.8 + r() * 0.25 } : {},
          );
        if (!cows && r() < 0.4) this.park('tractor', ...loc(b, w * 0.5, d + 2.6), b.r + 1.57, 0, o.p);
      } else if (b.t === 'arcade') {
        // customers in the gallery and before it, motorcycles in a row
        for (let j = 0; j < 4; j++)
          if (r() < 0.8) put(one(['man', 'man', 'dada', 'woman']), b, (r() - 0.5) * (b.w - 2), d - 0.8, r() * 6.28, 'stand', baseOf(b) + 0.16);
        if (b.free > 3)
          for (let x = -w + 0.8; x < w - 0.8; x += 0.85 + r() * 0.3) {
            const [X, Y] = loc(b, x, d + 1.7 + r() * 0.3);
            if (r() < 0.72 && o.p.length < 16 && clear(X, Y, 0.5))
              this.park(r() < 0.7 ? 'bike' : 'scooter', X, Y, b.r + 0.35 + (r() - 0.5) * 0.2, (r() * 9) | 0, o.p);
          }
      } else if (b.t === 'godown') {
        if (b.free > 5 && r() < 0.24) {
          const [X, Y] = loc(b, 0, d + 3);
          if (clear(X, Y, 1.6)) this.park(r() < 0.6 ? 'truck' : 'tractor', X, Y, b.r + 1.57, (r() * 9) | 0, o.p);
        }
      } else if ((b.t === 'patra' || b.t === 'shed') && farm) {
        for (let j = 0; j < 2; j++)
          if (r() < 0.5)
            put(
              r() < 0.65 ? 'buffalo' : 'cow',
              b,
              (j - 0.5) * w,
              b.t === 'shed' ? -0.1 : d + 1.4,
              b.t === 'shed' ? (r() - 0.5) * 0.32 : r() * 6.28,
              r() < 0.5 ? 'stand' : 'graze',
              undefined,
              {
                rate: 0.09,
                s: 0.85 + r() * 0.2,
              },
            );
      }
    }
    for (const t of this.stuff.get(k) || []) this.busy(t, put, clear, o.p);
    return o;
  }
  /* ---------- cattle at their manger, sellers at their carts, elders under the tree ---------- */
  busy(t, put, clear, parked) {
    const r = rng(t.i * 57 + t.q),
      one = L => L[(r() * L.length) | 0],
      g = this.roads.ground(t.x, t.y).y,
      beast = (k, x, z, a, clip) =>
        put(k, t, x, z, a, clip || (r() < 0.5 ? 'stand' : 'graze'), undefined, { rate: 0.09, s: k === 'goat' ? 0.8 + r() * 0.3 : 0.86 + r() * 0.2 }),
      stand = (k, x, z, a, m = -0.6) => clear(...this.loc(t, x, z), m) && put(k, t, x, z, a, 'stand');
    switch (t.k) {
      case 'tie': {
        const n = 1 + (t.q % 5 > 1) + (t.q % 7 > 4);
        for (let i = 0; i < n; i++)
          beast(
            r() < 0.66 ? 'buffalo' : 'cow',
            (i - (n - 1) / 2) * 0.95 + (r() - 0.5) * 0.15,
            0.25 + r() * 0.2,
            Math.PI + (r() - 0.5) * 0.35,
            r() < 0.65 ? 'graze' : 'stand',
          );
        break;
      }
      case 'chhapri':
        for (let i = 0; i < 1 + (t.q % 3 > 0); i++)
          beast(r() < 0.66 ? 'buffalo' : 'cow', (i ? 0.95 : -0.9) + (r() - 0.5) * 0.3, 0.55, Math.PI + (r() - 0.5) * 0.3, r() < 0.65 ? 'graze' : 'stand');
        break;
      case 'cattle': {
        const n = 1 + (t.q % 3),
          k = t.q % 4 ? 'cow' : 'buffalo';
        for (let i = 0; i < n; i++) beast(k, (i - 1) * 1.7 + r(), (r() - 0.5) * 2.4, r() * 6.28);
        break;
      }
      case 'goats':
        for (let i = 0; i < 3 + (t.q % 3); i++)
          beast('goat', Math.cos(i * 1.6 + t.q) * (0.8 + r() * 0.7), Math.sin(i * 1.6 + t.q) * (0.8 + r() * 0.7), r() * 6.28);
        break;
      case 'laari':
        if (r() < 0.9) put(r() < 0.75 ? 'man' : 'dada', t, (r() - 0.5) * 0.8, -1.0, (r() - 0.5) * 0.5, 'stand');
        for (let i = 0; i < 2; i++)
          if (r() < 0.45)
            stand(one(['woman', 'man', 'man', 'woman', 'kid', 'dada']), (i - 0.5) * 1.1 + (r() - 0.5) * 0.3, 1.05 + r() * 0.25, Math.PI + (r() - 0.5) * 0.7);
        break;
      case 'umbrella':
        put(r() < 0.6 ? 'dada' : 'man', t, -0.15, -0.62, (r() - 0.5) * 0.4, 'sit');
        if (r() < 0.55) stand(one(['woman', 'woman', 'man']), (r() - 0.5) * 1.1, 1.05, Math.PI + (r() - 0.5) * 0.6);
        break;
      case 'otlo': {
        const n = 1 + (t.q % 4),
          R = 1.62 + (t.q % 3) * 0.3;
        for (let i = 0; i < n; i++) {
          const a = i * 0.62 + r() * 0.2 + t.q;
          put(r() < 0.72 ? 'dada' : 'man', t, Math.sin(a) * R, Math.cos(a) * R, a, 'sit', g + 0.46);
        }
        if (r() < 0.5) stand(one(['man', 'dada']), Math.sin(t.q + 0.4) * (R + 1.5), Math.cos(t.q + 0.4) * (R + 1.5), t.q + 0.4 + Math.PI);
        break;
      }
      case 'bench':
        if (r() < 0.42) put(r() < 0.6 ? 'dada' : 'man', t, (r() - 0.5) * 0.9, -0.02, (r() - 0.5) * 0.4, 'sit', g + 0.46);
        break;
      case 'khatlo':
        if (r() < 0.24) put('dada', t, 0, (r() - 0.5) * 0.9, r() < 0.5 ? 1.57 : -1.57, 'sit', g + 0.41);
        break;
      case 'chulo':
      case 'tub':
      case 'line':
      case 'cakes':
        if (r() < 0.2) stand('woman', (r() - 0.5) * 0.8, 0.95, Math.PI + (r() - 0.5));
        break;
      case 'pump':
        if (r() < 0.6) stand('woman', 0.45, -1.0, 0.3);
        if (r() < 0.4) stand('kid', -0.6, 1.0, 2.8);
        break;
      case 'cricket': {
        // batsman, keeper, bowler and the field
        const P = [
          [0.35, -7.2, 0.2],
          [0.05, -9.6, 0],
          [0.4, 6.3, Math.PI],
          [-1.1, 8.3, Math.PI],
          [6.5, -2, 4.4],
          [-7, 1.5, 1.9],
          [3.5, 10, 3.5],
          [-4.5, -8, 0.9],
        ];
        P.slice(0, 6 + (t.q % 3)).forEach(([x, z, a]) => put('kid', t, x, z, a + (r() - 0.5) * 0.4, 'stand'));
        break;
      }
      case 'litter':
      case 'bin':
        if (r() < 0.22) beast(r() < 0.5 ? 'dog' : 'cow', 0.6, 0.9, r() * 6.28);
        break;
      case 'trolley':
        this.park('trolley', t.x, t.y, t.r, t.q, parked);
        break;
      case 'stall':
        put(r() < 0.7 ? 'man' : 'dada', t, 0.6 + r(), -0.75, (r() - 0.5) * 0.6, 'stand');
        for (let i = 0; i < 3; i++)
          if (r() < 0.7) stand(one(['man', 'man', 'woman', 'dada', 'kid']), -1.6 + i * 1.5 + (r() - 0.5) * 0.4, 1.9 + r() * 0.4, Math.PI + (r() - 0.5) * 0.9);
        break;
      case 'trough':
        for (let i = 0; i < 2; i++) beast(i ? 'cow' : 'buffalo', -0.8 + i * 1.5, 1.75, Math.PI + (r() - 0.5) * 0.3, 'graze');
        break;
      case 'van':
      case 'pickup':
      case 'car':
      case 'jeep':
      case 'bike':
      case 'scooter':
      case 'rick':
      case 'chhakdo':
      case 'tractor':
      case 'truck':
        this.park(t.k, t.x, t.y, t.r, t.q, parked);
        break;
      case 'vehicle':
        this.park(one(['car', 'van', 'pickup', 'rick', 'chhakdo', 'tractor', 'truck', 'bike', 'jeep', 'van', 'scooter']), t.x, t.y, t.r, t.q, parked);
        break;
    }
  }
  // one more kind of body, drawn once: the person you are
  cast(m) {
    if (this.K[m.name]) return;
    const b = moves(m);
    this.K[m.name] = new Kind(this.scene, m.name, m, 1, b);
    this.D[m.name] = new Kind(this.scene, m.name, m, 1, b, true);
    this.Q[m.name] = this.Z[m.name] = { begin() {}, end() {}, add() {} };
  }
  agent(k, o) {
    return {
      k,
      x: 0,
      y: 0,
      h: 0,
      ry: 0,
      clip: 'stand',
      ph: Math.random(),
      rate: 0.25,
      s: k === 'cow' || k === 'buffalo' ? rnd(0.94, 1.06) : k === 'kid' ? rnd(0.86, 1.12) : k === 'goat' ? rnd(0.8, 1.1) : rnd(0.95, 1.05),
      c1: k === 'dada' ? pick(TURB) : k === 'kid' ? pick(SARI) : k === 'woman' || k === 'panihari' ? pick(SARI) : pick(SHIRT),
      c2: k === 'man' ? pick(PANT) : pick(SARI),
      c3: pick(SARI),
      ...o,
    };
  }
  // nobody waits in the lane itself: to its edge, at least m metres off it
  beside(x, y, m = 0.4) {
    const h = this.roads.at(x, y);
    if (!h || h.e >= m) return [x, y];
    const n = (m - h.e) * Math.sign(h.lat || 1);
    return [x + h.dy * n, y - h.dx * n];
  }
  put(k, x, y, ry, clip, o = {}) {
    if (!o.up && !o.in && !o.roam && clip !== 'sit') [x, y] = this.beside(x, y);
    const a = this.agent(k, { x, y, ry, clip, rate: clip === 'graze' ? 0.09 : 0.16, ...o });
    a.h = this.roads.ground(x, y).y + (o.up || 0);
    a.fix = 1;
    if (k === 'mor' && clip === 'walk') a.rate = 0.7;
    this.A.push(a);
    return a;
  }
  // nothing stands inside something else: parked vehicles, people and animals step aside to the nearest free place.
  // `in` = somebody who belongs inside (the shopkeeper, cattle in their shed)
  settle(S) {
    this.solids = S;
    const box = (o, [w, d]) => ({ x: o.x, z: -o.y, c: Math.cos(o.ry), s: Math.sin(o.ry), w, d }),
      done = [],
      lane = (o, l) => {
        // how far the middle line of a vehicle reaches over the edge of a road
        let m = 0;
        for (const q of [-l, 0, l]) {
          const h = this.roads.at(o.x + Math.sin(o.ry) * q, o.y - Math.cos(o.ry) * q);
          if (h) m = Math.max(m, -h.e);
        }
        return m;
      },
      place = (o, size, foot, turns) => {
        const e0 = lane(o, size[1]),
          x = o.x,
          y = o.y,
          ry = o.ry;
        for (let r = 0; r < 4.5; r += 0.3)
          for (let i = 0; i < (r ? 14 : 1); i++)
            for (const t of turns) {
              const a = i * 0.449 + r;
              Object.assign(o, { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, ry: ry + t });
              if (S.depth({ ...o, w: size[0], d: size[1] }, foot) > 0.01) continue;
              if (r && lane(o, size[1]) > Math.max(0, e0) + 0.05) continue;
              const b = box(o, size);
              if (done.some(q => Math.abs(q.x - b.x) + Math.abs(q.z - b.z) < 7 && into(q, b) > 0)) continue;
              o.h += this.roads.ground(o.x, o.y).y - this.roads.ground(x, y).y;
              done.push(b);
              return true;
            }
        Object.assign(o, { x, y, ry });
        return false;
      };
    this.parked = this.parked.filter(p => place(p, ROOM[p.kind] || ROOM.bike, 0, [0, 0.25, -0.25]));
    const sat = a => a.up || a.in || a.clip === 'sit';
    for (const a of this.A) if (a.fix && sat(a)) done.push(box(a, SIZE[a.k] || SIZE.man));
    this.A = this.A.filter(a => !a.fix || sat(a) || place(a, SIZE[a.k] || SIZE.man, 1, a.k === 'cow' || a.k === 'buffalo' ? [0, 0.5, -0.5, 1, -1, 1.57] : [0]));
  }
  // a vehicle that is on no road; `move` puts it where it belongs, 'day' = not at night
  free(kind, o) {
    const v = { kind, v: 0, s: 0, dir: 1, ...tint(kind, o.p), roll_: 0, x: 0, y: 0, h: 0, ry: 0, d: 999, ...o };
    if (kind === 'tractor') v.man = this.agent('dada', { clip: 'drive' });
    this.V.push(v);
    return v;
  }
  pace(k) {
    return k === 'kid'
      ? rnd(1.0, 1.4)
      : k === 'dada'
        ? rnd(0.7, 0.95)
        : k === 'cow' || k === 'buffalo'
          ? 0.5
          : k === 'dog'
            ? 0.95
            : k === 'goat'
              ? 0.6
              : rnd(0.85, 1.25);
  }
  // how far from the middle of the road somebody walks; inside the lane where houses stand close to it
  side(road) {
    const hw = road.w / 2,
      far = road.k === 'hwy' || road.k === 'rural' ? rnd(hw + 0.5, hw + 1.5) : rnd(hw * 0.4, hw - 0.1);
    return Math.random() < 0.8 ? far : -far;
  }
  walker(k, road, s, o = {}) {
    const sp = o.speed || this.pace(k),
      a = this.agent(k, {
        road,
        s_: s,
        dir: o.dir || (Math.random() < 0.5 ? 1 : -1),
        sp,
        lat: o.lat ?? this.side(road),
        clip: 'walk',
        rate: sp / (CYCLE[k] || 1),
        wob: o.wob || rnd(0, 6),
        ...o,
      });
    this.A.push(a);
    return a;
  }
  runner(k, x, y, r, i) {
    this.A.push(this.agent(k, { ox: x, oy: y, r, w: ((i % 2 ? 1 : -1) * 2.6) / r, a: i * 1.3, clip: 'run', rate: 1.7, run: 1 }));
  }
  /* ---------- keeping the streets around you alive ---------- */
  // a point on some road between a and b metres from the rider, more often ahead than behind
  spot(e, a, b, ok, tries = 10) {
    const { roads } = this,
      R = roads.cell;
    for (let t = 0; t < tries; t++) {
      if (e.road && !e.road.loop && ok(e.road) && Math.random() < 0.4) {
        // along the road you are on
        const s = e.s + (Math.random() < 0.5 ? 1 : -1) * rnd(a, b);
        if (s > 5 && s < e.road.len - 5) {
          const p = roads.pos(e.road, s, {}),
            d = Math.hypot(p.x - e.x, p.y - e.y);
          if (d > a * 0.8 && d < b * 1.1) return { r: e.road, s };
        }
      }
      const w = Math.random() < 0.65 ? (e.ry || 0) + rnd(-1.2, 1.2) : rnd(0, 6.283),
        d = rnd(a, b),
        x = e.x + Math.sin(w) * d,
        y = e.y - Math.cos(w) * d,
        c = R.get(Math.floor(x / 24) * 4096 + Math.floor(y / 24));
      if (!c) continue;
      const [r, i] = pick(c);
      if (r.loop || !ok(r)) continue;
      const h = roads.seg(r, i, x, y),
        q = roads.pos(r, h.s, {});
      if (Math.hypot(q.x - e.x, q.y - e.y) > a * 0.8) return { r, s: h.s };
    }
    return null;
  }
  // how built-up it is around a point: 0 = open fields, 1 = bazaar
  crowded(x, y) {
    const { houses } = this.town,
      k = keyOf(x, y);
    let n = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) n += houses.count[k + j * EXT.nx + i] || 0;
    return Math.min(1, n / 190);
  }
  zoneAt(x, y) {
    return this.dense < 0.12 ? 'land' : this.zone(x, y) === 'town' ? 'town' : 'village';
  }
  anew(a, h) {
    // the same place in the crowd becomes somebody else, somewhere else
    const k = pick(FIRST[this.zoneAt(a.x, a.y)]),
      o = this.agent(k, { road: h.r, s_: h.s, dir: Math.random() < 0.5 ? 1 : -1, sp: this.pace(k), clip: 'walk', wob: rnd(0, 6) });
    Object.assign(a, o, { rate: o.sp / (CYCLE[k] || 1), lat: this.side(h.r), seen: 0, ex: 0, ey: 0, hail: 0, board: 0, fix: 0, out: 0 });
  }
  roll(v, h, at) {
    const z = kindOfRoad(h.r),
      kind = pick(ON[z].filter(k => h.r.w >= needs(k, this.zone(h.r.p[0][0], h.r.p[0][1]) === 'town')));
    Object.assign(v, {
      kind,
      road: h.r,
      s: h.s,
      dir: Math.random() < 0.5 ? 1 : -1,
      f: rnd(0.85, 1.12),
      sp: 0,
      ...tint(kind),
      roll_: 0,
      o: undefined,
      ry: undefined,
      ex: 0,
      ey: 0,
      off: 0,
      tr: null,
      man: null,
      two: null,
      cam: null,
      pd: undefined,
      stuck: 0,
    });
    if (kind === 'bike' || kind === 'scooter') {
      v.man = this.agent('man', { clip: 'ride' });
      if (Math.random() < 0.4) v.two = this.second(['woman', 'woman', 'man', 'dada'], 'pillion');
    }
    if (kind === 'tractor') {
      v.man = this.agent('dada', { clip: 'drive' });
      if (Math.random() < 0.7) v.tr = { ...tint('trolley'), roll_: 0 };
    }
    if (kind === 'cart') {
      v.man = this.agent('dada', { clip: 'sit' });
      v.cam = this.agent('camel', { clip: 'walk', rate: 1 });
    }
    if (kind === 'rick' || kind === 'chhakdo') {
      v.man = this.agent('man', { clip: 'ride' });
      if (Math.random() < 0.7) v.two = this.second(['woman', 'dada', 'man'], 'sit');
    }
    v.v = this.want(v);
  }
  // somebody who goes along on a seat
  second(who, clip) {
    const a = this.agent(pick(who), { clip });
    if (a.k === 'woman') a.k = 'sitter';
    return a;
  }
  want(v) {
    const r = v.road,
      town = r.k === 'hwy' && this.data.zones?.town && inside(this.data.zones.town, v.x ?? 0, v.y ?? 0),
      most = Math.min(TOP[v.kind], Math.max(TOP[v.kind] * LIMIT[r.k] * (town ? 0.62 : 1), 1.3)) * v.f;
    if (r.loop) return Math.min(most, 4.6 * v.f);
    // slowly up to a circle and away from it
    const rim = r.rim ? Math.min(r.rim & 1 ? v.s : 1e9, r.rim & 2 ? r.len - v.s : 1e9) : 1e9;
    return rim < 40 ? Math.min(most, (4 + rim * 0.22) * v.f) : most;
  }
  // coming up to a circle: whoever is already going round goes first
  yields(v) {
    const r = v.road,
      end = v.dir > 0 ? 1 : 0;
    if (!r.rim || !(r.rim & (end ? 2 : 1))) return false;
    const left = end ? r.len - v.s : v.s;
    if (left > 7 || left < 1.6) return false;
    for (const o of this.V)
      if (o.road?.loop && !o.off) {
        const a = o.road.arms.find(a => a.r === r && a.end === end);
        if (!a) continue;
        const g = (a.at + 3 - o.s + o.road.len * 2) % o.road.len;
        if (g < 11 && o.left > g - 2) return true;
      }
    return false;
  }
  // somebody who stands in the way goes a little to one side, at most 0.9 m and not into a wall
  aside(a, dx, dy, step, solids) {
    const [hx, hy] = (a.home = a.home || [a.x, a.y, a.clip, a.rate, a.ry]),
      p = { x: a.x + dx * step, y: a.y + dy * step };
    a.idle = 0;
    if (Math.hypot(p.x - hx, p.y - hy) > 0.9) return;
    solids.push(p, 0.2, 1);
    a.x = p.x;
    a.y = p.y;
  }
  // and back again when the road is free
  goHome(a, d, dt) {
    const [hx, hy, clip, rate, ry] = a.home,
      dx = hx - a.x,
      dy = hy - a.y,
      m = Math.hypot(dx, dy);
    a.idle = (a.idle || 0) + dt;
    if (a.idle < 0.3) {
      // still stepping aside
      a.clip = 'walk';
      a.rate = 0.9;
      return;
    }
    if (d < 7 || a.idle < 2) {
      a.clip = clip;
      a.rate = rate;
      return;
    }
    if (m < 0.06) {
      [a.x, a.y, a.clip, a.rate, a.ry] = a.home;
      a.home = null;
      return;
    }
    a.clip = 'walk';
    a.rate = 0.7;
    a.ry = Math.atan2(dx, -dy);
    a.x += (dx / m) * Math.min(m, 0.9 * dt);
    a.y += (dy / m) * Math.min(m, 0.9 * dt);
  }
  // at the end of a road: into the next one, or back
  onward(o, s, wide) {
    const r = o.road,
      p = r.p[s < 1 ? 0 : r.p.length - 1],
      L = [];
    for (const [q, i] of this.roads.cell.get(Math.floor(p[0] / 24) * 4096 + Math.floor(p[1] / 24)) || []) {
      if (q === r || (wide && q.w < wide) || (q.loop && !o.kind) || L.some(l => l.r === q)) continue;
      const h = this.roads.seg(q, i, p[0], p[1]);
      if (h.d < q.w / 2 + 2.5) L.push(h);
    }
    if (!L.length) return false;
    const h = pick(L);
    if (h.r.loop) {
      // round the circle to one of the other roads: in and out on the left
      const n = h.r.len,
        A = h.r.arms.filter(a => a.r !== r),
        out = pick(A.length ? A : h.r.arms),
        from = (h.s + 2.6) % n;
      return { road: h.r, s: from, dir: 1, out, left: (out.at - 2.6 - from + n * 2) % n };
    }
    // an end of the other road goes on only one way
    const dir = h.s < 4 ? 1 : h.s > h.r.len - 4 ? -1 : Math.random() < 0.5 ? 1 : -1;
    return { road: h.r, s: Math.min(Math.max(h.s, 1.6), h.r.len - 1.6), dir };
  }
  fill(e) {
    const q = this.q,
      far = q.lifeRange;
    // squares with their people
    if (Math.hypot(e.x - (this.fx ?? 1e9), e.y - (this.fy ?? 1e9)) > 15) {
      const jump = Math.hypot(e.x - (this.fx ?? 1e9), e.y - (this.fy ?? 1e9)) > 130;
      this.fx = e.x;
      this.fy = e.y;
      this.dense = this.crowded(e.x, e.y);
      const R = Math.max(far, q.parkRange) + 20,
        want = new Set();
      for (let y = Math.floor((e.y - R - EXT.y0) / C); y <= (e.y + R - EXT.y0) / C; y++)
        for (let x = Math.floor((e.x - R - EXT.x0) / C); x <= (e.x + R - EXT.x0) / C; x++) {
          if (x < 0 || y < 0 || x >= EXT.nx || y >= EXT.ny) continue;
          const k = y * EXT.nx + x;
          if (!this.town.houses.count[k] && !this.stuff.has(k)) continue;
          want.add(k);
          if (!this.sq.has(k)) this.sq.set(k, this.folk(k));
        }
      for (const k of this.sq.keys()) want.has(k) || this.sq.delete(k);
      this.still = [this.parked, ...[...this.sq.values()].map(s => s.p)]
        .flat()
        .filter(p => Math.hypot(p.x - e.x, p.y - e.y) < 60)
        .map(p => ({
          x: p.x,
          z: -p.y,
          c: Math.cos(p.ry),
          s: Math.sin(p.ry),
          w: (WIDE[p.kind] || 1.05) * 0.86,
          d: (LONG[p.kind] || 1.9) * 0.9,
          thin: p.kind !== 'bus' && p.kind !== 'truck',
        }));
      if (jump) for (const a of [...this.walkers, ...this.V]) a.jump = 1;
    }
    const people = Math.round(q.people * Math.max(0.16, Math.min(1, this.dense * 1.5))),
      cars = Math.round(q.cars * Math.max(0.42, Math.min(this.zoneAt(e.x, e.y) === 'town' ? 1 : 0.55, this.dense * 1.6))); // villages are quiet
    let n = 0;
    this.walkers.forEach((a, i) => {
      if (a.board || a.hail || a === this.foot?.board?.a) return;
      const d = a.out ? 1e9 : Math.hypot(a.x - e.x, a.y - e.y);
      if (d < far + 60 && !a.jump) return;
      if (i >= people) {
        if (!a.out) Object.assign(a, { out: 1, road: null, x: 1e9, y: 1e9, jump: 0 });
        return;
      }
      if (!a.jump && ++n > 3) return;
      const h = this.spot(e, a.jump ? 9 : far * 0.98, a.jump ? far : far + 45, r => r.k !== 'hwy' || this.dense > 0.12, 4);
      if (!h) return;
      this.anew(a, h);
      a.jump = 0;
    });
    n = 0;
    this.V.forEach((v, i) => {
      if (v.move) return; // has work of its own, see free()
      const big = v.road && (v.road.k === 'hwy' || v.road.k === 'rural'),
        d = v.off ? 1e9 : Math.hypot(v.x - e.x, v.y - e.y);
      if (d < (big ? q.carFar * 1.08 : 330) && !v.jump) return;
      if (i >= cars) {
        if (!v.off) Object.assign(v, { off: 1, road: null, x: 1e9, y: 1e9, d: 1e9, jump: 0 });
        return;
      }
      if (!v.jump && ++n > 2) return;
      // the big roads when there are any close, else the lanes
      const open = Math.random() < (this.dense > 0.35 ? 0.42 : 0.9),
        h = open
          ? this.spot(e, v.jump ? 40 : q.carFar * 0.86, v.jump ? q.carFar * 0.9 : q.carFar, r => r.k === 'hwy' || r.k === 'rural', 5)
          : this.spot(e, v.jump ? 30 : 170, 300, r => r.k !== 'hwy' && r.w > 2.6, 5);
      if (!h) return;
      if (this.V.some(o => o !== v && o.road === h.r && Math.abs(o.s - h.s) < 16)) return;
      this.roll(v, h);
      v.jump = 0;
    });
  }
  birds(scene) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [0, 0, 0.16, 0, 0, -0.14, -0.42, 0, -0.02, 0, 0, 0.16, 0.42, 0, -0.02, 0, 0, -0.14, 0, 0.02, 0.24, -0.04, 0, -0.2, 0.04, 0, -0.2],
        3,
      ),
    );
    const n = 46,
      D = new Float32Array(n * 4),
      E = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const pg = i < 18;
      // which flock, height, 0, how wide it circles: pigeons round a temple, crows and egrets over the houses, kites high up
      D.set(
        pg
          ? [0, 11 + Math.random() * 5, 0, 9 + Math.random() * 13]
          : i < 32
            ? [1, 9 + Math.random() * 8, 0, 50 + Math.random() * 40]
            : [2, 30 + Math.random() * 8, 0, 70 + Math.random() * 30],
        i * 4,
      );
      E.set([Math.random() * 6.28, pg ? 0.55 : 0.16, pg ? 0.55 : 1.0, Math.random()], i * 4);
    }
    g.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 4));
    g.setAttribute('aE', new THREE.InstancedBufferAttribute(E, 4));
    g.instanceCount = n;
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...U, uAt: (this.uAt = { value: [new V3(), new V3(), new V3()] }) },
      vertexShader: `attribute vec4 aD,aE; uniform vec3 uAt[3]; uniform float uTime; varying vec3 vW; varying float vL; void main(){ float t=uTime*aE.y+aE.x; vec3 o=aD.x<.5?uAt[0]:aD.x<1.5?uAt[1]:uAt[2]; vec3 c=o+vec3(cos(t)*aD.w+sin(t*.37)*9.,aD.y+sin(t*1.7)*1.6,sin(t)*aD.w); vec2 d=vec2(-sin(t),cos(t)); vec3 q=position*aE.z; q.y+=abs(q.x)*sin(uTime*(aE.z<.8?17.:8.)+aE.x*9.)*.85*(.4+.6*step(0.,sin(uTime*.7+aE.w*20.)+.5)); vec3 w=c+vec3(q.x*d.y+q.z*d.x,q.y,-q.x*d.x+q.z*d.y); vW=w; vL=aE.z; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader:
        'varying vec3 vW; varying float vL; uniform vec3 uSkyUp; void main(){ gl_FragColor=vec4((vL<.8?vec3(.20,.21,.24):vL<.99?vec3(.7):vec3(.05,.045,.045))*(.35+uSkyUp),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    const b = (this.flying = new THREE.Mesh(g, m));
    b.frustumCulled = false;
    scene.add(b);
  }
  // late at night most people are at home, and so are the children and the women who fetch water
  awake(a) {
    if (a.statue || a.hail || a.board || a.tag || BEASTS.includes(a.k)) return true;
    return a.k !== 'kid' && a.k !== 'panihari' && !a.run && (a.night ??= Math.random()) < 0.14;
  }
  // the flocks move on when you do
  flocks(e) {
    const A = this.uAt.value,
      set = (v, x, y) => v.set(x, H(x, y), -y);
    if (Math.hypot(A[1].x - e.x, -A[1].z - e.y) > 260) set(A[1], e.x + Math.sin(e.ry || 0) * 90, e.y - Math.cos(e.ry || 0) * 90);
    if (Math.hypot(A[2].x - e.x, -A[2].z - e.y) > 420) set(A[2], e.x + 60, e.y + 120);
    let b = null,
      d = 1e9;
    for (const t of this.roost) {
      const f = Math.hypot(t.x - e.x, t.y - e.y);
      if (f < d) {
        d = f;
        b = t;
      }
    }
    if (b && this.at !== b && d < 400) (set(A[0], b.x, b.y), (this.at = b));
  }
  flag(scene, F) {
    const P = [],
      I = [],
      n = 10;
    for (const [x, y, z, w, h] of F) {
      for (let i = 0; i < n; i++) {
        const o = P.length / 6,
          a = i / n,
          b = (i + 1) / n;
        for (const [t, s] of [
          [a, 0],
          [b, 0],
          [b, 1],
          [a, 1],
        ])
          P.push(x, y, z, t * w, (s - 0.5) * h * (1 - t * 0.92), t);
        I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    }
    if (!I.length) return;
    const g = new THREE.BufferGeometry(),
      b = new THREE.InterleavedBuffer(new Float32Array(P), 6);
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0));
    g.setAttribute('aF', new THREE.InterleavedBufferAttribute(b, 3, 3));
    g.setIndex(I);
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: U,
        vertexShader:
          'attribute vec3 aF; uniform float uTime; varying float vS,vT; varying vec3 vW; void main(){ vT=aF.z; float a=.5+.25*sin(uTime*.4); vec2 d=vec2(cos(a),sin(a)); float w=sin(aF.x*3.4-uTime*5.2)*.22*aF.z; vS=cos(aF.x*3.4-uTime*5.2); vec3 p=position+vec3(d.x*aF.x-d.y*w,aF.y-aF.z*.25+w*.25,d.y*aF.x+d.x*w); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
        fragmentShader:
          'varying float vS,vT; varying vec3 vW; uniform vec3 uSkyUp; uniform vec3 uFog[5]; void main(){ vec3 c=mix(vec3(.85,.22,.03),vec3(.90,.42,.05),step(.5,fract(vT*3.))); gl_FragColor=vec4(c*(uSkyUp+uFog[0])*(.75+.25*vS),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
      }),
    );
    m.frustumCulled = false;
    scene.add(m);
  }
  update(dt, eye, me) {
    // eye {x,y}; me = rider {x,y,s,v}
    const q = {},
      R2 = this.q.lifeRange,
      K = this.K,
      Lo = this.Q,
      Z = this.Z,
      D = this.D,
      N1 = this.q.crowdNear,
      N2 = N1 * 2.6,
      sun = this.q.span * 1.6,
      close = (this.close = this.close || []),
      show = (a, d) => {
        if (d < N1) {
          a.dd = d;
          close.push(a);
        } else (d < N2 ? Lo : Z)[a.k].add(a);
        if (d < sun) D[a.k].add(a);
      };
    this.fill({ x: eye.x, y: eye.y, ry: eye.ry, road: me?.road, s: me?.s });
    close.length = 0;
    for (const k in K) {
      K[k].begin();
      Lo[k].begin();
      Z[k].begin();
      D[k].begin();
    }
    this.fleet.begin();
    this.near.length = 0;
    const lamp = U.uDusk.value,
      late = U.uNight.value.w > 0.95;
    this.late = late; // most people are asleep, see awake
    this.flying.visible = !late;
    for (const { a: list } of this.sq.values())
      for (const a of list) {
        const d = Math.hypot(a.x - eye.x, a.y - eye.y);
        if (d > R2 || (late && !this.awake(a))) continue;
        if (a.home) this.goHome(a, d, dt);
        show(a, d);
        if (d < 26) this.near.push(a);
      }
    for (const a of this.A) {
      if (a.out) continue;
      if (a.road) {
        const d0 = Math.abs(a.x - eye.x) + Math.abs(a.y - eye.y);
        let sp = a.sp;
        if (me && Math.hypot(a.x - me.x, a.y - me.y) < 3.2 && me.v < 1) sp *= 0.3;
        // stands and waits while the railway gate is shut
        let held = 0;
        if (d0 < 400 && a.seen)
          for (const g of this.gates || [])
            if (g.shut) {
              const f = (a.x - g.x) * g.nx + (a.y - g.y) * g.ny;
              if (f > 0 && f < 2.4 && Math.abs((a.x - g.x) * g.ny - (a.y - g.y) * g.nx) < 7 && Math.sin(a.ry) * g.nx - Math.cos(a.ry) * g.ny < 0) held = 1;
            }
        if (held) sp = 0;
        if (held !== (a.held || 0) && a.clip !== 'sit') {
          a.held = held;
          [a.clip, a.rate, a.was] = held ? ['stand', 0.16, [a.clip, a.rate]] : [...a.was, null];
        }
        a.s_ += a.dir * sp * dt;
        if (a.s_ > a.road.len - 1.5 || a.s_ < 1.5) {
          const n = !a.tag && this.onward(a, a.s_, 0);
          if (n) {
            const x = a.x,
              y = a.y;
            a.road = n.road;
            a.s_ = n.s;
            a.dir = n.dir;
            this.roads.pos(a.road, a.s_, q);
            a.lat = this.side(a.road);
            a.ex = x - q.x + q.dy * a.lat * a.dir;
            a.ey = y - q.y - q.dx * a.lat * a.dir;
          } else {
            a.s_ = Math.min(Math.max(a.s_, 1.5), a.road.len - 1.5);
            a.dir *= -1;
          }
        }
        if (d0 > R2 * 2.2 && a.seen) {
          this.roads.pos(a.road, a.s_, q);
          a.x = q.x;
          a.y = q.y;
          continue;
        }
        this.roads.pos(a.road, a.s_, q);
        const l = (a.lat + 0.18 * Math.sin(a.s_ * 0.23 + a.wob)) * a.dir,
          nx = -q.dy,
          ny = q.dx;
        if (a.ex || a.ey) {
          const k = Math.exp(-dt * 0.9);
          a.ex = Math.abs(a.ex) < 0.02 ? 0 : a.ex * k;
          a.ey = Math.abs(a.ey) < 0.02 ? 0 : a.ey * k;
        }
        a.x = q.x + nx * l + (a.ex || 0);
        a.y = q.y + ny * l + (a.ey || 0);
        if (d0 < 90 && this.solids) this.solids.push(a, 0.3, 1); // round walls and parked vehicles
        a.h = this.roads.ground(a.x, a.y).y;
        const t = Math.atan2(q.dx * a.dir, -q.dy * a.dir);
        a.ry = a.seen ? a.ry + Math.atan2(Math.sin(t - a.ry), Math.cos(t - a.ry)) * Math.min(1, dt * 3) : t;
        a.seen = 1;
      } else if (a.run) {
        a.a += a.w * dt;
        a.x = a.ox + Math.cos(a.a) * a.r * 1.25;
        a.y = a.oy + Math.sin(a.a) * a.r * 0.7;
        const s = Math.sign(a.w),
          dx = -Math.sin(a.a) * 1.25 * s,
          dy = Math.cos(a.a) * 0.7 * s;
        a.ry = Math.atan2(dx, -dy);
        a.h = H(a.x, a.y) + 0.02;
      } else if (a.roam && a.clip === 'walk') {
        a.x += Math.sin(a.ry) * 0.38 * dt;
        a.y -= Math.cos(a.ry) * 0.38 * dt;
        a.ry += Math.sin(U.uTime.value * 0.21 + a.ph * 9) * dt * 0.4;
        if (d0_(a, eye) < 90 && this.solids) this.solids.push(a, 0.3, 1);
        a.h = this.roads.ground(a.x, a.y).y;
      }
      const d = Math.hypot(a.x - eye.x, a.y - eye.y);
      if (late && (a.day || !this.awake(a))) continue;
      if (d < (a.statue ? R2 * 1.6 : R2)) {
        show(a, d);
        if (d < 26 && !a.statue) this.near.push(a);
      }
    }
    for (const v of this.V) {
      const r = v.road;
      if (!r) {
        if (!v.move) continue;
        v.d = 999;
        if (late) continue;
        v.move(v, dt, me);
        v.light = lamp;
        v.d = Math.hypot(v.x - eye.x, v.y - eye.y);
        if (v.d > 420) continue;
        this.fleet.add(v.kind, v, v.d);
        Object.assign(v.man, { up_: 1, x: v.x - Math.sin(v.ry) * 0.52, y: v.y + Math.cos(v.ry) * 0.52, h: v.h + 1.1, ry: v.ry });
        if (v.d < 260) show(v.man, v.d);
        continue;
      }
      if (v.off) continue;
      let off = v.dir * lane(r),
        want = this.want(v);
      if (me && me.road === r && r.w < 6) {
        const g = (me.s - v.s) * v.dir;
        if (g > -5 && g < 32) off += v.dir * Math.min(0.85, r.w * 0.18);
      } // gives way on narrow roads
      // goes round a vehicle you left standing on the road
      if (me && me.park && me.park.road === r) {
        const g = (me.park.s - v.s) * v.dir,
          o = -me.park.lat,
          w = (me.park.m === 'tractor' ? 2.4 : 1.9) + (v.kind === 'bus' || v.kind === 'truck' ? 0.7 : 0);
        if (g > -6 && g < 34 && Math.abs(off - o) < w) off = Math.abs(o + w) < Math.abs(o - w) ? o + w : o - w;
      }
      if (r.hump)
        for (const b of r.hump) {
          const f = (b - v.s) * v.dir;
          if (f > -2.5 && f < 16) want = Math.min(want, 2.6 + Math.max(f, 0) * 0.5);
        }
      // slow down for whatever is in front, on this road or crossing it
      if (v.x !== undefined && v.ry !== undefined) {
        const sn = Math.sin(v.ry),
          cs = -Math.cos(v.ry),
          reach = 5 + v.v * 1.2,
          block = (x, y, sp, wide, long, ry) => {
            const dx = x - v.x,
              dy = y - v.y,
              f = dx * sn + dy * cs - LONG[v.kind] - long;
            if (f < -1.5 || f > reach || Math.abs(dx * cs - dy * sn) > WIDE[v.kind] + wide + 0.15) return;
            const same = ry === undefined ? 1 : Math.sin(ry) * sn - Math.cos(ry) * cs; // 1 = going our way
            if (same < -0.5) return; // coming towards us: it keeps to its side
            want = Math.min(want, f < 1.2 ? 0 : Math.max(sp * Math.max(same, 0), (f - 1) * 0.7));
          };
        if (v.d < 200 && !(v.free > 0)) {
          for (const o of this.V)
            if (o !== v && !o.off && Math.abs(o.x - v.x) + Math.abs(o.y - v.y) < 60 && !(r.loop && o.road?.rim))
              block(o.x, o.y, o.v, WIDE[o.kind], LONG[o.kind], o.ry);
          if (r.rim && this.yields(v)) want = 0;
          if (v.d < 60) for (const a of this.near) if (a.road && (a.k === 'cow' || a.k === 'buffalo')) block(a.x, a.y, 0.5, 0.35, 0.9);
        }
        for (const g of this.gates || []) if (g.shut && (v.x - g.x) * g.nx + (v.y - g.y) * g.ny > 0 && sn * g.nx + cs * g.ny < 0) block(g.x, g.y, 0, 4, 0.6);
        if (me) block(me.x, me.y, Math.max(me.v, 0), me.avatar ? 0.35 : 0.5, 1, me.ry);
      }
      // two that wait for each other: after a while one goes on
      v.free = Math.max(0, (v.free || 0) - dt);
      v.stuck = v.v < 0.2 ? (v.stuck || 0) + dt : 0;
      if (v.stuck > 5) {
        v.free = 3;
        v.stuck = 0;
      }
      v.v += Math.max(Math.min(want - v.v, 2.2 * dt), -6 * dt);
      v.s += v.dir * v.v * dt;
      v.roll_ += v.v * dt;
      let n = null;
      if (r.loop) {
        v.left -= v.v * dt;
        v.s %= r.len;
        if (v.left <= 0) n = { road: v.out.r, s: v.out.end ? v.out.r.len - 2.4 : 2.4, dir: v.out.end ? -1 : 1 };
      }
      if (n || (!r.loop && (v.s > r.len - 1 || v.s < 1))) {
        n = n || this.onward(v, v.s, needs(v.kind, this.zone(v.x, v.y) === 'town'));
        if (n) {
          const x = v.x,
            y = v.y;
          v.road = n.road;
          v.s = n.s;
          v.dir = n.dir;
          v.out = n.out;
          v.left = n.left;
          this.roads.pos(n.road, v.s, q);
          v.o = v.dir * lane(n.road);
          v.ex = x - q.x + q.dy * v.o;
          v.ey = y - q.y - q.dx * v.o;
        } else if (v.d > 120 || r.k === 'hwy') {
          v.jump = 0;
          v.x = 1e9; // gone; comes back somewhere else
          v.d = 1e9;
          v.off = 1;
          continue;
        } else {
          v.s = Math.min(Math.max(v.s, 1), r.len - 1);
          v.dir *= -1;
          v.v = Math.min(v.v, 1);
        }
      }
      this.roads.pos(v.road, v.s, q);
      const nx = -q.dy,
        ny = q.dx;
      v.o = v.o === undefined ? off : v.o + (off - v.o) * Math.min(1, dt);
      if (v.ex || v.ey) {
        const k = Math.exp(-dt * 1.4);
        v.ex = Math.abs(v.ex) < 0.02 ? 0 : v.ex * k;
        v.ey = Math.abs(v.ey) < 0.02 ? 0 : v.ey * k;
      }
      v.x = q.x + nx * v.o + (v.ex || 0);
      v.y = q.y + ny * v.o + (v.ey || 0);
      v.h = q.h;
      const ry = Math.atan2(q.dx * v.dir, -q.dy * v.dir);
      v.ry = v.ry === undefined ? ry : v.ry + Math.atan2(Math.sin(ry - v.ry), Math.cos(ry - v.ry)) * Math.min(1, dt * (0.9 + v.v * 0.5));
      v.light = lamp;
      const d = Math.hypot(v.x - eye.x, v.y - eye.y);
      v.d = d;
      if (d > this.q.carFar) continue;
      this.fleet.add(v.kind, v, d);
      const s = Math.sin(v.ry),
        c = Math.cos(v.ry),
        at = (a, z, y, x = 0, turn = 0) => {
          a.x = v.x + s * z + c * x;
          a.y = v.y - c * z + s * x;
          a.h = v.h + y;
          a.ry = v.ry + turn;
          a.up_ = y > 0; // sits on something: no shade on the ground
          if (d < 260) show(a, d);
        };
      if (v.kind === 'bike' || v.kind === 'scooter') {
        at(v.man, 0, 0);
        if (v.two) at(v.two, -0.62, 0.4, 0, v.two.k === 'sitter' ? Math.PI / 2 : 0);
      }
      if (v.kind === 'rick') {
        at(v.man, 0.12, 0.04);
        if (v.two) at(v.two, -0.62, 0.42, 0.2);
      }
      if (v.kind === 'chhakdo') {
        at(v.man, 0.34, 0.04);
        if (v.two) at(v.two, -0.7, 0.6, 0.1, 1.2);
      }
      if (v.kind === 'tractor') {
        at(v.man, -0.52, 1.1);
        if (v.tr) {
          const t = v.tr,
            bx = v.x - s * 1.1,
            by = v.y + c * 1.1;
          if (t.x === undefined || Math.hypot(t.x - bx, t.y - by) > 6) {
            t.x = bx - s * 2.55;
            t.y = by + c * 2.55;
          }
          const dx = bx - t.x,
            dy = by - t.y,
            m = Math.hypot(dx, dy) || 1;
          t.x = bx - (dx / m) * 2.55;
          t.y = by - (dy / m) * 2.55;
          t.ry = Math.atan2(dx, -dy);
          t.h = v.h;
          t.roll_ = v.roll_;
          this.fleet.add('trolley', t, d);
        }
      }
      if (v.kind === 'cart') {
        at(v.man, 1.0, 0.34);
        v.cam.rate = v.v / CYCLE.camel;
        at(v.cam, 2.6, 0);
      }
    }
    const stand = (p, r) => {
      const d = Math.hypot(p.x - eye.x, p.y - eye.y);
      if (d < r) this.fleet.add(p.kind, p, d);
    };
    for (const p of this.parked) stand(p, this.q.parkRange * 1.4);
    for (const { p: list } of this.sq.values()) for (const p of list) stand(p, this.q.parkRange);
    if (me && me.avatar) {
      K[me.avatar.k].add(me.avatar);
      D[me.avatar.k].add(me.avatar);
    }
    close.sort((a, b) => a.dd - b.dd);
    for (const a of close) (K[a.k].n < K[a.k].cap ? K : Lo)[a.k].add(a); // nearest people get the detailed body
    for (const k in K) {
      K[k].end();
      Lo[k].end();
      Z[k].end();
      D[k].end();
    }
    this.fleet.end();
    this.flocks(eye);
    if (me && me.own) this.feet.add(...me.own);
    this.feet.end();
  }
}
