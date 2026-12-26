// Builds every house and landmark out of simple pieces. Local axes: x = along the front, y = up, z = towards the street.
import { THREE, H, U, patch } from './core.js';
const NAMES = [
  'plaster',
  'oldplaster',
  'mud',
  'lipan',
  'brick',
  'concrete',
  'tile',
  'sheet',
  'tin',
  'hay',
  'planks',
  'shutter',
  'pavers',
  'asphalt',
  'sand',
  'soil',
  'drygrass',
  'furrow',
  'stone',
  'sandstone',
  'bark',
  'metal',
  'floor',
  'chhana',
  'flat',
  'glass',
  'lamp',
  // drawn in the shader, in metres, with the colour given: patterned wall tiles, flowered tiles, stone slabs, painted diamonds
  'bhat',
  'phul',
  'aras',
  'hira',
];
export const L = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const SC = [2.8, 2.6, 2.4, 1.6, 1.9, 2.6, 2.7, 2.2, 1.8, 1.6, 1.5, 2.4, 1.8, 3, 3, 3, 3.2, 2.8, 2.2, 2.2, 1.2, 1.6, 2.4, 1.9, 1, 1, 1, 1, 1, 1, 1];
export const GAIN = NAMES.slice(0, 24).map(n => (['plaster', 'planks', 'shutter', 'metal'].includes(n) ? 1.98 : n === 'oldplaster' ? 1.75 : 1));
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export const rng = s => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const WHITE = [255, 255, 255];

export class Mesher {
  constructor() {
    this.P = [];
    this.N = [];
    this.T = [];
    this.C = [];
    this.L = [];
    this.I = [];
    this.I2 = [];
    this.J = this.I;
    this.x = this.y = this.z = 0;
    this.c = 1;
    this.s = 0;
    this.base = 0;
  }
  at(x, y, z, ry) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.c = Math.cos(ry);
    this.s = Math.sin(ry);
    this.ry = ry;
    this.base = 0;
    return this;
  }
  sub(x, y, z, ry, f) {
    const o = [this.x, this.y, this.z, this.ry, this.base],
      [X, Y, Z] = this.w(x, y, z);
    this.at(X, Y, Z, this.ry + ry);
    this.base = o[4] + y;
    f();
    this.at(...o);
    this.base = o[4];
  }
  w(x, y, z) {
    return [this.x + x * this.c + z * this.s, this.y + y, this.z - x * this.s + z * this.c];
  }
  v(p, n, u, v, t, ao, l) {
    const [x, y, z] = this.w(p[0], p[1], p[2]);
    this.P.push(x, y, z);
    this.N.push((n[0] * this.c + n[2] * this.s) * 127, n[1] * 127, (-n[0] * this.s + n[2] * this.c) * 127, 0);
    this.T.push(u, v);
    this.C.push(t[0], t[1], t[2], ao * 255);
    this.L.push(l, this.dust === false ? 9 : this.base + p[1]);
    return this.P.length / 3 - 1;
  }
  // a b c d go round the face: bottom-left, bottom-right, top-right, top-left as seen from outside
  quad(a, b, c, d, l, t = WHITE, ao = 1, o = {}) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
      n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
      m = Math.hypot(...n) || 1;
    n[0] /= m;
    n[1] /= m;
    n[2] /= m;
    const s = o.s || SC[l],
      U0 = o.u || 0,
      V0 = o.v || 0,
      w = Math.hypot(...e) / s,
      h = Math.hypot(...f) / s,
      A = Array.isArray(ao) ? ao : [ao, ao, ao, ao],
      q = o.rot
        ? [
            [V0, U0],
            [V0, U0 + w],
            [V0 + h, U0 + w],
            [V0 + h, U0],
          ]
        : [
            [U0, V0],
            [U0 + w, V0],
            [U0 + w, V0 + h],
            [U0, V0 + h],
          ];
    const i = this.v(a, n, ...q[0], t, A[0], l);
    this.v(b, n, ...q[1], t, A[1], l);
    this.v(c, n, ...q[2], t, A[2], l);
    this.v(d, n, ...q[3], t, A[3], l);
    this.J.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  tri(a, b, c, l, t = WHITE, ao = 1) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
      m = Math.hypot(...n) || 1,
      s = SC[l];
    n[0] /= m;
    n[1] /= m;
    n[2] /= m;
    const uv = p => (Math.abs(n[2]) > Math.abs(n[0]) ? [p[0] / s, p[1] / s] : [p[2] / s, p[1] / s]);
    const i = this.v(a, n, ...uv(a), t, ao, l);
    this.v(b, n, ...uv(b), t, ao, l);
    this.v(c, n, ...uv(c), t, ao, l);
    this.J.push(i, i + 1, i + 2);
  }
  // box from corner to corner; skip = letters of faces to leave out (f b l r t u)
  box(x0, x1, y0, y1, z0, z1, l, t = WHITE, o = {}) {
    const k = o.skip || '',
      a0 = o.ao0 ?? 0.72,
      a1 = o.ao1 ?? 1,
      A = [a0, a0, a1, a1],
      q = { u: o.u || 0, v: o.v || 0, rot: o.rot, s: o.s };
    k.includes('f') || this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], l, t, A, q);
    k.includes('b') || this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], l, t, A, q);
    k.includes('r') || this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], l, t, A, q);
    k.includes('l') || this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], l, t, A, q);
    k.includes('t') || this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], o.lt ?? l, o.tt || t, o.at ?? 1, q);
    k.includes('u') || this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], l, t, 0.45, q);
  }
  // wall facing +z with openings cut out: holes [{x0,x1,y0,y1}]
  wall(x0, x1, y0, y1, z, l, t, holes = [], o = {}) {
    const X = [x0, x1],
      Y = [y0, y1];
    if (y1 - y0 > 1.6) Y.push(y0 + 0.55, y1 - 0.45);
    for (const h of holes) {
      X.push(h.x0, h.x1);
      Y.push(h.y0, h.y1);
    }
    const S = a => [...new Set(a.map(v => +v.toFixed(3)))].sort((p, q) => p - q),
      xs = S(X),
      ys = S(Y),
      sh = o.shade || 1,
      ao = y => (y - y0 < 0.5 ? 0.62 + (0.36 * (y - y0)) / 0.5 : y1 - y < 0.4 ? 0.98 - (o.eave ?? 0.16) * (1 - (y1 - y) / 0.4) : 0.98) * sh,
      u = o.u || 0,
      sc = k => o.s || SC[k];
    for (let i = 0; i < xs.length - 1; i++)
      for (let j = 0; j < ys.length - 1; j++) {
        const a = xs[i],
          b = xs[i + 1],
          c = ys[j],
          d = ys[j + 1],
          mx = (a + b) / 2,
          my = (c + d) / 2;
        if (holes.some(h => mx > h.x0 && mx < h.x1 && my > h.y0 && my < h.y1)) continue;
        const k = l === L.lipan || !o.band || my > o.band ? [l, t] : [o.bl ?? l, o.bt || t];
        this.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], k[0], k[1], [ao(c), ao(c), ao(d), ao(d)], { u: u + a / sc(k[0]), v: c / sc(k[0]), s: o.s });
      }
  }
  lathe(pr, x, z, n, l, t = WHITE, o = {}) {
    // pr: [radius, height] pairs from the bottom up
    const R = [],
      S = SC[l],
      per = Math.max(1, Math.round((2 * Math.PI * Math.max(...pr.map(p => p[0]))) / S));
    let len = 0;
    pr.forEach((p, i) => {
      const a = pr[Math.max(i - 1, 0)],
        b = pr[Math.min(i + 1, pr.length - 1)],
        dr = b[0] - a[0],
        dy = b[1] - a[1],
        m = Math.hypot(dr, dy) || 1;
      if (i) len += Math.hypot(p[0] - pr[i - 1][0], p[1] - pr[i - 1][1]);
      const row = [];
      for (let k = 0; k <= n; k++) {
        const g = (k / n) * 2 * Math.PI + (o.turn || 0),
          s = Math.sin(g),
          c = Math.cos(g),
          f = o.ribs ? 1 + o.ribs[1] * Math.abs(Math.cos((g * o.ribs[0]) / 2)) : 1;
        row.push(
          this.v(
            [x + s * p[0] * f, p[1], z + c * p[0] * f],
            [(s * dy) / m, -dr / m, (c * dy) / m],
            (k / n) * per,
            len / S,
            Array.isArray(t[0]) ? t[Math.min(i, t.length - 1)] : t,
            o.ao ? o.ao(p[1]) : 0.95,
            l,
          ),
        );
      }
      R.push(row);
    });
    for (let i = 0; i < R.length - 1; i++)
      for (let k = 0; k < n; k++) this.J.push(R[i][k], R[i][k + 1], R[i + 1][k + 1], R[i][k], R[i + 1][k + 1], R[i + 1][k]);
  }
  pole(a, b, r, l, t, n = 5) {
    // thin round bar between two points
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      m = Math.hypot(...d),
      D = d.map(v => v / m),
      q = Math.abs(D[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
      e = [D[1] * q[2] - D[2] * q[1], D[2] * q[0] - D[0] * q[2], D[0] * q[1] - D[1] * q[0]],
      k = Math.hypot(...e);
    e.forEach((_, i) => (e[i] /= k));
    const f = [D[1] * e[2] - D[2] * e[1], D[2] * e[0] - D[0] * e[2], D[0] * e[1] - D[1] * e[0]],
      R = [[], []];
    for (let i = 0; i <= n; i++) {
      const g = (i / n) * 2 * Math.PI,
        c = Math.cos(g),
        s = Math.sin(g),
        N = [0, 1, 2].map(j => e[j] * c + f[j] * s);
      [a, b].forEach((p, w) => R[w].push(this.v([p[0] + N[0] * r, p[1] + N[1] * r, p[2] + N[2] * r], N, i / n, (w * m) / SC[l], t, 0.9, l)));
    }
    for (let i = 0; i < n; i++) this.J.push(R[0][i], R[0][i + 1], R[1][i + 1], R[0][i], R[1][i + 1], R[1][i]);
  }
  fine(f) {
    const o = this.J;
    this.J = this.I2;
    f();
    this.J = o;
  } // little parts, only drawn close by
  geometry() {
    if (!this.I.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.N), 4, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.T, 2));
    g.setAttribute('aC', new THREE.BufferAttribute(new Uint8ClampedArray(this.C), 4, true));
    g.setAttribute('aL', new THREE.Float32BufferAttribute(this.L, 2));
    const X = I => (this.P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    g.setIndex(X(this.I));
    g.computeBoundingSphere();
    if (this.I2.length) {
      const h = new THREE.BufferGeometry();
      for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
      h.setIndex(X(this.I2));
      h.boundingSphere = g.boundingSphere;
      g.userData.fine = h;
    }
    return g;
  }
}

export function archMaterial() {
  return patch(
    new THREE.MeshLambertMaterial(),
    {
      key: 'arch',
      bias: 1,
      vpars: 'attribute vec4 aC; attribute vec2 aL; varying vec4 vC; varying vec2 vL2; varying vec2 vU;',
      vbegin: 'vC=vec4(pow(aC.rgb,vec3(2.2)),aC.a); vL2=aL; vU=uv;',
      fpars: `precision highp sampler2DArray; uniform sampler2DArray tSurf,tSurfN; uniform sampler2D uNoise; uniform float uGain[24]; uniform vec3 uSkyUp; varying vec4 vC; varying vec2 vL2; varying vec2 vU; vec3 nm_; float ly_;
      // k = which pattern, f = how much of it one pixel covers: far away only the mean colour is left
      vec3 bhat_(float k,vec3 c,vec2 f){
        if(k<27.5){ vec2 p=fract(vU/.2)-.5,a=abs(p); float w=max(f.x,f.y)/.2,r=length(p),d=min(min(abs(a.x+a.y-.5)*.72,abs(r-.27)),abs(length(a-.5)-.2)); if(r<.2) d=min(d,min(a.x,a.y)); float g=1.-smoothstep(.035,.05+w,d); g=mix(g,.36,smoothstep(.2,.7,w)); vec2 q=abs(fract(vU/.4)-.5); return mix(mix(c,vec3(.50,.43,.36),g),vec3(.16,.14,.13),(1.-smoothstep(.004,.008+w,.5-max(q.x,q.y)))*.5*(1.-smoothstep(.2,.6,w))); }
        if(k<28.5){ vec2 q=vU/vec2(.125,.13),i=floor(q),p=fract(q)-.5; float w=max(f.x,f.y)/.12,o=mod(i.x+i.y,2.),r=length(p-vec2(0.,.08)),n=1.-smoothstep(-.02-w*.5,.02+w*.5,r-(.17+.06*cos(5.*atan(p.y-.08,p.x)))),e=1.-smoothstep(.02,.04+w,abs(p.x-.13*sin(p.y*11.))+step(-.02,p.y)); vec3 m=mix(c,o>.5?vec3(.50,.10,.03):vec3(.09,.16,.07),n*.85); m=mix(m,vec3(.10,.16,.07),e*.7); m=mix(m,c*vec3(.80,.76,.70),smoothstep(.3,.9,w)); vec2 j=abs(fract(vU/vec2(.25,.39))-.5); return m*(1.-.18*(1.-smoothstep(.004,.01+w,.5-max(j.x,j.y)))*(1.-smoothstep(.3,.8,w))); }
        if(k<29.5){ vec2 q=vU/vec2(.6,.3); float ro=floor(q.y); q.x+=.5*mod(ro,2.)+.17*sin(ro*5.1); vec2 i=floor(q),p=fract(q); float h=fract(sin(dot(mod(i,97.),vec2(12.99,78.23)))*437.58),a=h>.5?1.:-1.; vec4 v=texture2D(uNoise,vec2(vU.x*.55+vU.y*.9*a,vU.y*.5-vU.x*.25*a)*.62+h*7.); float s=smoothstep(.42,.60,v.r)*.6+smoothstep(.52,.60,v.g)*.5; vec2 e=min(p,1.-p)*vec2(.6,.3); float w=max(f.x,f.y); return c*(.84+.26*h)*(1.-.46*s*vec3(.92,1.,1.05))*(1.-.40*(1.-smoothstep(.002,.005+w,min(e.x,e.y)))*(1.-smoothstep(.03,.12,w))); }
        float w=f.x+f.y,d=abs(vU.x)+abs(fract(vU.y)-.5)*2.,g=max(1.-smoothstep(.03,.05+w,abs(d-.86)),1.-smoothstep(.025,.05+w,abs(d-.42))); return mix(c,vec3(.52,.24,.13),mix(g,.2,smoothstep(.3,1.,w))*.75); }`,
      fmap: `ly_=floor(vL2.x+.5); float l3=min(ly_,23.); vec3 q3=vec3(vU.x,-vU.y,l3); vec4 t_=texture(tSurf,q3),q_=texture(tSurfN,q3); nm_=vec3(q_.rg*2.-1.,1.); vec3 alb=ly_>23.5?vC.rgb:t_.rgb*uGain[int(l3)]*vC.rgb; if(ly_>23.5) nm_=vec3(0.,0.,1.);
      float ns=texture2D(uNoise,vec2(vW.x+vW.y*.6,vW.z-vW.y*.4)*.085).r,n2=texture2D(uNoise,vec2(vW.x-vW.z,vW.y*.35)*.21).g; if(ly_<24.5){ alb*=.86+.26*ns; alb*=1.-.16*smoothstep(.45,.85,n2);
      float ft=smoothstep(.9,0.,vL2.y+(ns-.5)*.8); alb=mix(alb,vec3(.40,.285,.18)*(.65+.6*n2),ft*.45);
      vec3 wn=inverseTransformDirection(normalize(vNormal),viewMatrix); float wa=1.-smoothstep(.3,.6,abs(wn.y)); vec2 aw=vec2(dot(vW.xz,vec2(wn.z,-wn.x)),vW.y);
      vec4 s1=texture2D(uNoise,aw*vec2(.23,.016)),s2=texture2D(uNoise,aw*vec2(.93,.05)),s3=texture2D(uNoise,aw*.17),s4=texture2D(uNoise,vW.xz*.0065);
      if(ly_>18.5&&ly_<19.5&&wa>.5){ vec2 b_=vec2(vU.x*2.3+.05*(n2-.5),vU.y*6.+.22*(s3.g-.5)); float ro=floor(b_.y); b_.x+=.5*mod(ro,2.)+.13*sin(ro*7.3); vec2 f_=fract(b_),i_=floor(b_); float e_=min(min(f_.x,1.-f_.x)*.42,min(f_.y,1.-f_.y)*.21),fw_=fwidth(vU.y)*1.05,k_=1.-smoothstep(.05,.14,fw_);
        alb*=1.+k_*(.26*(fract(sin(dot(mod(i_,64.),vec2(12.99,78.23)))*437.58)-.5)-.30*(1.-smoothstep(.0,.020+fw_,e_+(n2-.5)*.03))); }
      // rain has run down the walls, and they are damp and dark at the foot
      float ru=(smoothstep(.50,.78,s1.b)*.55+smoothstep(.55,.80,s2.r)*.45)*wa; alb*=1.-ru*vec3(.26,.29,.34); alb*=1.-wa*.30*smoothstep(.55,.0,vL2.y+(s3.g-.5)*.9);
      // here and there the plaster has come off and the bricks show
      if(ly_<1.5&&wa>.5&&vL2.y<8.){ float g=s3.r*.62+texture2D(uNoise,aw*.61).a*.38+.20*smoothstep(1.3,.0,vL2.y)-.05+.30*(s4.g-.5); float of=smoothstep(.785,.793,g),rm=smoothstep(.755,.785,g)*(1.-of); vec3 bu=vec3(aw/1.35,4.); vec3 br=texture(tSurf,bu).rgb*vec3(.82,.80,.80); alb=mix(alb*(1.-.32*rm),br*(.75+.4*n2),of); nm_=mix(nm_,vec3(texture(tSurfN,bu).rg*2.-1.,1.),of); }
      if(ly_>6.5&&ly_<8.5) alb=mix(alb,vec3(.23,.105,.05)*(.6+.8*n2),smoothstep(.56,.74,s1.r*.5+s3.b*.5)*.6); // rust on tin
      alb*=1.-(1.-wa)*.22*smoothstep(.45,.75,s3.b); }
      if(ly_>24.5&&ly_<25.5) alb=vec3(.016,.020,.024); vec2 fu_=fwidth(vU); if(ly_>26.5) alb=bhat_(ly_,vC.rgb,fu_)*(.86+.24*ns)*(1.-.12*n2); diffuseColor.rgb=alb;`,
      fnormal: 'normal=bump(normal,-vViewPosition,vU,vec3(nm_.xy*.9,1.));',
      femit: 'if(ly_>25.5&&ly_<26.5) totalEmissiveRadiance+=vC.rgb*(.08+uDusk*5.); else if(ly_>24.5&&ly_<25.5) totalEmissiveRadiance+=vec3(1.,.50,.17)*uDusk*vC.r*.55;',
      flight: 'reflectedLight.indirectDiffuse*=vC.a; reflectedLight.directDiffuse*=mix(1.,vC.a,.3);',
      fend: 'if(ly_>24.5&&ly_<25.5){ vec3 V=normalize(vW-cameraPosition),Nw=inverseTransformDirection(normal,viewMatrix),R=reflect(V,Nw); float fr=.05+.6*pow(1.-max(dot(-V,Nw),0.),3.); gl_FragColor.rgb+=mix(hazeCol(R),uSkyUp,clamp(R.y*1.6,0.,1.))*fr*.7; }',
    },
    { uGain: { value: GAIN } },
  );
}

/* ---------- colours people paint with ---------- */
const PAINT = [
  0xf3ead6, 0xf7f3e8, 0xf2dfae, 0xcfe3d2, 0xbcd8e4, 0xf0c9b4, 0xe9d3e0, 0xf4d9a0, 0xdfe6c4, 0xe8e2d4, 0xa9cfd0, 0xf1b98f, 0xf8f6f0, 0xd9e8ee,
].map(hex);
const BAND = [0x8c3b2a, 0x2f5f86, 0x3c7a5a, 0x9b5a2c, 0x6a3f63, 0xb5472f, 0x36727d, 0x7d6b55].map(hex);
const DOOR = [0x2e6f8e, 0x3d7d4f, 0x6b4226, 0x7a2f25, 0x2c5c9a, 0x55402f, 0x1f6d69, 0x8a5a2b].map(hex);
const CLOTH = [0xc0392b, 0x1f6f8b, 0xe5a823, 0x7b3f8c, 0xe8e4da, 0x2f8a5b, 0xd35d8a, 0x34495e].map(hex);
const pick = (r, a) => a[(r() * a.length) | 0],
  dim = (c, k) => c.map(v => Math.min(255, v * k));

/* ---------- small parts ---------- */
const IRON = [58, 58, 62],
  WOOD = [120, 84, 56],
  CEM = [255, 255, 255];
function windowAt(m, x, y, w, h, z, r, c = {}) {
  // hole edges, dark inside, frame, iron bars, shade slab
  const x0 = x - w / 2,
    x1 = x + w / 2,
    y1 = y + h,
    d = 0.13,
    zi = z - d,
    t = c.wall || [225, 220, 210],
    f = c.col || DOOR[0],
    lit = r() < 0.45 ? [255, 0, 0] : [0, 0, 0];
  m.quad([x0, y, z], [x1, y, z], [x1, y, zi], [x0, y, zi], L.plaster, t, 0.8);
  m.quad([x0, y1, zi], [x1, y1, zi], [x1, y1, z], [x0, y1, z], L.plaster, t, 0.4);
  m.quad([x0, y, z], [x0, y, zi], [x0, y1, zi], [x0, y1, z], L.plaster, t, 0.6);
  m.quad([x1, y, zi], [x1, y, z], [x1, y1, z], [x1, y1, zi], L.plaster, t, 0.6);
  m.quad([x0, y, zi], [x1, y, zi], [x1, y1, zi], [x0, y1, zi], L.glass, lit);
  const b = 0.055;
  m.fine(() => {
    for (const [a, p, q, s] of [
      [x0, x0 + b, y, y1],
      [x1 - b, x1, y, y1],
      [x - b / 2, x + b / 2, y, y1],
      [x0, x1, y, y + b],
      [x0, x1, y1 - b, y1],
    ])
      m.quad([a, q, zi + 0.04], [p, q, zi + 0.04], [p, s, zi + 0.04], [a, s, zi + 0.04], L.flat, f, 0.8);
    const n = Math.round(w / 0.14);
    for (let i = 1; i < n; i++) {
      const g = x0 + (w * i) / n;
      m.quad([g - 0.007, y, z - 0.03], [g + 0.007, y, z - 0.03], [g + 0.007, y1, z - 0.03], [g - 0.007, y1, z - 0.03], L.flat, IRON, 0.9);
    }
    for (const g of [0.33, 0.66])
      m.quad(
        [x0, y + h * g - 0.009, z - 0.028],
        [x1, y + h * g - 0.009, z - 0.028],
        [x1, y + h * g + 0.009, z - 0.028],
        [x0, y + h * g + 0.009, z - 0.028],
        L.flat,
        IRON,
        0.9,
      );
  });
  if (c.shade !== false) m.box(x0 - 0.2, x1 + 0.2, y1 + 0.1, y1 + 0.17, z - 0.02, z + 0.46, L.concrete, c.slab || CEM, { ao0: 0.8 });
}
function doorAt(m, x, y, w, h, z, r, c = {}) {
  const x0 = x - w / 2,
    x1 = x + w / 2,
    y1 = y + h,
    zi = z - 0.15,
    t = c.wall || [225, 220, 210],
    f = c.col || DOOR[0],
    open = c.open ?? r() < 0.3;
  m.quad([x0, y1, zi], [x1, y1, zi], [x1, y1, z], [x0, y1, z], L.plaster, t, 0.4);
  m.quad([x0, y, z], [x0, y, zi], [x0, y1, zi], [x0, y1, z], L.plaster, t, 0.55);
  m.quad([x1, y, zi], [x1, y, z], [x1, y1, z], [x1, y1, zi], L.plaster, t, 0.55);
  if (open) {
    m.quad([x0, y, zi], [x1, y, zi], [x1, y1, zi], [x0, y1, zi], L.glass, [255, 0, 0]);
    m.box(x1 - 0.03, x1 + 0.02, y, y1 - 0.02, z, z + w * 0.48, L.planks, f, { rot: true });
  } else {
    m.quad([x0, y, zi], [x, y, zi], [x, y1, zi], [x0, y1, zi], L.planks, f, [0.6, 0.6, 0.85, 0.85], { rot: true, u: r() });
    m.quad([x, y, zi], [x1, y, zi], [x1, y1, zi], [x, y1, zi], L.planks, f, [0.6, 0.6, 0.85, 0.85], { rot: true, u: r() });
    m.fine(() => {
      for (const s of [-1, 1])
        for (const g of [0.16, 0.56])
          m.box(x + s * w * 0.25 - w * 0.16, x + s * w * 0.25 + w * 0.16, y + h * g, y + h * (g + 0.28), zi, zi + 0.025, L.planks, dim(f, 1.15), {
            skip: 'bu',
            rot: true,
          });
      m.box(x - 0.012, x + 0.012, y, y1, zi, zi + 0.03, L.flat, dim(f, 0.6), { skip: 'bu' });
    });
  }
  const b = 0.07;
  m.fine(() => {
    m.box(x0 - b, x0, y, y1 + b, z - 0.02, z + 0.035, L.planks, dim(f, 0.8), { skip: 'b', rot: true });
    m.box(x1, x1 + b, y, y1 + b, z - 0.02, z + 0.035, L.planks, dim(f, 0.8), { skip: 'b', rot: true });
    m.box(x0, x1, y1, y1 + b, z - 0.02, z + 0.035, L.planks, dim(f, 0.8), { skip: 'b' });
    if (r() < 0.6)
      for (let i = 0; i < 11; i++) {
        const g = x0 + (w * (i + 0.5)) / 11,
          k = y1 + 0.02 - 0.03 * Math.sin((Math.PI * i) / 10);
        m.tri([g - 0.05, k, z + 0.045], [g, k - 0.13, z + 0.045], [g + 0.05, k, z + 0.045], L.flat, i % 3 ? [66, 118, 48] : [232, 142, 28], 0.95);
      }
  }); // toran of leaves and marigolds
}
const hole = (x, y, w, h) => ({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h });
function charpai(m, x, z, ry, up = 0) {
  m.fine(() => {
    m.sub(x, up, z, ry, () => {
      for (const a of [-0.42, 0.42])
        for (const b of [-0.9, 0.9]) m.box(a - 0.03, a + 0.03, 0, 0.46, b - 0.03, b + 0.03, L.planks, WOOD, { rot: true });
      for (const a of [-0.42, 0.42]) m.box(a - 0.025, a + 0.025, 0.36, 0.42, -0.9, 0.9, L.planks, WOOD);
      for (const b of [-0.9, 0.9]) m.box(-0.42, 0.42, 0.36, 0.42, b - 0.025, b + 0.025, L.planks, WOOD);
      m.quad([-0.4, 0.4, 0.88], [0.4, 0.4, 0.88], [0.4, 0.4, -0.88], [-0.4, 0.4, -0.88], L.hay, [255, 246, 226], 0.95);
      m.quad([-0.4, 0.38, -0.88], [0.4, 0.38, -0.88], [0.4, 0.38, 0.88], [-0.4, 0.38, 0.88], L.hay, [190, 170, 140], 0.5);
    });
  });
}
function pots(m, x, z, y, r) {
  m.fine(() => {
    m.box(x - 0.55, x + 0.55, y, y + 0.55, z - 0.22, z + 0.22, L.concrete, CEM);
    for (let i = 0; i < 3; i++) {
      const s = 0.9 + r() * 0.25,
        a = x - 0.36 + i * 0.36,
        c = i === 2 ? [205, 200, 190] : [176, 92, 58];
      m.lathe(
        [
          [0.05 * s, y + 0.55],
          [0.14 * s, y + 0.62],
          [0.17 * s, y + 0.72],
          [0.13 * s, y + 0.84],
          [0.07 * s, y + 0.89],
          [0.09 * s, y + 0.93],
          [0, y + 0.92],
        ],
        a,
        z,
        10,
        L.flat,
        c,
        { ao: h => 0.6 + 0.4 * Math.min((h - y - 0.55) / 0.25, 1) },
      );
    }
  });
}
function tankOn(m, x, y, z, r) {
  const c = r() < 0.72 ? [34, 34, 37] : [232, 232, 226];
  m.box(x - 0.55, x + 0.55, y, y + 0.22, z - 0.55, z + 0.55, L.brick, CEM);
  m.lathe(
    [
      [0.5, y + 0.22],
      [0.52, y + 0.42],
      [0.5, y + 0.5],
      [0.52, y + 0.62],
      [0.5, y + 0.7],
      [0.52, y + 0.85],
      [0.5, y + 1.05],
      [0.34, y + 1.22],
      [0.2, y + 1.25],
      [0.2, y + 1.31],
      [0, y + 1.32],
    ],
    x,
    z,
    14,
    L.flat,
    c,
    { ao: h => 0.75 + 0.25 * Math.min((h - y) / 0.8, 1) },
  );
}
function dish(m, x, y, z, ry) {
  m.fine(() => {
    m.sub(x, y, z, ry, () => {
      m.pole([0, 0, 0], [0, 0.55, 0], 0.02, L.flat, [120, 120, 122]);
      const n = 12,
        R = [[], []];
      for (let k = 0; k <= n; k++) {
        const a = (k / n) * 6.2832;
        R[0].push([0, 0.7, 0.02]);
        R[1].push([Math.cos(a) * 0.36, 0.7 + Math.sin(a) * 0.34, 0.12]);
      }
      for (let k = 0; k < n; k++) {
        m.tri(R[0][k], R[1][k], R[1][k + 1], L.flat, [205, 205, 205], 0.9);
        m.tri(R[0][k], R[1][k + 1], R[1][k], L.flat, [170, 170, 172], 0.8);
      }
      m.pole([0, 0.42, 0.1], [0, 0.62, 0.48], 0.01, L.flat, [90, 90, 92], 4);
    });
  });
}
function stairs(m, x, z0, dir, h, w, n, t) {
  for (let i = 0; i < n; i++) {
    const a = z0 + dir * i * 0.27,
      b = a + dir * 0.27,
      y = (h * (i + 1)) / n;
    m.box(x - w / 2, x + w / 2, Math.max(0, y - 0.55), y, Math.min(a, b), Math.max(a, b), L.concrete, t, { skip: 'u' });
  }
}
function parapet(m, x0, x1, z0, z1, y, h, t, cap, r) {
  const e = 0.11,
    k = r() < 0.45;
  for (const [a, b, c, d] of [
    [x0, x1, z1 - e, z1],
    [x0, x1, z0, z0 + e],
    [x0, x0 + e, z0 + e, z1 - e],
    [x1 - e, x1, z0 + e, z1 - e],
  ]) {
    m.box(a, b, y, y + h, c, d, L.plaster, t, { ao0: 0.85, u: r() });
    m.box(a - 0.03, b + 0.03, y + h, y + h + 0.05, c - 0.03, d + 0.03, L.plaster, cap, { ao0: 0.8 });
  }
  if (k)
    m.fine(() => {
      const n = Math.floor((x1 - x0) / 0.62);
      for (let i = 0; i < n; i++) {
        const a = x0 + ((x1 - x0) * (i + 0.5)) / n;
        m.box(a - 0.2, a + 0.2, y + h * 0.22, y + h * 0.78, z1, z1 + 0.02, L.plaster, i % 2 ? cap : dim(t, 0.82), { skip: 'bu' });
      }
    });
}
function clothes(m, a, b, y, r) {
  m.fine(() => {
    m.pole([a[0], 0, a[1]], [a[0], y, a[1]], 0.025, L.planks, WOOD);
    m.pole([b[0], 0, b[1]], [b[0], y, b[1]], 0.025, L.planks, WOOD);
    m.pole([a[0], y, a[1]], [b[0], y, b[1]], 0.006, L.flat, [210, 210, 205], 3);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.3) / n,
        g = f + 0.13,
        h = 0.55 + r() * 0.75,
        p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
        [x0, z0] = p(f),
        [x1, z1] = p(g),
        c = pick(r, CLOTH),
        A = [x0, y - h, z0],
        B = [x1, y - h, z1],
        C = [x1, y, z1],
        D = [x0, y, z0];
      m.quad(A, B, C, D, L.flat, c, [0.8, 0.85, 1, 1]);
      m.quad(B, A, D, C, L.flat, c, [0.8, 0.75, 0.9, 0.9]);
    }
  });
}
function hayStack(m, x, z, s) {
  m.lathe(
    [
      [1.25 * s, 0],
      [1.38 * s, 0.5 * s],
      [1.3 * s, 1.1 * s],
      [1.0 * s, 1.75 * s],
      [0.55 * s, 2.3 * s],
      [0.12 * s, 2.65 * s],
      [0, 2.68 * s],
    ],
    x,
    z,
    14,
    L.hay,
    [255, 248, 226],
    { ao: h => 0.6 + 0.4 * Math.min(h / 0.9, 1), ribs: [7, 0.05] },
  );
}
function chhana(m, x, z, s, ry) {
  m.sub(x, 0, z, ry, () => {
    const w = 1.5 * s,
      d = 0.75 * s,
      h = 1.15 * s,
      k = 0.32;
    m.quad([-w, 0, d], [w, 0, d], [w - k, h, d * 0.35], [-w + k, h, d * 0.35], L.chhana, WHITE, [0.6, 0.6, 1, 1]);
    m.quad([w, 0, -d], [-w, 0, -d], [-w + k, h, -d * 0.35], [w - k, h, -d * 0.35], L.chhana, WHITE, [0.6, 0.6, 1, 1]);
    m.quad([w, 0, d], [w, 0, -d], [w - k, h, -d * 0.35], [w - k, h, d * 0.35], L.chhana, WHITE, [0.6, 0.6, 1, 1]);
    m.quad([-w, 0, -d], [-w, 0, d], [-w + k, h, d * 0.35], [-w + k, h, -d * 0.35], L.chhana, WHITE, [0.6, 0.6, 1, 1]);
    m.quad([-w + k, h, d * 0.35], [w - k, h, d * 0.35], [w - k, h, -d * 0.35], [-w + k, h, -d * 0.35], L.chhana, WHITE, 1);
  });
}
function wallRun(m, x0, z0, x1, z1, h, l, t, o = {}) {
  const n = Math.hypot(x1 - x0, z1 - z0),
    ry = Math.atan2(-(z1 - z0), x1 - x0);
  m.sub(x0, 0, z0, ry, () => {
    m.wall(0, n, 0, h, 0.09, l, t, [], { s: o.s });
    m.sub(n, 0, 0, Math.PI, () => m.wall(0, n, 0, h, 0.09, l, t, [], { s: o.s }));
    m.quad([0, 0, -0.09], [0, 0, 0.09], [0, h, 0.09], [0, h, -0.09], l, t, 0.8);
    m.quad([n, 0, 0.09], [n, 0, -0.09], [n, h, -0.09], [n, h, 0.09], l, t, 0.8);
    m.box(-0.03, n + 0.03, h, h + 0.05, -0.13, 0.13, o.cl ?? L.concrete, o.cap || CEM);
  });
}
function gatePosts(m, x, z, w, h, t, cap, col) {
  for (const s of [-1, 1]) {
    const a = x + s * (w / 2 + 0.2);
    m.box(a - 0.2, a + 0.2, 0, h, z - 0.2, z + 0.2, L.plaster, t, { ao0: 0.65 });
    m.box(a - 0.26, a + 0.26, h, h + 0.1, z - 0.26, z + 0.26, L.plaster, cap);
    m.lathe(
      [
        [0.0, h + 0.1],
        [0.13, h + 0.16],
        [0.15, h + 0.24],
        [0.1, h + 0.34],
        [0, h + 0.4],
      ],
      a,
      z,
      8,
      L.plaster,
      cap,
    );
  }
  for (const s of [-1, 1])
    m.sub(x + (s * w) / 2, 0, z, s * 0.9, () => {
      const q = -s,
        a = Math.min(0, (q * w) / 2),
        b = Math.max(0, (q * w) / 2),
        n = 7;
      m.box(a, b, 0.12, 0.17, -0.02, 0.02, L.flat, col);
      m.box(a, b, h * 0.8, h * 0.8 + 0.05, -0.02, 0.02, L.flat, col);
      m.box(a, b, 0.17, h * 0.42, -0.008, 0.008, L.metal, col);
      for (let i = 0; i <= n; i++) {
        const g = a + ((b - a) * i) / n;
        m.box(g - 0.012, g + 0.012, 0.1, h * 0.84, -0.012, 0.012, L.flat, col, { skip: 'u' });
      }
    });
}
// two shut leaves of sheet iron between posts, along a stretch of wall
function metalGate(m, n, h, t) {
  for (const x of [0, n]) m.box(x - 0.17, x + 0.17, 0, h + 0.25, -0.17, 0.17, L.plaster, [214, 196, 184], { ao0: 0.65 });
  for (const [a, b] of [
    [0.2, n / 2 - 0.03],
    [n / 2 + 0.03, n - 0.2],
  ]) {
    m.box(a, b, 0.12, h, -0.015, 0.015, L.metal, t, { ao0: 0.7 });
    for (const s of [-1, 1]) {
      for (const y of [0.12, h * 0.52, h - 0.05]) m.box(a, b, y, y + 0.06, s * 0.015 - 0.015, s * 0.015 + 0.015, L.flat, t.map(v => v * 0.6));
      for (const x of [a, (a + b) / 2, b - 0.05]) m.box(x, x + 0.05, 0.12, h, s * 0.015 - 0.015, s * 0.015 + 0.015, L.flat, t.map(v => v * 0.6));
    }
  }
}
const pillar = (m, x, z, y0, y1, t, cap, r) => {
  if (r) {
    m.box(x - 0.17, x + 0.17, y0, y0 + 0.28, z - 0.17, z + 0.17, L.plaster, cap);
    m.lathe(
      [
        [0.12, y0 + 0.28],
        [0.115, y0 + 1],
        [0.105, y1 - 0.24],
        [0.15, y1 - 0.16],
        [0.16, y1 - 0.1],
      ],
      x,
      z,
      10,
      L.plaster,
      t,
    );
    m.box(x - 0.18, x + 0.18, y1 - 0.1, y1, z - 0.18, z + 0.18, L.plaster, cap);
  } else {
    m.box(x - 0.14, x + 0.14, y0, y1, z - 0.14, z + 0.14, L.plaster, t);
    m.box(x - 0.18, x + 0.18, y0, y0 + 0.3, z - 0.18, z + 0.18, L.plaster, cap);
    m.box(x - 0.18, x + 0.18, y1 - 0.14, y1, z - 0.18, z + 0.18, L.plaster, cap);
  }
};

