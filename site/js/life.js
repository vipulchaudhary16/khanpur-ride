// Everything that moves by itself: villagers, animals, traffic, birds, flags.
import { BODY, Contact } from './look.js';
import { THREE, H, U, patch, depthMat, b64, into } from './core.js';
import { morePoses } from './pose.js';
const { Vector3: V3, Matrix4, Quaternion, Color } = THREE;
const lin = h => {
    const c = new Color(h);
    return [c.r, c.g, c.b];
  },
  pick = a => a[(Math.random() * a.length) | 0],
  rnd = (a, b) => a + Math.random() * (b - a);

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
  g.setIndex(new THREE.BufferAttribute(b64(m.i, Uint16Array), 1));
  return g;
};

/* ---------- crowds: one draw per kind, bones in a small texture ---------- */
const SKIN = `attribute vec4 aC,aK,aW,iM,iA; attribute vec3 iC1,iC2,iC3; attribute float iS; uniform sampler2D tBone; varying vec3 vC; mat3 sk_; vec3 st_;
void bone_(float f0,float f1,float t){ vec4 R0=vec4(0.),R1=vec4(0.),R2=vec4(0.); for(int i=0;i<3;i++){ float w=i==0?aW.x:i==1?aW.y:aW.z; int x=int((i==0?aK.x:i==1?aK.y:aK.z)+.5)*3; int a=int(f0),b=int(f1); R0+=w*mix(texelFetch(tBone,ivec2(x,a),0),texelFetch(tBone,ivec2(x,b),0),t); R1+=w*mix(texelFetch(tBone,ivec2(x+1,a),0),texelFetch(tBone,ivec2(x+1,b),0),t); R2+=w*mix(texelFetch(tBone,ivec2(x+2,a),0),texelFetch(tBone,ivec2(x+2,b),0),t); }
 float c=cos(iM.w),s=sin(iM.w); mat3 Y=mat3(c,0.,-s,0.,1.,0.,s,0.,c); mat3 B=mat3(R0.x,R1.x,R2.x,R0.y,R1.y,R2.y,R0.z,R1.z,R2.z); sk_=Y*B; st_=Y*(vec3(R0.w,R1.w,R2.w)*iS)+iM.xyz; }`;
