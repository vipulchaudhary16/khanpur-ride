// Turns simple pieces (boxes, poles, walls with openings, round shapes) into triangles, and the material they are drawn with.
// Local axes everywhere: x = along the front, y = up, z = towards the street.
import { THREE, patch } from './core.js';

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
  'lit',
  // drawn in the shader, in metres, with the colour given: patterned wall tiles, flowered tiles, stone slabs, painted diamonds
  'bhat',
  'phul',
  'aras',
  'hira',
];
export const L = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const SC = [2.8, 2.6, 2.4, 1.6, 1.9, 2.6, 2.7, 2.2, 1.8, 1.6, 1.5, 2.4, 1.16, 3, 3, 3, 3.2, 2.8, 2.2, 2.2, 1.2, 1.6, 2.4, 1.9, 1, 1, 1, 1, 1, 1, 1, 1];
export const GAIN = NAMES.slice(0, 24).map(n => (['plaster', 'planks', 'shutter', 'metal'].includes(n) ? 1.98 : n === 'oldplaster' ? 1.75 : 1));
export const rng = s => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const WHITE = [255, 255, 255];

// polished steel or brass has no colour of its own: what faces up shows the sky, the belly the horizon, what faces down the ground,
// and the sun draws a bright streak down one side
const shine = (t, up, g) => {
  const q = 0.74 + 1.0 * Math.max(0, Math.cos(g - 0.8)) ** 10 + 0.4 * Math.max(0, Math.cos(g + 1.5)) ** 6;
  return t.map((v, i) => v * q * (up > 0.3 ? [0.98, 1.02, 1.08] : up > -0.12 ? [0.5, 0.52, 0.55] : [0.5, 0.4, 0.3])[i]);
};
export class Mesher {
  constructor(room = 2048) {
    this.n = 0; // points so far
    this.room = 0;
    this.grow(room);
    this.I = [];
    this.I2 = [];
    this.I3 = [];
    this.J = this.I;
    this.x = this.y = this.z = 0;
    this.c = 1;
    this.s = 0;
    this.base = 0;
  }
  grow(room) {
    const more = (k, T, w) => {
      const a = new T(room * w);
      if (this[k]) a.set(this[k]);
      this[k] = a;
    };
    more('P', Float32Array, 3);
    more('N', Int8Array, 4);
    more('T', Float32Array, 2);
    more('C', Uint8ClampedArray, 4);
    more('L', Float32Array, 2);
    this.room = room;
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
    const i = this.n++,
      { c, s } = this;
    if (i >= this.room) this.grow(this.room * 2);
    const { P, N, T, C, L } = this;
    P[i * 3] = this.x + p[0] * c + p[2] * s;
    P[i * 3 + 1] = this.y + p[1];
    P[i * 3 + 2] = this.z - p[0] * s + p[2] * c;
    N[i * 4] = (n[0] * c + n[2] * s) * 127;
    N[i * 4 + 1] = n[1] * 127;
    N[i * 4 + 2] = (-n[0] * s + n[2] * c) * 127;
    T[i * 2] = u;
    T[i * 2 + 1] = v;
    C[i * 4] = t[0];
    C[i * 4 + 1] = t[1];
    C[i * 4 + 2] = t[2];
    C[i * 4 + 3] = ao * 255;
    L[i * 2] = l;
    L[i * 2 + 1] = this.dust === false ? 9 : this.base + p[1];
    return i;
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
    // row by row, each stretch between openings in one piece; the rows overlap by a hair so that no light shows through between them
    for (let j = 0; j < ys.length - 1; j++) {
      const c = ys[j] - (j ? 0.002 : 0),
        d = ys[j + 1] + (j < ys.length - 2 ? 0.002 : 0),
        my = (c + d) / 2,
        [kl, kt] = l === L.lipan || !o.band || my > o.band ? [l, t] : [o.bl ?? l, o.bt || t],
        open = holes.filter(h => my > h.y0 && my < h.y1);
      for (let i = 0; i < xs.length - 1; i++) {
        const a = xs[i],
          free = k => k < xs.length - 1 && !open.some(h => (xs[k] + xs[k + 1]) / 2 > h.x0 && (xs[k] + xs[k + 1]) / 2 < h.x1);
        if (!free(i)) continue;
        while (free(i + 1)) i++;
        const b = xs[i + 1];
        this.quad([a, c, z], [b, c, z], [b, d, z], [a, d, z], kl, kt, [ao(c), ao(c), ao(d), ao(d)], { u: u + a / sc(kl), v: c / sc(kl), s: o.s });
      }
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
            o.shine && !Array.isArray(t[0]) ? shine(t, -dr / m, g) : Array.isArray(t[0]) ? t[Math.min(i, t.length - 1)] : t,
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
  // what stands inside a house (behind z = back in its own measure): seen, but it throws no shadow
  inside(back, f) {
    const { J, P, x, z, c, s } = this,
      from = J.length;
    f();
    let k = from;
    for (let i = from; i < J.length; i += 3) {
      const o = J[i] * 3;
      if ((P[o] - x) * s + (P[o + 2] - z) * c < back) this.I3.push(J[i], J[i + 1], J[i + 2]);
      else for (let j = 0; j < 3; j++) J[k++] = J[i + j];
    }
    J.length = k;
  }
  geometry() {
    if (!this.I.length) return null;
    const g = new THREE.BufferGeometry(),
      n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, n * 4), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.T.slice(0, n * 2), 2));
    g.setAttribute('aC', new THREE.BufferAttribute(this.C.slice(0, n * 4), 4, true));
    g.setAttribute('aL', new THREE.BufferAttribute(this.L.slice(0, n * 2), 2));
    const X = I => (n > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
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

// glass: red = light behind it after dark; red and green = an open door with a dark room behind, which mirrors nothing; blue = blue panes
export function archMaterial() {
  return patch(
    new THREE.MeshLambertMaterial(),
    {
      key: 'arch',
      bias: 1,
      vpars: 'attribute vec4 aC; attribute vec2 aL; varying vec4 vC; varying vec2 vL2; varying vec2 vU;',
      vbegin: 'vC=vec4(pow(aC.rgb,vec3(2.2)),aC.a); vL2=aL; vU=uv;',
      fpars: `precision highp sampler2DArray; uniform sampler2DArray tSurf,tSurfN; uniform sampler2D uNoise; uniform float uGain[24]; uniform vec3 uSkyUp; uniform vec4 uNight; varying vec4 vC; varying vec2 vL2; varying vec2 vU; vec3 nm_; float ly_;\n#define DOORWAY (step(.9,vC.g)*step(vC.b,.1))
      // k = which pattern, f = how much of it one pixel covers: far away only the mean colour is left
      vec3 bhat_(float k,vec3 c,vec2 f){
        if(k<28.5){ vec2 p=fract(vU/.2)-.5,a=abs(p); float w=max(f.x,f.y)/.2,r=length(p),d=min(min(abs(a.x+a.y-.5)*.72,abs(r-.27)),abs(length(a-.5)-.2)); if(r<.2) d=min(d,min(a.x,a.y)); float g=1.-smoothstep(.035,.05+w,d); g=mix(g,.36,smoothstep(.2,.7,w)); vec2 q=abs(fract(vU/.4)-.5); return mix(mix(c,vec3(.50,.43,.36),g),vec3(.16,.14,.13),(1.-smoothstep(.004,.008+w,.5-max(q.x,q.y)))*.5*(1.-smoothstep(.2,.6,w))); }
        if(k<29.5){ vec2 q=vU/vec2(.125,.13),i=floor(q),p=fract(q)-.5; float w=max(f.x,f.y)/.12,o=mod(i.x+i.y,2.),r=length(p-vec2(0.,.08)),n=1.-smoothstep(-.02-w*.5,.02+w*.5,r-(.17+.06*cos(5.*atan(p.y-.08,p.x)))),e=1.-smoothstep(.02,.04+w,abs(p.x-.13*sin(p.y*11.))+step(-.02,p.y)); vec3 m=mix(c,o>.5?vec3(.50,.10,.03):vec3(.09,.16,.07),n*.85); m=mix(m,vec3(.10,.16,.07),e*.7); m=mix(m,c*vec3(.80,.76,.70),smoothstep(.3,.9,w)); vec2 j=abs(fract(vU/vec2(.25,.39))-.5); return m*(1.-.18*(1.-smoothstep(.004,.01+w,.5-max(j.x,j.y)))*(1.-smoothstep(.3,.8,w))); }
        if(k<30.5){ vec2 q=vU/vec2(.6,.3); float ro=floor(q.y); q.x+=.5*mod(ro,2.)+.17*sin(ro*5.1); vec2 i=floor(q),p=fract(q); float h=fract(sin(dot(mod(i,97.),vec2(12.99,78.23)))*437.58),a=h>.5?1.:-1.; vec4 v=texture2D(uNoise,vec2(vU.x*.55+vU.y*.9*a,vU.y*.5-vU.x*.25*a)*.62+h*7.); float s=smoothstep(.42,.60,v.r)*.6+smoothstep(.52,.60,v.g)*.5; vec2 e=min(p,1.-p)*vec2(.6,.3); float w=max(f.x,f.y); return c*(.84+.26*h)*(1.-.46*s*vec3(.92,1.,1.05))*(1.-.40*(1.-smoothstep(.002,.005+w,min(e.x,e.y)))*(1.-smoothstep(.03,.12,w))); }
        float w=f.x+f.y,d=abs(vU.x)+abs(fract(vU.y)-.5)*2.,g=max(1.-smoothstep(.03,.05+w,abs(d-.86)),1.-smoothstep(.025,.05+w,abs(d-.42))); return mix(c,vec3(.52,.24,.13),mix(g,.2,smoothstep(.3,1.,w))*.75); }`,
      fmap: `ly_=floor(vL2.x+.5); float l3=min(ly_,23.); vec3 q3=vec3(vU.x,-vU.y,l3); vec4 t_=texture(tSurf,q3),q_=texture(tSurfN,q3); nm_=vec3(q_.rg*2.-1.,1.); vec3 alb=ly_>23.5?vC.rgb:t_.rgb*uGain[int(l3)]*vC.rgb; if(ly_>23.5) nm_=vec3(0.,0.,1.);
      float ns=texture2D(uNoise,vec2(vW.x+vW.y*.6,vW.z-vW.y*.4)*.085).r,n2=texture2D(uNoise,vec2(vW.x-vW.z,vW.y*.35)*.21).g; if(ly_<24.5){ alb*=.86+.26*ns; alb*=1.-.16*smoothstep(.45,.85,n2);
      float ft=smoothstep(.9,0.,vL2.y+(ns-.5)*.8); alb=mix(alb,vec3(.40,.285,.18)*(.65+.6*n2),ft*.45);
      if(ly_<23.5){ vec3 wn=inverseTransformDirection(normalize(vNormal),viewMatrix); float wa=1.-smoothstep(.3,.6,abs(wn.y)); vec2 aw=vec2(dot(vW.xz,vec2(wn.z,-wn.x)),vW.y);
      vec4 s1=texture2D(uNoise,aw*vec2(.23,.016)),s2=texture2D(uNoise,aw*vec2(.93,.05)),s3=texture2D(uNoise,aw*.17),s4=texture2D(uNoise,vW.xz*.0065);
      if(ly_>18.5&&ly_<19.5&&wa>.5){ vec2 b_=vec2(vU.x*2.3+.05*(n2-.5),vU.y*6.+.22*(s3.g-.5)); float ro=floor(b_.y); b_.x+=.5*mod(ro,2.)+.13*sin(ro*7.3); vec2 f_=fract(b_),i_=floor(b_); float e_=min(min(f_.x,1.-f_.x)*.42,min(f_.y,1.-f_.y)*.21),fw_=fwidth(vU.y)*1.05,k_=1.-smoothstep(.05,.14,fw_);
        alb*=1.+k_*(.26*(fract(sin(dot(mod(i_,64.),vec2(12.99,78.23)))*437.58)-.5)-.30*(1.-smoothstep(.0,.020+fw_,e_+(n2-.5)*.03))); }
      // rain has run down the walls, and they are damp and dark at the foot
      float ru=(smoothstep(.50,.78,s1.b)*.55+smoothstep(.55,.80,s2.r)*.45)*wa; alb*=1.-ru*vec3(.26,.29,.34); alb*=1.-wa*.30*smoothstep(.55,.0,vL2.y+(s3.g-.5)*.9);
      // here and there the plaster has come off and the bricks show
      if(ly_<1.5&&wa>.5&&vL2.y<8.){ float g=s3.r*.62+texture2D(uNoise,aw*.61).a*.38+.20*smoothstep(1.3,.0,vL2.y)-.05+.30*(s4.g-.5); float of=smoothstep(.785,.793,g),rm=smoothstep(.755,.785,g)*(1.-of); vec3 bu=vec3(aw/1.35,4.); vec3 br=texture(tSurf,bu).rgb*vec3(.82,.80,.80); alb=mix(alb*(1.-.32*rm),br*(.75+.4*n2),of); nm_=mix(nm_,vec3(texture(tSurfN,bu).rg*2.-1.,1.),of); }
      if(ly_>6.5&&ly_<8.5) alb=mix(alb,vec3(.23,.105,.05)*(.6+.8*n2),smoothstep(.56,.74,s1.r*.5+s3.b*.5)*.6); // rust on tin
      alb*=1.-(1.-wa)*.22*smoothstep(.45,.75,s3.b); } }
      if(ly_>24.5&&ly_<25.5) alb=mix(vec3(.016,.020,.024)+vec3(.020,.115,.205)*vC.b,vec3(.017,.013,.010)*vC.a,DOORWAY); vec2 fu_=fwidth(vU); if(ly_>27.5) alb=bhat_(ly_,vC.rgb,fu_)*(.86+.24*ns)*(1.-.12*n2); diffuseColor.rgb=alb;`,
      fnormal: 'normal=bump(normal,-vViewPosition,vU,vec3(nm_.xy*.9,1.));',
      femit:
        'if(ly_>27.5); else if(ly_>26.5) totalEmissiveRadiance+=vC.rgb*(.05*uNight.g+uDusk*.55); else if(ly_>25.5) totalEmissiveRadiance+=vC.rgb*(.08+uDusk*5.); else if(ly_>24.5) totalEmissiveRadiance+=vec3(1.,.50,.17)*uDusk*(1.-.5*uNight.w)*vC.r*mix(.55,.40*(1.25-vC.a),DOORWAY);',
      flight: 'reflectedLight.indirectDiffuse*=vC.a; reflectedLight.directDiffuse*=mix(1.,vC.a,.3);',
      fend: 'if(ly_>24.5&&ly_<25.5){ vec3 V=normalize(vW-cameraPosition),Nw=inverseTransformDirection(normal,viewMatrix),R=reflect(V,Nw); float fr=.05+.6*pow(1.-max(dot(-V,Nw),0.),3.); gl_FragColor.rgb+=mix(hazeCol(R),uSkyUp,clamp(R.y*1.6,0.,1.))*fr*.7*(1.-DOORWAY); }',
    },
    { uGain: { value: GAIN } },
  );
}
export const pick = (r, a) => a[(r() * a.length) | 0],
  dim = (c, k) => c.map(v => Math.min(255, v * k));