/* ---------- houses ---------- */
const T = {};
T.pucca = (m, b, r) => {
  const w = b.w / 2,
    d = b.d / 2,
    p = 0.42,
    oz = d - (1.7 + r() * 0.5),
    h = p + 3.05,
    wall_ = pick(r, PAINT),
    wall = b.pw || wall_, // pw = a wall colour chosen by hand
    band = pick(r, BAND),
    col = pick(r, DOOR),
    cap = r() < 0.5 ? band : [240, 238, 230],
    old = r() < 0.28 ? L.oldplaster : L.plaster,
    c = { wall, col },
    bb = { band: p + 0.8, bt: band, bl: L.plaster, u: r() };
  const cx = (r() - 0.5) * w * 0.6,
    W = 1.15,
    hs = [],
    wins = [];
  for (const s of [-1, 1]) {
    const x = cx + s * (1.5 + (w - Math.abs(cx)) * 0.3);
    if (Math.abs(x) + W / 2 < w - 0.35) {
      hs.push(hole(x, p + 0.95, W, 1.2));
      wins.push(x);
    }
  }
  m.box(-w, w, 0, p, oz, d, L.concrete, [235, 228, 214], { lt: L.floor, tt: [235, 232, 222], ao0: 0.6 });
  m.box(cx - 0.8, cx + 0.8, 0, p * 0.5, d, d + 0.32, L.concrete, CEM);
  m.wall(-w, w, p, h, oz, old, wall, [hole(cx, p, 1.05, 2.1), ...hs], { ...bb, eave: 0.4, shade: 0.88 });
  doorAt(m, cx, p, 1.05, 2.1, oz, r, c);
  wins.forEach(x => windowAt(m, x, p + 0.95, W, 1.2, oz, r, { ...c, shade: false }));
  const side = (len, f) => {
      m.wall(-len, len, 0, h, 0, old, wall, f, { ...bb, u: r() });
      f.forEach(q => windowAt(m, (q.x0 + q.x1) / 2, q.y0, q.x1 - q.x0, q.y1 - q.y0, 0, r, c));
    },
    zc = (oz - d) / 2,
    hz = (oz + d) / 2;
  m.sub(w, 0, zc, Math.PI / 2, () => side(hz, r() < 0.7 ? [hole((r() - 0.5) * hz, p + 1, 0.95, 1.1)] : []));
  m.sub(-w, 0, zc, -Math.PI / 2, () => side(hz, r() < 0.7 ? [hole((r() - 0.5) * hz, p + 1, 0.95, 1.1)] : []));
  m.sub(0, 0, -d, Math.PI, () => side(w, r() < 0.5 ? [hole(-w * 0.4, p + 1, 0.9, 1.1)] : []));
  m.box(-w - 0.22, w + 0.22, h, h + 0.14, -d - 0.15, d + 0.18, L.concrete, [250, 246, 238], { ao0: 0.85 });
  m.box(-w - 0.24, w + 0.24, h - 0.02, h + 0.16, d + 0.18, d + 0.21, L.plaster, band, { skip: 'b' });
  const n = w > 5 ? 4 : 3,
    rd = r() < 0.6;
  for (let i = 0; i < n; i++) pillar(m, -w + 0.22 + ((2 * w - 0.44) * i) / (n - 1), d - 0.22, p, h, r() < 0.5 ? [245, 243, 236] : wall, band, rd);
  if (r() < 0.82) parapet(m, -w - 0.1, w + 0.1, -d - 0.05, d + 0.1, h + 0.14, 0.55 + r() * 0.3, wall, cap, r);
  if (r() < 0.62) tankOn(m, w * 0.55, h + 0.14, -d * 0.45, r);
  if (r() < 0.3) dish(m, -w * 0.6, h + 0.75, d * 0.2, r() * 3);
  if (r() < 0.42) stairs(m, -w - 0.55, d - 0.6, -1, h, 0.9, 14, CEM);
  if (r() < 0.5) charpai(m, w * 0.5 * (cx > 0 ? -1 : 1), oz + 0.85, Math.PI / 2, p);
  if (r() < 0.45) pots(m, (cx > 0 ? -1 : 1) * (w - 0.9), oz + 0.3, p, r);
};
T.tall = (m, b, r) => {
  const w = b.w / 2,
    d = b.d / 2,
    p = 0.5,
    f = 3.15,
    h1 = p + f,
    h2 = h1 + f,
    wall_ = pick(r, PAINT),
    wall = b.pw || wall_,
    band = pick(r, BAND),
    col = pick(r, DOOR),
    oz = d - 1.7,
    c = { wall, col },
    x1 = -w * 0.52,
    x2 = w * 0.52,
    W = Math.min(1.5, w * 0.42),
    trim = [246, 244, 238];
  m.box(-w, w, 0, p, oz, d, L.floor, [232, 226, 216], { ao0: 0.6 });
  m.box(-1, 1, 0, p * 0.5, d, d + 0.35, L.floor, [225, 220, 210]);
  m.wall(-w, w, p, h1, oz, L.plaster, wall, [hole(0, p, 1.25, 2.2), hole(x1, p + 0.9, W, 1.3), hole(x2, p + 0.9, W, 1.3)], {
    eave: 0.4,
    shade: 0.88,
    u: r(),
  });
  doorAt(m, 0, p, 1.25, 2.2, oz, r, c);
  for (const x of [x1, x2]) windowAt(m, x, p + 0.9, W, 1.3, oz, r, { ...c, shade: false });
  m.wall(-w, w, h1, h2, oz, L.plaster, wall, [hole(0, h1 + 0.14, 1.2, 2.1), hole(x1, h1 + 0.95, W, 1.3), hole(x2, h1 + 0.95, W, 1.3)], { u: r() });
  doorAt(m, 0, h1 + 0.14, 1.2, 2.1, oz, r, { ...c, open: false });
  for (const x of [x1, x2]) windowAt(m, x, h1 + 0.95, W, 1.3, oz, r, c);
  const zc = (oz - d) / 2,
    hz = (oz + d) / 2,
    side = (len, k) => {
      const q = k ? [hole(-len * 0.4, p + 1, 1, 1.15), hole(-len * 0.4, h1 + 1, 1, 1.15), hole(len * 0.45, h1 + 1, 1, 1.15)] : [];
      m.wall(-len, len, 0, h2, 0, L.plaster, wall, q, { u: r(), band: p + 0.02, bt: band });
      q.forEach(z => windowAt(m, (z.x0 + z.x1) / 2, z.y0, 1, 1.15, 0, r, c));
      m.box(-len, len, h1 - 0.02, h1 + 0.14, 0, 0.06, L.plaster, band, { skip: 'b' });
    };
  m.sub(w, 0, zc, Math.PI / 2, () => side(hz, 1));
  m.sub(-w, 0, zc, -Math.PI / 2, () => side(hz, r() < 0.6));
  m.sub(0, 0, -d, Math.PI, () => side(w, 1));
  m.box(-w - 0.1, w + 0.1, h1, h1 + 0.14, oz - 0.1, d + 0.15, L.concrete, trim, { ao0: 0.8, lt: L.floor });
  m.box(-w - 0.12, w + 0.12, h1 - 0.03, h1 + 0.17, d + 0.15, d + 0.18, L.plaster, band, { skip: 'b' });
  m.fine(() => {
    const N = Math.round((2 * w) / 0.16);
    for (let i = 0; i <= N; i++) {
      const x = -w + (2 * w * i) / N;
      m.quad(
        [x - 0.012, h1 + 0.14, d + 0.08],
        [x + 0.012, h1 + 0.14, d + 0.08],
        [x + 0.012, h1 + 1.02, d + 0.08],
        [x - 0.012, h1 + 1.02, d + 0.08],
        L.flat,
        i % 8 ? [205, 205, 208] : band,
        0.95,
      );
    }
  });
  m.box(-w, w, h1 + 1.02, h1 + 1.08, d + 0.04, d + 0.12, L.flat, [214, 214, 218]);
  m.box(-w, w, h1 + 0.55, h1 + 0.58, d + 0.06, d + 0.1, L.flat, [205, 205, 208]);
  m.box(-w - 0.3, w + 0.3, h2, h2 + 0.15, -d - 0.15, d + 0.25, L.concrete, trim, { ao0: 0.85 });
  m.box(-w - 0.32, w + 0.32, h2 - 0.03, h2 + 0.18, d + 0.25, d + 0.28, L.plaster, band, { skip: 'b' });
  for (const x of [-w + 0.2, w - 0.2, -1.2, 1.2]) {
    pillar(m, x, d - 0.2, p, h1, trim, band, true);
    pillar(m, x, d - 0.2, h1 + 0.14, h2, trim, band, true);
  }
  parapet(m, -w - 0.1, w + 0.1, -d - 0.05, d + 0.12, h2 + 0.15, 0.75, wall, band, r);
  tankOn(m, w * 0.5, h2 + 0.15, -d * 0.5, r);
  if (r() < 0.6) dish(m, -w * 0.5, h2 + 0.9, 0, r() * 3);
  m.box(-w * 0.5 - 1.1, -w * 0.5 + 1.1, h2 + 0.15, h2 + 2.5, -d + 0.3, -d + 2.7, L.plaster, wall);
  m.box(-w * 0.5 - 1.3, -w * 0.5 + 1.3, h2 + 2.5, h2 + 2.62, -d + 0.1, -d + 2.9, L.concrete, trim);
};
T.tiled = (m, b, r) => {
  // clay-tiled roof on mud or lime-washed walls
  const w = b.w / 2,
    d = b.d / 2,
    p = 0.38,
    oz = d - 1.75,
    e = 2.25 + p,
    hz = (oz + d) / 2,
    zc = (oz - d) / 2,
    mud = r() < 0.48,
    l = mud ? L.mud : r() < 0.5 ? L.oldplaster : L.plaster,
    wall = mud
      ? [255, 246, 232]
      : pick(r, [
          [246, 242, 232],
          [226, 236, 238],
          [240, 226, 196],
          [214, 230, 222],
        ]),
    col = pick(r, DOOR),
    c = { wall: mud ? [214, 180, 146] : wall, col, shade: false },
    slope = 0.56,
    R = e + hz * slope + 0.1,
    cx = (r() - 0.5) * w * 0.7;
  const bb = mud ? { u: r() } : { band: p + 0.75, bl: L.mud, bt: [238, 214, 190], u: r() };
  m.box(-w, w, 0, p, oz, d, L.lipan, WHITE, { ao0: 0.6 });
  m.box(cx - 0.7, cx + 0.7, 0, p * 0.5, d, d + 0.3, L.stone, WHITE);
  const hs = [hole(cx, p, 1.05, 1.9)],
    wx = [];
  for (const s of [-1, 1]) {
    const x = cx + s * (w * 0.55 + 0.5);
    if (Math.abs(x) < w - 0.7) {
      hs.push(hole(x, p + 0.85, 0.8, 0.85));
      wx.push(x);
    }
  }
  m.wall(-w, w, p, e + 0.1, oz, mud && r() < 0.6 ? L.lipan : l, wall, hs, { ...bb, eave: 0.45, shade: 0.86 });
  doorAt(m, cx, p, 1.05, 1.9, oz, r, c);
  wx.forEach(x => windowAt(m, x, p + 0.85, 0.8, 0.85, oz, r, c));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, e, 0, l, wall, [], bb));
  for (const s of [1, -1])
    m.sub(s * w, 0, zc, (s * Math.PI) / 2, () => {
      m.wall(-hz, hz, 0, e, 0, l, wall, [], { ...bb, eave: 0.05 });
      m.tri([-hz, e, 0], [hz, e, 0], [0, R - 0.08, 0], l, wall, 0.9);
      m.box(-0.16, 0.16, e + 0.35, e + 0.75, -0.02, 0.01, L.flat, [40, 30, 26], { skip: 'b' });
    });
  const o = 0.45,
    x0 = -w - 0.35,
    x1 = w + 0.35,
    zb = -d - o,
    zf = d + 0.35,
    yb = e - o * slope,
    tl = L.tile,
    tt = r() < 0.5 ? WHITE : [226, 214, 206],
    zr = zc,
    kf = (R - (e - 0.28)) / (zf - zr),
    yf = R - (zf - zr) * kf,
    u = r();
  m.quad([x1, yb, zb], [x0, yb, zb], [x0, R, zr], [x1, R, zr], tl, tt, [0.9, 0.9, 1, 1], { u });
  const zm = oz,
    ym = R - (zm - zr) * slope;
  m.quad([x0, ym, zm], [x1, ym, zm], [x1, R, zr], [x0, R, zr], tl, tt, 1, { u });
  const y3 = ym - (zf - zm) * 0.36;
  m.quad([x0, y3, zf], [x1, y3, zf], [x1, ym, zm], [x0, ym, zm], tl, tt, 1, { u });
  const g = 0.11;
  m.quad([x0, y3 - g, zf], [x1, y3 - g, zf], [x1, y3, zf], [x0, y3, zf], tl, [170, 140, 124], 0.8);
  m.quad([x0, ym - g, zm], [x1, ym - g, zm], [x1, y3 - g, zf], [x0, y3 - g, zf], L.planks, [116, 92, 72], 0.45, { rot: true });
  m.quad([x1, yb - g, zb], [x0, yb - g, zb], [x0, yb, zb], [x1, yb, zb], tl, [170, 140, 124], 0.8);
  m.quad([x0, yb - g, zb], [x1, yb - g, zb], [x1, e - 0.02, -d], [x0, e - 0.02, -d], L.planks, [116, 92, 72], 0.45);
  for (const s of [-1, 1]) {
    const x = s > 0 ? x1 : x0,
      F = (a, b2, c2, d2) => (s > 0 ? m.quad(a, b2, c2, d2, L.planks, [128, 100, 78], 0.7) : m.quad(b2, a, d2, c2, L.planks, [128, 100, 78], 0.7));
    F([x, ym - g, zm], [x, R - g, zr], [x, R, zr], [x, ym, zm]);
    F([x, R - g, zr], [x, yb - g, zb], [x, yb, zb], [x, R, zr]);
    F([x, y3 - g, zf], [x, ym - g, zm], [x, ym, zm], [x, y3, zf]);
  }
  m.fine(() => {
    const nr = Math.round((x1 - x0) / 0.42);
    for (let i = 0; i < nr; i++) {
      const a = x0 + ((x1 - x0) * i) / nr,
        b2 = x0 + ((x1 - x0) * (i + 1.08)) / nr,
        q = 0.13,
        y = R - 0.03 + (i % 2) * 0.012;
      m.quad([a, y - 0.05, zr + q], [b2, y - 0.05, zr + q], [b2, y + 0.085, zr], [a, y + 0.085, zr], tl, [210, 176, 160], 1, { s: 1.4, u: i * 0.13 });
      m.quad([b2, y - 0.05, zr - q], [a, y - 0.05, zr - q], [a, y + 0.085, zr], [b2, y + 0.085, zr], tl, [210, 176, 160], 1, { s: 1.4, u: i * 0.13 });
    }
  });
  m.quad([x0, R - 0.02, zr + 0.02], [x1, R - 0.02, zr + 0.02], [x1, R + 0.05, zr - 0.02], [x0, R + 0.05, zr - 0.02], tl, [210, 176, 160]);
  const n = w > 5.4 ? 5 : 4;
  for (let i = 0; i < n; i++) {
    const x = -w + 0.15 + ((2 * w - 0.3) * i) / (n - 1);
    m.box(x - 0.07, x + 0.07, p, y3 + (zf - d + 0.25) * 0.36 + 0.02, d - 0.32, d - 0.18, L.planks, [150, 112, 80], { rot: true, ao1: 0.7 });
    m.box(x - 0.2, x + 0.2, y3 + 0.16, y3 + 0.28, d - 0.32, d - 0.18, L.planks, [150, 112, 80]);
  }
  m.box(-w, w, y3 + 0.24, y3 + 0.36, d - 0.31, d - 0.19, L.planks, [140, 104, 76]);
  if (r() < 0.65) charpai(m, (cx > 0 ? -1 : 1) * w * 0.5, oz + 0.85, Math.PI / 2, p);
  if (r() < 0.6) pots(m, (cx > 0 ? -1 : 1) * (w - 0.8), oz + 0.28, p, r);
  if (r() < 0.28) dish(m, w * 0.7, R - 0.6, zr, r() * 3);
};
T.shed = (m, b, r) => {
  // open cattle shed
  const w = b.w / 2,
    d = b.d / 2,
    hf = 2.55,
    hb = 2.0,
    l = r() < 0.5 ? L.sheet : r() < 0.5 ? L.tin : L.hay,
    wl = pick(r, [L.mud, L.brick, L.concrete, L.oldplaster]),
    t = wl === L.mud ? [255, 244, 228] : WHITE,
    k = 1.15;
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, hb, 0.0, wl, t));
  m.wall(-w, w, 0, hb, -d + 0.16, wl, t, [], { shade: 0.7, eave: 0.3 });
  for (const s of [1, -1])
    m.sub(s * w, 0, -d * 0.35, (s * Math.PI) / 2, () => {
      m.wall(-d * 0.65, d * 0.65, 0, k, 0, wl, t);
      m.sub(0, 0, -0.16, Math.PI, () => m.wall(-d * 0.65, d * 0.65, 0, k, 0, wl, t, [], { shade: 0.7 }));
      m.box(-d * 0.65, d * 0.65, k, k + 0.04, -0.18, 0.02, L.concrete, WHITE);
    });
  const n = Math.max(3, Math.round(b.w / 3));
  for (let i = 0; i < n; i++) {
    const x = -w + 0.1 + ((2 * w - 0.2) * i) / (n - 1);
    m.pole([x, 0, d - 0.15], [x + (r() - 0.5) * 0.08, hf, d - 0.15], 0.07, L.planks, [138, 106, 78], 6);
    m.pole([x, k, -d + 0.1], [x, hb, -d + 0.1], 0.06, L.planks, [138, 106, 78], 5);
  }
  const o = 0.3,
    tt = l === L.hay ? [236, 218, 186] : WHITE,
    u = r();
  m.quad([-w - o, hf - 0.06, d + 0.35], [w + o, hf - 0.06, d + 0.35], [w + o, hb + 0.12, -d - 0.3], [-w - o, hb + 0.12, -d - 0.3], l, tt, 1, { u });
  m.quad(
    [-w - o, hb + 0.06, -d - 0.3],
    [w + o, hb + 0.06, -d - 0.3],
    [w + o, hf - 0.12, d + 0.35],
    [-w - o, hf - 0.12, d + 0.35],
    l,
    [150, 146, 140],
    0.5,
    { u },
  );
  m.quad(
    [-w - o, hf - 0.14, d + 0.35],
    [w + o, hf - 0.14, d + 0.35],
    [w + o, hf - 0.05, d + 0.35],
    [-w - o, hf - 0.05, d + 0.35],
    l,
    [180, 176, 168],
    0.8,
  );
  for (let i = 0; i < 3; i++)
    if (r() < 0.5 && l !== L.hay) {
      const x = (r() - 0.5) * w * 1.6,
        z = (r() - 0.5) * d;
      m.sub(x, (hf + hb) / 2 + 0.04 + z * 0.1, z, r(), () => m.box(-0.16, 0.16, 0, 0.14, -0.12, 0.12, L.stone, WHITE));
    }
  m.box(-w * 0.8, w * 0.8, 0, 0.62, -d + 0.3, -d + 0.95, L.concrete, [236, 228, 214], { lt: L.hay, ao0: 0.6 });
  if (r() < 0.6)
    m.sub(w * 0.55, 0, -d * 0.1, r(), () =>
      m.lathe(
        [
          [0.9, 0],
          [0.95, 0.3],
          [0.6, 0.8],
          [0, 1.05],
        ],
        0,
        0,
        9,
        L.hay,
        [236, 238, 190],
        { ao: h => 0.55 + h * 0.4 },
      ),
    );
  if (r() < 0.5) hayStack(m, -w - 1.9, -d * 0.3, 0.75 + r() * 0.3);
  if (r() < 0.5) chhana(m, w * 0.2, d + 1.5, 0.7 + r() * 0.3, r() * 0.4);
};

/* ---------- landmarks ---------- */
const SAFFRON = [236, 138, 42],
  CREAM = [250, 243, 226],
  RED = [176, 44, 34],
  GOLD = [226, 172, 60];
const kalash = (m, x, z, y, s) =>
  m.lathe(
    [
      [0.05 * s, y],
      [0.16 * s, y + 0.06 * s],
      [0.07 * s, y + 0.14 * s],
      [0.2 * s, y + 0.26 * s],
      [0.24 * s, y + 0.4 * s],
      [0.14 * s, y + 0.56 * s],
      [0.07 * s, y + 0.62 * s],
      [0.1 * s, y + 0.68 * s],
      [0.03 * s, y + 0.86 * s],
      [0, y + 1.0 * s],
    ],
    x,
    z,
    12,
    L.flat,
    GOLD,
  );
const dome = (m, x, z, y, R, h, l, t, o) =>
  m.lathe(
    Array.from({ length: 9 }, (_, i) => {
      const a = ((i / 8) * Math.PI) / 2;
      return [R * Math.cos(a) * (1 + 0.05 * Math.sin(a * 2)), y + h * Math.sin(a)];
    }),
    x,
    z,
    20,
    l,
    t,
    o,
  );