const SKB = 'float fr_=fract(uTime*iA.w+iA.z)*iA.y; float f0_=floor(fr_); bone_(iA.x+min(f0_,iA.y-1.),iA.x+mod(f0_+1.,iA.y),fr_-f0_);';
class Kind {
  constructor(scene, m, cap, shadow, top) {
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
    this.mlo = m.lo;
    this.name = (top || m).name;
    const q = (top || m).q || b64((top || m).m, Int16Array),
      B = m.bones || 16,
      F = q.length / (B * 12),
      T = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) T[i] = q[i] / 8192;
    const t = new THREE.DataTexture(T, B * 3, F, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    this.clips = {};
    let o = 0;
    for (const [c, l] of Object.entries((top || m).clips)) {
      this.clips[c] = [o, l];
      o += l;
    }
    const u = { tBone: { value: t }, uKind: { value: ['woman', 'panihari'].includes((top || m).name) ? 1 : ['cow', 'buffalo', 'camel', 'goat', 'dog', 'mor'].includes((top || m).name) ? 2 : 0 } },
      h = {
        key: 'crowd',
        vpars: 'uniform float uTime; varying vec3 vP; varying float vQ;' + SKIN,
        vnormal: SKB + ' objectNormal=normalize(sk_*normal);',
        vbegin: 'vec3 tc_=aC.a<.5?vec3(1.):aC.a<1.5?iC1:aC.a<2.5?iC2:iC3; vC=pow(aC.rgb/255.,vec3(2.2))*tc_; vP=position; vQ=aC.a; transformed=sk_*(position*iS)+st_;',
        ...BODY,
      };
    this.mesh = new THREE.Mesh(g, patch(new THREE.MeshLambertMaterial(), h, u));
    this.mesh.customDepthMaterial = depthMat(
      { key: 'crowd', vpars: h.vpars.replace(/varying \w+ v[CPQ];/g, ''), vbegin: SKB + ' transformed=sk_*(position*iS)+st_;' },
      u,
    );
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = shadow;
    this.mesh.name = 'crowd';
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
    if (this.feet && a.clip !== 'ride' && a.clip !== 'drive') this.feet.add(this.name, a.x, a.h, a.y, a.ry);
  }
  end() {
    this.g.instanceCount = this.n;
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
  },
  SECOND = { bus: 0xb23a1e, truck: 0x23508f, bike: 0x8f1d1d };
class Fleet {
  // instanced vehicles
  constructor(scene, models, mat, cap) {
    this.k = {};
    for (const m of models) {
      const G = vehicleGeo(m),
        parts = {};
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
        q.castShadow = q.receiveShadow = true;
        q.frustumCulled = false;
        q.count = 0;
        scene.add(q);
        parts[n] = { q, T1, T2, Lt };
      }
      this.k[m.name] = { parts, n: 0, G };
    }
    this.M = new Matrix4();
    this.W = new Matrix4();
    this.R = new Matrix4();
    this.Q = new Quaternion();
    this.E = new THREE.Euler(0, 0, 0, 'YXZ');
    this.one = new V3(1, 1, 1);
    this.p = new V3();
  }
  begin() {
    for (const k in this.k) this.k[k].n = 0;
  }
  add(kind, v) {
    const K = this.k[kind],
      i = K.n;
    if (i >= 16) return;
    K.n++;
    this.feet?.add(kind, v.x, v.h, v.y, v.ry);
    const W = WHEEL[kind] || {};
    this.M.compose(this.p.set(v.x, v.h, -v.y), this.Q.setFromEuler(this.E.set(v.pitch || 0, v.ry, v.roll || 0)), this.one);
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
    for (const k in this.k) {
      const K = this.k[k];
      for (const n in K.parts) {
        const P = K.parts[n];
        P.q.count = K.n;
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

// half the width and half the length that a parked vehicle, a person and an animal take
const ROOM = { bike: [0.36, 1.02], scooter: [0.34, 0.92], car: [0.86, 2.05], jeep: [0.92, 2.05], tractor: [1.0, 1.75], trolley: [1.0, 1.9] },
  SIZE = { man: [0.27, 0.24], dada: [0.27, 0.24], woman: [0.27, 0.26], kid: [0.2, 0.2], dog: [0.16, 0.42], goat: [0.18, 0.44], cow: [0.36, 1.08], buffalo: [0.42, 1.2], mor: [0.2, 0.45] },
  d0_ = (a, e) => Math.abs(a.x - e.x) + Math.abs(a.y - e.y);
export class Life {
  constructor(scene, data, models, roads, village, env, q) {
    this.scene = scene;
    this.roads = roads;
    this.q = q;
    this.K = {};
    morePoses(models.crowd);
    const caps = { man: 40, rider: 2, dada: 26, woman: 26, panihari: 12, kid: 22, cow: 30, buffalo: 34, camel: 6, goat: 34, dog: 12, mor: 10 };
    this.Q = {};
    for (const m of models.crowd) {
      const c = caps[m.name] || 16;
      this.K[m.name] = new Kind(scene, m, Math.ceil(c * 0.6), true);
      this.Q[m.name] = new Kind(scene, m.lo, c, true, m);
    }
    this.vmat = vehicleMaterial(env);
    this.fleet = new Fleet(scene, models.vehicles, this.vmat, 16);
    this.feet = this.fleet.feet = new Contact(scene, q.ao ? 0.42 : 0.6);
    for (const k in this.K) this.K[k].feet = this.Q[k].feet = this.feet;
    this.A = [];
    this.V = [];
    this.data = data;
    const B = Object.fromEntries(data.places.map(p => [p.id, p])),
      R = roads.by,
      bl = t => data.b.filter(b => b.t === t),
      loc = (b, lx, lz) => [b.x + Math.cos(b.r) * lx + Math.sin(b.r) * lz, b.y + Math.sin(b.r) * lx - Math.cos(b.r) * lz];
    // people walking along the lanes
    const lanes = ['app', 'bazaar', 'south', 'bazaar', 'gali', 'in1', 'in2', 'east', 'mid', 'patel', 'north', 'dev', 'khora'];
    for (let i = 0; i < 46; i++) {
      const r = R[lanes[i % lanes.length]];
      this.walker(pick(['man', 'man', 'dada', 'woman', 'woman', 'panihari', 'kid']), r, r.id === 'app' ? rnd(300, r.len) : rnd(0, r.len));
    }
    for (let i = 0; i < 7; i++) this.walker(pick(['man', 'dada', 'woman']), pick([R.app, R.west, R.farm, R.southtrk]), rnd(60, 380));
    const pw = R.bazaar;
    for (let i = 0; i < 4; i++) this.walker('panihari', pw, rnd(40, pw.len));
    for (const k of ['panihari', 'panihari', 'kid', 'dada']) this.walker(k, R.naklang, rnd(20, 230));
    // the square: elders on the platform round the banyan, tea stall talk
    const [bx, by] = data.banyan;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + 0.2;
      if (i % 4 === 3) continue;
      this.put(i % 3 ? 'dada' : 'man', bx + Math.sin(a) * 2.95, by - Math.cos(a) * 2.95, a, 'sit', { up: 0 });
    }
    for (const [i, s] of bl('parlour').entries()) {
      const [x, y] = loc(s, rnd(-1.2, 1.2), s.d / 2 - 0.5);
      this.put(pick(['man', 'man', 'dada', 'woman']), x, y, s.r + Math.PI + rnd(-0.5, 0.5), 'stand');
      if (i % 2) {
        const [X, Y] = loc(s, rnd(-1.8, 1.8), s.d / 2 + 2.1);
        this.put(pick(['man', 'dada']), X, Y, s.r + rnd(-0.8, 0.8), 'stand');
      }
    }
    const sc = bl('school')[0];
    if (sc) {
      for (let i = 0; i < 12; i++) this.runner('kid', ...loc(sc, 10, 2), 3 + (i % 4) * 1.3, i);
      for (let i = 0; i < 5; i++) {
        const [x, y] = loc(sc, -13 + i * 1.2, 8.4 + (i % 2) * 0.6);
        this.put('kid', x, y, sc.r + rnd(-2, 2), 'stand');
      }
    }
    const da = bl('dairy')[0];
    if (da)
      for (let i = 0; i < 4; i++) {
        const [x, y] = loc(da, -3.6 + (i % 2) * 0.6, da.d / 2 + 1.3 + i * 0.8);
        this.put(i % 2 ? 'man' : 'woman', x, y, da.r + Math.PI, 'stand');
      }
    // Vijay store: the shopkeeper, two customers and one more by the wall
    const vj = bl('vijay')[0];
    if (vj)
      for (const [k, x, z, a, i] of [
        ['man', -3.4, vj.d / 2 - 1.7, 0.2, 1],
        ['man', -2.9, vj.d / 2 + 0.4, 3.3],
        ['kid', -3.9, vj.d / 2 + 0.7, 2.9],
        ['dada', 2.2, vj.d / 2 + 1.1, 0.5],
      ])
        this.put(k, ...loc(vj, x, z), vj.r + a, 'stand', { in: i });
    // elders sitting in front of the panchayat gate
    const pg = bl('panchayat')[0];
    if (pg) {
      for (let i = 0; i < 4; i++) this.put(i === 1 ? 'man' : 'dada', ...loc(pg, -1.25 + i * 0.85, pg.d / 2 + 0.72), pg.r + rnd(-0.35, 0.35), 'sit', { up: 0 });
      this.put('man', ...loc(pg, -2.6, pg.d / 2 + 1.8), pg.r + 0.6, 'stand');
    }
    // men on the benches under the tree in the Chamunda temple's yard, one standing, and a woman at the shrine
    bl('bench').forEach((b, i) => {
      for (const x of [[-0.42, 0.4], [0.3], [-0.35]][i] || []) this.put(x > 0.35 ? 'dada' : 'man', ...loc(b, x, 0.02), b.r + rnd(-0.12, 0.12), 'sit');
    });
    const ch = bl('chamunda')[0];
    if (ch) {
      this.put('man', ...loc(ch, 5.2, 10.4), ch.r + 0.5, 'stand');
      this.put('woman', ...loc(ch, 3.4, 2.5), ch.r + Math.PI, 'stand');
    }
    for (const te of bl('temple'))
      for (let i = 0; i < 4; i++) {
        const [x, y] = loc(te, [-3.6, -2.4, 2.3, 3.5][i], 8.4 - (i % 2) * 0.5); // the steps stay free
        this.put(pick(['woman', 'dada', 'man']), x, y, te.r + Math.PI, 'stand');
      }
    for (const te of [...bl('mandir'), ...bl('goga'), ...bl('dehri')])
      for (let i = 0; i < 2; i++) {
        const [x, y] = loc(te, i ? 2.3 : -2.1, te.d / 2 + 2.2 + i * 0.5);
        this.put(pick(['woman', 'dada', 'man']), x, y, te.r + Math.PI, 'stand');
      }
    for (const v of bl('varando')) {
      // on the edge of the verandah, and a few inside in its shade
      const n = Math.max(3, Math.round(v.w / 2.75)),
        at = i => -v.w / 2 + 0.2 + ((v.w - 0.4) * (i + 0.5)) / n;
      for (const i of [1, 2, n - 2]) this.put(pick(['dada', 'man', 'dada']), ...loc(v, at(i) + rnd(-0.3, 0.3), v.d / 2 + 0.04), v.r + rnd(-0.25, 0.25), 'sit', { up: 0.02 });
      this.put('woman', ...loc(v, at(0) + 0.3, 0.2), v.r + 1.4, 'stand', { up: 0.42 });
      this.put('woman', ...loc(v, at(0) + 1.25, 0.3), v.r - 1.5, 'stand', { up: 0.42 });
    }
    const bs = bl('shelter')[0];
    if (bs) {
      for (let i = 0; i < 3; i++) {
        const [x, y] = loc(bs, -2.9 + i * 1.2, -bs.d / 2 + 0.75);
        this.put(i === 1 ? 'dada' : 'man', x, y, bs.r, 'sit', { up: 0.32 });
      }
      const [x, y] = loc(bs, -0.6, bs.d / 2 + 1.6);
      this.put('woman', x, y, bs.r, 'stand');
      this.put('dada', ...loc(bs, 0.95, bs.d / 2 + 4.2), bs.r - 0.35, 'sit', { up: 0.2 }); // on the bench under the tree
    }
    data.b
      .filter(b => (b.t === 'pucca' || b.t === 'tiled') && b.s % 6 === 0)
      .slice(0, 26)
      .forEach(b => {
        const [x, y] = loc(b, ((b.s % 5) - 2) * 0.9, b.d / 2 + 1.0);
        this.put(pick(['dada', 'woman', 'man', 'kid']), x, y, b.r + rnd(-0.9, 0.9), 'stand');
      });
    // farm work and shepherd with goats
    const g0 = Math.min(rnd(690, 760), R.farm.len - 80); // where the road runs between open fields
    this.walker('dada', R.farm, g0, { lat: 0, speed: 0.75, dir: 1, tag: 'shep' });
    for (let i = 0; i < 20; i++)
      this.walker('goat', R.farm, g0 + 2.5 + (i % 7) * 1.15 + rnd(-0.3, 0.3), {
        lat: -1.7 + (i % 4) * 1.1 + rnd(-0.2, 0.2),
        speed: 0.75,
        dir: 1,
        wob: rnd(0, 6),
      });
    // cattle: in the sheds, by the pond, and a few wandering cows
    village.cattle.slice(0, 90).forEach(([x, y, ry, shed], i) => {
      // side by side, heads to the open front
      for (let k = 0; k < 1 + (i % 3 === 0); k++)
        this.put(i % 5 < 3 ? 'buffalo' : 'cow', x + Math.cos(ry) * (k * 1.45 - 0.4), y + Math.sin(ry) * (k * 1.45 - 0.4), ry + rnd(-0.16, 0.16), i % 2 ? 'stand' : 'graze', {
          s: rnd(0.86, 1.0),
          in: shed,
        });
    });
    (data.herd || []).forEach(([k, x, y], i) => this.put(k, x, y, rnd(0, 6.28), i % 3 || !(k === 'cow' || k === 'buffalo') ? 'stand' : 'graze', { s: rnd(0.9, 1.05) }));
    for (const [r, s, k] of [
      ['app', 380, 'cow'],
      ['west', 130, 'cow'],
      ['main', 1330, 'cow'],
      ['south', 60, 'cow'],
      ['west', 240, 'buffalo'],
      ['west', 246, 'buffalo'],
      ['west', 252, 'buffalo'],
    ])
      this.walker(k, R[r], s, { speed: 0.55, lat: R[r].w * 0.5 + 0.4 });
    for (let i = 0; i < 9; i++) {
      const r = R[lanes[(i * 5) % lanes.length]];
      i % 3
        ? this.walker('dog', r, rnd(20, r.len), { speed: 0.95 })
        : this.put(
            'dog',
            ...(p => {
              const l = (i % 2 ? 1 : -1) * (r.w / 2 + 0.7);
              return [p.x - p.dy * l, p.y + p.dx * l];
            })(roads.pos(r, rnd(10, r.len - 5))),
            rnd(0, 6.28),
            'stand',
          );
    }
    for (const [x, y] of [
      [-316, 322],
      [-1765, 262],
      [-1080, 200],
      [250, 300],
      [-1540, 262],
      [330, -120],
      [-345, 276],
    ])
      this.put('mor', x, y, rnd(0, 6.28), pick(['graze', 'stand', 'walk']), { mor: 1, roam: 1 });
    // traffic (drives on the left)
    const ride = (road, s, dir, kind, sp, o = {}) => {
        const v = { road: R[road], s, dir, kind, sp, v: sp, ...tint(kind, o.p), roll_: 0, ...o };
        if (kind === 'bike') v.man = this.agent('man', { clip: 'ride' });
        if (kind === 'tractor') {
          v.man = this.agent('dada', { clip: 'drive' });
          if (o.trolley !== false) v.tr = { ...tint('trolley'), roll_: 0 };
        }
        if (kind === 'cart') {
          v.man = this.agent('dada', { clip: 'sit' });
          v.cam = this.agent('camel', { clip: 'walk', rate: sp / CYCLE.camel });
        }
        this.V.push(v);
        return v;
      },
      NL = R.nh.len,
      ML = R.main.len;
    ride('nh', 0.15 * NL, 1, 'truck', 14, { p: 0 });
    ride('nh', 0.55 * NL, -1, 'bus', 16);
    ride('nh', 0.82 * NL, 1, 'car', 21, { p: 1 });
    ride('nh', 0.35 * NL, -1, 'truck', 13.5, { p: 1 });
    ride('nh', 0.05 * NL, -1, 'jeep', 19);
    ride('nh', 0.68 * NL, 1, 'bike', 15);
    ride('nh', 0.95 * NL, -1, 'car', 20, { p: 0 });
    ride('nh', 0.47 * NL, 1, 'bus', 15.5);
    ride('main', 0.22 * ML, 1, 'tractor', 6.2, { p: 0 });
    ride('main', 0.6 * ML, -1, 'bike', 12, { p: 1 });
    ride('main', 0.4 * ML, 1, 'jeep', 13, { p: 0 });
    ride('main', 0.8 * ML, 1, 'bike', 11, { p: 0 });
    ride('main', 0.5 * ML, -1, 'cart', 1.35);
    ride('main', 0.33 * ML, -1, 'car', 13, { p: 4 });
    ride('main', 0.72 * ML, -1, 'tractor', 5.8, { p: 1 });
    ride('app', 200, 1, 'bike', 7.5, { p: 2 });
    ride('west', 380, -1, 'tractor', 4.2, { p: 1, trolley: false });
    ride('farm', 120, -1, 'cart', 1.25);
    this.parked = [];
    const park = (kind, x, y, ry, p) =>
      this.parked.push({ kind, x, y, ry, h: roads.ground(x, y).y, ...tint(kind, p), roll: kind === 'bike' || kind === 'scooter' ? 0.13 : 0 });
    data.b
      .filter(b => (b.t === 'pucca' || b.t === 'tall') && b.s % 4 === 0)
      .slice(0, 30)
      .forEach((b, i) => {
        const [x, y] = loc(b, b.w / 2 - 1.4, b.d / 2 + 0.8);
        if (roads.at(x, y) && roads.at(x, y).e < 0.2) return;
        park(['bike', 'scooter', 'bike'][i % 3], x, y, b.r + 1.25, i);
      });
    // motorbikes and a jeep where the Street View pictures show them
    for (const [t, x, z, a, k, p] of [
      ['vijay', 1.4, 1.5, 1.2, 'bike', 0],
      ['vijay', 7.1, -1.2, 0.5, 'bike', 3],
      ['vijay', -14, 1.5, 1.45, 'jeep', 0],
      ['dwar', 3.9, -2.2, 0.5, 'bike', 1], // inside: the lane beside the gate stays free
      ['dwar', 5.0, -2.5, 1.0, 'bike', 4],
      ['dwar', 6.2, -2.1, 0.2, 'bike', 2],
      ['panchayat', 7.2, 0.9, 1.3, 'bike', 1],
      // guesses: people who came to the two temples, and the owner of the tube well
      ['angan', 5.4, 2.6, 0.4, 'scooter', 1],
      ['angan', 6.7, 2.2, 0.7, 'bike', 3],
      ['kaman', 5.6, -5.6, 2.7, 'bike', 0],
      ['kaman', 7.0, -5.2, 2.9, 'bike', 2],
      ['bor', -3.4, 2.4, 0.9, 'bike', 4],
      ['dairy', 3.4, 2.4, 2.9, 'bike', 2],
      ['dairy', 4.6, 2.1, 2.7, 'bike', 4],
    ]) {
      const b = bl(t)[0];
      if (b) park(k, ...loc(b, x, b.d / 2 + z), b.r + a, p);
    }
    data.b
      .filter(b => b.t === 'tall')
      .slice(0, 6)
      .forEach((b, i) => {
        const [x, y] = loc(b, -b.w / 2 - 1.6, 0);
        if (!village.solids.some(s => Math.hypot(s.x - x, s.z + y) < 5.2 && !(Math.abs(s.x - b.x) < 0.1))) park(i % 2 ? 'car' : 'jeep', x, y, b.r, i);
      });
    const hs = bl('home')[0];
    if (hs) {
      // at the house, x to the east and z towards the road
      const at = (k, x, z, a, clip, up = 0) => this.put(k, ...loc(hs, x, z), hs.r + a, clip, { up });
      at('dada', -13.5, -5.55, 0.1, 'sit', 0.34); // on the cot in the verandah
      at('woman', -9.6, -2.9, Math.PI, 'stand', 0.05); // by the pots
      at('woman', 3.15, 1.2, 0.5, 'sit', -0.04);
      at('man', 6.7, 9.6, -2.3, 'stand'); // gives fodder at the round trough
      at('kid', -5.4, 3.0, 1.1, 'stand');
      const yd = bl('vado')[0]; // the yard by the road, in the axes of vado.js
      if (yd) {
        const y = (x, z) => loc(yd, x, z);
        park('scooter', ...y(-14.3, -9.3), yd.r + 3.25, 0);
        park('bike', ...y(-13.0, -9.1), yd.r + 3.3, 2);
        park('tractor', ...y(-17.9, -5.4), yd.r + 0.06, 0); // under the neems, its cloth roof is in vado.js
        park('jeep', ...y(-43.4, -9.6), yd.r + 1.9, 0);
        park('trolley', ...y(-44.0, -13.6), yd.r + 1.75, 0);
        this.runner('kid', ...y(-19.4, -13.4), 1.7, 0);
        this.put('dog', ...y(-19.4, -2.7), yd.r + 0.6, 'stand');
        this.put('dada', ...y(-6.2, -8.15), yd.r, 'sit', { up: 0.3 }); // on the cot in the verandah of the tiled house
      }
      const vn = bl('vahan')[0],
        pd = bl('padoshi')[0];
      if (vn) park('tractor', ...loc(vn, -1.6, 0.2), vn.r + 0.05, 0);
      if (pd) {
        this.put('dada', ...loc(pd, -5.2, 3.95), pd.r, 'sit', { up: 0.36 });
        this.put('woman', ...loc(pd, 2.6, 5.2 + 1.2), pd.r + 0.4, 'stand');
      }
    }
    this.birds(scene, B);
    this.flag(scene, village.flags);
    this.near = [];
  }
  // one more kind of body, drawn once: the person you are
  cast(m) {
    if (this.K[m.name]) return;
    this.K[m.name] = new Kind(this.scene, m, 1, true);
    this.Q[m.name] = { begin() {}, end() {}, add() {} };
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
  put(k, x, y, ry, clip, o = {}) {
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
    for (const p of this.parked) S.add({ ...box(p, ROOM[p.kind] || ROOM.bike), thin: 1 });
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
  walker(k, road, s, o = {}) {
    const sp = o.speed || (k === 'kid' ? rnd(1.0, 1.4) : k === 'dada' ? rnd(0.7, 0.95) : k === 'cow' || k === 'buffalo' ? 0.5 : rnd(0.85, 1.25)),
      dir = o.dir || (Math.random() < 0.5 ? 1 : -1),
      hw = road.w / 2,
      a = this.agent(k, {
        road,
        s_: s,
        dir,
        sp,
        lat: o.lat ?? (Math.random() < 0.8 ? rnd(hw * 0.45, hw + 0.2) : -rnd(hw * 0.4, hw)),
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
      D.set(
        pg
          ? [-112, 11 + Math.random() * 4, -118, 9 + Math.random() * 13]
          : i < 32
            ? [-285, 9 + Math.random() * 8, -130, 50 + Math.random() * 40]
            : [180, 30 + Math.random() * 8, 380, 70 + Math.random() * 30],
        i * 4,
      );
      E.set([Math.random() * 6.28, pg ? 0.55 : 0.16, pg ? 0.55 : 1.0, Math.random()], i * 4);
    }
    g.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 4));
    g.setAttribute('aE', new THREE.InstancedBufferAttribute(E, 4));
    g.instanceCount = n;
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...U },
      vertexShader: `attribute vec4 aD,aE; uniform float uTime; varying vec3 vW; varying float vL; void main(){ float t=uTime*aE.y+aE.x; vec3 c=vec3(aD.x+cos(t)*aD.w+sin(t*.37)*9.,aD.y+sin(t*1.7)*1.6,aD.z+sin(t)*aD.w); vec2 d=vec2(-sin(t),cos(t)); vec3 q=position*aE.z; q.y+=abs(q.x)*sin(uTime*(aE.z<.8?17.:8.)+aE.x*9.)*.85*(.4+.6*step(0.,sin(uTime*.7+aE.w*20.)+.5)); vec3 w=c+vec3(q.x*d.y+q.z*d.x,q.y,-q.x*d.x+q.z*d.y); vW=w; vL=aE.z; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader:
        'varying vec3 vW; varying float vL; uniform vec3 uSkyUp; void main(){ gl_FragColor=vec4((vL<.8?vec3(.20,.21,.24):vL<.99?vec3(.7):vec3(.05,.045,.045))*(.35+uSkyUp),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    const b = new THREE.Mesh(g, m);
    b.frustumCulled = false;
    scene.add(b);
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
      N1 = this.q.crowdNear,
      close = (this.close = this.close || []),
      show = (a, d) => {
        if (d < N1) {
          a.dd = d;
          close.push(a);
        } else Lo[a.k].add(a);
      };
    close.length = 0;
    for (const k in K) {
      K[k].begin();
      Lo[k].begin();
    }
    this.fleet.begin();
    this.near.length = 0;
    const lamp = U.uDusk.value,
      late = U.uNight.value.w > 0.95;
    for (const a of this.A) {
      if (a.road) {
        const d0 = Math.abs(a.x - eye.x) + Math.abs(a.y - eye.y);
        let sp = a.sp;
        if (me && Math.hypot(a.x - me.x, a.y - me.y) < 3.2 && me.v < 1) sp *= 0.3;
        a.s_ += a.dir * sp * dt;
        if (a.s_ > a.road.len - 1.5) {
          if (a.tag || a.k === 'goat') a.s_ = 20;
          else {
            a.s_ = a.road.len - 1.5;
            a.dir = -1;
          }
        }
        if (a.s_ < 1.5) {
          a.s_ = 1.5;
          a.dir = 1;
        }
        if (d0 > R2 * 2.2 && a.seen) continue;
        this.roads.pos(a.road, a.s_, q);
        const l = (a.lat + 0.18 * Math.sin(a.s_ * 0.23 + a.wob)) * a.dir,
          nx = -q.dy,
          ny = q.dx;
        a.x = q.x + nx * l;
        a.y = q.y + ny * l;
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
      if (late && (a.day || a.run || a.k === 'kid' || a.k === 'panihari' || (a.road && !a.tag && a.wob % 0.3 > 0.1))) continue; // at home for the night
      if (d < R2) {
        show(a, d);
        if (d < 26) this.near.push(a);
      }
    }
    for (const v of this.V) {
      const r = v.road;
      if (!r) {
        v.d = 999;
        if (late) continue;
        v.move(v, dt, me);
        v.light = lamp;
        v.d = Math.hypot(v.x - eye.x, v.y - eye.y);
        if (v.d > 420) continue;
        this.fleet.add(v.kind, v);
        Object.assign(v.man, { x: v.x - Math.sin(v.ry) * 0.52, y: v.y + Math.cos(v.ry) * 0.52, h: v.h + 1.1, ry: v.ry });
        if (v.d < 260) show(v.man, v.d);
        continue;
      }
      let off = v.dir * (r.med ? r.w * 0.27 : Math.min(r.w * 0.25, 2.4)),
        want = v.sp;
      if (me && me.road === r && r.w < 6) {
        const g = (me.s - v.s) * v.dir;
        if (g > -5 && g < 32) off += v.dir * 0.85;
      } // gives way on narrow roads
      // goes round a vehicle you left standing on the road
      if (me && me.park && me.park.road === r) {
        const g = (me.park.s - v.s) * v.dir,
          o = -me.park.lat,
          w = (me.park.m === 'tractor' ? 2.4 : 1.9) + (v.kind === 'bus' || v.kind === 'truck' ? 0.7 : 0);
        if (g > -6 && g < 34 && Math.abs(off - o) < w) off = Math.abs(o + w) < Math.abs(o - w) ? o + w : o - w;
      }
      // slow down behind others and behind the rider
      for (const o of this.V)
        if (o !== v && o.road === r && o.dir === v.dir) {
          const g = (o.s - v.s) * v.dir;
          if (g > 0 && g < 16 + v.sp * 0.8) want = Math.min(want, Math.max(0, o.v * (g > 9 ? 1 : 0.5)));
        }
      if (me && me.road === r) {
        const g = (me.s - v.s) * v.dir;
        if (g > 0 && g < 9 + v.v * 1.1 && Math.sign(-me.lat || off) === Math.sign(off)) want = Math.min(want, g < 6 ? 0 : Math.max(me.v, 0));
      }
      v.v += Math.max(Math.min(want - v.v, 2.2 * dt), -6 * dt);
      v.s += v.dir * v.v * dt;
      v.roll_ += v.v * dt;
      if (v.s > r.len) v.s = r === this.roads.by.nh ? 0 : ((v.dir = -1), r.len);
      if (v.s < 0) v.s = r === this.roads.by.nh ? r.len : ((v.dir = 1), 0);
      this.roads.pos(r, v.s, q);
      const nx = -q.dy,
        ny = q.dx;
      v.o = v.o === undefined ? off : v.o + (off - v.o) * Math.min(1, dt);
      v.x = q.x + nx * v.o;
      v.y = q.y + ny * v.o;
      v.h = q.h;
      const ry = Math.atan2(q.dx * v.dir, -q.dy * v.dir);
      v.ry = v.ry === undefined ? ry : v.ry + Math.atan2(Math.sin(ry - v.ry), Math.cos(ry - v.ry)) * Math.min(1, dt * 4);
      v.light = lamp;
      const d = Math.hypot(v.x - eye.x, v.y - eye.y);
      v.d = d;
      if (d > 620) continue;
      this.fleet.add(v.kind, v);
      const s = Math.sin(v.ry),
        c = Math.cos(v.ry),
        at = (a, z, y) => {
          a.x = v.x + s * z;
          a.y = v.y - c * z;
          a.h = v.h + y;
          a.ry = v.ry;
          if (d < 260) show(a, d);
        };
      if (v.kind === 'bike') at(v.man, 0, 0);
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
          this.fleet.add('trolley', t);
        }
      }
      if (v.kind === 'cart') {
        at(v.man, 1.0, 0.34);
        v.cam.rate = v.v / CYCLE.camel;
        at(v.cam, 2.6, 0);
      }
    }
    // the nearest first, because only 16 of each kind can be drawn
    const by = [];
    for (const p of this.parked) if ((p.dd = Math.hypot(p.x - eye.x, p.y - eye.y)) < this.q.parkRange) by.push(p);
    by.sort((a, b) => a.dd - b.dd);
    for (const p of by) this.fleet.add(p.kind, p);
    if (me && me.avatar) K[me.avatar.k].add(me.avatar);
    close.sort((a, b) => a.dd - b.dd);
    for (const a of close) (K[a.k].n < K[a.k].cap ? K : Lo)[a.k].add(a); // nearest people get the detailed body
    for (const k in K) {
      K[k].end();
      Lo[k].end();
    }
    this.fleet.end();
    if (me && me.own) this.feet.add(...me.own);
    this.feet.end();
  }
}