// carved temple tower: square with stepped corners, curving in towards the top
// a band round a square room, broken where the door is: [x0, x1, z0, z1] pieces
const around = (s, z, e, half) => [
  [-s - e, s + e, z - s - e, z - s],
  [-s - e, -s, z - s, z + s + e],
  [s, s + e, z - s, z + s + e],
  [-s, -half, z + s, z + s + e],
  [half, s, z + s, z + s + e],
];
const tower = (m, x0, zs, s0, y0, Hh, base, stripe, rib, slim) => {
  const Q = 13,
    ring = k => {
      const q = s0 * (slim ? 1 - 0.34 * k - 0.32 * Math.pow(k, 4) : 1 - 0.1 * k - 0.72 * Math.pow(k, 2.3)),
        o = [];
      for (let e = 0; e < 4; e++)
        for (const [a, c] of [
          [-1, 0.8],
          [-0.62, 0.8],
          [-0.62, 0.92],
          [-0.3, 0.92],
          [-0.3, 1.03],
          [0.3, 1.03],
          [0.3, 0.92],
          [0.62, 0.92],
          [0.62, 0.8],
        ]) {
          const x = a * 0.8 * q,
            z = c * q,
            g = (e * Math.PI) / 2;
          o.push([x * Math.cos(g) + z * Math.sin(g), -x * Math.sin(g) + z * Math.cos(g)]);
        }
      return o;
    };
  let A = ring(0);
  for (let i = 0; i < Q; i++) {
    const k = (i + 1) / Q,
      B = ring(k),
      ya = y0 + (Hh * i) / Q,
      yb = y0 + (Hh * (i + 1)) / Q,
      st = i % 3 === 2;
    for (let j = 0; j < A.length; j++) {
      const n = (j + 1) % A.length;
      m.quad(
        [x0 + A[j][0], ya, zs + A[j][1]],
        [x0 + A[n][0], ya, zs + A[n][1]],
        [x0 + B[n][0], yb, zs + B[n][1]],
        [x0 + B[j][0], yb, zs + B[j][1]],
        L.plaster,
        st ? stripe : j % 9 === 4 ? rib : base,
        [0.78, 0.78, 0.98, 0.98],
      );
    }
    A = B;
  }
};
T.temple = (m, b, r, S, F) => {
  // open = without its own little court: it stands free in a big walled yard (Naklang)
  const w = b.w / 2,
    d = b.d / 2;
  for (const [a, c, e, f] of b.open ? [] : [
    [-w, d, -2.2, d],
    [2.2, d, w, d],
    [w, d, w, -d],
    [w, -d, -w, -d],
    [-w, -d, -w, d],
  ])
    wallRun(m, a, c, e, f, 1.05, L.plaster, [250, 226, 190], { cap: RED, cl: L.plaster });
  for (const s of b.open ? [] : [-1, 1]) {
    m.box(s * 2.4 - 0.32, s * 2.4 + 0.32, 0, 3.6, d - 0.32, d + 0.32, L.plaster, CREAM);
    m.box(s * 2.4 - 0.4, s * 2.4 + 0.4, 3.5, 3.7, d - 0.4, d + 0.4, L.plaster, SAFFRON);
    m.box(s * 2.4 - 0.4, s * 2.4 + 0.4, 0, 0.5, d - 0.4, d + 0.4, L.plaster, RED);
  }
  if (!b.open) {
    m.box(-2.9, 2.9, 3.7, 4.6, d - 0.26, d + 0.26, L.plaster, CREAM);
    m.box(-3.05, 3.05, 4.6, 4.76, d - 0.36, d + 0.36, L.plaster, SAFFRON);
    for (const x of [-2.4, 0, 2.4]) kalash(m, x, d, 4.76, 0.8);
    S(b.sg || 'temple', 0, 4.15, d + 0.28, b.sg ? 4.4 : 3.6, b.sg ? 0.645 : 0.77, m);
    m.box(-w + 0.2, w - 0.2, 0, 0.06, -d + 0.2, d - 0.2, L.pavers, WHITE, { skip: 'u' });
  }
  const X = 4.6,
    zf = 4.6,
    zb = -9.6,
    P = 1.05;
  m.box(-X, X, 0.06, P, zb, zf, L.sandstone, WHITE, { ao0: 0.65, lt: L.floor, tt: [240, 238, 230] });
  m.box(-X - 0.1, X + 0.1, P - 0.16, P - 0.02, zb - 0.1, zf + 0.1, L.plaster, SAFFRON);
  for (let i = 0; i < 5; i++) m.box(-1.5, 1.5, 0.06, P - i * 0.2, zf + i * 0.32, zf + (i + 1) * 0.32, L.floor, [236, 232, 224]);
  const top = P + 3.3;
  for (const x of [-4.1, -1.7, 1.7, 4.1])
    for (const z of [4.1, 0.9, -2.0]) {
      m.box(x - 0.2, x + 0.2, P, P + 0.45, z - 0.2, z + 0.2, L.plaster, SAFFRON);
      m.lathe(
        [
          [0.15, P + 0.45],
          [0.14, P + 1.2],
          [0.17, P + 1.28],
          [0.13, P + 1.36],
          [0.125, top - 0.4],
          [0.2, top - 0.25],
          [0.22, top - 0.1],
        ],
        x,
        z,
        12,
        L.plaster,
        CREAM,
      );
      m.box(x - 0.24, x + 0.24, top - 0.12, top, z - 0.24, z + 0.24, L.plaster, SAFFRON);
    }
  m.box(-X - 0.1, X + 0.1, top, top + 0.3, -2.4, 4.6, L.plaster, CREAM, { ao0: 0.8 });
  m.box(-X - 0.35, X + 0.35, top + 0.3, top + 0.42, -2.6, 4.9, L.plaster, SAFFRON);
  for (let i = 0; i < 17; i++) {
    const x = -X + 0.1 + (i * (2 * X - 0.2)) / 16;
    m.box(x - 0.16, x + 0.16, top + 0.42, top + 0.72, 4.55, 4.75, L.plaster, i % 2 ? CREAM : RED);
  }
  dome(m, 0, 1.1, top + 0.42, 2.6, 1.9, L.plaster, CREAM, { ribs: [16, 0.02] });
  m.lathe(
    [
      [2.75, top + 0.4],
      [2.8, top + 0.55],
      [2.6, top + 0.6],
    ],
    0,
    1.1,
    20,
    L.plaster,
    SAFFRON,
  );
  kalash(m, 0, 1.1, top + 2.3, 1.1);
  // sanctum and tower
  const zs = -6.2,
    s0 = 2.75;
  shrineRoom(m, s0, P, P + 3.9, zs, 0.75, P + 2.2, L.plaster, CREAM, [250, 222, 170], { floor: [236, 230, 220] });
  sanctum(m, b.sg || 'naklang', P, zs - s0 + 0.2, s0 - 0.2, P + 3.1);
  for (const y of [0.5, 1.9, 3.4])
    for (const [x0, x1, z0, z1] of y > 3 ? [[-s0 - 0.12, s0 + 0.12, zs - s0 - 0.12, zs + s0 + 0.12]] : around(s0, zs, 0.12, 1.0))
      m.box(x0, x1, P + y, P + y + 0.16, z0, z1, L.plaster, y > 1 && y < 3 ? RED : SAFFRON);
  m.sub(0, 0, zs + s0 + 0.02, 0, () => {
    m.box(-1, -0.75, P, P + 2.4, 0, 0.1, L.plaster, GOLD);
    m.box(0.75, 1, P, P + 2.4, 0, 0.1, L.plaster, GOLD);
    m.box(-1, 1, P + 2.2, P + 2.45, 0, 0.1, L.plaster, GOLD);
  });
  const y0 = P + 3.95,
    Hh = 7.2;
  tower(m, 0, zs, s0, y0, Hh, CREAM, [248, 196, 120], [252, 232, 200]);
  const yt = y0 + Hh;
  m.lathe(
    [
      [0.45, yt - 0.1],
      [0.62, yt + 0.02],
      [0.66, yt + 0.16],
      [0.62, yt + 0.3],
      [0.4, yt + 0.4],
    ],
    0,
    zs,
    24,
    L.plaster,
    SAFFRON,
    { ribs: [24, 0.1] },
  );
  kalash(m, 0, zs, yt + 0.38, 1.35);
  m.pole([0, yt - 0.4, zs - 0.75], [0, yt + 4.0, zs - 0.75], 0.045, L.flat, [150, 120, 70], 6);
  F(m, 0, yt + 3.9, zs - 0.75, 2.4, 1.3);
  floor(m, -X, X, zb, zf, P, P, top);
  floor(m, -1.5, 1.5, zf, zf + 1.75, P, 0);
  for (const e of [-1, 1]) {
    stop(m, e < 0 ? -X - 0.1 : X, e < 0 ? -X : X + 0.1, zb, zf, { thin: 1 });
    stop(m, e < 0 ? -X : 1.5, e < 0 ? -1.5 : X, zf, zf + 0.1, { thin: 1 });
    stop(m, e < 0 ? -1.6 : 1.5, e < 0 ? -1.5 : 1.6, zf, zf + 1.5, { thin: 1 });
  }
  stop(m, -X, X, zb - 0.1, zb, { thin: 1 });
  for (const x of [-4.1, -1.7, 1.7, 4.1]) for (const z of [4.1, 0.9, -2.0]) stop(m, x - 0.2, x + 0.2, z - 0.2, z + 0.2, { thin: 1 });
  bell(m, 0, top, 3.2, P + 2.0, 1.25);
};
// the school's front gate, from a photo: pink posts and wing walls, leaves in orange, white and green,
// and the name on an arch. One leaf stands open.
const schoolGate = (m, d, S) => {
  const P = [246, 184, 170],
    V = [206, 126, 148],
    T_ = [104, 190, 170],
    O = [224, 96, 40],
    W = [246, 242, 228],
    Gn = [26, 122, 84],
    X = 2.38;
  for (const s of [-1, 1]) {
    m.box(s * X - 0.27, s * X + 0.27, 0, 2.3, d - 0.27, d + 0.27, L.plaster, P, { ao0: 0.65 });
    const a = s > 0 ? X + 0.27 : -5.1,
      c = s > 0 ? 5.1 : -X - 0.27,
      q = (a + c) / 2;
    m.box(a, c, 0, 1.95, d - 0.13, d + 0.13, L.plaster, P, { ao0: 0.65 });
    m.box(a, c, 1.95, 2.05, d - 0.19, d + 0.19, L.plaster, [170, 84, 80]);
    for (const [x0, x1, y0, y1] of [
      [a, c, 0.88, 1.0],
      [a, c, 1.78, 1.95],
      [a, a + 0.12, 1, 1.78],
      [q - 0.14, q + 0.14, 1, 1.78],
      [c - 0.12, c, 1, 1.78],
    ])
      m.box(x0, x1, y0, y1, d + 0.13, d + 0.19, L.plaster, V, { skip: 'b' });
    // little picture boards that carry the arch
    m.pole([s * X, 2.3, d], [s * X, 2.55, d], 0.05, L.flat, T_, 6);
    m.box(s * X - 0.25, s * X + 0.25, 2.5, 3.0, d - 0.05, d + 0.05, L.flat, [214, 128, 58]);
    m.box(s * X - 0.2, s * X + 0.2, 2.55, 2.95, d + 0.05, d + 0.065, L.flat, [140, 176, 220], { skip: 'b' });
    m.box(s * X - 0.06, s * X + 0.06, 2.6, 2.86, d + 0.065, d + 0.075, L.flat, W, { skip: 'b' });
    // gate leaf
    const l = X - 0.32;
    m.sub(s * (X - 0.29), 0.1, d, s > 0 ? 1.35 : 0, () => {
      const f = (u, v, y0, y1, t, c) => m.box(Math.min(-s * u, -s * v), Math.max(-s * u, -s * v), y0, y1, -t, t, L.flat, c);
      f(0, l, 0, 0.52, 0.03, Gn);
      f(0, l, 0.52, 0.76, 0.03, W);
      f(0, l, 1.08, 1.12, 0.025, O);
      f(0, l, 1.55, 1.6, 0.03, O);
      for (const u of [0, l * 0.34, l * 0.68, l - 0.06]) {
        f(u, u + 0.06, 0.76, 1.1, 0.03, W);
        f(u, u + 0.06, 1.1, 1.6, 0.03, O);
      }
      m.fine(() => {
        const n = 16,
          g = l / n;
        for (let i = 0; i < n; i++)
          for (const [y0, y1, c] of [
            [0.76, 1.1, W],
            [1.1, 1.57, O],
          ]) {
            m.pole([-s * i * g, y0, 0], [-s * (i + 1) * g, y1, 0], 0.011, L.flat, c, 3);
            m.pole([-s * (i + 1) * g, y0, 0], [-s * i * g, y1, 0], 0.011, L.flat, c, 3);
          }
        for (let i = 0; i < 7; i++) {
          const t = (i * Math.PI) / 12;
          m.pole([-s * l, 1.6, 0], [-s * (l - Math.cos(t) * 0.62), 1.6 + Math.sin(t) * 0.36, 0], 0.012, L.flat, W, 3);
        }
      });
    });
  }
  // the arch
  const r0 = 3.05,
    h = 0.46,
    cy = 4.18 - r0,
    am = Math.asin(X / r0),
    n = 18,
    at = (i, r) => [Math.sin(-am + (2 * am * i) / n) * r, cy + Math.cos(-am + (2 * am * i) / n) * r];
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i, r0), at(i + 1, r0), at(i + 1, r0 + h), at(i, r0 + h)],
      v = (p, z) => [p[0], p[1], d + z];
    S.quad('scharch', [v(a, 0.05), v(b, 0.05), v(c, 0.05), v(e, 0.05)], i / n, (i + 1) / n, m);
    m.quad(v(b, -0.05), v(a, -0.05), v(e, -0.05), v(c, -0.05), L.flat, W, 0.9);
    for (const [p, q] of [
      [a, b],
      [e, c],
    ])
      m.pole(v(p, 0), v(q, 0), 0.055, L.flat, T_, 6);
  }
};
const office = (m, b, r, S, c) => {
  const w = b.w / 2,
    d = b.d / 2,
    p = 0.5,
    h = p + 3.2,
    oz = d - 2.1;
  m.box(-w, w, 0, p, -d, d, L.concrete, [235, 228, 214], { lt: L.floor, ao0: 0.6 });
  m.box(-1.1, 1.1, 0, p * 0.5, d, d + 0.35, L.concrete, CEM);
  const xs = [-w * 0.6, w * 0.6];
  m.wall(-w, w, p, h, oz, L.plaster, c.wall, [hole(0, p, 1.3, 2.2), ...xs.map(x => hole(x, p + 0.95, 1.4, 1.25))], {
    band: p + 0.85,
    bt: c.band,
    bl: L.plaster,
    eave: 0.4,
    shade: 0.9,
  });
  doorAt(m, 0, p, 1.3, 2.2, oz, r, { wall: c.wall, col: c.col, open: true });
  xs.forEach(x => windowAt(m, x, p + 0.95, 1.4, 1.25, oz, r, { wall: c.wall, col: c.col, shade: false }));
  const hz = (oz + d) / 2;
  for (const s of [1, -1])
    m.sub(s * w, 0, (oz - d) / 2, (s * Math.PI) / 2, () =>
      m.wall(-hz, hz, 0, h, 0, L.plaster, c.wall, [], { band: p + 0.85, bt: c.band, bl: L.plaster }),
    );
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, h, 0, L.plaster, c.wall));
  m.box(-w - 0.3, w + 0.3, h, h + 0.16, -d - 0.2, d + 0.3, L.concrete, [250, 246, 238], { ao0: 0.85 });
  m.box(-w - 0.32, w + 0.32, h - 0.04, h + 0.2, d + 0.3, d + 0.33, L.plaster, c.band, { skip: 'b' });
  for (const x of [-w + 0.25, -1.6, 1.6, w - 0.25]) pillar(m, x, d - 0.25, p, h, [250, 248, 240], c.band, true);
  const sw = Math.min(w * 1.5, 5),
    sh = sw * (c.ar || 0.25);
  m.box(-sw / 2 - 0.12, sw / 2 + 0.12, h + 0.16, h + 0.3 + sh, d + 0.02, d + 0.14, L.plaster, c.wall);
  S(c.sign, 0, h + 0.22 + sh / 2, d + 0.16, sw, sh, m);
  parapet(m, -w - 0.1, w + 0.1, -d - 0.05, d, h + 0.16, 0.5, c.wall, c.band, r);
  tankOn(m, w * 0.5, h + 0.16, -d * 0.4, r);
};
// wall top with little battlements, as on many houses here
const crown = (m, x0, x1, z, y, t, cap, n) => {
  m.box(x0, x1, y, y + 0.62, z - 0.12, z, L.plaster, t, { ao0: 0.85 });
  m.box(x0, x1, y + 0.62, y + 0.7, z - 0.15, z + 0.04, L.plaster, cap);
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.2 + ((x1 - x0 - 0.4) * i) / n;
    m.box(x - 0.17, x + 0.17, y + 0.7, y + 1.05, z - 0.13, z, L.plaster, t);
    m.box(x - 0.23, x + 0.23, y + 1.05, y + 1.13, z - 0.17, z + 0.05, L.plaster, cap);
    if (i < n) {
      const g = x + (x1 - x0 - 0.4) / n / 2;
      m.box(g - 0.1, g + 0.1, y + 0.16, y + 0.46, z, z + 0.012, L.plaster, cap, { skip: 'b' });
    }
  }
};
// screen of pierced cement blocks: every hole is a six-sided opening with real depth
const jali = (m, x0, x1, y0, y1, z, t) => {
  const nx = Math.max(1, Math.round((x1 - x0) / 0.24)),
    ny = Math.round((y1 - y0) / 0.21),
    w = (x1 - x0) / nx,
    h = (y1 - y0) / ny,
    side = t.map(v => v * 0.72);
  m.quad([x0, y0, z - 0.16], [x1, y0, z - 0.16], [x1, y1, z - 0.16], [x0, y1, z - 0.16], L.flat, [44, 36, 36], 0.8);
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const x = x0 + (i + 0.5) * w,
        y = y0 + (j + 0.5) * h,
        H = [[0.45, 0], [0.24, 0.42], [-0.24, 0.42], [-0.45, 0], [-0.24, -0.42], [0.24, -0.42]].map(([a, b]) => [x + a * w, y + b * h]),
        O = [[0.5, 0], [0.5, 0.5], [-0.5, 0.5], [-0.5, 0], [-0.5, -0.5], [0.5, -0.5]].map(([a, b]) => [x + a * w, y + b * h]);
      for (let k = 0; k < 6; k++) {
        const n = (k + 1) % 6;
        m.quad([...O[k], z], [...O[n], z], [...H[n], z], [...H[k], z], L.flat, t, 0.95);
        m.quad([...H[k], z], [...H[n], z], [...H[n], z - 0.09], [...H[k], z - 0.09], L.flat, side, k < 3 ? 0.55 : 0.9);
      }
    }
};
// roller shutter in a frame
const shutter = (m, x0, x1, y0, y1, z, t) => {
  m.quad([x0, y0, z - 0.1], [x1, y0, z - 0.1], [x1, y1, z - 0.1], [x0, y1, z - 0.1], L.shutter, t, [0.75, 0.75, 0.9, 0.9]);
  for (const x of [x0, x1]) m.box(x - 0.04, x + 0.04, y0, y1, z - 0.1, z + 0.02, L.flat, dim(t, 0.7));
  m.box(x0, x1, y1 - 0.02, y1 + 0.2, z - 0.1, z + 0.04, L.metal, dim(t, 0.85));
};
// upright bars with rails, for fences and railings
const pickets = (m, x0, x1, y0, y1, z, t, gap = 0.13, half = 0.022) => {
  const n = Math.max(1, Math.round((x1 - x0) / gap));
  for (let i = 0; i <= n; i++) m.box(x0 + ((x1 - x0) * i) / n - half, x0 + ((x1 - x0) * i) / n + half, y0, y1, z - 0.012, z + 0.012, L.flat, t, { skip: 'bu' });
};
const sack = (m, x, z, s, t) =>
  m.lathe(
    [
      [0.2 * s, 0],
      [0.27 * s, 0.12 * s],
      [0.27 * s, 0.42 * s],
      [0.2 * s, 0.58 * s],
      [0.06 * s, 0.64 * s],
      [0.11 * s, 0.72 * s],
      [0, 0.73 * s],
    ],
    x,
    z,
    9,
    L.lipan,
    t,
    { ao: h => 0.6 + 0.4 * Math.min(h / 0.3, 1) },
  );
// roof with two slopes; the ridge runs along the front. e = eave height, k = ridge height
const gable = (m, w, d, e, k, l, t, o = 0.35) => {
  const y = e - ((k - e) * o) / d;
  m.quad([-w - o, y, d + o], [w + o, y, d + o], [w + o, k, 0], [-w - o, k, 0], l, t, 1, { rot: l === L.tin });
  m.quad([w + o, y, -d - o], [-w - o, y, -d - o], [-w - o, k, 0], [w + o, k, 0], l, t, 1, { rot: l === L.tin });
  m.quad([w + o, y - 0.05, d + o], [-w - o, y - 0.05, d + o], [-w - o, k - 0.05, 0], [w + o, k - 0.05, 0], L.planks, WOOD, 0.5);
  m.quad([-w - o, y - 0.05, -d - o], [w + o, y - 0.05, -d - o], [w + o, k - 0.05, 0], [-w - o, k - 0.05, 0], L.planks, WOOD, 0.5);
  m.box(-w - o, w + o, y - 0.13, y - 0.02, d + o - 0.03, d + o, L.planks, WOOD);
  m.box(-w - o, w + o, k - 0.03, k + 0.07, -0.12, 0.12, l === L.tin ? L.tin : L.tile, dim(t, 0.9));
};
const gableEnds = (m, w, d, e, k, l, t) => {
  for (const s of [1, -1])
    m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => {
      m.wall(-d, d, 0, e, 0, l, t);
      m.tri([-d, e, 0], [d, e, 0], [0, k, 0], l, t, 0.95);
    });
};
T.vijay = (m, b, r, S) => {
  // Vijay store, from a Street View picture: pink, two storeys, screens of pierced blocks above, tin roof,
  // open shop on the left with teal doors, painted name board, teal shutter of the cattle-feed shop on the right
  const w = b.w / 2,
    d = b.d / 2,
    P = [246, 190, 180],
    Q = [255, 214, 178],
    T_ = [72, 158, 156],
    W = [240, 238, 232],
    X = [220, 158, 148],
    f = 3.25,
    zu = d + 0.45,
    top = 7.15,
    a = -4.7,
    c = -1.75,
    zi = d - 3;
  // ground floor
  m.box(-w, w, 0, 0.14, -d, d + 0.1, L.concrete, CEM, { ao0: 0.6 });
  m.wall(-w, w, 0, f, d, L.oldplaster, Q, [hole((a + c) / 2, 0.14, c - a, 2.95), hole(4, 0.14, 1.7, 2.2)], { eave: 0.35, band: 0.7, bl: L.oldplaster, bt: [236, 206, 184] });
  for (const s of [1, -1]) m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => m.wall(-d, d, 0, top, 0, L.oldplaster, P));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, top, 0, L.oldplaster, Q));
  // inside of the shop
  const y1 = 3.09;
  m.quad([a, 0.14, zi], [c, 0.14, zi], [c, y1, zi], [a, y1, zi], L.plaster, [168, 140, 112], 0.5);
  m.quad([a, 0.14, d], [a, 0.14, zi], [a, y1, zi], [a, y1, d], L.plaster, [168, 140, 112], 0.45);
  m.quad([c, 0.14, zi], [c, 0.14, d], [c, y1, d], [c, y1, zi], L.plaster, [168, 140, 112], 0.45);
  m.quad([a, y1, zi], [c, y1, zi], [c, y1, d], [a, y1, d], L.plaster, [150, 130, 110], 0.4);
  m.quad([a, 0.15, d], [c, 0.15, d], [c, 0.15, zi], [a, 0.15, zi], L.floor, [206, 190, 170], 0.6);
  m.box(a + 0.15, c - 0.95, 0.14, 1.05, d - 1.25, d - 0.7, L.planks, [176, 122, 76], { lt: L.glass });
  m.box((a + c) / 2 - 0.5, (a + c) / 2 + 0.5, y1 - 0.12, y1 - 0.08, d - 1.6, d - 1.55, L.lamp, [255, 240, 214]);
  for (let q = 0; q < 5; q++) {
    const y = 0.5 + q * 0.5;
    m.box(a + 0.05, c - 0.05, y, y + 0.03, zi + 0.02, zi + 0.4, L.planks, WOOD);
    for (let x = a + 0.1; x < c - 0.25; x += 0.23) m.box(x, x + 0.17, y + 0.03, y + 0.17 + r() * 0.24, zi + 0.08, zi + 0.32, L.flat, pick(r, CLOTH), { ao0: 0.5, ao1: 0.75, skip: 'bu' });
  }
  // packets hanging in strips at both sides of the opening, and in a bunch by the right door
  m.fine(() => {
    const strip = (x, y, z, n, u) => {
      for (let i = 0; i < n; i++) {
        const t = pick(r, [[214, 58, 48], [236, 186, 48], [62, 142, 96], [232, 228, 222], [206, 88, 140], [58, 104, 176], [228, 128, 44]]),
          k = (r() - 0.5) * 0.03;
        m.box(x - u, x + u, y - i * 0.16 - 0.14, y - i * 0.16, z + k, z + k + 0.045, L.flat, t);
      }
    };
    for (let i = 0; i < 4; i++) strip(a + 0.12 + i * 0.2, 2.5 - (i % 2) * 0.12, d - 0.02 - i * 0.05, 9 - i, 0.075);
    for (let i = 0; i < 11; i++) strip(a + 0.95 + i * 0.17, 3.0, d - 0.15 - (i % 2) * 0.1, 2 + (i % 3), 0.07);
    for (let i = 0; i < 9; i++) {
      const g = (i / 9) * 6.283;
      strip(c + 0.02 + Math.cos(g) * 0.3, 2.45 - (i % 3) * 0.16, d + 0.42 + Math.sin(g) * 0.24, 10 - (i % 3), 0.085);
    }
    m.pole([c + 0.02, 3.1, d], [c + 0.02, 2.4, d + 0.42], 0.015, L.flat, IRON, 4);
  });
  sack(m, c - 0.35, d + 0.42, 1.15, [214, 180, 140]);
  sack(m, c + 0.32, d + 0.62, 1.0, [206, 168, 122]);
  sack(m, a + 0.55, d + 0.35, 0.95, [226, 206, 170]);
  // teal door leaves, solid below and grilled above
  const leaf = (x, ry, n) =>
    m.sub(x, 0.14, d + 0.02, ry, () => {
      m.box(0, n, 0, 1.95, -0.02, 0.02, L.metal, T_, { ao0: 0.7 });
      for (const y of [1.93, 2.9]) m.box(0, n, y, y + 0.05, -0.025, 0.025, L.flat, T_);
      pickets(m, 0.02, n - 0.02, 1.95, 2.95, 0, [222, 224, 222], 0.12, 0.014);
      m.box(0.12, n - 0.12, 0.9, 1.4, 0.02, 0.03, L.flat, [236, 206, 206], { skip: 'b' });
    });
  leaf(a - 1.12, -0.12, 1.08);
  leaf(c, -0.32, 0.72);
  m.box(-0.35, 0.8, 2.62, 2.92, d, d + 0.03, L.flat, [206, 108, 96], { skip: 'b' });
  m.box(1.05, 1.75, 2.5, 3.02, d, d + 0.14, L.metal, [214, 96, 78]);
  m.box(1.12, 1.38, 2.58, 2.94, d + 0.14, d + 0.155, L.flat, W, { skip: 'b' });
  m.box(1.45, 1.68, 2.58, 2.94, d + 0.14, d + 0.155, L.flat, W, { skip: 'b' });
  S('vjp', 1.05, 1.78, d + 0.03, 3.7, 1.1, m);
  shutter(m, 3.15, 4.85, 0.14, 2.32, d - 0.02, [84, 162, 158]);
  S('vjs', 4, 2.72, d + 0.05, 1.95, 0.28, m);
  // upper floor stands out over the street
  m.box(-w, w + 0.4, f, f + 0.12, d - 0.1, zu, L.concrete, X, { ao0: 0.6 });
  m.box(-w, w + 0.4, f - 0.16, f, d - 0.1, zu, L.plaster, X, { ao0: 0.6 });
  m.box(1.95, w + 0.4, f + 0.12, 4.42, zu - 0.12, zu, L.plaster, P);
  for (let x = 2.1; x < w + 0.3; x += 0.32) m.box(x, x + 0.05, f + 0.16, 4.38, zu, zu + 0.02, L.plaster, X, { skip: 'b' });
  const J = [
    [-5.65, -3.75],
    [-3.4, -1.6],
    [-1.28, -0.82],
    [-0.5, 0.58],
    [0.86, 1.72],
  ];
  m.wall(
    -w,
    1.95,
    f + 0.12,
    top,
    zu,
    L.plaster,
    P,
    J.map(([p, q]) => ({ x0: p, x1: q, y0: 4.25, y1: 6.25 })),
  );
  for (const [p, q] of J) jali(m, p, q, 4.25, 6.25, zu, [238, 196, 186]);
  for (const s of [-1, 1]) {
    const x = s < 0 ? -w : w + 0.4;
    m.sub(x, 0, d + 0.17, (s * Math.PI) / 2, () => m.wall(-0.28, 0.28, f, s < 0 ? top : 4.42, 0, L.plaster, P));
  }
  m.box(-w - 0.1, 1.95, 6.5, 6.62, zu - 0.05, zu + 0.16, L.plaster, X);
  m.box(-w - 0.05, 1.95, 3.86, 3.94, zu, zu + 0.05, L.plaster, X, { skip: 'b' });
  m.fine(() => {
    for (let x = -w + 0.25; x < 1.8; x += 0.5) {
      m.lathe([[0.13, 6.72], [0.13, 6.74], [0, 6.76]], x, zu + 0.01, 8, L.plaster, X);
      m.box(x - 0.17, x + 0.17, 6.7, 6.98, zu, zu + 0.018, L.plaster, [236, 192, 186], { skip: 'b' });
    }
  });
  // open veranda on the right, closed with an iron grille
  m.box(1.95, 2.1, 4.42, top, d - 0.1, zu, L.plaster, P);
  m.box(w + 0.25, w + 0.4, 4.42, 6.45, d - 0.1, zu, L.flat, [92, 76, 72]);
  m.quad([2.1, 4.42, d - 1.5], [w + 0.3, 4.42, d - 1.5], [w + 0.3, top, d - 1.5], [2.1, top, d - 1.5], L.plaster, [196, 158, 150], 0.5);
  m.quad([2.1, 4.42, zu], [2.1, 4.42, d - 1.5], [2.1, top, d - 1.5], [2.1, top, zu], L.plaster, P, 0.55);
  m.quad([w + 0.24, 4.42, d - 1.5], [w + 0.24, 4.42, zu], [w + 0.24, top, zu], [w + 0.24, top, d - 1.5], L.plaster, P, 0.5);
  m.box(w - 0.02, w + 0.4, f, top, d - 1.5, d - 0.05, L.plaster, P);
  m.box(1.95, w + 0.4, 6.4, 6.52, zu - 0.08, zu, L.flat, [92, 76, 72]);
  m.box(2.1, w + 0.3, 6.52, 7.05, zu - 0.06, zu - 0.02, L.tin, [150, 140, 134]);
  const B0 = [108, 118, 104];
  m.fine(() => {
    const n = 15,
      x0 = 2.1,
      x1 = w + 0.25,
      k = (x1 - x0) / n;
    for (let i = 0; i < n; i++)
      for (const [p, q] of [
        [4.42, 5.41],
        [5.41, 6.4],
      ]) {
        m.pole([x0 + i * k, p, zu - 0.05], [x0 + (i + 1) * k, q, zu - 0.05], 0.011, L.flat, B0, 3);
        m.pole([x0 + (i + 1) * k, p, zu - 0.05], [x0 + i * k, q, zu - 0.05], 0.011, L.flat, B0, 3);
      }
  });
  for (const x of [2.12, 3.45, 4.75, w + 0.2]) m.box(x - 0.03, x + 0.03, 4.42, 6.4, zu - 0.08, zu - 0.02, L.flat, x > 3 && x < 5 ? [186, 176, 130] : [98, 88, 82]);
  m.box(2.1, w + 0.25, 5.38, 5.44, zu - 0.08, zu - 0.02, L.flat, [98, 88, 82]);
  m.box(2.35, 2.75, 4.95, 5.2, zu - 0.02, zu + 0.05, L.flat, W);
  // the boards
  S('vjk', 4.75, 3.98, zu + 0.09, 3.25, 0.69, m);
  m.box(3.1, 6.4, 3.62, 4.34, zu + 0.02, zu + 0.08, L.flat, [120, 120, 122], { skip: 'f' });
  const g = 0.13,
    R = (x, y, z) => [-3.35 + x * Math.cos(g) + y * Math.sin(g), 4.02 - x * Math.sin(g) + y * Math.cos(g), z];
  S.quad('phone', [R(-1.45, -0.6, zu + 0.2), R(1.45, -0.6, zu + 0.2), R(1.45, 0.6, zu + 0.32), R(-1.45, 0.6, zu + 0.32)], 0, 1, m);
  m.quad(R(1.45, -0.6, zu + 0.17), R(-1.45, -0.6, zu + 0.17), R(-1.45, 0.6, zu + 0.29), R(1.45, 0.6, zu + 0.29), L.flat, [120, 120, 122], 0.8);
  // tin roof falling to the back, held down with stones; dishes and pigeons
  const yr = z => top + 0.1 + ((zu + 0.4 - z) / (b.d + 1.2)) * 0.85;
  m.quad([-w - 0.35, yr(zu + 0.4), zu + 0.4], [w + 0.75, yr(zu + 0.4), zu + 0.4], [w + 0.75, yr(-d - 0.3), -d - 0.3], [-w - 0.35, yr(-d - 0.3), -d - 0.3], L.tin, [214, 208, 202], 1);
  m.quad([w + 0.75, yr(zu + 0.4) - 0.04, zu + 0.4], [-w - 0.35, yr(zu + 0.4) - 0.04, zu + 0.4], [-w - 0.35, yr(-d - 0.3) - 0.04, -d - 0.3], [w + 0.75, yr(-d - 0.3) - 0.04, -d - 0.3], L.tin, [190, 184, 178], 0.7);
  m.fine(() => {
    for (let x = -w - 0.33; x < w + 0.7; x += 0.15) m.box(x, x + 0.075, yr(zu + 0.4) - 0.05, yr(zu + 0.4) + 0.025, zu + 0.38, zu + 0.41, L.flat, [186, 182, 178]); // wavy edge
  });
  for (const s of [-1, 1]) m.sub(s < 0 ? -w : w, 0, 0, (s * Math.PI) / 2, () => {
    const a = s < 0 ? -d : -d,
      e = s < 0 ? yr(-d) : yr(d),
      k = s < 0 ? yr(d) : yr(-d);
    m.quad([a, top - 0.05, 0], [d, top - 0.05, 0], [d, k - 0.05, 0], [a, e - 0.05, 0], L.oldplaster, P);
  });
  for (const [x, z, k] of [[-4.6, 2.4, 0.5], [3.4, 2.2, 0.9], [5, 2.6, 0.5], [-1, -0.5, 0.4], [1.5, 0.8, 0.3]]) m.box(x - k, x + k, yr(z), yr(z) + 0.26, z - 0.12, z + 0.12, L.brick, [220, 200, 180]);
  const plate = (x, y, z, ry) =>
    m.sub(x, y, z, ry, () => {
      m.pole([0, -0.55, -0.1], [0, 0, 0], 0.025, L.flat, IRON, 5);
      const n = 16,
        at = (k, q, u) => [Math.cos((k / n) * 6.2832) * q, Math.sin((k / n) * 6.2832) * q * 1.06, u];
      for (let k = 0; k < n; k++)
        for (const [q0, u0, q1, u1] of [
          [0.01, 0, 0.24, 0.04],
          [0.24, 0.04, 0.45, 0.15],
        ]) {
          m.quad(at(k, q0, u0), at(k, q1, u1), at(k + 1, q1, u1), at(k + 1, q0, u0), L.flat, [246, 208, 194], 0.95);
          m.quad(at(k + 1, q0, u0 - 0.01), at(k + 1, q1, u1 - 0.01), at(k, q1, u1 - 0.01), at(k, q0, u0 - 0.01), L.flat, [190, 160, 150], 0.7);
        }
      m.pole([0, -0.4, 0.13], [0, -0.05, 0.55], 0.014, L.flat, IRON, 4);
      m.box(-0.04, 0.04, -0.08, 0.04, 0.5, 0.6, L.flat, IRON);
    });
  plate(4.1, 5.55, zu + 0.12, 0.35);
  plate(6.35, 5.25, zu + 0.12, 0.6);
  m.fine(() => {
    for (const x of [-3.4, -1.1, -0.8, 1.3, 2.6, 5.8]) m.sub(x, yr(zu + 0.3), zu + 0.3, r() * 3, () => {
      m.lathe([[0, 0.02], [0.05, 0.05], [0.055, 0.1], [0.03, 0.15], [0, 0.17]], 0, 0, 6, L.flat, [112, 116, 124]);
      m.box(-0.02, 0.02, 0.13, 0.2, 0.02, 0.07, L.flat, [70, 84, 86]);
      m.box(-0.03, 0.03, 0.04, 0.07, -0.16, -0.02, L.flat, [92, 96, 104]);
    });
  });
  // left corner: pipe and the bricks by the wall
  m.pole([-w + 0.12, 0.1, d + 0.06], [-w + 0.12, 3.2, d + 0.06], 0.04, L.flat, [206, 196, 188], 6);
};
T.panchayat = (m, b, r, S) => {
  // gram panchayat at the corner, from Street View: low cream house, tin porch with painted boards on red posts,
  // steel rail on the roof, and a fence of brick tiles with red and white bars
  const w = b.w / 2,
    d = b.d / 2,
    C = [244, 232, 218],
    Rd = [206, 66, 44],
    W = [246, 244, 238],
    h = 3.3,
    zf = -d + 5.6,
    zp = zf + 2.1,
    K = [244, 196, 164],
    ks = { ao0: 0.65, s: 0.6 }; // small tiles
  m.box(-w + 0.6, w - 1.2, 0, 0.35, -d, zp, L.concrete, CEM, { lt: L.floor, ao0: 0.6 });
  const X0 = -w + 0.6,
    X1 = w - 1.2,
    q = [hole(-2.9, 1.15, 1.7, 1.4), hole(-0.4, 0.35, 1.1, 2.15), hole(1.6, 0.35, 1.1, 2.15), hole(3.5, 1.2, 1.4, 1.3)];
  m.wall(X0, X1, 0.35, h, zf, L.plaster, C, q, { eave: 0.4, shade: 0.85, band: 1.1, bl: L.plaster, bt: [226, 196, 172] });
  q.forEach((o, i) => (i === 0 || i === 3 ? windowAt : doorAt)(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, zf, r, { wall: C, col: [98, 104, 116], shade: false, open: i === 1 }));
  const hz = (zf + d) / 2;
  for (const s of [1, -1]) m.sub(s > 0 ? X1 : X0, 0, (zf - d) / 2, (s * Math.PI) / 2, () => m.wall(-hz, hz, 0, h, 0, L.plaster, C));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-X1, -X0, 0, h, 0, L.plaster, C));
  m.box(X0 - 0.2, X1 + 0.2, h, h + 0.14, -d - 0.15, zf + 0.25, L.concrete, [240, 234, 224]);
  for (let i = 0; i <= 4; i++) {
    const x = X0 + 0.15 + ((X1 - X0 - 0.3) * i) / 4;
    m.box(x - 0.15, x + 0.15, h + 0.14, h + 0.95, zf - 0.1, zf + 0.2, L.plaster, W);
    if (i < 4) for (const y of [0.4, 0.62, 0.84]) m.pole([x, h + y, zf + 0.05], [x + (X1 - X0 - 0.3) / 4, h + y, zf + 0.05], 0.022, L.flat, [186, 192, 200], 5);
  }
  m.box(-1.75, 1.75, h + 0.2, h + 0.95, zf + 0.12, zf + 0.22, L.plaster, W);
  S('sachiv', 0, h + 0.58, zf + 0.24, 3.3, 0.6, m);
  // porch
  m.quad([X0 - 0.3, 2.82, zp + 0.1], [X1 + 0.3, 2.82, zp + 0.1], [X1 + 0.3, 3.2, zf], [X0 - 0.3, 3.2, zf], L.tin, [168, 166, 162], 1);
  m.quad([X1 + 0.3, 2.78, zp + 0.1], [X0 - 0.3, 2.78, zp + 0.1], [X0 - 0.3, 3.16, zf], [X1 + 0.3, 3.16, zf], L.tin, [120, 118, 114], 0.5);
  const n = (X1 - X0) / 3;
  for (let i = 0; i < 4; i++) m.pole([X0 + i * n, 0, zp], [X0 + i * n, 2.8, zp], 0.05, L.flat, Rd, 7);
  ['pan1', 'pan2', 'pan3'].forEach((id, i) => {
    S(id, X0 + (i + 0.5) * n, 2.47, zp + 0.08, n - 0.12, 0.6, m);
    m.box(X0 + i * n + 0.06, X0 + (i + 1) * n - 0.06, 2.17, 2.77, zp + 0.03, zp + 0.07, L.flat, [150, 146, 144], { skip: 'f' });
  });
  // fence
  const F = (x0, x1) => {
    m.box(x0, x1, 0, 1.05, d - 0.24, d, L.sandstone, K, ks);
    m.box(x0, x1, 1.05, 1.12, d - 0.28, d + 0.04, L.plaster, [232, 196, 176]);
    for (const y of [1.25, 1.72]) m.box(x0, x1, y, y + 0.05, d - 0.15, d - 0.09, L.flat, y < 1.5 ? Rd : W);
    pickets(m, x0 + 0.08, x1 - 0.08, 1.12, 1.98, d - 0.12, W, 0.15, 0.035);
    pickets(m, x0 + 0.155, x1 - 0.15, 1.12, 1.5, d - 0.13, Rd, 0.15, 0.035);
  };
  F(-w, -1.9);
  F(1.9, w);
  for (const x of [-1.95, 1.95]) {
    m.box(x - 0.26, x + 0.26, 0, 2.15, d - 0.38, d + 0.12, L.sandstone, K, ks);
    m.box(x - 0.31, x + 0.31, 2.15, 2.24, d - 0.43, d + 0.17, L.plaster, [232, 196, 176]);
  }
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -1.68 : 0.02,
      x1 = x0 + 1.66;
    for (const y of [0.12, 0.72, 1.24, 1.95]) m.box(x0, x1, y, y + 0.06, d - 0.16, d - 0.1, L.flat, y > 1 ? Rd : W);
    pickets(m, x0 + 0.03, x1 - 0.03, 0.15, 1.24, d - 0.13, W, 0.13, 0.028);
    pickets(m, x0 + 0.03, x1 - 0.03, 1.28, 1.98, d - 0.13, Rd, 0.13, 0.04);
  }
  for (const s of [-1, 1]) m.box(s * w - 0.1, s * w + 0.1, 0, 1.5, -d, d - 0.2, L.oldplaster, [226, 206, 186], { ao0: 0.65 });
  // ledge where the elders sit, and the notice board
  m.box(-1.7, 1.7, 0, 0.42, d + 0.35, d + 0.95, L.concrete, [236, 214, 190], { ao0: 0.6 });
  for (const x of [w - 3.1, w - 0.3]) m.pole([x, 0, d + 0.2], [x, 3.2, d + 0.2], 0.04, L.flat, [120, 116, 112], 5);
  m.box(w - 3.2, w - 0.2, 1.55, 3.25, d + 0.21, d + 0.25, L.flat, [150, 150, 148], { skip: 'f' });
  S('info', w - 1.7, 2.4, d + 0.27, 2.9, 1.66, m);
  tankOn(m, w - 2, h + 0.14, -d + 1.2, () => 0);
};
T.dairy = (m, b, r, S) => {
  // milk dairy, from Street View: tall pale-pink house with brown posts, dark folding gate and steps on the left,
  // cash machine and feed-store shutters, a balcony with the board, forecourt in paving blocks
  const w = b.w / 2,
    d = b.d / 2,
    P = [255, 214, 198],
    Br = [176, 92, 70],
    Dk = [46, 48, 54],
    p = 0.85,
    f1 = 4.35,
    f2 = 8.0,
    zf = d - 2.6,
    zb = d - 1.1;
  m.box(-w, w, 0, p, -d, d - 0.9, L.stone, [222, 216, 210], { ao0: 0.6, lt: L.floor, tt: [226, 216, 206] });
  for (let i = 0; i < 5; i++) m.box(-w + 0.2, -w + 5, 0, p - (i + 1) * (p / 6), d - 0.9, d - 0.6 + i * 0.3, L.concrete, [214, 206, 198], { ao0: 0.65 });
  const g = [
    { x0: -w + 0.5, x1: -w + 4.5, y0: p, y1: p + 2.9 },
    { x0: -w + 5.2, x1: -w + 6.5, y0: p, y1: p + 2.65 },
    { x0: -w + 7.5, x1: w - 0.7, y0: p, y1: p + 2.9 },
  ];
  m.wall(-w, w, p, f1, zf, L.plaster, P, g, { eave: 0.4, shade: 0.9 });
  m.quad([g[0].x0, p, zf - 0.7], [g[0].x1, p, zf - 0.7], [g[0].x1, p + 2.9, zf - 0.7], [g[0].x0, p + 2.9, zf - 0.7], L.flat, [34, 32, 34], 0.7);
  pickets(m, g[0].x0, g[0].x1, p, p + 2.9, zf - 0.06, Dk, 0.16, 0.02);
  m.fine(() => {
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 4; j++) {
        const x = g[0].x0 + i * 0.33,
          y = p + 0.1 + j * 0.7;
        m.pole([x, y, zf - 0.05], [x + 0.33, y + 0.35, zf - 0.05], 0.012, L.flat, Dk, 3);
        m.pole([x + 0.33, y + 0.35, zf - 0.05], [x, y + 0.7, zf - 0.05], 0.012, L.flat, Dk, 3);
      }
  });
  for (const o of g.slice(1)) shutter(m, o.x0, o.x1, o.y0, o.y1 - 0.2, zf, [170, 84, 62]);
  S('atm', (g[1].x0 + g[1].x1) / 2, p + 2.95, zf + 0.05, 1.3, 0.38, m);
  S('godown', (g[2].x0 + g[2].x1) / 2, p + 3.15, zf + 0.05, 3, 0.38, m);
  // rust railing along the platform
  const Rt = [168, 84, 58];
  for (const y of [0.45, 0.85]) m.pole([-w + 5.2, p + y, d - 1], [w - 0.1, p + y, d - 1], 0.028, L.flat, Rt, 5);
  for (let i = 0; i <= 6; i++) m.pole([-w + 5.2 + ((b.w - 5.3) * i) / 6, p, d - 1], [-w + 5.2 + ((b.w - 5.3) * i) / 6, p + 0.88, d - 1], 0.028, L.flat, Rt, 5);
  // upper floor behind the balcony
  const u = [
    { x0: -w + 0.8, x1: -w + 6, y0: f1 + 1.1, y1: f1 + 3 },
    { x0: -w + 7.1, x1: -w + 8.3, y0: f1 + 1.2, y1: f1 + 2.6 },
    { x0: -w + 9.8, x1: -w + 11.4, y0: f1 + 1.2, y1: f1 + 2.6 },
  ];
  m.wall(-w, w, f1, f2, zf, L.plaster, P, u, { eave: 0.4, shade: 0.88 });
  u.forEach((o, i) => {
    if (i) return windowAt(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, zf, r, { wall: P, col: [96, 70, 60], shade: false });
    m.quad([o.x0, o.y0, zf - 0.1], [o.x1, o.y0, zf - 0.1], [o.x1, o.y1, zf - 0.1], [o.x0, o.y1, zf - 0.1], L.glass, [0, 0, 0]);
    for (let k = 0; k <= 4; k++) m.box(o.x0 + ((o.x1 - o.x0) * k) / 4 - 0.03, o.x0 + ((o.x1 - o.x0) * k) / 4 + 0.03, o.y0, o.y1, zf - 0.09, zf - 0.03, L.flat, [120, 118, 116]);
  });
  const hz = (zf + d) / 2;
  for (const s of [1, -1])
    m.sub(s * w, 0, (zf - d) / 2, (s * Math.PI) / 2, () => {
      const k = s > 0 ? [hole(0.6, 1.8, 1.1, 1.3), hole(0.6, f1 + 1.1, 1.1, 1.3)] : [];
      m.wall(-hz, hz, 0, f2, 0, L.plaster, P, k);
      k.forEach(o => windowAt(m, (o.x0 + o.x1) / 2, o.y0, 1.1, 1.3, 0, r, { wall: P, col: [96, 70, 60], shade: false }));
    });
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, f2, 0, L.plaster, P));
  // balcony and roof edge alike: a wall with brown posts, capped heads and little slots
  const edge = (y, h) => {
    m.box(-w - 0.1, w + 0.1, y - 0.14, y, zf - 0.1, zb, L.concrete, [236, 214, 206], { ao0: 0.6 });
    m.box(-w - 0.1, w + 0.1, y, y + h, zb - 0.14, zb, L.plaster, P);
    m.box(-w - 0.13, w + 0.13, y + h, y + h + 0.07, zb - 0.2, zb + 0.05, L.plaster, Br);
    m.box(-w - 0.12, w + 0.12, y - 0.02, y + 0.07, zb, zb + 0.04, L.plaster, Br, { skip: 'b' });
    for (const k of [0, 0.3, 0.72, 1]) {
      const x = -w - 0.02 + (b.w + 0.04) * k;
      m.box(x - 0.14, x + 0.14, y, y + h + 0.34, zb - 0.18, zb + 0.06, L.plaster, Br);
      m.box(x - 0.2, x + 0.2, y + h + 0.34, y + h + 0.43, zb - 0.24, zb + 0.12, L.plaster, P);
    }
    for (const k of [0.1, 0.2, 0.81, 0.91]) m.box(-w + b.w * k - 0.11, -w + b.w * k + 0.11, y + h * 0.35, y + h * 0.82, zb, zb + 0.015, L.flat, [70, 60, 62], { skip: 'b' });
    for (const s of [-1, 1]) m.sub(s * (w + 0.1), y, (zf + zb) / 2 - 0.1, (s * Math.PI) / 2, () => m.box(-(zb - zf) / 2, (zb - zf) / 2, 0, h, -0.12, 0, L.plaster, P));
  };
  edge(f1, 1.15);
  edge(f2, 1.15);
  S('dairy', -w + b.w * 0.51, f1 + 0.6, zb + 0.03, 4.7, 0.95, m);
  m.box(-w - 0.05, w + 0.05, f2 - 0.02, f2 + 0.1, -d, zf, L.concrete, [226, 214, 204]);
  for (const s of [-1, 1]) m.box(s * w - 0.1, s * w + 0.1, f2, f2 + 1.15, -d, zb - 0.1, L.plaster, P);
  m.box(-w, w, f2, f2 + 1.15, -d, -d + 0.14, L.plaster, P);
  m.box(-w, w, 0, 0.05, d + 0.8, d + 3.4, L.pavers, [226, 196, 182]);
  for (let i = 0; i < 7; i++)
    m.lathe([[0.16, 0], [0.175, 0.06], [0.175, 0.42], [0.1, 0.54], [0.12, 0.62], [0.12, 0.67], [0, 0.68]], -w + 5.7 + (i % 4) * 0.45, d + 1.1 + ((i / 4) | 0) * 0.45, 12, L.flat, [196, 200, 204]);
};
T.genset = (m, b) => {
  // tin shelter beside the dairy: rust railings, an old white trough-like tank and an orange generator
  const w = b.w / 2,
    d = b.d / 2,
    R = [178, 92, 58];
  m.box(-w, w, 0, 0.45, -d, d, L.concrete, [226, 206, 188], { ao0: 0.6 });
  for (const x of [-w + 0.1, 0, w - 0.1]) for (const z of [-d + 0.1, d - 0.1]) m.box(x - 0.05, x + 0.05, 0.45, 3.3, z - 0.05, z + 0.05, L.flat, R);
  for (const z of [d - 0.1, -d + 0.1]) {
    for (const y of [2.95, 3.3]) m.box(-w, w, y, y + 0.07, z - 0.035, z + 0.035, L.flat, R);
    m.fine(() => {
      for (let i = 0; i < 12; i++) m.pole([-w + (b.w * i) / 12, i % 2 ? 2.98 : 3.33, z], [-w + (b.w * (i + 1)) / 12, i % 2 ? 3.33 : 2.98, z], 0.018, L.flat, R, 3);
    });
  }
  m.quad([-w - 0.4, 3.4, d + 0.4], [w + 0.4, 3.4, d + 0.4], [w + 0.4, 3.95, 0], [-w - 0.4, 3.95, 0], L.tin, [172, 168, 164], 1);
  m.quad([w + 0.4, 3.4, -d - 0.4], [-w - 0.4, 3.4, -d - 0.4], [-w - 0.4, 3.95, 0], [w + 0.4, 3.95, 0], L.tin, [172, 168, 164], 1);
  m.quad([w + 0.4, 3.36, d + 0.4], [-w - 0.4, 3.36, d + 0.4], [-w - 0.4, 3.9, 0], [w + 0.4, 3.9, 0], L.tin, [110, 106, 104], 0.5);
  m.quad([-w - 0.4, 3.36, -d - 0.4], [w + 0.4, 3.36, -d - 0.4], [w + 0.4, 3.9, 0], [-w - 0.4, 3.9, 0], L.tin, [110, 106, 104], 0.5);
  const rail = (n, f) => f(() => {
    for (const y of [0.6, 1.45]) m.box(-n, n, y, y + 0.05, -0.02, 0.02, L.flat, R);
    pickets(m, -n, n, 0.45, 1.6, 0, R, 0.17, 0.018);
  });
  rail(w, f => m.sub(0, 0, d - 0.1, 0, f));
  rail(d, f => m.sub(-w + 0.1, 0, 0, -Math.PI / 2, f));
  rail(d, f => m.sub(w - 0.1, 0, 0, Math.PI / 2, f));
  m.box(-w + 0.8, -0.2, 0.45, 1.75, -1, 1.2, L.oldplaster, [250, 240, 232]);
  for (let i = 0; i < 6; i++) m.box(-w + 0.8 + i * 0.48, -w + 1.05 + i * 0.48, 1.75, 1.92, 0.95, 1.2, L.oldplaster, [250, 240, 232]);
  m.box(0.6, w - 0.7, 0.55, 2.1, -1.4, 0.2, L.metal, [232, 122, 36]);
  for (let i = 0; i < 3; i++) m.box(0.75 + i * 0.75, 1.3 + i * 0.75, 0.9, 1.7, 0.2, 0.22, L.flat, [70, 60, 56], { skip: 'b' });
};
T.purano = (m, b, r) => {
  // the old yellow building in front of the school: thick roof wall, weather stains, barred windows
  const w = b.w / 2,
    d = b.d / 2,
    Y = [250, 194, 96],
    P = [250, 184, 128],
    h = 2.95,
    q = [hole(-w * 0.56, 0.95, 2.5, 1.55), hole(0.35, 0.15, 1.25, 2.3), hole(w * 0.6, 1.05, 1.7, 1.4)];
  m.wall(-w, w, 0, h, d, L.oldplaster, Y, q, { eave: 0.4, band: 0.95, bl: L.oldplaster, bt: P });
  windowAt(m, -w * 0.56, 0.95, 2.5, 1.55, d, r, { wall: Y, col: [96, 70, 56], shade: false });
  windowAt(m, w * 0.6, 1.05, 1.7, 1.4, d, r, { wall: Y, col: [96, 70, 56], shade: false });
  doorAt(m, 0.35, 0.15, 1.25, 2.3, d, r, { wall: Y, col: [128, 146, 160], open: false });
  for (const s of [1, -1]) m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => m.wall(-d, d, 0, h, 0, L.oldplaster, Y));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, h, 0, L.oldplaster, Y));
  m.box(-w - 0.4, w + 0.4, h, h + 0.13, -d - 0.2, d + 0.5, L.concrete, [214, 196, 170], { ao0: 0.6 });
  m.box(-w, w, h + 0.13, h + 1.35, -d, d, L.oldplaster, P, { lt: L.concrete, tt: CEM });
  m.box(-1.9, -0.75, 0.55, 1.45, d, d + 0.012, L.flat, [214, 230, 226], { skip: 'b' });
  m.box(-1.9, -0.75, 1.2, 1.45, d + 0.012, d + 0.018, L.flat, [74, 160, 160], { skip: 'b' });
  for (const [x, y, t] of [[1.35, 1.35, [232, 226, 210]], [1.8, 1.7, [216, 206, 190]], [4.9, 1.6, [222, 214, 200]]]) m.box(x, x + 0.42, y, y + 0.55, d, d + 0.01, L.flat, t, { skip: 'b' });
  m.box(-w, w, 0, 0.15, d, d + 0.5, L.concrete, [216, 196, 172], { ao0: 0.6 });
};
T.kutir = (m, b, r) => {
  // pink hut beside it, with a shade of loose sticks in front
  const w = b.w / 2,
    d = b.d / 2,
    P = [255, 178, 144],
    T_ = [78, 152, 160];
  m.wall(-w, w, 0, 2.3, 0, L.oldplaster, P, [hole(-0.2, 0.75, 1.9, 1.1)], { eave: 0.4 });
  m.quad([-1.15, 0.75, -0.3], [0.75, 0.75, -0.3], [0.75, 1.85, -0.3], [-1.15, 1.85, -0.3], L.flat, [60, 48, 44], 0.7);
  for (const x of [-1.5, 0.78]) m.box(x, x + 0.4, 0.72, 1.9, 0, 0.06, L.planks, T_, { rot: true });
  for (const s of [1, -1]) m.sub(s * w, 0, -d / 2, (s * Math.PI) / 2, () => m.wall(-d / 2, d / 2, 0, 2.3, 0, L.oldplaster, P));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, 2.3, 0, L.oldplaster, P));
  m.quad([-w - 0.2, 2.32, 0.5], [w + 0.2, 2.32, 0.5], [w + 0.2, 2.75, -d - 0.2], [-w - 0.2, 2.75, -d - 0.2], L.tin, [196, 176, 160], 1);
  m.quad([w + 0.2, 2.28, 0.5], [-w - 0.2, 2.28, 0.5], [-w - 0.2, 2.71, -d - 0.2], [w + 0.2, 2.71, -d - 0.2], L.tin, [120, 108, 100], 0.5);
  m.box(-w, w, 0, 0.12, 0, d - 0.3, L.concrete, [222, 200, 176], { ao0: 0.6 });
  for (const x of [-w + 0.1, w - 0.1]) m.box(x - 0.08, x + 0.08, 0, 2.15, d - 0.2, d - 0.04, L.concrete, [206, 192, 176], { ao0: 0.7 });
  for (const z of [0.55, d - 0.12]) m.pole([-w - 0.3, 2.18, z], [w + 0.3, 2.14, z], 0.045, L.planks, WOOD, 5);
  for (let i = 0; i < 46; i++) {
    const x = -w - 0.2 + r() * (b.w + 0.4),
      z = 0.3 + r() * 0.4;
    m.pole([x, 2.24 + r() * 0.12, z], [x + (r() - 0.5) * 1.5, 2.2 + r() * 0.16, z + 1.1 + r() * 0.7], 0.014 + r() * 0.012, L.planks, pick(r, [[206, 176, 132], [178, 146, 104], [226, 200, 156]]), 3);
  }
};
T.school = (m, b, r, S) => {
  // the wall and gate from Vipul's photo; the two-storey pink and grey block from Street View
  const w = b.w / 2,
    d = b.d / 2,
    G = b.gate,
    P = [250, 200, 200],
    Gy = [168, 166, 168],
    Rd = [170, 44, 62],
    Mn = [138, 46, 56];
  for (const [a, c, e, f] of [
    [-w, d, G - 5.1, d],
    [G + 5.1, d, w, d],
    [w, d, w, -d],
    [w, -d, -w, -d],
    [-w, -d, -w, d],
  ])
    (c === -d && f === -d) || (a === -w && e === -w) ? wallRun(m, a, c, e, f, 1.45, L.brick, [255, 214, 196]) : wallRun(m, a, c, e, f, 1.45, L.plaster, [244, 196, 184], { cap: [200, 122, 140], cl: L.plaster });
  m.sub(G, 0, 0, 0, () => schoolGate(m, d, S));
  // main block
  m.sub(-8, 0, 1.5, 0, () => {
    const X = 9,
      z = 4.5,
      f = 3.5,
      h = 7,
      bays = [-3.4, 1.4, 6.2],
      H_ = [];
    for (const y of [0.95, f + 0.95]) for (const x of bays) H_.push(hole(x, y, 1.5, 1.65));
    m.box(-X - 0.1, X + 0.1, 0, 0.4, -z, z + 0.3, L.concrete, CEM, { ao0: 0.6 });
    m.wall(-X, X, 0.4, h, z, L.plaster, Gy, [...H_, hole(-7.3, 1.0, 2.2, 1.6), hole(-7.3, f + 1.0, 2.2, 1.6)], { eave: 0.3 });
    for (const o of H_) {
      const x = (o.x0 + o.x1) / 2;
      windowAt(m, x, o.y0, 1.5, 1.65, z, r, { wall: Rd, col: [240, 240, 238], shade: false });
      for (const [p, q, k, l] of [[x - 1.1, x - 0.75, o.y0 - 0.45, o.y1 + 0.3], [x + 0.75, x + 1.1, o.y0 - 0.45, o.y1 + 0.3], [x - 0.75, x + 0.75, o.y0 - 0.45, o.y0], [x - 0.75, x + 0.75, o.y1, o.y1 + 0.3]])
        m.box(p, q, k, l, z, z + 0.05, L.plaster, Rd, { skip: 'b' });
      m.box(x + 1.1, x + 2.2, o.y0 - 0.45, o.y1 + 0.3, z, z + 0.06, L.plaster, P, { skip: 'b' });
    }
    for (const y of [1.0, f + 1.0]) {
      m.quad([-8.4, y, z - 0.15], [-6.2, y, z - 0.15], [-6.2, y + 1.6, z - 0.15], [-8.4, y + 1.6, z - 0.15], L.flat, [52, 50, 54], 0.8);
      pickets(m, -8.4, -6.2, y, y + 1.6, z - 0.03, [214, 210, 208], 0.2, 0.03);
      for (const q of [0.4, 0.8, 1.2]) m.box(-8.4, -6.2, y + q, y + q + 0.05, z - 0.05, z - 0.01, L.flat, [214, 210, 208]);
    }
    for (const x of [-X, -5.9]) m.box(x, x + 0.3, 0.4, h, z, z + 0.14, L.plaster, P, { skip: 'b' });
    m.box(X - 0.2, X, 0.4, h, z, z + 0.14, L.plaster, P, { skip: 'b' });
    for (const [p, q] of [[f - 0.2, f + 0.45], [h - 0.75, h + 0.35]]) m.box(-X - 0.12, X + 0.12, p, q, z - 0.1, z + 0.2, L.plaster, P, { ao0: 0.8 });
    m.box(-X - 0.16, X + 0.16, h + 0.35, h + 0.45, z - 0.14, z + 0.26, L.plaster, Mn);
    for (const s of [1, -1])
      m.sub(s * X, 0, 0, (s * Math.PI) / 2, () => {
        const k = [hole(-1.2, 1.3, 1, 1.4), hole(-1.2, f + 1.1, 1, 1.4)];
        m.wall(-z, z, 0, h + 0.35, 0, L.plaster, [188, 178, 172], k);
        k.forEach(o => windowAt(m, -1.2, o.y0, 1, 1.4, 0, r, { wall: Gy, col: [120, 112, 110], shade: false }));
        m.pole([1.6, 0, 0.06], [1.6, h - 0.2, 0.06], 0.045, L.flat, [224, 218, 212], 6);
        m.box(-z - 0.1, z + 0.1, h + 0.35, h + 0.45, -0.1, 0.08, L.plaster, Mn);
      });
    m.sub(0, 0, -z, Math.PI, () => m.wall(-X, X, 0, h + 0.35, 0, L.plaster, [188, 178, 172]));
    m.box(-X, X, h, h + 0.1, -z, z, L.concrete, [226, 220, 212]);
  });
  // plain cream block at the back, with deep openings
  m.sub(-6, 0, -d + 5.2, 0, () => {
    const C = [255, 232, 204],
      q = [-6.6, -2.2, 2.2, 6.6].map(x => hole(x, 2.2, 1.9, 1.9));
    m.wall(-9, 9, 0, 5.2, 4, L.plaster, C, q);
    q.forEach(o => windowAt(m, (o.x0 + o.x1) / 2, o.y0, 1.9, 1.9, 4, r, { wall: C, col: [120, 96, 78], shade: false }));
    for (const s of [1, -1]) m.sub(s * 9, 0, 0, (s * Math.PI) / 2, () => m.wall(-4, 4, 0, 5.2, 0, L.plaster, C));
    m.sub(0, 0, -4, Math.PI, () => m.wall(-9, 9, 0, 5.2, 0, L.plaster, C));
    m.box(-9.1, 9.1, 5.2, 5.32, -4.1, 4.1, L.concrete, [240, 222, 200]);
  });
  // yard: flagpole, swings, slide
  m.pole([3.4, 0, 9], [3.4, 7.5, 9], 0.04, L.flat, [226, 226, 228], 6);
  m.lathe([[1, 0], [1, 0.25], [0.6, 0.25], [0.6, 0.5], [0, 0.5]], 3.4, 9, 16, L.concrete, WHITE);
  m.sub(14.6, 0, -11, 0.4, () => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) m.pole([s * 1.7, 0, q * 0.8], [s * 1.7, 2.4, 0], 0.04, L.flat, [198, 52, 44]);
    m.pole([-1.7, 2.4, 0], [1.7, 2.4, 0], 0.04, L.flat, [198, 52, 44]);
    for (const x of [-0.8, 0.8]) {
      m.pole([x - 0.22, 2.4, 0], [x - 0.22, 0.5, 0.1], 0.01, L.flat, IRON, 3);
      m.pole([x + 0.22, 2.4, 0], [x + 0.22, 0.5, 0.1], 0.01, L.flat, IRON, 3);
      m.box(x - 0.26, x + 0.26, 0.46, 0.5, 0, 0.22, L.planks, [60, 110, 170]);
    }
  });
  m.sub(-6, 0, 13, 1.2, () => {
    m.pole([-0.35, 0, -1.6], [-0.35, 2.2, -1.2], 0.035, L.flat, [44, 98, 150]);
    m.pole([0.35, 0, -1.6], [0.35, 2.2, -1.2], 0.035, L.flat, [44, 98, 150]);
    for (let i = 1; i < 7; i++) m.pole([-0.35, i * 0.3, -1.6 + i * 0.055], [0.35, i * 0.3, -1.6 + i * 0.055], 0.02, L.flat, [226, 168, 44]);
    m.quad([-0.35, 0.25, 2.2], [0.35, 0.25, 2.2], [0.35, 2.1, -1.1], [-0.35, 2.1, -1.1], L.flat, [226, 168, 44]);
    m.quad([-0.35, 2.07, -1.1], [0.35, 2.07, -1.1], [0.35, 0.22, 2.2], [-0.35, 0.22, 2.2], L.flat, [200, 140, 30], 0.6);
  });
};
T.garage = (m, b, r) => {
  // two white shutters under a brown roof edge, then a dark gate between brick-tile posts and a pink house behind
  const w = b.w / 2,
    d = b.d / 2,
    Br = [186, 108, 98],
    K = [240, 184, 154],
    x = 0.4;
  m.box(-w, x, 0, 0.35, -d, d, L.concrete, [222, 206, 190], { ao0: 0.6 });
  m.wall(-w, x, 0.35, 3.1, d - 0.5, L.plaster, [226, 208, 196], [hole(-w * 0.76, 0.35, 2.6, 2.4), hole(-w * 0.27, 0.35, 2.6, 2.4)], { eave: 0.4 });
  for (const k of [0.76, 0.27]) shutter(m, -w * k - 1.3, -w * k + 1.3, 0.35, 2.55, d - 0.5, [232, 232, 230]);
  m.box(-w - 0.3, x + 0.2, 3.1, 3.25, -d - 0.1, d + 0.5, L.concrete, [196, 176, 166], { ao0: 0.6 });
  m.box(-w, x, 3.25, 3.75, d - 0.62, d - 0.5, L.plaster, Br);
  for (const s of [-1, 1]) m.sub(s < 0 ? -w : x, 0, -0.25, (s * Math.PI) / 2, () => m.wall(-d + 0.25, d - 0.25, 0, 3.7, 0, L.plaster, [232, 204, 190]));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-x, w, 0, 3.7, 0, L.plaster, [232, 204, 190]));
  for (const g of [1.5, 4.8]) {
    m.box(g - 0.3, g + 0.3, 0, 2.2, d - 0.5, d, L.sandstone, K, { ao0: 0.65, s: 0.6 });
    m.box(g - 0.36, g + 0.36, 2.2, 2.3, d - 0.56, d + 0.06, L.plaster, [196, 170, 158]);
  }
  for (const [p, q] of [[1.8, 3.13], [3.17, 4.5]]) {
    m.box(p, q, 0.08, 1.95, d - 0.28, d - 0.22, L.metal, [62, 52, 56]);
    m.box((p + q) / 2 - 0.12, (p + q) / 2 + 0.12, 0.95, 1.2, d - 0.22, d - 0.2, L.flat, [196, 168, 96], { skip: 'b' });
  }
  m.box(x, 1.2, 0, 1.8, d - 0.4, d - 0.2, L.sandstone, K, { ao0: 0.65, s: 0.6 });
  m.box(5.1, w, 0, 1.7, d - 0.4, d - 0.2, L.oldplaster, [214, 192, 176], { ao0: 0.65 });
  m.box(x + 0.6, w - 0.3, 0, 3.4, -d, 0.2, L.plaster, [222, 130, 112], { ao0: 0.65 });
  m.box(x + 1.6, x + 2.8, 0.3, 2.4, 0.2, 0.23, L.flat, [80, 48, 44], { skip: 'b' });
  m.box(x + 0.4, w - 0.1, 3.4, 3.52, -d - 0.1, 0.5, L.concrete, [236, 214, 200]);
  crown(m, x + 0.5, w - 0.2, 0.45, 3.52, [240, 206, 192], Br, 6);
};
T.huti = (m, b, r, S) => {
  // small white hut by the street corner; the wall that faces up the street is painted red
  const w = b.w / 2,
    d = b.d / 2,
    W = [255, 246, 236],
    h = 2.75,
    q = [hole(-0.75, 1.15, 0.95, 1.05), hole(1.05, 0.2, 0.85, 1.95)];
  m.box(-w - 0.1, w + 0.1, 0, 0.2, -d - 0.1, d + 0.5, L.concrete, [206, 180, 154], { ao0: 0.6 });
  m.wall(-w, w, 0.2, h, d, L.oldplaster, W, q, { eave: 0.4 });
  windowAt(m, -0.75, 1.15, 0.95, 1.05, d, r, { wall: W, col: [150, 140, 130], shade: false });
  doorAt(m, 1.05, 0.2, 0.85, 1.95, d, r, { wall: W, col: [150, 168, 184], open: false });
  m.sub(w, 0, 0, Math.PI / 2, () => m.wall(-d, d, 0.2, h, 0, L.oldplaster, W));
  m.sub(-w, 0, 0, -Math.PI / 2, () => {
    m.wall(-d, d, 0.2, h, 0, L.plaster, b.red ? [206, 44, 44] : W);
    if (b.red) S('netw', 0, 1.7, 0.015, b.d - 0.3, 0.42, m);
  });
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0.2, h, 0, L.oldplaster, W));
  m.box(-w - 0.35, w + 0.35, h, h + 0.12, -d - 0.3, d + 0.45, L.concrete, [206, 200, 192], { ao0: 0.6 });
};
T.chai = (m, b, r, S) => {
  // long tiled house whose street wall carries a painted tea advert; the brand name is left out
  const w = b.w / 2,
    d = b.d / 2,
    W = [252, 230, 236],
    Pu = [142, 48, 128];
  m.box(-w - 0.05, w + 0.05, 0, 0.42, -d, d + 0.1, L.stone, [206, 170, 140], { ao0: 0.6 });
  m.wall(-w, w, 0.42, 3.05, d, L.plaster, W, [], { eave: 0.35 });
  S('chai', 0, 1.62, d + 0.02, b.w - 0.05, 2.36, m);
  m.box(-w, w, 0.42, 0.5, d, d + 0.03, L.plaster, Pu, { skip: 'b' });
  gableEnds(m, w, d, 3.05, 4.7, L.oldplaster, [250, 226, 226]);
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, 3.05, 0, L.mud, [255, 236, 214]));
  gable(m, w, d, 3.1, 4.75, L.tile, [214, 176, 160], 0.45);
  m.fine(() => {
    for (let i = 0; i < 9; i++) m.box(-w + 0.6 + i * 1.6, -w + 0.75 + i * 1.6, 2.86, 3, d, d + 0.42, L.planks, WOOD);
  });
};
T.haveli = (m, b, r) => {
  // cream house with a high roof wall in shallow arches, dark red lines and narrow slots
  const w = b.w / 2,
    d = b.d / 2,
    C = [255, 238, 206],
    Mn = [132, 52, 56],
    h = 3.9,
    q = [hole(-w * 0.55, 1.35, 1.1, 1.5), hole(w * 0.1, 0.6, 1.15, 2.3), hole(w * 0.62, 1.35, 1.1, 1.5)];
  m.box(-w, w, 0, 0.6, -d, d, L.stone, [226, 200, 172], { ao0: 0.6 });
  m.wall(-w, w, 0.6, h, d, L.plaster, C, q, { eave: 0.4 });
  q.forEach((o, i) => (i === 1 ? doorAt : windowAt)(m, (o.x0 + o.x1) / 2, o.y0, o.x1 - o.x0, o.y1 - o.y0, d, r, { wall: C, col: [86, 92, 96], open: false, slab: [244, 212, 190] }));
  for (let i = 0; i < 3; i++) m.box(w * 0.1 - 1, w * 0.1 + 1, 0, 0.6 - i * 0.2, d + i * 0.3, d + 0.3 + i * 0.3, L.concrete, [232, 214, 190], { ao0: 0.6 });
  for (const s of [1, -1]) m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => m.wall(-d, d, 0.6, h, 0, L.plaster, C));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0.6, h, 0, L.plaster, C));
  m.box(-w - 0.1, w + 0.1, h, h + 0.18, -d - 0.1, d + 1.1, L.concrete, [248, 220, 196], { ao0: 0.6 });
  for (const x of [-w + 0.4, 0, w - 0.4]) m.box(x - 0.1, x + 0.1, h - 0.35, h, d, d + 0.95, L.plaster, C);
  const crest = n => {
    const N = 3;
    for (let i = 0; i < N; i++) {
      const x0 = -n + (2 * n * i) / N,
        x1 = x0 + (2 * n) / N,
        u = 10;
      for (let k = 0; k < u; k++) {
        const a = x0 + ((x1 - x0) * k) / u,
          c = x0 + ((x1 - x0) * (k + 1)) / u,
          y = t => 1.15 + (i % 2 ? 0.12 : 0.42 * Math.sin((Math.PI * (t - x0)) / (x1 - x0)));
        m.quad([a, 0, 0], [c, 0, 0], [c, y(c), 0], [a, y(a), 0], L.plaster, C, 0.97);
        m.quad([c, 0, -0.12], [a, 0, -0.12], [a, y(a), -0.12], [c, y(c), -0.12], L.plaster, C, 0.8);
        m.quad([a, y(a), 0.04], [c, y(c), 0.04], [c, y(c), -0.16], [a, y(a), -0.16], L.plaster, C, 1);
        m.quad([a, y(a) - 0.1, 0.02], [c, y(c) - 0.1, 0.02], [c, y(c), 0.04], [a, y(a), 0.04], L.plaster, Mn, 1);
      }
      m.box(x0 - 0.11, x0 + 0.11, 0, 1.5, -0.15, 0.06, L.plaster, C);
      for (const k of i % 2 ? [0.35, 0.65] : [0.24, 0.5, 0.76]) {
        const x = x0 + (x1 - x0) * k;
        m.box(x - 0.13, x + 0.13, 0.35, 0.95, 0, 0.03, L.plaster, Mn, { skip: 'b' });
        m.box(x - 0.08, x + 0.08, 0.4, 0.9, 0.03, 0.035, L.flat, [120, 126, 140], { skip: 'b' });
      }
    }
    m.box(n - 0.11, n + 0.11, 0, 1.5, -0.15, 0.06, L.plaster, C);
  };
  m.sub(0, h + 0.18, d + 1.05, 0, () => crest(w + 0.05));
  for (const s of [1, -1]) m.sub(s * (w + 0.05), h + 0.18, 0.5, (s * Math.PI) / 2, () => crest(d + 0.55));
  m.box(-w, w, h + 0.18, h + 1.2, -d - 0.05, -d + 0.08, L.plaster, C);
  tankOn(m, w * 0.4, h + 0.18, -d * 0.6, r);
};
T.chabutro = (m, b) => {
  // round open canopy on pillars above a small room, seen over the wall beside the main street
  const C = [255, 240, 220],
    P = [250, 216, 196],
    h = 2.9;
  m.box(-1.6, 1.6, 0, h, -1.6, 1.6, L.oldplaster, P, { ao0: 0.65 });
  m.box(-0.45, 0.45, 0.1, 2.1, 1.6, 1.63, L.metal, [220, 150, 150], { skip: 'b' });
  const disc = (y0, y1, R) => m.lathe([[0, y0], [R - 0.15, y0], [R, y0 + 0.05], [R, y1 - 0.03], [R - 0.06, y1], [0, y1]], 0, 0, 24, L.concrete, C);
  disc(h, h + 0.2, 2.35);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.4;
    m.lathe([[0.17, h + 0.2], [0.17, h + 2], [0.2, h + 2.05]], Math.cos(a) * 1.5, Math.sin(a) * 1.5, 8, L.plaster, C);
  }
  disc(h + 2.05, h + 2.25, 2.6);
  m.lathe([[1.5, h + 2.25], [0.55, h + 2.75], [0.08, h + 3.1], [0, h + 3.12]], 0, 0, 20, L.concrete, C);
};
T.blockghar = (m, b, r) => {
  // unplastered house of cement blocks with a tiled roof, its gable towards the street
  const w = b.w / 2,
    d = b.d / 2,
    G = [206, 186, 172];
  for (const s of [1, -1]) m.sub(0, 0, s * d, s > 0 ? 0 : Math.PI, () => {
    m.wall(-w, w, 0, 2.9, 0, L.sandstone, G, [], { s: 1.05 });
    m.tri([-w, 2.9, 0], [w, 2.9, 0], [0, 4.5, 0], L.sandstone, G, 0.95);
  });
  for (const s of [1, -1]) m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => {
    const q = s > 0 ? [hole(0, 0, 1.1, 2.1), hole(2.2, 1, 0.8, 0.9)] : [];
    m.wall(-d, d, 0, 2.9, 0, L.sandstone, G, q, { s: 1.05 });
    if (s > 0) {
      doorAt(m, 0, 0, 1.1, 2.1, 0, r, { wall: G, col: [120, 96, 74], open: false });
      windowAt(m, 2.2, 1, 0.8, 0.9, 0, r, { wall: G, col: [120, 96, 74], shade: false });
    }
  });
  m.sub(0, 0, 0, Math.PI / 2, () => gable(m, d, w, 2.95, 4.55, L.tile, [206, 164, 148], 0.3));
};
T.pilu = (m, b, r) => {
  // yellow house at the lane corner: tall stained roof wall with a red line, painted shutters
  const w = b.w / 2,
    d = b.d / 2,
    Y = [255, 214, 132],
    U = [232, 188, 134],
    h = 2.9,
    leaf = (x, z) => {
      m.box(x - 0.6, x + 0.6, 1, 2.45, z, z + 0.05, L.planks, [206, 92, 44], { rot: true });
      for (const s of [-1, 1])
        for (const [y, t] of [[2.02, [236, 170, 60]], [1.4, [176, 186, 196]]]) {
          const c = [x + s * 0.3, y];
          m.quad([c[0], c[1] - 0.24, z + 0.06], [c[0] + 0.17, c[1], z + 0.06], [c[0], c[1] + 0.24, z + 0.06], [c[0] - 0.17, c[1], z + 0.06], L.flat, t);
        }
      m.box(x - 0.012, x + 0.012, 1, 2.45, z + 0.05, z + 0.065, L.flat, [120, 50, 30], { skip: 'b' });
    };
  const face = (n, xs) => {
    m.wall(-n, n, 0, h, 0, L.oldplaster, Y, [], { eave: 0.3, band: 0.6, bl: L.oldplaster, bt: [226, 170, 110] });
    m.wall(-n, n, h, h + 1.6, 0, L.oldplaster, U);
    m.box(-n, n, h + 0.95, h + 1.12, 0, 0.02, L.plaster, [190, 86, 74], { skip: 'b' });
    m.box(-n - 0.1, n + 0.1, h - 0.05, h + 0.04, 0, 0.14, L.concrete, [226, 196, 150]);
    xs.forEach(x => leaf(x, 0.005));
  };
  m.sub(0, 0, d, 0, () => face(w, [-w * 0.55, w * 0.55]));
  m.box(-0.5, 0.5, 0.1, 2.15, d, d + 0.05, L.planks, [196, 92, 50], { rot: true });
  m.sub(w, 0, 0, Math.PI / 2, () => face(d, [0]));
  m.sub(-w, 0, 0, -Math.PI / 2, () => face(d, [0]));
  m.sub(0, 0, -d, Math.PI, () => face(w, []));
  m.box(-w, w, h + 0.5, h + 0.6, -d, d, L.concrete, CEM);
};
T.anganwadi = (m, b, r, S) => office(m, b, r, S, { wall: [252, 220, 170], band: [226, 96, 60], col: [48, 130, 120], sign: 'anganwadi', ar: 0.215 });
T.samadhi = (m, b, r, S) => {
  const W = b.w / 2;
  m.box(-W, W, 0, 0.35, -W, W, L.sandstone, WHITE, { ao0: 0.65, lt: L.floor, tt: [246, 244, 238] });
  m.box(-W + 0.9, W - 0.9, 0.35, 0.9, -W + 0.9, W - 0.9, L.floor, [250, 248, 242]);
  m.box(-1.2, 1.2, 0.0, 0.18, W, W + 0.35, L.floor, [236, 232, 224]);
  m.box(-1.2, 1.2, 0.35, 0.62, W - 1.25, W - 0.9, L.floor, [236, 232, 224]);
  const R = 2.7,
    y = 3.7;
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4,
      x = Math.sin(a) * R,
      z = Math.cos(a) * R;
    m.lathe(
      [
        [0.17, 0.9],
        [0.17, 1.15],
        [0.11, 1.25],
        [0.1, y - 0.35],
        [0.17, y - 0.2],
        [0.19, y],
      ],
      x,
      z,
      10,
      L.plaster,
      CREAM,
    );
    const c = ((i + 1.5) * Math.PI) / 4,
      X = Math.sin(c) * R,
      Z = Math.cos(c) * R;
    if (i !== 7) m.box;
    m.sub((x + X) / 2, 0, (z + Z) / 2, (a + c) / 2, () => {
      const q = Math.hypot(X - x, Z - z) / 2;
      m.box(-q, q, y - 0.12, y + 0.25, -0.14, 0.14, L.plaster, CREAM);
      if (i !== 7) {
        m.box(-q, q, 1.45, 1.52, -0.03, 0.03, L.plaster, SAFFRON);
        m.box(-q, q, 1.15, 1.2, -0.03, 0.03, L.plaster, SAFFRON);
      }
    });
  }
  m.lathe(
    [
      [3.25, y + 0.22],
      [3.3, y + 0.34],
      [2.75, y + 0.42],
    ],
    0,
    0,
    24,
    L.plaster,
    SAFFRON,
  );
  dome(m, 0, 0, y + 0.4, 2.55, 2.25, L.plaster, CREAM, { ribs: [16, 0.02] });
  kalash(m, 0, 0, y + 2.6, 1.2);
  m.box(-0.7, 0.7, 0.9, 1.35, -0.95, 0.95, L.floor, [252, 250, 246]);
  m.box(-0.62, 0.62, 1.35, 1.42, -0.88, 0.88, L.flat, [226, 120, 36]);
  m.box(-1.6, 1.6, 0, 2.3, W + 2.2, W + 2.3, L.flat, [120, 120, 122], { skip: 'fbrltu' });
  for (const s of [-1, 1]) m.pole([s * 1.25, 0, W + 1.6], [s * 1.25, 2.95, W + 1.6], 0.04, L.flat, [160, 80, 40]);
  S('samadhi', 0, 2.55, W + 1.65, 2.9, 0.62, m);
  m.box(-1.45, 1.45, 2.23, 2.87, W + 1.58, W + 1.64, L.flat, [140, 80, 50], { skip: 'f' });
  const I = W - 0.9;
  floor(m, -W, W, -W, W, 0.35);
  floor(m, -1.2, 1.2, W, W + 0.7, 0.35, 0);
  floor(m, -I, I, -I, I, 0.9, 0.9, y);
  floor(m, -1.2, 1.2, I, I + 0.7, 0.9, 0.35);
  for (const g of [-1, 1]) {
    stop(m, g < 0 ? -W - 0.05 : W - 0.05, g < 0 ? -W + 0.05 : W + 0.05, -W, W, { thin: 1 });
    stop(m, g < 0 ? -W : 1.2, g < 0 ? -1.2 : W, W - 0.05, W + 0.05, { thin: 1 });
    stop(m, g < 0 ? -I : 1.2, g < 0 ? -1.2 : I, I - 0.05, I + 0.05, { thin: 1 });
    stop(m, g < 0 ? -I - 0.05 : I - 0.05, g < 0 ? -I + 0.05 : I + 0.05, -I, I, { thin: 1 });
    stop(m, g * 1.25 - 0.08, g * 1.25 + 0.08, W + 1.52, W + 1.68, { thin: 1 });
  }
  stop(m, -W, W, -W - 0.05, -W + 0.05, { thin: 1 });
  stop(m, -I, I, -I - 0.05, -I + 0.05, { thin: 1 });
  for (let i = 0; i < 7; i++) {
    const a = ((i + 1) * Math.PI) / 4,
      q = R * Math.cos(Math.PI / 8);
    m.sub(Math.sin(a) * q, 0, Math.cos(a) * q, a, () => stop(m, -1.1, 1.1, -0.1, 0.1, { thin: 1 }));
  }
  stop(m, -0.7, 0.7, -0.95, 0.95, { thin: 1 });
  bell(m, 0, y - 0.1, R * Math.cos(Math.PI / 8), 0.9 + 1.98, 0.95);
};
T.tank = (m, b, r, S) => {
  // overhead water tank: blue shaft, yellow bowl, blue winding stair beside it
  const y = 12.2,
    B = [44, 116, 190],
    Y = [240, 206, 44];
  m.lathe(
    [
      [1.9, 0],
      [1.9, 0.5],
      [1.35, 0.6],
      [1.35, y - 0.2],
    ],
    0,
    0,
    20,
    L.plaster,
    B,
    { ao: h => 0.7 + 0.28 * Math.min(h / 2, 1) },
  );
  m.box(-0.5, 0.5, 5.2, 6.6, 1.3, 1.38, L.flat, [236, 240, 244], { skip: 'b' });
  m.lathe(
    [
      [1.35, y - 0.4],
      [1.6, y],
      [4.3, y + 3.0],
      [4.45, y + 3.1],
      [4.45, y + 3.7],
      [4.3, y + 3.75],
      [0, y + 4.1],
    ],
    0,
    0,
    28,
    L.plaster,
    [B, Y, Y, B, B, [236, 236, 228], [236, 236, 228]],
    { ao: h => (h < y + 1 ? 0.7 : 0.96) },
  );
  // stair on its own post, in front of the bowl; a short bridge leads from its last step to the roof
  const top = y + 3.75,
    N = 80,
    turn = 0.36,
    P = [2.6, 5.0],
    D = Math.hypot(...P),
    way = Math.atan2(P[0], P[1]), // from the middle of the tank to the stair
    ry = way + Math.PI - N * turn;
  for (let i = 0; i < 24; i++) {
    const a = way + ((i + 1.2) / 24) * 6.2832,
      c = way + ((i + 2.2) / 24) * 6.2832,
      p = (g, h) => [Math.sin(g) * 4.35, y + 3.7 + h, Math.cos(g) * 4.35];
    m.pole(p(a, 0), p(a, 1.0), 0.025, L.flat, B, 4);
    if (i < 21) for (const h of [0.5, 1.0]) m.pole(p(a, h), p(c, h), 0.022, L.flat, B, 4);
  }
  m.sub(P[0], 0, P[1], ry, () => {
    m.pole([0, 0, 0], [0, top + 1.1, 0], 0.13, L.flat, B, 8);
    const at = (i, q, u = 0) => [Math.sin(i * turn) * q, (i * top) / N + u, Math.cos(i * turn) * q];
    for (let i = 1; i <= N; i++) {
      const [x, h, z] = at(i, 0.58);
      m.sub(x, h, z, i * turn, () => m.box(-0.19, 0.19, -0.05, 0, -0.48, 0.48, L.flat, B));
      if (i < N - 1) m.pole(at(i, 1.06, 0.95), at(i + 1, 1.06, 0.95), 0.025, L.flat, B, 4);
      if (i % 2 === 0 && i < N) m.pole(at(i, 1.06), at(i, 1.06, 0.95), 0.018, L.flat, B, 4);
    }
  });
  const o = [Math.sin(way), Math.cos(way)],
    n = [o[1], -o[0]],
    at = (r, q, h) => [o[0] * r + n[0] * q, h, o[1] * r + n[1] * q];
  for (const h of [4.2, 8.4, 11.6]) m.pole(at(D, 0, h), at(h > 10 ? 1.34 : 1.3, 0, h), 0.06, L.flat, B, 5);
  m.sub(0, 0, 0, way, () => {
    m.box(-0.5, 0.5, top - 0.07, top - 0.005, 4.0, D - 0.5, L.flat, B);
    for (const e of [-0.5, 0.5]) {
      for (const h of [0.5, 1.0]) m.pole([e, top + h, 4.2], [e, top + h, D - 0.95], 0.022, L.flat, B, 4);
      for (const z of [4.2, D - 0.95]) m.pole([e, top, z], [e, top + 1.0, z], 0.022, L.flat, B, 4);
    }
  });
  // a hatch and the pipe on the roof
  m.box(-1.5, -0.8, top + 0.1, top + 0.42, -1.6, -0.9, L.flat, [150, 160, 168]);
  m.pole([1.6, top - 0.1, -2.6], [1.6, top + 0.9, -2.6], 0.07, L.flat, B, 7);
  {
    const [x, , z] = m.w(...at(D, 0, 0)),
      [X, , Z] = m.w(0, 0, 0);
    FEET.tank = { x, z, X, Z, y: m.y, top, N, turn, ry: m.ry + ry, D, R: 3.95 };
  }
};
/* ---------- small temples: plinth with a railing, open porch, tower ---------- */
// what people on foot can use: floors {y at the back edge .. y at the front edge, ceiling}, walls only they meet, bells, the tank's stair
let FEET;
const place = (m, x0, x1, z0, z1) => {
    const [x, , z] = m.w((x0 + x1) / 2, 0, (z0 + z1) / 2);
    return { x, z, c: m.c, s: m.s, w: (x1 - x0) / 2, d: (z1 - z0) / 2 };
  },
  floor = (m, x0, x1, z0, z1, yb, yf = yb, top) => FEET.floors.push({ ...place(m, x0, x1, z0, z1), yb: m.y + yb, yf: m.y + yf, top: top ? m.y + top : 0 }),
  // o.thin: the camera looks past it
  stop = (m, x0, x1, z0, z1, o = {}) => FEET.walls.push({ ...place(m, x0, x1, z0, z1), foot: 1, ...o }),
  bell = (m, x, y, z, low, s = 1) => {
    // hangs from y, its mouth at the height `low`
    const p = m.w(x, y, z);
    FEET.bells.push({ x: p[0], y: p[1], z: p[2], ry: m.ry, len: y - low, s });
  };
// a room with a door in its front wall, instead of a solid block; half = half the door's width
function shrineRoom(m, s0, y, y1, zs, half, high, l, t, inner, o = {}) {
  const k = 0.2,
    zb = zs - s0,
    zf = zs + s0,
    a = { ao0: 0.7 },
    A = [0.72, 0.72, 0.62, 0.62],
    X = s0 - k,
    face = (a, b, c, d, w = inner) => m.quad(a, b, c, d, L.plaster, w, A);
  m.box(-s0, -X, y, y1, zb, zf, l, t, { ...a, skip: 'r' });
  m.box(X, s0, y, y1, zb, zf, l, t, { ...a, skip: 'l' });
  m.box(-X, X, y, y1, zb, zb + k, l, t, { ...a, skip: 'flr' });
  for (const s of [-1, 1]) {
    const [p, q] = s < 0 ? [-X, -half] : [half, X];
    m.box(p, q, y, y1, zf - k, zf, l, t, { ...a, skip: 'b' });
    face([q, y, zf - k], [p, y, zf - k], [p, y1, zf - k], [q, y1, zf - k]);
    stop(m, p - (s < 0 ? k : 0), q + (s > 0 ? k : 0), zf - k, zf);
    stop(m, s < 0 ? -s0 : X, s < 0 ? -X : s0, zb, zf);
  }
  m.box(-half, half, high, y1, zf - k, zf, l, t, { ...a, skip: 'lrt' });
  face([-X, y, zf], [-X, y, zb], [-X, y1, zb], [-X, y1, zf]);
  face([X, y, zb], [X, y, zf], [X, y1, zf], [X, y1, zb]);
  face([-X, y, zb + k], [X, y, zb + k], [X, y1, zb + k], [-X, y1, zb + k]);
  m.quad([-X, y1 - 0.12, zb], [X, y1 - 0.12, zb], [X, y1 - 0.12, zf], [-X, y1 - 0.12, zf], L.plaster, inner, 0.4);
  m.quad([-X, y + 0.015, zf], [X, y + 0.015, zf], [X, y + 0.015, zb], [-X, y + 0.015, zb], L.floor, o.floor || [226, 214, 200], 0.6);
  stop(m, -s0, s0, zb, zb + k);
}
const MARI = [
  [250, 158, 24],
  [252, 206, 40],
  [214, 60, 36],
];
// a string of marigolds from a to b, sagging by h
const mala = (m, a, b, h, n, r = 0.04) =>
  m.fine(() => {
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        [x, y, z] = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * t - (j === 1 ? h * 4 * t * (1 - t) : 0));
      m.box(x - r, x + r, y - r, y + r, z - r, z + r, L.flat, MARI[i % 4 ? 0 : 1 + ((i / 4) % 2)]);
    }
  });
const diya = (m, x, y, z) => {
  m.lathe(
    [
      [0.03, y],
      [0.075, y + 0.03],
      [0.06, y + 0.035],
    ],
    x,
    z,
    8,
    L.flat,
    [176, 96, 52],
  );
  m.lathe(
    [
      [0.012, y + 0.035],
      [0.022, y + 0.065],
      [0, y + 0.125],
    ],
    x,
    z,
    6,
    L.lamp,
    [255, 196, 84],
  );
};
// inside the shrine, all of it a plain guess: a red cloth that glows in the evening, flowers, lamps, and the god as villages often show them
function sanctum(m, kind, y, zb, X, top) {
  const W = Math.min(X * 0.82, 1.5),
    z = zb + 0.75,
    h = 0.62;
  m.quad([-W, y + h, zb + 0.03], [W, y + h, zb + 0.03], [W, top - 0.35, zb + 0.03], [-W, top - 0.35, zb + 0.03], L.lamp, [70, 15, 12], 0.8);
  mala(m, [-W, top - 0.38, zb + 0.08], [0, top - 0.38, zb + 0.08], 0.2, 16);
  mala(m, [0, top - 0.38, zb + 0.08], [W, top - 0.38, zb + 0.08], 0.2, 16);
  if (kind === 'shiv') {
    // the ling on its base in the middle of the floor, a trident behind it
    const K = [52, 50, 54],
      c = zb + X * 0.95;
    m.lathe(
      [
        [0.52, y],
        [0.56, y + 0.08],
        [0.4, y + 0.16],
        [0.4, y + 0.22],
        [0.58, y + 0.3],
        [0.58, y + 0.38],
        [0.3, y + 0.35],
      ],
      0,
      c,
      22,
      L.flat,
      K,
    );
    m.box(-0.12, 0.12, y + 0.28, y + 0.37, c - 0.95, c - 0.45, L.flat, K);
    m.lathe(
      [
        [0.2, y + 0.33],
        [0.2, y + 0.66],
        [0.17, y + 0.76],
        [0.09, y + 0.83],
        [0, y + 0.85],
      ],
      0,
      c,
      16,
      L.flat,
      [40, 38, 42],
    );
    for (const q of [-0.03, 0, 0.03]) m.box(-0.1, 0.1, y + 0.6 + q, y + 0.612 + q, c + 0.188, c + 0.204, L.flat, [236, 232, 220]);
    m.pole([0.34, y, zb + 0.28], [0.34, y + 1.7, zb + 0.28], 0.016, L.flat, [196, 170, 110], 5);
    for (const q of [-1, 1]) {
      m.pole([0.34, y + 1.42, zb + 0.28], [0.34 + q * 0.12, y + 1.5, zb + 0.28], 0.014, L.flat, [196, 170, 110], 4);
      m.pole([0.34 + q * 0.12, y + 1.5, zb + 0.28], [0.34 + q * 0.1, y + 1.74, zb + 0.28], 0.013, L.flat, [196, 170, 110], 4);
    }
    // the pot that drips water
    m.pole([0, top - 0.14, c], [0, y + 1.75, c], 0.008, L.flat, [120, 96, 50], 4);
    m.lathe(
      [
        [0.02, y + 1.42],
        [0.13, y + 1.52],
        [0.15, y + 1.64],
        [0.09, y + 1.75],
        [0.11, y + 1.79],
      ],
      0,
      c,
      12,
      L.flat,
      [206, 124, 62],
    );
    for (const q of [-0.8, 0.8]) diya(m, q, y + 0.02, c + 0.2);
    stop(m, -0.58, 0.58, c - 0.9, c + 0.58);
    return;
  }
  m.box(-W, W, y, y + h, zb, z + 0.4, L.floor, [240, 226, 210], { ao0: 0.5, ao1: 0.75, at: 0.7 });
  m.box(-W * 0.9, W * 0.9, y + h, y + h + 0.02, zb + 0.2, z + 0.34, L.flat, [206, 40, 40], { ao0: 0.7 });
  const b = y + h + 0.02;
  if (kind === 'hanuman') {
    // a standing stone covered in vermilion, with silver eyes
    const O = [232, 92, 34];
    m.lathe(
      [
        [0.34, b],
        [0.37, b + 0.3],
        [0.3, b + 0.62],
        [0.22, b + 0.72],
        [0.25, b + 0.88],
        [0.2, b + 1.04],
        [0.08, b + 1.16],
        [0, b + 1.18],
      ],
      0,
      z - 0.2,
      16,
      L.flat,
      O,
    );
    for (const q of [-0.085, 0.085]) m.box(q - 0.045, q + 0.045, b + 0.88, b + 0.93, z + 0.01, z + 0.05, L.flat, [246, 246, 240]);
    for (const q of [-0.085, 0.085]) m.box(q - 0.014, q + 0.014, b + 0.89, b + 0.92, z + 0.05, z + 0.056, L.flat, [20, 16, 16]);
    m.box(-0.02, 0.02, b + 0.96, b + 1.06, z - 0.02, z + 0.02, L.flat, [250, 214, 90]);
    m.pole([0.52, b, z - 0.1], [0.52, b + 0.85, z - 0.1], 0.022, L.flat, GOLD, 6);
    m.lathe(
      [
        [0.03, b + 0.78],
        [0.13, b + 0.86],
        [0.14, b + 0.98],
        [0.04, b + 1.08],
        [0, b + 1.14],
      ],
      0.52,
      z - 0.1,
      10,
      L.flat,
      GOLD,
    );
  } else if (kind === 'naklang') {
    // a silver parasol over a pair of wooden sandals on a cushion
    m.box(-0.42, 0.42, b, b + 0.16, z - 0.42, z + 0.18, L.flat, [226, 128, 36], { ao0: 0.7 });
    for (const q of [-0.12, 0.12]) {
      m.box(q - 0.055, q + 0.055, b + 0.17, b + 0.2, z - 0.28, z + 0.04, L.flat, [120, 72, 40]);
      m.pole([q, b + 0.2, z - 0.04], [q, b + 0.27, z - 0.04], 0.012, L.flat, GOLD, 5);
    }
    m.pole([0, b, zb + 0.22], [0, b + 1.5, zb + 0.22], 0.018, L.flat, [200, 200, 206], 5);
    m.lathe(
      [
        [0.5, b + 1.38],
        [0.36, b + 1.54],
        [0.12, b + 1.64],
        [0, b + 1.72],
      ],
      0,
      z - 0.2,
      16,
      L.flat,
      [214, 214, 220],
    );
  } else {
    // the Mother: a trident wrapped in a red and gold cloth, under a crown
    m.lathe(
      [
        [0.42, b],
        [0.34, b + 0.4],
        [0.2, b + 0.78],
        [0.13, b + 0.86],
      ],
      0,
      z - 0.18,
      14,
      L.flat,
      [[230, 176, 56], [204, 32, 42], [204, 32, 42], [230, 176, 56]],
    );
    m.lathe(
      [
        [0.12, b + 0.84],
        [0.13, b + 0.98],
        [0.1, b + 1.08],
      ],
      0,
      z - 0.18,
      12,
      L.flat,
      [70, 44, 36],
    );
    m.lathe(
      [
        [0.15, b + 1.06],
        [0.17, b + 1.2],
        [0.07, b + 1.3],
        [0, b + 1.4],
      ],
      0,
      z - 0.18,
      10,
      L.flat,
      GOLD,
    );
    for (const q of [-0.045, 0.045]) m.box(q - 0.024, q + 0.024, b + 0.96, b + 0.985, z - 0.06, z - 0.045, L.flat, [246, 246, 240]);
    for (const q of [-0.5, 0.5]) {
      m.pole([q, b, z - 0.25], [q, b + 1.15, z - 0.25], 0.013, L.flat, GOLD, 5);
      for (const e of [-1, 0, 1]) m.pole([q + e * 0.07, b + 0.98, z - 0.25], [q + e * 0.085, b + (e ? 1.2 : 1.27), z - 0.25], 0.01, L.flat, GOLD, 4);
      m.pole([q - 0.07, b + 0.98, z - 0.25], [q + 0.07, b + 0.98, z - 0.25], 0.01, L.flat, GOLD, 4);
    }
  }
  mala(m, [-0.34, b + 0.72, z + 0.1], [0.34, b + 0.72, z + 0.1], kind === 'naklang' ? 0.1 : 0.34, 14, 0.035);
  for (const q of [-W * 0.72, W * 0.72]) diya(m, q, b, z + 0.12);
  stop(m, -W, W, zb, z + 0.4);
}
const STONE = [
  { a: [236, 186, 160], b: [214, 156, 130], c: [246, 206, 184] }, // pink sandstone
  { a: [250, 240, 220], b: [206, 74, 48], c: [252, 226, 188] }, // cream and red
  { a: [252, 246, 236], b: [226, 120, 40], c: [250, 222, 160] }, // white and saffron
  { a: [248, 238, 228], b: [222, 160, 132], c: [250, 224, 206] }, // white with pink stone
];
T.mandir = (m, b, r, S, F) => {
  const w = b.w / 2,
    d = b.d / 2,
    k = b.w / 7.6,
    { a, b: e, c } = STONE[b.c || 0],
    p = 0.85,
    st = 1.1 * k;
  const slim = !b.c, // the temple in the square: a straight stone tower and a dark red railing, from the photo
    RR = slim ? [146, 40, 46] : [176, 44, 38];
  m.box(-w, w, 0, p, -d, d, L.plaster, slim ? [132, 96, 82] : [168, 96, 76], { ao0: 0.62, lt: L.floor, tt: [240, 234, 224] });
  for (let i = 0; i < 4; i++) m.box(-st, st, 0, p - i * 0.21, d + i * 0.3, d + (i + 1) * 0.3, L.floor, [236, 230, 220]);
  // red railing with white flower panels
  const rail = (x0, z0, x1, z1) => {
    const n = Math.hypot(x1 - x0, z1 - z0),
      N = Math.max(2, Math.round(n / 1.1));
    m.sub(x0, p, z0, Math.atan2(-(z1 - z0), x1 - x0), () => {
      m.box(0, n, 0.08, 0.14, -0.03, 0.03, L.flat, RR);
      m.box(0, n, 0.86, 0.94, -0.04, 0.04, L.flat, RR);
      for (let i = 0; i <= N; i++) m.box((i * n) / N - 0.05, (i * n) / N + 0.05, 0, 1.0, -0.05, 0.05, L.flat, [206, 160, 70]);
      for (const s of [0, Math.PI])
        m.sub(s ? n : 0, 0, 0, s, () => m.quad([0, 0.14, 0.01], [n, 0.14, 0.01], [n, 0.86, 0.01], [0, 0.86, 0.01], L.flat, RR.map(v => v * 1.07), [0.8, 0.8, 1, 1]));
      m.fine(() => {
        for (let i = 0; i < N * 3; i++) {
          const x = ((i + 0.5) * n) / N / 3;
          for (const z of [-0.02, 0.02]) m.box(x - 0.09, x + 0.09, 0.36, 0.62, z - 0.006, z + 0.006, L.flat, [240, 214, 190], { skip: 'lrtu' });
        }
        if (slim) for (let i = 0; i < N * 6; i++) m.box(((i + 0.5) * n) / N / 6 - 0.012, ((i + 0.5) * n) / N / 6 + 0.012, 0.94, 1.1, -0.01, 0.01, L.flat, [206, 170, 90], { skip: 'u' });
      });
    });
  };
  const o = 0.12;
  if (b.c !== 3) {
    rail(-w + o, d - o, -st, d - o);
    rail(st, d - o, w - o, d - o);
    rail(w - o, d - o, w - o, -d + o);
    rail(w - o, -d + o, -w + o, -d + o);
    rail(-w + o, -d + o, -w + o, d - o);
  } else {
    // Nandi, looking at the shrine
    const N = [70, 66, 64],
      z = d - 1.15;
    m.box(-0.42, 0.42, p, p + 0.28, z - 0.75, z + 0.6, L.plaster, e);
    m.sub(0, p + 0.28, z, 0, () => {
      m.box(-0.24, 0.24, 0, 0.42, -0.42, 0.5, L.flat, N, { ao0: 0.7 });
      m.box(-0.18, 0.18, 0.42, 0.54, -0.3, 0.4, L.flat, N);
      m.box(-0.12, 0.12, 0.5, 0.72, -0.34, -0.12, L.flat, N);
      m.box(-0.13, 0.13, 0.4, 0.74, -0.68, -0.38, L.flat, N);
      m.box(-0.08, 0.08, 0.38, 0.56, -0.8, -0.66, L.flat, N);
      for (const q of [-1, 1]) {
        m.pole([q * 0.1, 0.72, -0.5], [q * 0.2, 0.92, -0.52], 0.03, L.flat, [226, 200, 120], 5);
        m.box(q * 0.25 - 0.06, q * 0.25 + 0.06, 0, 0.14, -0.62, -0.2, L.flat, N);
      }
      m.box(-0.19, 0.19, 0.3, 0.36, -0.44, -0.36, L.flat, [250, 158, 24]);
    });
  }
  // porch
  const q = 1.9 * k,
    zf = d * 0.55,
    zm = -d * 0.12,
    top = p + 2.5 * Math.sqrt(k);
  m.box(-q - 0.15, q + 0.15, p, p + 0.3, -d * 0.86, zf + 0.15, L.plaster, e, { lt: L.floor, tt: [244, 238, 228] });
  for (const x of [-q + 0.12, q - 0.12])
    for (const z of [zf - 0.12, zm + 0.3]) {
      m.box(x - 0.17, x + 0.17, p + 0.3, p + 0.65, z - 0.17, z + 0.17, L.plaster, e);
      m.lathe(
        [
          [0.13, p + 0.65],
          [0.11, top - 0.4],
          [0.2, top - 0.2],
          [0.2, top],
        ],
        x,
        z,
        10,
        L.plaster,
        a,
      );
    }
  m.box(-q - 0.05, q + 0.05, top, top + 0.26, zm, zf + 0.05, L.plaster, a, { ao0: 0.8 });
  for (let i = 0; i < 5; i++) {
    const g = 1 - i * 0.19,
      y = top + 0.26 + i * 0.26 * k,
      zc = (zf + zm) / 2,
      hz = ((zf - zm) / 2 + 0.3) * g;
    m.box(-(q + 0.32) * g, (q + 0.32) * g, y, y + 0.26 * k, zc - hz, zc + hz, L.plaster, i % 2 ? c : a, { ao0: 0.75 });
  }
  kalash(m, 0, (zf + zm) / 2, top + 0.26 + 1.3 * k, 0.55 * k);
  // shrine and tower
  const s0 = 1.72 * k,
    zs = -d * 0.12 - s0,
    y0 = top + 0.3;
  shrineRoom(m, s0, p + 0.3, y0, zs, 0.6, p + 2.1, L.plaster, a, [250, 226, 186]);
  sanctum(m, b.sg || 'hanuman', p + 0.3, zs - s0 + 0.2, s0 - 0.2, Math.min(y0, p + 3.2));
  for (const y of [p + 0.7, y0 - 0.25])
    for (const [x0, x1, z0, z1] of y > p + 2 ? [[-s0 - 0.1, s0 + 0.1, zs - s0 - 0.1, zs + s0 + 0.1]] : around(s0, zs, 0.1, 0.8)) m.box(x0, x1, y, y + 0.14, z0, z1, L.plaster, e);
  const zd = zs + s0 + 0.02;
  for (const x of [-0.7, 0.7]) m.box(x - 0.1, x + 0.1, p + 0.3, p + 2.2, zd - 0.02, zd + 0.06, L.plaster, e, { skip: 'b' });
  m.box(-0.85, 0.85, p + 2.1, p + 2.28, zd - 0.02, zd + 0.09, L.plaster, c, { skip: 'b' });
  m.fine(() => {
    // marigolds over the door
    for (let i = 0; i < 13; i++) {
      const x = -0.6 + i * 0.1,
        y = p + 2.04 - 0.12 * (1 - (x / 0.6) ** 2);
      m.box(x - 0.045, x + 0.045, y - 0.045, y + 0.045, zd + 0.06, zd + 0.13, L.flat, i % 3 ? [250, 158, 24] : [252, 206, 40]);
    }
  });
  const Hh = (slim ? 3.5 : 3.9) * k;
  if (slim) {
    // eaves, small windows, and a little tower against each side of the big one
    m.box(-s0 - 0.42, s0 + 0.42, y0 - 0.12, y0 + 0.05, zs - s0 - 0.42, zs + s0 + 0.42, L.plaster, c, { ao0: 0.7 });
    for (const [f, ry] of [
      [[s0, zs], Math.PI / 2],
      [[-s0, zs], -Math.PI / 2],
      [[0, zs - s0], Math.PI],
    ])
      m.sub(f[0], 0, f[1], ry, () => {
        for (const x of [-0.75 * k, 0.75 * k]) {
          m.box(x - 0.34, x + 0.34, p + 1.15, p + 2.1, 0, 0.05, L.plaster, c, { skip: 'b' });
          m.quad([x - 0.24, p + 1.25, 0.06], [x + 0.24, p + 1.25, 0.06], [x + 0.24, p + 2.0, 0.06], [x - 0.24, p + 2.0, 0.06], L.flat, [96, 60, 52], 0.7);
        }
      });
    for (const [x, z] of [
      [0.72, 0],
      [-0.72, 0],
      [0, 0.72],
      [0, -0.72],
    ])
      tower(m, x * s0, zs + z * s0, s0 * 0.27, y0, Hh * 0.6, c, c, a, true);
    tower(m, 0, zs, s0 * 0.86, y0, Hh, a, a, c, true);
  } else tower(m, 0, zs, s0, y0, Hh, a, e, c);
  const yt = y0 + Hh;
  m.lathe(
    [
      [0.28 * k, yt - 0.08],
      [0.4 * k, yt + 0.06],
      [0.4 * k, yt + 0.16],
      [0.22 * k, yt + 0.26],
    ],
    0,
    zs,
    20,
    L.plaster,
    e,
    { ribs: [20, 0.1] },
  );
  kalash(m, 0, zs, yt + 0.24, 0.8 * k);
  m.pole([0.3, yt - 0.5, zs - 0.4], [0.3, yt + 2.3, zs - 0.4], 0.035, L.flat, [150, 120, 70], 6);
  F(m, 0.3, yt + 2.2, zs - 0.4, 1.5, 0.85);
  if (b.sg) {
    const W = Math.min(3.8, q * 2 + 0.9);
    m.box(-W / 2 - 0.08, W / 2 + 0.08, top - 0.12, top + W * 0.1465, zf + 0.3, zf + 0.36, L.flat, e);
    S(b.sg, 0, top - 0.06 + W * 0.073, zf + 0.38, W, W * 0.1465, m);
  }
  floor(m, -w, w, -d, d, p);
  floor(m, -st, st, d, d + 1.3, p, 0);
  floor(m, -q - 0.15, q + 0.15, -d * 0.86, zf + 0.15, p + 0.3, p + 0.3, top);
  floor(m, -q - 0.15, q + 0.15, zf + 0.15, zf + 0.5, p + 0.3, p);
  for (const g of [-1, 1]) {
    stop(m, g < 0 ? -w : w - 0.18, g < 0 ? -w + 0.18 : w, -d, d, { thin: 1 });
    stop(m, g < 0 ? -w : st, g < 0 ? -st : w, d - 0.18, d, { thin: 1 });
    stop(m, g < 0 ? -st - 0.1 : st, g < 0 ? -st : st + 0.1, d, d + 1.1, { thin: 1 });
    for (const z of [zf - 0.12, zm + 0.3]) stop(m, g * (q - 0.12) - 0.17, g * (q - 0.12) + 0.17, z - 0.17, z + 0.17, { thin: 1 });
  }
  stop(m, -w, w, -d, -d + 0.18, { thin: 1 });
  if (b.c === 3) stop(m, -0.42, 0.42, d - 1.95, d - 0.55, { thin: 1 });
  bell(m, 0, top, zf - 0.55, p + 0.3 + 1.98, 0.8 + 0.25 * k);
};
// a cloth pennant on a pole
const pennant = (m, x, z, y0, y1, c, n = 1.1) => {
  m.pole([x, y0, z], [x, y1, z], 0.03, L.flat, [150, 146, 140], 5);
  const a = [x, y1 - 0.04, z],
    e = [x, y1 - 0.75, z],
    f = [x + n, y1 - 0.62, z + 0.12];
  m.tri(e, f, a, L.flat, c);
  m.tri(a, f, e, L.flat, c, 0.8);
};
const spearRail = (m, y, x0, z0, x1, z1) => {
  const n = Math.hypot(x1 - x0, z1 - z0),
    N = Math.max(1, Math.round(n / 2)),
    K = [44, 42, 44];
  m.sub(x0, y, z0, Math.atan2(-(z1 - z0), x1 - x0), () => {
    for (const q of [0.12, 0.84]) m.box(0, n, q, q + 0.04, -0.02, 0.02, L.flat, K);
    for (let i = 0; i <= N; i++) m.box((i * n) / N - 0.035, (i * n) / N + 0.035, 0, 1.1, -0.035, 0.035, L.flat, K);
    m.fine(() => {
      for (let x = 0.16; x < n; x += 0.16) m.box(x - 0.009, x + 0.009, 0.05, 1.02, -0.009, 0.009, L.flat, K, { skip: 'tu' });
    });
  });
};
T.goga = (m, b, r, S) => {
  // Goga Maharaj: an open hall with a flat roof in a railed yard, one bay open, one wall painted
  const w = b.w / 2,
    d = b.d / 2,
    W = [240, 236, 226],
    Rd = [150, 82, 66],
    Br = [128, 90, 80],
    p = 0.16,
    h = 3.05,
    x0 = 1.0,
    xm = 4.6,
    x1 = w - 0.5,
    zf = d - 2.4,
    zb = -d + 1;
  m.box(-w, w, 0, p, -d, d, L.floor, [226, 218, 204], { ao0: 0.7, skip: 'u' });
  spearRail(m, p, -w, d, 1.7, d);
  spearRail(m, p, 4.0, d, w, d);
  spearRail(m, p, w, d, w, -d);
  spearRail(m, p, w, -d, -w, -d);
  spearRail(m, p, -w, -d, -w, d);
  // painted wall and the closed side
  m.box(xm, x1, p, h, zf - 0.2, zf, L.plaster, W, { ao0: 0.75 });
  m.box(x1 - 0.2, x1, p, h, zb, zf - 0.2, L.plaster, W, { ao0: 0.75 });
  m.box(x0, x1, p, h, zb, zb + 0.2, L.plaster, W, { ao0: 0.6 });
  m.box(xm, xm + 0.2, p, h, zb + 0.2, zf - 0.2, L.plaster, W, { ao0: 0.6 });
  m.box(xm - 0.02, x1 + 0.02, p, 0.62, zf, zf + 0.03, L.plaster, Rd, { skip: 'b' });
  const cx = (xm + x1) / 2,
    W2 = x1 - xm;
  S('mural', cx, 1.55, zf + 0.03, W2 * 0.86, W2 * 0.46, m);
  S('gogab', cx, 2.68, zf + 0.03, W2 * 0.94, W2 * 0.128, m);
  // pillars and the arch of the open bay
  for (const z of [zf - 0.4, zb]) {
    m.box(x0, x0 + 0.42, p, 2.35, z, z + 0.4, L.plaster, Rd, { ao0: 0.7 });
    m.box(x0 - 0.05, x0 + 0.47, 2.35, h, z - 0.03, z + 0.43, L.plaster, W);
  }
  m.box(xm - 0.3, xm, p, 2.35, zf - 0.4, zf, L.plaster, Rd, { ao0: 0.7 });
  for (let i = 0; i < 5; i++) {
    const g = 0.1 + i * i * 0.05,
      y = 2.35 + i * 0.1;
    m.box(x0 + 0.42, x0 + 0.42 + g, y, y + 0.1, zf - 0.32, zf - 0.02, L.plaster, W);
    m.box(xm - 0.3 - g, xm - 0.0, y, y + 0.1, zf - 0.32, zf - 0.02, L.plaster, W);
  }
  m.box(x0, xm, h - 0.2, h, zf - 0.34, zf, L.plaster, W);
  m.fine(() => {
    for (let i = 0; i < 22; i++) {
      const x = x0 + 0.5 + i * 0.125,
        y = h - 0.24 - 0.13 * Math.abs(Math.sin(i * 0.72));
      m.box(x - 0.045, x + 0.045, y - 0.045, y + 0.045, zf, zf + 0.07, L.flat, i % 3 ? [250, 158, 24] : [206, 40, 44]);
    }
  });
  // roof, brown eave and a parapet of arched panels
  m.box(x0 - 0.35, x1 + 0.35, h, h + 0.15, zb - 0.25, zf + 0.5, L.concrete, Br, { tt: CEM });
  const y = h + 0.15,
    n = 4,
    q = (x1 - x0) / n;
  for (let i = 0; i <= n; i++) m.box(x0 + i * q - 0.12, x0 + i * q + 0.12, y, y + 1.0, zf - 0.14, zf + 0.1, L.plaster, W, { ao0: 0.8 });
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 7; j++) {
      const a = x0 + i * q + 0.12 + (j * (q - 0.24)) / 7;
      m.box(a, a + (q - 0.24) / 7, y, y + 0.5 + 0.34 * Math.sin(((j + 0.5) / 7) * Math.PI), zf - 0.08, zf + 0.04, L.plaster, W, { ao0: 0.8 });
    }
    const c = x0 + (i + 0.5) * q;
    m.fine(() => {
      for (const s of [-0.14, 0, 0.14]) m.box(c + s - 0.025, c + s + 0.025, y + 0.32, y + (s ? 0.56 : 0.64), zf + 0.04, zf + 0.05, L.flat, [110, 98, 92]);
      m.box(c - 0.16, c + 0.16, y + 0.28, y + 0.33, zf + 0.04, zf + 0.05, L.flat, [110, 98, 92]);
      m.box(c - 0.02, c + 0.02, y + 0.14, y + 0.3, zf + 0.04, zf + 0.05, L.flat, [110, 98, 92]);
    });
  }
  for (const x of [x0, x1]) m.box(x - 0.08, x + 0.08, y, y + 0.55, zb, zf - 0.14, L.plaster, W);
  // the shrine inside
  const sx = (x0 + xm) / 2 - 0.1;
  m.box(sx - 0.9, sx + 0.9, p, 0.75, zb + 0.2, zb + 1.3, L.plaster, [244, 220, 190]);
  m.box(sx - 0.6, sx + 0.6, 0.75, 1.75, zb + 0.2, zb + 0.75, L.plaster, [246, 240, 230]);
  m.box(sx - 0.42, sx + 0.42, 0.8, 1.55, zb + 0.75, zb + 0.78, L.flat, [176, 36, 34], { skip: 'b' });
  m.box(sx - 0.5, sx + 0.5, 0.75, 0.78, zb + 0.8, zb + 1.2, L.flat, [214, 48, 44]);
  pennant(m, x1 - 0.5, zb + 0.6, h, h + 4.0, [246, 246, 244]);
  floor(m, -w, w, -d, d, p);
  floor(m, x0, xm, zb, zf, p, p, h);
  for (const [a, c, e, f] of [
    [-w, 1.7, d - 0.06, d + 0.06],
    [4.0, w, d - 0.06, d + 0.06],
    [w - 0.06, w + 0.06, -d, d],
    [-w, w, -d - 0.06, -d + 0.06],
    [-w - 0.06, -w + 0.06, -d, d],
    [x0, x0 + 0.42, zf - 0.4, zf],
    [x0, x0 + 0.42, zb, zb + 0.4],
    [xm - 0.3, xm, zf - 0.4, zf],
  ])
    stop(m, a, c, e, f, { thin: 1 });
  stop(m, xm, x1, zb, zf);
  stop(m, x0, xm, zb, zb + 0.2);
  stop(m, sx - 0.9, sx + 0.9, zb + 0.2, zb + 1.3, { thin: 1 });
  bell(m, sx, h, zf - 1.1, p + 2.0, 1.05);
};
T.dehri = (m, b, r, S) => {
  // Sachiyar Mataji: a small shrine under a tree inside a low wall, one end of it yellow with a red border
  const w = b.w / 2,
    d = b.d / 2,
    W = [242, 236, 224],
    R_ = [184, 44, 38],
    G = [58, 134, 126];
  for (const [a, c, e, f] of [
    [-w, d, -0.95, d],
    [0.95, d, w, d],
    [w, -d, -w, -d],
    [-w, -d, -w, d],
  ])
    wallRun(m, a, c, e, f, 1.4, L.oldplaster, W, { cap: [214, 206, 192], cl: L.plaster });
  wallRun(m, w, d, w, -d, 1.4, L.plaster, [244, 200, 62], { cap: R_, cl: L.plaster });
  m.sub(w + 0.1, 0, 0, Math.PI / 2, () => {
    m.box(-d, d, 0, 0.16, 0, 0.02, L.flat, R_, { skip: 'b' });
    for (const s of [-1, 1]) m.box(s * (d - 0.08) - 0.08, s * (d - 0.08) + 0.08, 0.16, 1.4, 0, 0.02, L.flat, R_, { skip: 'b' });
    for (const s of [-0.2, 0, 0.2]) m.box(s - 0.03, s + 0.03, 0.8, s ? 1.08 : 1.18, 0, 0.02, L.flat, R_, { skip: 'b' });
    m.box(-0.23, 0.23, 0.76, 0.82, 0, 0.02, L.flat, R_, { skip: 'b' });
    m.box(-0.03, 0.03, 0.36, 0.78, 0, 0.02, L.flat, R_, { skip: 'b' });
  });
  for (const s of [-1, 1]) {
    m.box(s * 1.15 - 0.2, s * 1.15 + 0.2, 0, 2.1, d - 0.2, d + 0.2, L.plaster, W, { ao0: 0.7 });
    m.sub(s * 0.94, 0.12, d, s > 0 ? 1.4 : -1.4, () => {
      const f = v => -s * v;
      for (const y of [0, 0.7, 1.3]) m.box(Math.min(0, f(0.9)), Math.max(0, f(0.9)), y, y + 0.05, -0.02, 0.02, L.flat, G);
      for (let i = 0; i <= 6; i++) m.pole([f(i * 0.15), 0, 0], [f(i * 0.15), 1.34, 0], 0.012, L.flat, G, 4);
    });
  }
  m.box(-1.55, 1.55, 2.1, 2.62, d - 0.06, d + 0.06, L.flat, R_);
  S(b.sg, 0, 2.36, d + 0.08, 3.0, 0.44, m);
  m.box(-1.2, 1.2, 0, 0.14, d + 0.2, d + 0.9, L.concrete, CEM);
  m.box(-w + 0.1, w - 0.1, 0, 0.05, -d + 0.1, d - 0.1, L.floor, [214, 204, 188], { skip: 'u' });
  const z = -d + 2.2,
    k = 1.25;
  m.box(-k - 0.3, k + 0.3, 0, 0.4, z - k - 0.3, z + k + 0.5, L.plaster, R_, { lt: L.floor, tt: [236, 226, 212] });
  m.box(-k, k, 0.4, 2.5, z - k, z + k, L.plaster, W, { ao0: 0.75 });
  m.box(-0.55, 0.55, 0.42, 1.85, z + k, z + k + 0.03, L.flat, [150, 34, 32], { skip: 'b' });
  m.box(-0.26, 0.26, 0.45, 1.1, z + k + 0.03, z + k + 0.06, L.flat, [240, 120, 40], { skip: 'b' });
  m.box(-k - 0.2, k + 0.2, 2.5, 2.64, z - k - 0.2, z + k + 0.2, L.plaster, R_);
  for (let i = 0; i < 4; i++) {
    const g = k * (1 - i * 0.24);
    m.box(-g, g, 2.64 + i * 0.3, 2.94 + i * 0.3, z - g, z + g, L.plaster, i % 2 ? [250, 214, 150] : W);
  }
  kalash(m, 0, z, 3.84, 0.6);
  pennant(m, 1.9, d - 1.0, 0, 5.2, [206, 32, 36]);
  floor(m, -w, w, -d, d, 0.05);
  floor(m, -1.2, 1.2, d, d + 0.95, 0.1, 0.02);
  for (const [a, c, e, f] of [
    [-w - 0.12, -w + 0.12, -d, d],
    [w - 0.12, w + 0.12, -d, d],
    [-w, w, -d - 0.12, -d + 0.12],
    [-w, -0.95, d - 0.2, d + 0.2],
    [0.95, w, d - 0.2, d + 0.2],
  ])
    stop(m, a, c, e, f, { thin: 1 });
  stop(m, -k - 0.3, k + 0.3, z - k - 0.3, z + k + 0.5);
  // the bell hangs from an iron arm in front of the shrine
  m.pole([0, 2.57, z + k], [0, 2.57, z + k + 0.8], 0.025, L.flat, IRON, 5);
  bell(m, 0, 2.56, z + k + 0.74, 2.0, 0.8);
};
T.hall = (m, b) => {
  // cream hall with a flat roof beside the Shiv temple
  const w = b.w / 2,
    d = b.d / 2,
    C = [244, 226, 180],
    E = [214, 168, 110];
  m.box(-w, w, 0, 3.2, -d, d, L.plaster, C, { ao0: 0.7 });
  m.box(-w - 0.3, w + 0.3, 3.2, 3.34, -d - 0.2, d + 0.6, L.concrete, E, { tt: CEM });
  m.box(-w, w, 3.34, 3.95, d - 0.14, d, L.plaster, C);
  for (const s of [-1, 1]) m.box(s * (w - 0.07) - 0.07, s * (w - 0.07) + 0.07, 3.34, 3.95, -d, d - 0.14, L.plaster, C);
  m.box(-w - 0.02, w + 0.02, 0, 0.45, d, d + 0.03, L.plaster, E, { skip: 'b' });
  m.box(-0.6, 0.6, 0.1, 2.25, d, d + 0.04, L.flat, [112, 70, 48], { skip: 'b' });
  for (const x of [-w * 0.62, w * 0.62]) {
    m.box(x - 0.62, x + 0.62, 1.0, 2.2, d, d + 0.03, L.plaster, E, { skip: 'b' });
    m.box(x - 0.52, x + 0.52, 1.1, 2.1, d + 0.03, d + 0.045, L.flat, [66, 74, 82], { skip: 'b' });
  }
};
T.niche = (m, b) => {
  // little wayside shrine with an orange niche and sloping side walls
  const C = [248, 224, 196],
    P = [236, 172, 146];
  m.box(-0.75, 0.75, 0, 2.0, -0.5, 0.5, L.plaster, C, { ao0: 0.7 });
  m.box(-0.45, 0.45, 0.6, 1.5, 0.5, 0.53, L.flat, [214, 84, 30], { skip: 'b' });
  m.box(-0.28, 0.28, 1.5, 1.68, 0.5, 0.53, L.flat, [214, 84, 30], { skip: 'b' });
  m.box(-0.95, 0.95, 2.0, 2.14, -0.65, 0.65, L.plaster, P);
  for (let i = 0; i < 3; i++) m.box(-0.6 + i * 0.2, 0.6 - i * 0.2, 2.14 + i * 0.2, 2.34 + i * 0.2, -0.4 + i * 0.13, 0.4 - i * 0.13, L.plaster, i % 2 ? P : C);
  kalash(m, 0, 0, 2.74, 0.4);
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = s * (0.75 + i * 0.31);
      m.box(Math.min(x, x + s * 0.31), Math.max(x, x + s * 0.31), 0, 1.35 - i * 0.14, -0.12, 0.12, L.plaster, C, { ao0: 0.7 });
    }
};
T.stall = (m, b, r) => {
  // the little shop beside the school gate: tin roof on posts, packets hanging in rows
  const w = b.w / 2,
    d = b.d / 2,
    I = [92, 70, 58];
  for (const x of [-w + 0.1, w - 0.1])
    for (const [z, h] of [
      [d - 0.1, 2.3],
      [-d + 0.1, 2.7],
    ])
      m.pole([x, 0, z], [x, h, z], 0.05, L.flat, I, 6);
  m.quad([-w - 0.3, 2.28, d + 0.4], [w + 0.3, 2.28, d + 0.4], [w + 0.3, 2.76, -d - 0.2], [-w - 0.3, 2.76, -d - 0.2], L.tin, [176, 160, 148], 1);
  m.quad([w + 0.3, 2.25, d + 0.4], [-w - 0.3, 2.25, d + 0.4], [-w - 0.3, 2.73, -d - 0.2], [w + 0.3, 2.73, -d - 0.2], L.tin, [120, 112, 106], 0.5);
  m.box(-w + 0.15, w - 0.15, 0, 2.4, -d + 0.1, -d + 0.16, L.tin, [150, 142, 134]);
  m.box(-w + 0.3, w - 0.5, 0, 0.85, 0.2, 0.9, L.planks, [196, 164, 128], { ao0: 0.6 });
  m.box(-w + 0.3, w - 0.5, 0.85, 1.15, 0.4, 0.86, L.flat, [214, 222, 226], { lt: L.glass });
  m.fine(() => {
    for (let q = 0; q < 3; q++)
      for (let j = 0; j < 15; j++) {
        const x = -w + 0.3 + j * 0.25;
        m.box(x, x + 0.17, 1.95 - q * 0.26, 2.18 - q * 0.26, d - 0.12 - q * 0.02, d - 0.08 - q * 0.02, L.flat, pick(r, CLOTH));
      }
    for (let j = 0; j < 12; j++) m.box(-w + 0.4 + j * 0.27, -w + 0.58 + j * 0.27, 1.3, 1.6, -d + 0.2, -d + 0.34, L.flat, pick(r, CLOTH));
  });
};
T.sikotar = (m, b, r, S) => {
  // small flat-roofed shrine by the water: pink walls, orange pillars, red eave, painted parapet, red flag
  const w = b.w / 2,
    d = b.d / 2,
    K = [244, 206, 206],
    O = [222, 122, 46],
    Rd = [186, 62, 44],
    C = [250, 238, 206],
    h = 3.1;
  m.box(-w, w, 0, 0.4, -d, d, L.concrete, CEM, { lt: L.floor, tt: [240, 228, 214] });
  m.box(-0.9, 0.9, 0, 0.2, d, d + 0.35, L.concrete, CEM);
  m.box(-w + 0.5, w - 0.5, 0.4, h, -d + 0.2, 0.7, L.plaster, K, { ao0: 0.75 });
  for (const x of [-w + 0.35, w - 0.35]) for (const z of [d - 0.35, 0.95]) m.box(x - 0.13, x + 0.13, 0.4, h, z - 0.13, z + 0.13, L.plaster, O, { ao0: 0.75 });
  m.box(-0.62, 0.62, 0.4, 2.45, 0.7, 0.75, L.plaster, C, { skip: 'b' });
  m.box(-0.48, 0.48, 0.4, 2.3, 0.75, 0.78, L.flat, [106, 128, 158], { skip: 'b' });
  m.box(-w - 0.3, w + 0.3, h, h + 0.16, -d - 0.2, d + 0.35, L.plaster, Rd, { ao0: 0.7, tt: CEM });
  m.box(-w + 0.05, w - 0.05, h + 0.16, h + 0.75, d - 0.2, d - 0.04, L.plaster, C);
  for (const s of [-1, 1]) m.box(s * (w - 0.13) - 0.08, s * (w - 0.13) + 0.08, h + 0.16, h + 0.75, -d, d - 0.2, L.plaster, C);
  m.box(-w + 0.05, w - 0.05, h + 0.16, h + 0.75, -d, -d + 0.16, L.plaster, C);
  m.box(-w, w, h + 0.75, h + 0.84, d - 0.24, d, L.plaster, Rd);
  for (const x of [-w + 0.35, 0, w - 0.35]) {
    m.box(x - 0.34, x + 0.34, h + 0.84, h + 1.12, d - 0.2, d - 0.04, L.plaster, C);
    m.box(x - 0.2, x + 0.2, h + 1.12, h + 1.34, d - 0.2, d - 0.04, L.plaster, [240, 196, 70]);
  }
  m.fine(() => {
    for (let i = 0; i < 12; i++) m.box(-w + 0.38 + i * 0.5, -w + 0.62 + i * 0.5, h + 0.3, h + 0.6, d - 0.04, d - 0.02, L.flat, i % 2 ? [226, 178, 60] : [196, 92, 112], { skip: 'b' });
  });
  S('sikotar', 0, h - 0.28, d - 0.2, 3.4, 0.5, m);
  pennant(m, -w - 0.2, d - 0.6, 0, 6.6, [206, 40, 34], 1.3);
  floor(m, -w, w, 0.7, d, 0.4, 0.4, h);
  floor(m, -1.0, 1.0, d, d + 0.75, 0.4, 0);
  stop(m, -w + 0.5, w - 0.5, -d + 0.2, 0.7);
  for (const g of [-1, 1]) {
    stop(m, g < 0 ? -w : 1.0, g < 0 ? -1.0 : w, d - 0.05, d + 0.05, { thin: 1 });
    stop(m, g < 0 ? -w - 0.05 : w - 0.05, g < 0 ? -w + 0.05 : w + 0.05, -d, d, { thin: 1 });
    for (const z of [d - 0.35, 0.95]) stop(m, g * (w - 0.35) - 0.13, g * (w - 0.35) + 0.13, z - 0.13, z + 0.13, { thin: 1 });
  }
  stop(m, -w, w, -d, -d + 0.1);
  bell(m, 0, h, d - 0.95, 0.4 + 1.98, 0.85);
};
T.mandap = (m, b, r) => {
  // hall beside the main street: open pillars at one end, brick between the pillars and a small barred window at the other
  const w = b.w / 2,
    d = b.d / 2,
    G = [212, 204, 196],
    W = [255, 246, 236],
    h = 3.6,
    x0 = 0.4;
  m.box(-w, w, 0, 0.45, -d, d, L.concrete, [224, 206, 190], { ao0: 0.6, lt: L.floor, tt: [226, 216, 204] });
  m.box(-w * 0.75, -w * 0.3, 0, 0.22, d, d + 0.35, L.concrete, CEM);
  const post = (x, z) => m.box(x - 0.16, x + 0.16, 0.45, h, z - 0.16, z + 0.16, L.concrete, G, { ao0: 0.75 });
  for (const x of [-w + 0.2, -w / 2 + 0.2, x0, w / 2 + 0.2, w - 0.2]) for (const z of [d - 0.18, -d + 0.18]) post(x, z);
  m.box(-w - 0.45, w + 0.45, h, h + 0.22, -d - 0.35, d + 0.6, L.concrete, [226, 214, 200], { ao0: 0.7 });
  m.box(-w, w, h - 0.35, h, d - 0.32, d - 0.04, L.concrete, G);
  m.box(-w, w, h - 0.35, h, -d + 0.04, -d + 0.32, L.concrete, G);
  // closed end
  const q = [hole((x0 + w / 2) / 2 + 0.1, 1.55, 0.75, 0.7)];
  m.wall(x0, w, 0.45, h - 0.3, d - 0.12, L.brick, [255, 226, 210], q, { band: 1.5, bl: L.oldplaster, bt: W });
  windowAt(m, (q[0].x0 + q[0].x1) / 2, 1.55, 0.75, 0.7, d - 0.12, r, { wall: W, col: [120, 112, 104], shade: false });
  m.sub(w - 0.1, 0, 0, Math.PI / 2, () => m.wall(-d, d, 0.45, h - 0.3, 0, L.brick, [255, 226, 210], [], { band: 1.5, bl: L.oldplaster, bt: W }));
  for (const s of [1, -1]) m.sub(x0 - s * 0.05, 0, 0, (-s * Math.PI) / 2, () => m.wall(-d + 0.2, d - 0.2, 0.45, h - 0.3, 0, L.plaster, [240, 226, 212]));
  m.sub(0, 0, -d + 0.12, Math.PI, () => m.wall(-w, -x0, 0.45, h - 0.3, 0, L.plaster, [240, 226, 212]));
  // red lattice at the back of the open end
  for (let i = 0; i < 2; i++) {
    const a = -w + 0.36 + (i * (w + x0 - 0.2)) / 2,
      c = a + (w + x0 - 0.2) / 2 - 0.32;
    for (let k = 0; k <= 6; k++) m.box(a + ((c - a) * k) / 6 - 0.03, a + ((c - a) * k) / 6 + 0.03, 0.45, 2.3, -d + 0.15, -d + 0.21, L.flat, [176, 48, 40]);
    for (let k = 0; k <= 5; k++) m.box(a, c, 0.5 + k * 0.35, 0.56 + k * 0.35, -d + 0.14, -d + 0.22, L.flat, [176, 48, 40]);
  }
};
T.chhatri = (m, b) => {
  // three small white shrines with arches and pointed domes, one a little apart
  const C = [246, 240, 230];
  m.box(-b.w / 2, b.w / 2, 0, 0.3, -b.d / 2, b.d / 2, L.concrete, [226, 216, 200]);
  for (const x of [-b.w / 2 + 1, b.w / 2 - 2.9, b.w / 2 - 1])
    m.sub(x, 0.3, 0, 0, () => {
      for (const p of [-0.66, 0.66]) for (const z of [-0.66, 0.66]) m.box(p - 0.16, p + 0.16, 0, 2.3, z - 0.16, z + 0.16, L.plaster, C, { ao0: 0.7 });
      for (const [a, y] of [
        [0.5, 1.75],
        [0.33, 1.95],
        [0.16, 2.12],
      ]) {
        for (const s of [-1, 1]) {
          m.box(Math.min(s * a, s * 0.5), Math.max(s * a, s * 0.5) + 0.001, y, 2.3, -0.8, 0.8, L.plaster, C);
          m.box(-0.8, 0.8, y, 2.3, Math.min(s * a, s * 0.5), Math.max(s * a, s * 0.5) + 0.001, L.plaster, C);
        }
      }
      m.box(-0.92, 0.92, 2.3, 2.45, -0.92, 0.92, L.plaster, C, { ao0: 0.8 });
      m.lathe(
        [
          [0.78, 2.45],
          [0.8, 2.7],
          [0.66, 3.0],
          [0.4, 3.25],
          [0.16, 3.45],
          [0.05, 3.75],
          [0, 3.8],
        ],
        0,
        0,
        14,
        L.plaster,
        C,
      );
      m.box(-0.3, 0.3, 0, 0.55, -0.3, 0.3, L.plaster, [240, 226, 206]);
    });
};
T.minar = m => {
  // tall slim tower in pale pink, five storeys with a ledge at each
  const K = [240, 204, 186],
    E = [226, 176, 156],
    pr = [];
  let y = 0,
    q = 1.15;
  m.box(-1.4, 1.4, 0, 0.5, -1.4, 1.4, L.plaster, E, { ao0: 0.7 });
  for (let i = 0; i < 5; i++) {
    pr.push([q, y + 0.5], [q * 0.94, y + 2.9], [q * 1.22, y + 3.02], [q * 1.22, y + 3.2]);
    y += 2.7;
    q *= 0.92;
  }
  m.lathe(pr, 0, 0, 8, L.plaster, K);
  m.lathe(
    [
      [q * 1.05, y + 0.5],
      [q, y + 1.3],
      [q * 1.2, y + 1.36],
      [q, y + 1.75],
      [q * 0.55, y + 2.2],
      [0, y + 2.45],
    ],
    0,
    0,
    8,
    L.plaster,
    E,
  );
  kalash(m, 0, 0, y + 2.4, 0.7);
};
T.dhaba = (m, b, r) => {
  // open tea stall where the Khanpur road leaves the highway: thatch and tin on posts, benches, a counter
  const w = b.w / 2,
    d = b.d / 2,
    W = [150, 116, 84];
  for (let i = 0; i < 5; i++)
    for (const [z, h] of [
      [d - 0.2, 2.35],
      [-d + 0.2, 2.95],
    ])
      m.pole([-w + 0.2 + (i * (b.w - 0.4)) / 4, 0, z], [-w + 0.2 + (i * (b.w - 0.4)) / 4, h, z], 0.06, L.bark, [206, 184, 160], 6);
  const roof = (x0, x1, l, c) => {
    m.quad([x0, 2.3, d + 0.5], [x1, 2.3, d + 0.5], [x1, 3.05, -d - 0.3], [x0, 3.05, -d - 0.3], l, c, 1);
    m.quad([x1, 2.24, d + 0.5], [x0, 2.24, d + 0.5], [x0, 2.99, -d - 0.3], [x1, 2.99, -d - 0.3], l, c.map(v => v * 0.7), 0.5);
  };
  roof(-w - 0.3, w * 0.15, L.hay, [226, 204, 166]);
  roof(w * 0.15 - 0.1, w + 0.3, L.tin, [170, 160, 150]);
  m.box(-w + 0.2, w - 0.2, 0, 2.7, -d + 0.05, -d + 0.12, L.hay, [196, 172, 136]);
  m.box(w * 0.3, w - 0.5, 0, 0.95, 0.1, 0.8, L.planks, [172, 126, 88], { ao0: 0.6 });
  m.box(w * 0.3 - 0.05, w - 0.45, 0.95, 1.0, 0.02, 0.88, L.planks, [206, 170, 130]);
  for (const [x, z] of [
    [-w + 1.8, 0.9],
    [-w + 1.8, -1.3],
    [-w + 5, 0.9],
    [-w + 5, -1.3],
  ]) {
    m.box(x - 0.9, x + 0.9, 0.68, 0.74, z - 0.3, z + 0.3, L.planks, [180, 146, 108]);
    for (const s of [-1, 1]) {
      m.box(x + s * 0.75 - 0.04, x + s * 0.75 + 0.04, 0, 0.68, z - 0.04, z + 0.04, L.planks, W);
      m.box(x - 0.9, x + 0.9, 0.4, 0.45, z + s * 0.62 - 0.12, z + s * 0.62 + 0.12, L.planks, W);
    }
  }
  pots(m, w - 1.4, -d + 0.7, 0, r);
  charpai(m, -w - 1.6, 0.4, 0.2);
  charpai(m, -w * 0.2, d + 1.6, 1.4);
};
T.mast = m => {
  // mobile tower behind the houses on the square's east side
  const H_ = 34,
    G = [168, 172, 176],
    n = 14,
    q = i => 1.35 - (0.95 * i) / n,
    C = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
  for (let j = 0; j < 4; j++) {
    const [a, b] = C[j],
      [c, e] = C[(j + 1) % 4];
    m.pole([a * q(0), 0, b * q(0)], [a * q(n), H_, b * q(n)], 0.07, L.flat, G, 4);
    for (let i = 0; i < n; i++) {
      const u = i % 2 ? [a, b, c, e] : [c, e, a, b];
      m.pole([u[0] * q(i), (i * H_) / n, u[1] * q(i)], [u[2] * q(i + 1), ((i + 1) * H_) / n, u[3] * q(i + 1)], 0.035, L.flat, G, 3);
    }
  }
  for (const [y, a] of [
    [31, 0.3],
    [31, 2.4],
    [31, 4.5],
    [27.5, 1.2],
    [27.5, 3.4],
  ])
    m.sub(0, 0, 0, a, () => m.box(-0.16, 0.16, y, y + 2, 0.75, 0.9, L.flat, [236, 236, 232]));
  m.box(-1.5, 1.5, 0, 0.3, -1.5, 1.5, L.concrete, CEM);
};
T.toran = (m, b, r) => {
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = s * (2.66 + i * 0.25),
        y = 1.52 + 0.75 * (1 - Math.sin(((i + 0.5) / 6) * 1.5708));
      m.box(Math.min(x, x + s * 0.25), Math.max(x, x + s * 0.25), 0, y, -0.14, 0.14, L.plaster, [246, 218, 128], { ao0: 0.7 });
    }
  // pink stone gate of the Shiv temple, on the edge of the square
  const { a, b: e, c } = STONE[0],
    X = 2.32,
    t = 0.36;
  for (const s of [-1, 1]) {
    const x = s * X;
    m.box(x - t - 0.1, x + t + 0.1, 0, 0.55, -t - 0.1, t + 0.1, L.plaster, e, { ao0: 0.6 });
    m.box(x - t, x + t, 0.55, 2.85, -t, t, L.plaster, a);
    for (const y of [0.75, 2.45]) m.box(x - t - 0.05, x + t + 0.05, y, y + 0.1, -t - 0.05, t + 0.05, L.plaster, c);
    // curved brackets make the arch
    for (let i = 0; i < 5; i++) {
      const g = 0.16 + i * i * 0.075;
      m.box(s > 0 ? x - t - g : x + t, s > 0 ? x - t : x + t + g, 2.1 + i * 0.16, 2.26 + i * 0.16, -t * 0.7, t * 0.7, L.plaster, a);
    }
    // iron leaf, folded back
    m.sub(x - s * (t + 0.02), 0, -0.1, s * 1.45, () => {
      const q = v => -s * v;
      for (const y of [0.15, 1.1, 1.95]) m.box(Math.min(0, q(1.7)), Math.max(0, q(1.7)), y, y + 0.05, -0.02, 0.02, L.flat, IRON);
      for (let i = 0; i <= 8; i++) m.pole([q(i * 0.21), 0.12, 0], [q(i * 0.21), 2.1, 0], 0.014, L.flat, IRON, 4);
    });
  }
  m.box(-X - t - 0.12, X + t + 0.12, 2.85, 3.2, -t - 0.06, t + 0.06, L.plaster, a, { ao0: 0.8 });
  m.box(-X - 0.85, X + 0.85, 3.2, 3.36, -0.88, 0.88, L.plaster, c, { ao0: 0.7 });
  for (let i = 0; i < 5; i++) {
    const g = 1 - i * 0.19;
    m.box(-(X + 0.45) * g, (X + 0.45) * g, 3.36 + i * 0.27, 3.63 + i * 0.27, -0.7 * g, 0.7 * g, L.plaster, i % 2 ? c : a, { ao0: 0.75 });
  }
  for (const [x, y, z] of [
    [-X, 3.4, 0.55],
    [X, 3.4, 0.55],
    [0, 4.6, 0.8],
  ]) {
    m.lathe(
      [
        [0.34 * z, y],
        [0.3 * z, y + 0.35 * z],
        [0.16 * z, y + 0.8 * z],
        [0.2 * z, y + 0.86 * z],
        [0.04, y + 1.05 * z],
        [0, y + 1.3 * z],
      ],
      x,
      0,
      8,
      L.plaster,
      a,
    );
  }
};
T.tile = (m, b, r, S) => {
  // block with patterned tiles beside the gate
  const w = b.w / 2,
    d = b.d / 2,
    h = 2.45;
  m.box(-w, w, 0, h, -d, d, L.plaster, [206, 194, 184], { ao0: 0.7 });
  m.box(-w - 0.5, w + 0.05, h, h + 0.12, -d - 0.05, d + 0.25, L.concrete, [222, 128, 92], { lt: L.concrete, tt: CEM });
  m.box(-w - 0.15, w * 0.45, 0.4, 0.5, d, d + 0.36, L.concrete, [186, 170, 158]); // ledge to sit on
  S('tile', 0, h / 2, d + 0.02, w * 2, h, m);
  for (const [x, z, a, l] of [
    [w, 0, Math.PI / 2, d],
    [-w, 0, -Math.PI / 2, d],
    [0, -d, Math.PI, w],
  ])
    m.sub(x, 0, z, a, () => S('tile', 0, h / 2, 0.02, l * 2, h, m));
  // posters, a pipe and the red slab on the side towards the gate
  for (const [x, y, c] of [
    [1.1, 1.75, [58, 150, 86]],
    [1.75, 1.8, [232, 176, 160]],
    [1.7, 1.35, [66, 160, 96]],
    [1.7, 1.0, [214, 74, 92]],
  ])
    m.box(x - 0.24, x + 0.24, y - 0.17, y + 0.17, d + 0.02, d + 0.035, L.flat, c, { skip: 'b' });
  m.pole([w + 0.03, 0, d + 0.06], [w + 0.03, h, d + 0.06], 0.045, L.flat, [240, 240, 238], 6);
};
T.parlour = (m, b, r, S) => {
  // pan parlour and prasad shop: a wide board on two posts, garlands and packets hanging in front
  const w = b.w / 2,
    d = b.d / 2,
    t = [236, 196, 184],
    z = d - 1.5,
    h = 2.9,
    I = [96, 62, 56];
  m.box(-w, w, 0, 0.3, -d, d - 1.1, L.concrete, CEM, { ao0: 0.6 });
  m.wall(-w, w, 0.3, h, z, L.plaster, t, [hole(0, 0.3, 3.1, 2.25)], { eave: 0.4 });
  for (const s of [1, -1]) m.sub(s * w, 0, (z - d) / 2, (s * Math.PI) / 2, () => m.wall(-(z + d) / 2, (z + d) / 2, 0, h, 0, L.plaster, t));
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, h, 0, L.plaster, t));
  m.box(-w - 0.15, w + 0.15, h, h + 0.14, -d - 0.1, z + 0.3, L.concrete, CEM);
  m.quad([-1.55, 0.3, z - 1.6], [1.55, 0.3, z - 1.6], [1.55, 2.55, z - 1.6], [-1.55, 2.55, z - 1.6], L.plaster, [150, 130, 116], 0.45);
  m.quad([1.55, 0.3, z - 1.6], [1.55, 0.3, z], [1.55, 2.55, z], [1.55, 2.55, z - 1.6], L.plaster, [150, 130, 116], 0.4);
  m.quad([-1.55, 0.3, z], [-1.55, 0.3, z - 1.6], [-1.55, 2.55, z - 1.6], [-1.55, 2.55, z], L.plaster, [150, 130, 116], 0.4);
  m.box(-1.45, 0.8, 0.3, 1.3, z - 0.4, z + 0.1, L.flat, [112, 128, 186], { lt: L.glass });
  m.box(-1.1, 0.3, 0.5, 1.1, z + 0.1, z + 0.13, L.flat, [232, 236, 240], { skip: 'b' });
  m.fine(() => {
    for (let q = 0; q < 4; q++)
      for (let j = 0; j < 12; j++) {
        const x = -1.45 + j * 0.25,
          y = 0.75 + q * 0.42;
        m.box(x, x + 0.18, y, y + 0.18 + r() * 0.16, z - 1.56, z - 1.38, L.flat, pick(r, CLOTH), { ao0: 0.5, ao1: 0.85, skip: 'b' });
      }
    for (const X of [-w + 0.28, w - 0.3])
      for (let j = 0; j < 20; j++) m.box(X - 0.2 + (j % 4) * 0.11, X - 0.11 + (j % 4) * 0.11, 0.7 + ((j / 4) | 0) * 0.36, 1.0 + ((j / 4) | 0) * 0.36, z + 0.1, z + 0.15, L.flat, pick(r, CLOTH));
    for (let j = 0; j < 12; j++) m.box(-1.5 + j * 0.26, -1.36 + j * 0.26, 2.05, 2.5, z - 0.05, z, L.flat, pick(r, CLOTH));
  });
  const zz = d + 0.7,
    y = 2.75;
  for (const s of [-1, 1]) {
    m.pole([s * (w + 0.1), 0, zz], [s * (w + 0.1), y + 1.6, zz], 0.055, L.flat, I, 6);
    m.box(s * (w + 0.1) - 0.09, s * (w + 0.1) + 0.09, 0, y, zz - 0.26, zz - 0.08, L.plaster, [226, 190, 178], { ao0: 0.7, skip: 'tu' });
    stop(m, s * (w + 0.1) - 0.12, s * (w + 0.1) + 0.12, zz - 0.28, zz + 0.08, { thin: 1 });
  }
  m.box(-w - 0.1, w + 0.1, y, y + 1.3, zz - 0.02, zz + 0.05, L.flat, [226, 236, 240]);
  S('dukan', 0, y + 0.65, zz + 0.07, b.w * 0.98, b.w * 0.98 * 0.1875 * 1.25, m);
  m.quad([-w - 0.1, y, zz], [w + 0.1, y, zz], [w + 0.1, h, z], [-w - 0.1, h, z], L.tin, [190, 200, 206], 1);
  m.quad([w + 0.1, y - 0.04, zz], [-w - 0.1, y - 0.04, zz], [-w - 0.1, h - 0.04, z], [w + 0.1, h - 0.04, z], L.tin, [130, 132, 134], 0.5);
  m.box(1.5, 1.9, 0, 1.5, d - 0.1, d + 0.2, L.flat, [196, 40, 36]);
};
T.shelter = (m, b, r) => {
  // old yellow waiting room beside the pan parlour: four pillars, deep shade, posters
  const w = b.w / 2,
    d = b.d / 2,
    c = [236, 214, 156],
    h = 3.0;
  m.box(-w, w, 0, 0.3, -d, d, L.concrete, CEM, { lt: L.floor });
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, h, 0, L.plaster, c));
  m.wall(-w, w, 0.3, h, -d + 0.2, L.plaster, c, [hole(-w * 0.55, 1.3, 1.1, 1.1), hole(w * 0.5, 0.3, 1.0, 2.0)], { shade: 0.72 });
  m.quad([-w * 0.55 - 0.55, 1.3, -d + 0.15], [-w * 0.55 + 0.55, 1.3, -d + 0.15], [-w * 0.55 + 0.55, 2.4, -d + 0.15], [-w * 0.55 - 0.55, 2.4, -d + 0.15], L.glass, [0, 0, 0]);
  m.quad([w * 0.5 - 0.5, 0.3, -d + 0.15], [w * 0.5 + 0.5, 0.3, -d + 0.15], [w * 0.5 + 0.5, 2.3, -d + 0.15], [w * 0.5 - 0.5, 2.3, -d + 0.15], L.planks, [96, 80, 66], 0.6);
  for (const s of [1, -1])
    m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => {
      m.wall(-d, d, 0, h, 0, L.plaster, c);
      m.sub(0, 0, -0.18, Math.PI, () => m.wall(-d, d, 0, h, 0, L.plaster, c, [], { shade: 0.75 }));
    });
  for (const [i, x] of [-w + 0.3, -w * 0.32, w * 0.34, w - 0.3].entries()) {
    m.box(x - 0.26, x + 0.26, 0.3, h, d - 0.5, d, L.plaster, c, { ao0: 0.7 });
    m.box(x - 0.2, x + 0.2, 1.9, 2.5, d, d + 0.012, L.flat, [[246, 214, 60], [40, 150, 90], [120, 190, 226], [246, 214, 60]][i], { skip: 'b' });
    if (i === 1) m.box(x - 0.2, x + 0.2, 1.4, 1.85, d, d + 0.012, L.flat, [206, 60, 44], { skip: 'b' });
  }
  m.box(-w - 0.2, w + 0.2, h, h + 0.14, -d - 0.1, d + 0.75, L.concrete, [196, 186, 168], { ao0: 0.7 });
  m.box(-w, w, h + 0.14, h + 1.25, d - 0.45, d - 0.2, L.oldplaster, c, { ao0: 0.8 });
  m.box(w * 0.3, w * 0.8, h + 1.25, h + 1.75, d - 0.45, d - 0.2, L.oldplaster, c);
  for (const s of [-1, 1]) m.box(s > 0 ? w - 0.25 : -w, s > 0 ? w : -w + 0.25, h + 0.14, h + 1.0, -d, d - 0.45, L.oldplaster, c);
  m.quad([-w * 0.8, h + 0.4, d - 0.18], [-w * 0.25, h + 0.4, d - 0.18], [-w * 0.25, h + 0.95, d - 0.18], [-w * 0.8, h + 0.95, d - 0.18], L.flat, [226, 232, 238]);
  m.quad([w * 0.35, h + 0.55, d - 0.18], [w * 0.6, h + 0.55, d - 0.18], [w * 0.6, h + 1.15, d - 0.18], [w * 0.35, h + 1.15, d - 0.18], L.flat, [226, 232, 238]);
  m.box(-w + 0.4, w * 0.25, 0.3, 0.75, -d + 0.25, -d + 0.75, L.concrete, [200, 184, 150]);
  // bench under the tree
  m.sub(1.3, 0, d + 4.3, -0.35, () => {
    m.box(-1.0, 1.0, 0.58, 0.63, -0.2, 0.2, L.planks, [206, 176, 132]);
    for (const x of [-0.92, 0.92]) for (const z of [-0.16, 0.16]) m.pole([x, 0, z], [x, 0.58, z], 0.02, L.flat, [150, 74, 50], 4);
    for (const x of [-0.92, 0.92]) m.pole([x, 0.2, -0.16], [x, 0.2, 0.16], 0.016, L.flat, [150, 74, 50], 4);
    stop(m, -1.05, 1.05, -0.25, 0.25, { thin: 1 });
  });
  // young tree in a fence of thorns, a table with water pots, a crate, iron rail towards the shop
  m.sub(w + 0.05, 0, d + 1.9, 0, () => {
    m.lathe([[0.3, 0], [0.33, 0.5], [0.3, 1.0], [0.24, 1.25]], 0, 0, 9, L.hay, [128, 104, 84], { ribs: [9, 0.12] });
    m.fine(() => {
      for (let i = 0; i < 26; i++) {
        const a = r() * 6.28,
          y = 0.1 + r() * 1.1;
        m.pole([Math.cos(a) * 0.3, y, Math.sin(a) * 0.3], [Math.cos(a + 0.5) * 0.42, y + (r() - 0.3) * 0.5, Math.sin(a + 0.5) * 0.42], 0.008, L.flat, [128, 104, 84], 3);
      }
    });
    m.pole([0, 0.6, 0], [0.05, 1.9, 0.03], 0.02, L.flat, [110, 88, 68], 4);
    for (let i = 0; i < 14; i++) {
      const a = r() * 6.28,
        y = 1.45 + r() * 0.6,
        q = 0.1 + r() * 0.2;
      m.tri([0.04, y, 0.02], [Math.cos(a) * q, y + 0.12, Math.sin(a) * q], [Math.cos(a + 0.7) * q, y + 0.02, Math.sin(a + 0.7) * q], L.flat, [96, 128, 58]);
      m.tri([0.04, y, 0.02], [Math.cos(a + 0.7) * q, y + 0.02, Math.sin(a + 0.7) * q], [Math.cos(a) * q, y + 0.12, Math.sin(a) * q], L.flat, [82, 112, 50]);
    }
  });
  m.fine(() => {
    m.box(w * 0.42, w * 0.62, 0.98, 1.02, d + 0.1, d + 0.5, L.planks, [128, 84, 62]);
    for (const x of [w * 0.44, w * 0.6]) for (const z of [d + 0.14, d + 0.46]) m.pole([x, 0, z], [x, 0.98, z], 0.02, L.flat, [112, 72, 54], 4);
    for (const x of [w * 0.47, w * 0.57]) m.lathe([[0.07, 1.02], [0.13, 1.1], [0.13, 1.2], [0.07, 1.27], [0.09, 1.3]], x, d + 0.3, 10, L.flat, [186, 96, 62]);
    m.box(-w * 0.62, -w * 0.5, 0, 0.32, d + 0.15, d + 0.5, L.flat, [190, 44, 40]);
    m.pole([-w - 0.75, 0.95, d - 0.1], [-w + 0.1, 0.85, d - 0.1], 0.045, L.flat, [150, 92, 70], 6);
    m.pole([-w - 0.7, 0, d - 0.1], [-w - 0.7, 0.95, d - 0.1], 0.04, L.flat, [150, 92, 70], 6);
  });
};
T.barn = (m, b, r, S, F, G) => {
  // big tin-roofed cattle shed on steel posts
  const w = b.w / 2,
    d = b.d / 2,
    e = 3.6,
    R = e + d * 0.24,
    n = Math.max(3, Math.round(b.w / 5)),
    I = [120, 126, 132];
  for (let i = 0; i <= n; i++) {
    const x = -w + (2 * w * i) / n;
    for (const z of [-d, d]) m.pole([x, 0, z], [x, e, z], 0.08, L.flat, I, 6);
    m.pole([x, e, -d], [x, R - 0.05, 0], 0.05, L.flat, I, 4);
    m.pole([x, e, d], [x, R - 0.05, 0], 0.05, L.flat, I, 4);
    m.pole([x, e, -d], [x, e, d], 0.04, L.flat, I, 4);
  }
  const o = 0.6,
    lo = e - o * 0.24;
  for (const s of [1, -1]) {
    const f = (a, q, c, g, t, k) => (s > 0 ? m.quad(a, q, c, g, L.tin, t, k) : m.quad(q, a, g, c, L.tin, t, k));
    f([-w - o, lo, s * (d + o)], [w + o, lo, s * (d + o)], [w + o, R, 0], [-w - o, R, 0], [214, 216, 214], 1);
    f([w + o, lo - 0.05, s * (d + o)], [-w - o, lo - 0.05, s * (d + o)], [-w - o, R - 0.05, 0], [w + o, R - 0.05, 0], [150, 152, 152], 0.55);
  }
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, 1.4, 0, L.brick, WHITE));
  m.wall(-w, w, 0, 1.4, -d + 0.2, L.brick, WHITE, [], { shade: 0.75 });
  m.box(-w, w, 1.4, 1.45, -d, -d + 0.2, L.concrete, CEM);
  m.box(-w * 0.92, w * 0.92, 0, 0.7, -0.5, 0.5, L.concrete, [236, 228, 214], { lt: L.hay, ao0: 0.6 });
  for (let i = 0; i < n; i++) G.push([-w + (2 * w * (i + 0.5)) / n, 2.1], [-w + (2 * w * (i + 0.3)) / n, -2.1]);
};
/* ---------- the lane opposite Vijay store: the Chamunda temple in its yard ---------- */
// one leaf of a gate made of upright bars with points on top, from 0 to n along x; low = sheet iron up to this height
const barLeaf = (m, n, h, c, low = 0) => {
  const N = Math.max(3, Math.round(n / 0.135)),
    k = c.map(v => v * 0.82);
  for (const x of [0.03, n - 0.03]) m.box(x - 0.03, x + 0.03, 0.08, h, -0.025, 0.025, L.flat, c);
  for (const y of [0.1, h * 0.5, h - 0.2]) m.box(0, n, y, y + 0.05, -0.022, 0.022, L.flat, k);
  if (low) m.box(0.04, n - 0.04, 0.12, low, -0.008, 0.008, L.metal, c);
  for (let i = 1; i < N; i++) {
    const x = (i * n) / N;
    m.box(x - 0.012, x + 0.012, low || 0.12, h - 0.02, -0.012, 0.012, L.flat, c, { skip: 'tu' });
    m.fine(() => {
      for (const s of [0, Math.PI]) m.sub(x, h - 0.02, 0, s, () => m.tri([-0.028, 0, 0], [0.028, 0, 0], [0, 0.11, 0], L.flat, c));
    });
  }
};
T.chamunda = (m, b, r, S, F) => {
  // low cream building: the shrine on the right behind an iron grill, under a painted roof wall and a tin porch; a store room
  // with yellow doors on the left. The outside is from the pictures, the inside and the bell are guesses
  const w = b.w / 2,
    zb = -b.d / 2,
    zf = 1.0,
    xc = w - 2.15,
    C = [242, 206, 186],
    s0 = 2.15,
    p = 0.3,
    h = 2.75;
  // store room
  m.box(-w, xc - s0, 0, 2.42, zb, zf, L.plaster, C, { ao0: 0.6, skip: 'rt' });
  m.quad([-w - 0.12, 2.42, zf + 0.22], [xc - s0, 2.42, zf + 0.22], [xc - s0, 2.62, zb - 0.1], [-w - 0.12, 2.62, zb - 0.1], L.sheet, [214, 206, 198], 1);
  m.box(-w - 0.12, xc - s0, 2.36, 2.42, zf, zf + 0.22, L.sheet, [196, 188, 180], { ao0: 0.6 });
  m.sub(-w * 0.645, 0.1, zf + 0.012, 0, () => {
    const Y = [228, 166, 66],
      B = [120, 66, 34];
    m.box(-0.68, 0.68, 0, 2.06, -0.01, 0.025, L.planks, [206, 146, 58], { rot: true });
    for (const q of [-1, 1])
      for (const y of [0.1, 1.06]) {
        const x0 = q < 0 ? -0.62 : 0.03,
          x = x0 + 0.295,
          Y1 = y + 0.45;
        m.box(x0, x0 + 0.59, y, y + 0.9, 0.025, 0.04, L.planks, Y, { rot: true });
        m.fine(() => {
          for (const [k, c, z] of [[1, B, 0.044], [0.68, Y, 0.048], [0.3, B, 0.052]]) m.quad([x - 0.19 * k, Y1, z], [x, Y1 - 0.31 * k, z], [x + 0.19 * k, Y1, z], [x, Y1 + 0.31 * k, z], L.flat, c);
        });
      }
    m.box(-0.012, 0.012, 0.06, 2.0, 0.03, 0.055, L.flat, B);
  });
  // the shrine room, open in front, with the grill
  m.box(xc - s0, w, 0, p, zb, zf, L.plaster, [206, 176, 160], { ao0: 0.6, lt: L.floor, tt: [240, 232, 220] });
  m.sub(xc, 0, 0, 0, () => {
    const a = 1.72,
      G = [240, 220, 180],
      K = [146, 96, 72],
      z = zf - 0.1;
    shrineRoom(m, s0, p, h, zf - s0, a, 2.32, L.plaster, C, [248, 226, 206]);
    sanctum(m, 'chamunda', p, zb + 0.2, s0 - 0.2, 2.6);
    for (const q of [-1, 1]) {
      m.box(q * (a + 0.2) - 0.2, q * (a + 0.2) + 0.2, 0, 2.62, zf, zf + 0.05, L.oldplaster, [226, 190, 172], { skip: 'b' });
      const x0 = q < 0 ? -a : 0.62,
        x1 = q < 0 ? -0.62 : a;
      for (const x of [x0 + 0.03, x1 - 0.03]) m.box(x - 0.04, x + 0.04, p, 2.32, z - 0.03, z + 0.03, L.flat, G);
      for (const y of [p, p + 0.95, 2.24]) m.box(x0, x1, y, y + 0.08, z - 0.03, z + 0.03, L.flat, G);
      for (let i = 1; i < 9; i++) m.box(x0 + ((x1 - x0) * i) / 9 - 0.011, x0 + ((x1 - x0) * i) / 9 + 0.011, p, 2.3, z - 0.012, z + 0.012, L.flat, K, { skip: 'tu' });
      stop(m, x0, x1, z - 0.06, z + 0.06, { thin: 1 });
      // the two leaves of the door stand open, inwards
      m.sub(q * 0.6, 0, z - 0.02, q * 1.45, () => {
        for (const x of [0.03, 0.54]) m.box(-q * x - 0.03, -q * x + 0.03, p + 0.04, 2.22, -0.02, 0.02, L.flat, G);
        for (const y of [p + 0.04, p + 1.0, 2.14]) m.box(Math.min(0, -q * 0.57), Math.max(0, -q * 0.57), y, y + 0.07, -0.02, 0.02, L.flat, G);
        for (let i = 1; i < 5; i++) m.box(-q * (0.03 + i * 0.105) - 0.01, -q * (0.03 + i * 0.105) + 0.01, p + 0.05, 2.2, -0.01, 0.01, L.flat, K, { skip: 'tu' });
      });
    }
    m.box(-0.8, 0.8, 0.14, p, zf, zf + 0.36, L.floor, [250, 246, 240]);
    floor(m, -s0 + 0.2, s0 - 0.2, zb + 0.2, zf, p, p, 2.6);
    floor(m, -0.8, 0.8, zf, zf + 0.5, p, 0.14);
    // garland over the door
    mala(m, [-0.62, 2.2, zf + 0.08], [0.62, 2.2, zf + 0.08], 0.16, 14);
  });
  // painted roof wall
  const y0 = h,
    y1 = h + 0.94,
    e = 0.14;
  m.box(xc - s0 - e, w + e, y0 - 0.02, y1, zb - e, zf + e, L.plaster, C, { ao0: 0.8, skip: 'u', lt: L.concrete, tt: [226, 214, 202] });
  m.box(xc - s0 - e - 0.03, w + e + 0.03, y1, y1 + 0.05, zb - e - 0.03, zf + e + 0.03, L.plaster, [246, 214, 198]);
  S('chamunda', xc, (y0 + y1) / 2, zf + e + 0.012, 4.3, 0.94, m);
  for (const [x, a] of [[w + e + 0.012, Math.PI / 2], [xc - s0 - e - 0.012, -Math.PI / 2]]) m.sub(x, 0, (zb + zf) / 2, a, () => S('chambaj', 0, (y0 + y1) / 2, 0, 4.3, 0.94, m));
  // tin porch on thin posts, a low wall on its right
  const P0 = xc - s0 - 0.35,
    P1 = w + 0.75,
    z1 = b.d / 2 + 0.1,
    I = [140, 140, 144];
  m.box(P0, P1, 0, 0.14, zf, z1 - 0.15, L.concrete, [222, 200, 176], { ao0: 0.6 });
  m.quad([P0 - 0.1, 2.4, z1], [P1 + 0.1, 2.4, z1], [P1 + 0.1, 2.68, zf + 0.1], [P0 - 0.1, 2.68, zf + 0.1], L.tin, [206, 200, 194], 1);
  m.quad([P1 + 0.1, 2.37, z1], [P0 - 0.1, 2.37, z1], [P0 - 0.1, 2.65, zf + 0.1], [P1 + 0.1, 2.65, zf + 0.1], L.tin, [150, 140, 132], 0.5);
  for (const x of [P0 + 0.1, P1 - 0.1]) {
    m.pole([x, 0.1, z1 - 0.25], [x, 2.4, z1 - 0.25], 0.035, L.flat, I, 6);
    m.pole([x, 0.1, zf + 0.25], [x, 2.62, zf + 0.25], 0.03, L.flat, I, 5);
    m.pole([x, 2.38, z1 - 0.1], [x, 2.62, zf + 0.12], 0.022, L.flat, I, 4);
    stop(m, x - 0.06, x + 0.06, z1 - 0.31, z1 - 0.19, { thin: 1 });
  }
  m.pole([P0, 2.36, z1 - 0.25], [P1, 2.36, z1 - 0.25], 0.025, L.flat, I, 4);
  m.pole([P0, 2.5, zf + 1.1], [P1, 2.5, zf + 1.1], 0.022, L.flat, I, 4);
  m.box(P1 - 0.32, P1 - 0.14, 0, 0.92, zf, z1 - 0.4, L.oldplaster, [214, 194, 178], { ao0: 0.6 });
  stop(m, P1 - 0.34, P1 - 0.12, zf, z1 - 0.4, { thin: 1 });
  stop(m, -w, xc - s0, zb, zf);
  floor(m, P0, P1, zf, z1 - 0.15, 0.14, 0.14, 2.4);
  floor(m, P0, P1, z1 - 0.15, z1 + 0.35, 0.14, 0);
  bell(m, xc, 2.49, zf + 1.1, 2.06, 0.85);
};
T.dwar = (m, b, r) => {
  // the yard's gate: two white posts with pink tops and painted zigzags, both leaves open
  const X = b.w / 2 - 0.32,
    W = [246, 240, 232];
  for (const q of [-1, 1]) {
    const x = q * X;
    m.box(x - 0.32, x + 0.32, 0, 2.1, -0.26, 0.26, L.plaster, W, { ao0: 0.6 });
    m.box(x - 0.4, x + 0.4, 2.1, 2.24, -0.34, 0.34, L.plaster, [236, 160, 152]);
    m.box(x - 0.36, x + 0.36, 2.24, 2.36, -0.3, 0.3, L.plaster, [226, 142, 136]);
    for (const s of [0, Math.PI])
      m.sub(x, 0, 0, s, () => {
        for (const e of [-0.25, 0.25]) m.box(e - 0.018, e + 0.018, 0.1, 2.08, 0.26, 0.266, L.flat, [160, 142, 70], { skip: 'b' });
        for (let i = 0; i < 9; i++) {
          const y = 0.22 + i * 0.2;
          for (const g of [-1, 1]) {
            const A = [g * 0.2, y + 0.16, 0.268],
              B = [0, y, 0.268],
              C_ = [0, y + 0.05, 0.268],
              D = [g * 0.2, y + 0.21, 0.268];
            g > 0 ? m.quad(B, A, D, C_, L.flat, i % 3 === 1 ? [226, 142, 136] : [150, 140, 138]) : m.quad(A, B, C_, D, L.flat, i % 3 === 1 ? [226, 142, 136] : [150, 140, 138]);
          }
        }
      });
    m.sub(q * (X - 0.34), 0.05, -0.05, q > 0 ? Math.PI / 2 + 0.12 : Math.PI / 2 - 0.12, () => barLeaf(m, X - 0.36, 1.9, [214, 210, 204]));
  }
};
T.bench = (m, b, r) => {
  // moulded cement bench; name plates are left out
  const w = b.w / 2,
    C = [244, 230, 212],
    P = [232, 150, 140];
  for (const s of [-1, 1]) {
    m.box(s * (w - 0.28) - 0.09, s * (w - 0.28) + 0.09, 0, 0.4, -0.2, 0.2, L.plaster, C, { ao0: 0.6 });
    m.box(s * (w - 0.05) - 0.05, s * (w - 0.05) + 0.05, 0.38, 0.66, -0.26, 0.24, L.plaster, C);
  }
  m.box(-w, w, 0.38, 0.45, -0.26, 0.26, L.plaster, C, { ao0: 0.8 });
  m.quad([-w, 0.45, -0.2], [w, 0.45, -0.2], [w, 0.98, -0.36], [-w, 0.98, -0.36], L.plaster, C);
  m.quad([w, 0.38, -0.27], [-w, 0.38, -0.27], [-w, 0.98, -0.43], [w, 0.98, -0.43], L.plaster, C, 0.85);
  m.quad([-w, 0.98, -0.36], [w, 0.98, -0.36], [w, 0.98, -0.43], [-w, 0.98, -0.43], L.plaster, C);
  for (const s of [-1, 1]) {
    const a = [s * w, 0.4, -0.2],
      c = [s * w, 0.98, -0.36],
      d = [s * w, 0.98, -0.43],
      e = [s * w, 0.4, -0.27];
    s > 0 ? m.quad(a, e, d, c, L.plaster, C, 0.8) : m.quad(e, a, c, d, L.plaster, C, 0.8);
  }
  m.fine(() => m.quad([w * 0.7, 0.55, -0.322], [-w * 0.7, 0.55, -0.322], [-w * 0.7, 0.86, -0.405], [w * 0.7, 0.86, -0.405], L.flat, P));
};
T.kothar = (m, b, r) => {
  // small shed of bare cement, its end walls higher than the tin roof between them
  const w = b.w / 2,
    d = b.d / 2,
    G = [190, 182, 174],
    h = 2.15,
    t = 3.0;
  m.wall(-w, w, 0, h, d, L.concrete, G, [hole(0.2, 1.45, 0.95, 0.24)]);
  m.quad([-0.3, 1.43, d - 0.12], [0.7, 1.43, d - 0.12], [0.7, 1.72, d - 0.12], [-0.3, 1.72, d - 0.12], L.flat, [34, 30, 30], 0.6);
  m.sub(0, 0, -d, Math.PI, () => m.wall(-w, w, 0, h, 0, L.concrete, G));
  for (const s of [1, -1])
    m.sub(s * w, 0, 0, (s * Math.PI) / 2, () => {
      for (const [z, a] of [[0.06, 0], [-0.16, Math.PI]])
        m.sub(0, 0, z, a, () => {
          m.wall(-d, d, 0, h, 0, L.concrete, [204, 194, 184]);
          m.quad([-d, h, 0], [d, h, 0], [0.25, t + 0.18, 0], [-0.25, t + 0.18, 0], L.concrete, [204, 194, 184]);
        });
      m.quad([d, h, 0.06], [d, h, -0.16], [0.25, t + 0.18, -0.16], [0.25, t + 0.18, 0.06], L.concrete, [214, 204, 194]);
      m.quad([-d, h, -0.16], [-d, h, 0.06], [-0.25, t + 0.18, 0.06], [-0.25, t + 0.18, -0.16], L.concrete, [214, 204, 194]);
      m.quad([-0.25, t + 0.18, 0.06], [0.25, t + 0.18, 0.06], [0.25, t + 0.18, -0.16], [-0.25, t + 0.18, -0.16], L.concrete, [214, 204, 194]);
    });
  m.quad([-w, h - 0.06, d + 0.3], [w, h - 0.06, d + 0.3], [w, t, 0], [-w, t, 0], L.tin, [222, 220, 220]);
  m.quad([w, h - 0.06, -d - 0.3], [-w, h - 0.06, -d - 0.3], [-w, t, 0], [w, t, 0], L.tin, [222, 220, 220]);
  m.quad([w, h - 0.09, d + 0.3], [-w, h - 0.09, d + 0.3], [-w, h + 0.06, d], [w, h + 0.06, d], L.tin, [120, 112, 106], 0.45);
};
T.thambh = m => {
  // old tiled post with a stepped top and a lotus on its side
  const C = [246, 224, 200], // cement, not plaster: no bricks may show through the tiles
    D = [176, 156, 136];
  m.box(-0.3, 0.3, 0, 1.5, -0.3, 0.3, L.concrete, C, { ao0: 0.55 });
  m.fine(() => {
    for (const a of [0, 1, 2, 3])
      m.sub(0, 0, 0, (a * Math.PI) / 2, () => {
        for (let i = 1; i < 9; i++) m.box(-0.3, 0.3, i * 0.165, i * 0.165 + 0.012, 0.3, 0.304, L.flat, D, { skip: 'b' });
        for (let i = -1; i < 2; i++) m.box(i * 0.15 - 0.006, i * 0.15 + 0.006, 0.02, 1.48, 0.3, 0.304, L.flat, D, { skip: 'b' });
      });
    m.sub(0.31, 0.95, 0, Math.PI / 2, () => {
      for (let i = -2; i < 3; i++) m.quad([-0.02 + i * 0.02, 0, 0.004], [0.02 + i * 0.02, 0, 0.004], [i * 0.075 + 0.02, 0.2 - Math.abs(i) * 0.035, 0.004], [i * 0.075 - 0.02, 0.2 - Math.abs(i) * 0.035, 0.004], L.flat, [196, 160, 96]);
    });
  });
  for (const [a, y0, y1] of [[0.37, 1.5, 1.6], [0.3, 1.6, 1.69], [0.23, 1.69, 1.77]]) m.box(-a, a, y0, y1, -a, a, L.concrete, C);
  m.lathe([[0.2, 1.77], [0.19, 1.83], [0.12, 1.88], [0, 1.9]], 0, 0, 8, L.concrete, C);
};
T.dhag = (m, b, r) => {
  // a low heap: 0 = earth and stones with dry grass, 1 = dung and ash, 2 = broken blocks and bricks
  const k = b.c || 0,
    T_ = [[224, 190, 166], [176, 138, 112], [214, 194, 176]][k],
    top = [0.42, 0.7, 0.4][k] + 0.04 * Math.min(b.w, 8),
    A = [...Array(5)].map(() => r() * 6.28),
    hgt = (x, z) => {
      const e = Math.hypot(x / (b.w / 2), z / (b.d / 2)) * (1 + 0.1 * Math.sin(Math.atan2(z, x) * 3 + A[4]));
      if (e >= 1) return -0.05;
      return -0.05 + top * (1 - e * e) ** 1.3 * (0.86 + 0.13 * Math.sin(x * 1.1 + A[0]) * Math.sin(z * 1.3 + A[1]) + 0.06 * Math.sin(x * 2.9 + z * 2.1 + A[2]) + 0.035 * Math.sin(x * 6.1 - z * 5.3 + A[3]));
    },
    R = 9,
    N = 26,
    I = [];
  for (let i = 0; i <= R; i++)
    for (let j = 0; j <= N; j++) {
      const e = i / R,
        a = (j / N) * 6.2832,
        x = (Math.cos(a) * e * b.w) / 2,
        z = (Math.sin(a) * e * b.d) / 2,
        n = [hgt(x - 0.15, z) - hgt(x + 0.15, z), 0.3, hgt(x, z - 0.15) - hgt(x, z + 0.15)],
        q = Math.hypot(...n);
      I.push(m.v([x, hgt(x, z), z], n.map(v => v / q), x / 2.2, z / 2.2, T_.map(v => v * (0.9 + 0.14 * Math.sin(x * 2.3 + z * 3.1 + A[2]))), 0.94, k === 1 ? L.soil : L.sand));
    }
  const G = (i, j) => I[i * (N + 1) + j];
  for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) m.J.push(G(i, j), G(i + 1, j + 1), G(i + 1, j), G(i, j), G(i, j + 1), G(i + 1, j + 1));
  const at = q => {
    const a = r() * 6.28,
      e = Math.sqrt(r()) * q,
      x = (Math.cos(a) * e * b.w) / 2,
      z = (Math.sin(a) * e * b.d) / 2;
    return [x, Math.max(0, hgt(x, z)), z];
  };
  // dry grass and a few weeds grow on it
  const tuft = (n, big) => {
    for (let i = 0; i < n; i++) {
      const [x, y, z] = at(1.12),
        green = r() < 0.22,
        c = pick(r, green ? [[112, 132, 58], [132, 146, 70]] : [[214, 158, 84], [196, 138, 72], [222, 178, 108]]),
        h = (big ? 0.24 : 0.14) + r() * 0.2;
      for (let j = 0; j < (big ? 7 : 5); j++) {
        const g = r() * 6.28,
          s = 0.012 + r() * 0.016,
          l = h * (0.25 + r() * 0.6),
          p = [x + (r() - 0.5) * 0.16, y - 0.02, z + (r() - 0.5) * 0.16],
          a = [p[0] - Math.sin(g) * s, p[1], p[2] + Math.cos(g) * s],
          d = [p[0] + Math.sin(g) * s, p[1], p[2] - Math.cos(g) * s],
          o = [p[0] + Math.cos(g) * l, p[1] + h * (0.7 + r() * 0.5), p[2] + Math.sin(g) * l];
        m.tri(a, d, o, L.flat, c, 0.95);
        m.tri(d, a, o, L.flat, c, 0.8);
      }
    }
  };
  if (k !== 1) tuft(26, 1);
  m.fine(() => {
    if (k !== 1) tuft(Math.round(b.w * 13), 0);
    for (let i = 0; i < [60, 40, 90][k]; i++) {
      const [x, y, z] = at(1.1);
      if (k === 1) {
        const l = 0.12 + r() * 0.24,
          g = r() * 6.28;
        m.pole([x, y + 0.01, z], [x + Math.cos(g) * l, y + 0.03 + r() * 0.05, z + Math.sin(g) * l], 0.006, L.flat, pick(r, [[204, 160, 96], [176, 128, 78], [150, 96, 60]]), 3);
      } else {
        const g = k === 2 ? 0.06 + r() * 0.12 : 0.025 + r() * 0.06;
        m.sub(x, y - 0.02, z, r() * 6.28, () => m.box(-g, g, 0, g * (0.5 + r() * 0.6), -g * 0.6, g * 0.6, k === 2 ? L.concrete : L.flat, pick(r, k === 2 ? [[204, 190, 178], [186, 172, 164], [196, 132, 104]] : [[168, 144, 122], [186, 162, 138], [146, 122, 102]]), { skip: 'u' }));
      }
    }
  });
};
T.kanta = (m, b, r) => {
  // cut baval lying dry: thin grey limbs, a low tangle of twigs, brown leaves
  const w = b.w / 2,
    d = b.d / 2,
    seg = (x, y, z, g, l, h, t, c, n) => {
      // one bent branch with side twigs
      let q = [x, y, z],
        a = g;
      for (let i = 1; i <= n; i++) {
        a += (r() - 0.5) * 0.7;
        const e = [q[0] + (Math.cos(a) * l) / n, Math.max(0.04, y + h * Math.sin((i / n) * 2.7) + (r() - 0.5) * 0.08), q[2] + (Math.sin(a) * l) / n];
        m.pole(q, e, t * (1.1 - i / n), t > 0.03 ? L.bark : L.flat, c, t > 0.03 ? 5 : 3);
        if (t > 0.012) for (let k = 0; k < 2; k++) seg(e[0], e[1], e[2], a + (k ? 1 : -1) * (0.5 + r() * 0.6), l * (0.28 + r() * 0.22), 0.1 + r() * 0.3, t * 0.42, c, 2);
        q = e;
      }
    },
    C = () => pick(r, [[168, 136, 108], [190, 156, 124], [146, 112, 86]]);
  for (let i = 0; i < 9; i++) seg((r() - 0.5) * w * 1.3, 0.05, (r() - 0.5) * d * 1.3, r() * 6.28, 1.6 + r() * 1.6, 0.25 + r() * 0.5, 0.03 + r() * 0.018, C(), 4);
  m.fine(() => {
    for (let i = 0; i < 520; i++) {
      const a = r() * 6.28,
        e = Math.sqrt(r()),
        x = Math.cos(a) * e * w,
        z = Math.sin(a) * e * d,
        y = 0.03 + r() * 0.75 * (1 - e * e * 0.9),
        s = 0.02 + r() * 0.03,
        g = r() * 6.28,
        p = [x - Math.cos(g) * s, y, z - Math.sin(g) * s],
        q = [x + Math.cos(g) * s, y + (r() - 0.5) * 0.05, z + Math.sin(g) * s],
        o = [x + (r() - 0.5) * 0.05, y + s * 2.2, z + (r() - 0.5) * 0.05],
        c = pick(r, [[190, 126, 66], [164, 106, 58], [206, 150, 86]]);
      m.tri(p, q, o, L.flat, c, 0.9);
      m.tri(q, p, o, L.flat, c, 0.7);
    }
  });
};
// used by farm.js, which adds more types to T
export { T as TYPES, hole, windowAt, doorAt, charpai, pots, tankOn, dish, stairs, clothes, hayStack, chhana, barLeaf, gable, sack, place, floor, stop, wallRun, kalash, dome };

/* ---------- put everything on the ground ---------- */
export function buildVillage(data, signRects) {
  const chunks = new Map(),
    SZ = 90,
    get = (x, y) => {
      const k = ((x / SZ) | 0) - (x < 0) + ',' + (((y / SZ) | 0) - (y < 0));
      chunks.has(k) || chunks.set(k, new Mesher());
      return chunks.get(k);
    };
  FEET = { floors: [], walls: [], bells: [], tank: null };
  const solids = [],
    signs = { P: [], N: [], T: [], I: [] },
    flags = [],
    cattle = [];
  const sign = (id, x, y, z, w, h, m) => {
    if (!w) return;
    const q = signRects[id],
      i = signs.P.length / 3,
      n = [m.s, 0, m.c];
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      signs.P.push(...m.w(x + (a * w) / 2, y + (b * h) / 2, z));
      signs.N.push(...n);
      signs.T.push(q[0] + (q[2] * (a + 1)) / 2, q[1] + (q[3] * (1 - b)) / 2);
    }
    signs.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  // a board cut into slices, for lettering on a curve
  sign.quad = (id, p, u0, u1, m) => {
    const q = signRects[id],
      i = signs.P.length / 3,
      n = [m.s, 0, m.c];
    p.forEach((v, k) => {
      signs.P.push(...m.w(...v));
      signs.N.push(...n);
      signs.T.push(q[0] + q[2] * (k === 1 || k === 2 ? u1 : u0), q[1] + (k < 2 ? q[3] : 0));
    });
    signs.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  const flag = (m, x, y, z, w, h) => flags.push([...m.w(x, y, z), w, h]);
  // ride = only for vehicles: people walk up the steps instead
  const solid = (b, w = b.w, d = b.d, dx = 0, dz = 0, ride = 0) => {
    const c = Math.cos(b.r),
      s = Math.sin(b.r);
    solids.push({ x: b.x + c * dx + s * dz, z: -b.y - s * dx + c * dz, c, s, w: w / 2, d: d / 2, ride });
  };
  for (const b of data.b) {
    const m = get(b.x, b.y),
      y = Math.min(H(b.x, b.y), H(b.x + 4, b.y + 4), H(b.x - 4, b.y - 4)) + (b.t === 'temple' || b.t === 'school' ? 0.02 : 0.04);
    m.at(b.x, y, -b.y, b.r);
    const extra = [];
    T[b.t](m, b, rng(b.s), sign, flag, extra);
    extra.forEach(p => {
      const q = m.w(p[0], 0, p[1]);
      cattle.push([q[0], -q[2], b.r, 0]);
    });
    if (b.t === 'barn') solid(b, b.w, 1.2);
    else if (b.t === 'parlour') solid(b, b.w, b.d - 1.4, 0, -0.7);
    else if (b.t === 'tank') {
      solid(b, 3.4, 3.4);
      solid(b, 2.2, 2.2, 2.6, 5.0, 1);
      solid(b, 0.3, 0.3, 2.6, 5.0);
    } else if (b.t === 'toran') for (const s of [-1, 1]) {
      solid(b, 0.86, 0.86, s * 2.32, 0);
      solid(b, 1.5, 0.3, s * 3.4, 0);
    }
    else if (b.t === 'dwar') for (const s of [-1, 1]) {
      const X = b.w / 2 - 0.32;
      solid(b, 0.68, 0.56, s * X, 0);
      solid(b, 0.12, X - 0.4, s * (X - 0.22), -0.1 - (X - 0.4) / 2);
    } else if (b.t === 'dhag' || b.t === 'kanta') solid(b, b.w * 0.72, b.d * 0.72);
    else if (b.open) solid(b, 9.4, 14.4, 0, -2.5, 1);
    else if (b.t === 'temple' || b.t === 'school') {
      const w = b.w,
        d = b.d,
        g = b.t === 'temple' ? 4.4 : 4.6,
        G = b.gate || 0; // the gate may stand off the middle
      if (b.t === 'school') solid(b, 2.3, 0.2, G - 1.15, d / 2); // the shut leaf of the gate
      for (const s of [-1, 1]) {
        solid(b, 0.3, d, (s * w) / 2, 0);
        const n = (w - g) / 2 - s * G;
        solid(b, n, 0.3, s * (w / 2 - n / 2), d / 2);
      }
      solid(b, w, 0.3, 0, -d / 2);
      if (b.t === 'temple') solid(b, 9.4, 14.4, 0, -2.5, 1);
      else {
        solid(b, 18.4, 9.4, -8, 1.5);
        solid(b, 18.4, 8.4, -6, -d / 2 + 5.2);
      }
    } else if (!T[b.t].own) solid(b, b.w, b.d, 0, 0, ['mandir', 'goga', 'dehri', 'sikotar', 'samadhi', 'chamunda'].includes(b.t) ? 1 : 0);
    if (b.t === 'shed' && b.s % 3) {
      const q = m.w(((b.s % 7) - 3) * 0.5, 0, 0.4);
      cattle.push([q[0], -q[2], b.r, 1]);
    }
  }
  const LOOK = { brick: L.brick, block: L.sandstone, iron: L.sandstone, rough: L.sandstone, old: L.oldplaster, mud: L.oldplaster };
  for (const { p, h, c, k: kind, sg } of data.walls || [])
    for (let i = 0; i + 1 < p.length; i++) {
      const [ax, ay] = p[i],
        [bx, by] = p[i + 1],
        n = Math.hypot(bx - ax, by - ay),
        a = Math.atan2(by - ay, bx - ax),
        N = kind === 'gate' || sg ? 1 : Math.max(1, Math.round(n / ({ posts: 3.8, iron: 3.3 }[kind] || 9)));
      for (let k = 0; k < N; k++) {
        const x = ax + ((bx - ax) * k) / N,
          y = ay + ((by - ay) * k) / N,
          m = get(x, y),
          q = n / N;
        m.at(x, Math.min(H(x, y), H(x + ((bx - ax) * 1) / N, y + ((by - ay) * 1) / N)) - 0.05, -y, a);
        if (kind === 'gate') metalGate(m, q, h, c);
        else if (kind === 'bars') {
          for (const g of [0, q]) m.box(g - 0.2, g + 0.2, 0, h + 0.2, -0.2, 0.2, L.concrete, [176, 164, 154], { ao0: 0.6 });
          for (const g of [0.22, q / 2 + 0.02]) m.sub(g, 0, 0, 0, () => barLeaf(m, q / 2 - 0.24, h, c, h * 0.34));
        } else {
          const bare = kind === 'iron' || kind === 'rough'; // cement blocks all over, no plaster anywhere
          wallRun(m, 0, 0, q, 0, h, LOOK[kind] ?? L.plaster, c, { cap: c.map(v => v * 0.86), cl: bare ? L.sandstone : L.plaster, s: ['block', 'iron', 'rough'].includes(kind) ? 1.05 : 0 });
          if (kind === 'mud')
            m.fine(() => {
              // the top has crumbled
              for (let i = 0, g = rng(x * 31 + y); i < q / 0.24; i++) m.box(i * 0.24, i * 0.24 + 0.16 + g() * 0.08, h, h + 0.05 + g() * 0.09, -0.12, 0.12, L.concrete, dim(c, 0.82 + g() * 0.22), { skip: 'u', u: g() });
            });
          if (bare)
            m.fine(() => {
              // the last row is uneven
              for (let u = 0.1, g = rng(x * 17 + y * 5); u < q - 0.5; u += 0.42 + g() * 0.5) m.box(u, u + 0.3 + g() * 0.12, h, h + 0.05 + g() * 0.055, -0.1, 0.1, L.sandstone, dim(c, 0.86 + g() * 0.2), { skip: 'u', u: g(), s: 1.05 });
            });
          if (kind === 'iron') {
            // brown angle irons stand up out of the wall, waiting for a fence
            m.box(-0.03, 0.03, h, h + 0.85, -0.03, 0.03, L.flat, [104, 54, 44], { skip: 'u' });
            if (k % 2 === 0) m.fine(() => m.box(-0.17, 0.19, h - 0.13, h + 0.1, -0.15, 0.15, L.brick, [220, 200, 190], { skip: 'u' }));
          }
          const e = kind === 'posts' ? 0.16 : 0.1;
          if (bare) m.box(-0.15, 0.15, 0, h + 0.03, -0.12, 0.12, L.sandstone, c.map(v => v * 0.94), { s: 1.05, ao0: 0.6, skip: 'lr' });
          else m.box(-e, e, 0, h + 0.06, -0.14, 0.14, L.plaster, ['block', 'old', 'mud'].includes(kind) ? c.map(v => v * 0.9) : [190, 104, 84]);
        }
        // boards read from the right-hand side of the wall, walking from its first point to its last
        if (sg) sign(sg, q / 2, h * 0.5, 0.105, q - 0.4, h - 0.12, m);
        solids.push({ x: x + (Math.cos(a) * q) / 2, z: -(y + (Math.sin(a) * q) / 2), c: Math.cos(a), s: Math.sin(a), w: q / 2, d: 0.15 });
      }
    }
  solids.push(...FEET.walls);
  return { chunks, solids, signs, flags, cattle, get, feet: FEET };
}
