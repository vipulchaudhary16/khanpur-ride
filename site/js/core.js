// Shared basics: loading, light and haze, and the materials every part of the village uses.
import * as THREE from '../lib/three.module.min.js';
export { THREE };

// soft shadow edges with nine looks at the shadow picture instead of twenty-five, fading out where that picture ends
{
  const C = THREE.ShaderChunk,
    s = C.shadowmap_pars_fragment,
    a = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),
    b = s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
  if (a > 0 && b > a)
    C.shadowmap_pars_fragment =
      s.slice(0, a) +
      `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  vec2 q_=shadowCoord.xy*shadowMapSize,g_=fract(q_),t_=1./shadowMapSize,c_=(floor(q_)+.5)*t_; vec2 w0=1.-g_; float z_=shadowCoord.z;
  #define S_(x,y) texture2DCompare(shadowMap,c_+vec2(x,y)*t_,z_)
  shadow=(w0.y*(w0.x*S_(-1.,-1.)+S_(0.,-1.)+g_.x*S_(1.,-1.))+w0.x*S_(-1.,0.)+S_(0.,0.)+g_.x*S_(1.,0.)+g_.y*(w0.x*S_(-1.,1.)+S_(0.,1.)+g_.x*S_(1.,1.)))*.25;
  #ifndef FAR_SH
  vec2 e_=abs(shadowCoord.xy-.5)*2.; shadow=mix(shadow,1.,smoothstep(.84,.99,max(e_.x,e_.y)));
  #endif
` +
      s.slice(b);
  // beyond that picture a second one takes over: buildings and walls up to 230 m away (Wide in look.js)
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment
    .replace(
      'float getShadow(',
      `#ifdef FAR_SH
  precision highp sampler2DShadow; uniform sampler2DShadow tFarSh; uniform mat4 uFarM; uniform float uFarN;
  float farSh_(){ vec3 p=(uFarM*vec4(vW,1.)).xyz; vec2 e=abs(p.xy-.5)*2.; float m=max(e.x,e.y); if(m>=1.||p.z>=1.) return 1.; float z=p.z-.0005; vec2 t=vec2(.75/uFarN); return mix((texture(tFarSh,vec3(p.xy+vec2(-t.x,-t.y),z))+texture(tFarSh,vec3(p.xy+vec2(t.x,-t.y),z))+texture(tFarSh,vec3(p.xy+vec2(-t.x,t.y),z))+texture(tFarSh,vec3(p.xy+t,z)))*.25,1.,smoothstep(.86,1.,m)); }
#endif
	float getShadow(`,
    )
    .replace(
      'return mix( 1.0, shadow, shadowIntensity );',
      `#ifdef FAR_SH
  { vec2 e_=abs(shadowCoord.xy-.5)*2.; float f_=smoothstep(.84,.99,max(e_.x,e_.y)); if(f_>0.) shadow=mix(shadow,farSh_(),f_); }
#endif
		return mix( 1.0, shadow, shadowIntensity );`,
    );
  // from light to screen colours, like a good camera: soft highlights, a little more colour, warm light and cool shade
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(
    /vec3 CustomToneMapping\( vec3 color \) \{[^}]*\}/,
    `vec3 CustomToneMapping( vec3 color ) { vec3 c=ACESFilmicToneMapping(color*1.06); float l=dot(c,vec3(.25,.62,.13)); c=mix(vec3(l),c,1.13); c*=mix(vec3(.965,.99,1.05),vec3(1.02,1.,.965),smoothstep(0.,.45,l)); return clamp(c,0.,1.); }`,
  );
  if (!C.tonemapping_pars_fragment.includes('.965,.99')) console.warn('no colour step');
}
// what this quality level switches on in the materials; set before they are made
export const FX = { far: false };
const V3 = THREE.Vector3;
export const U = {
  uFog: { value: [new V3(), new V3(), new V3(), new V3(), new V3()] },
  uSun: { value: new V3(0, 1, 0) },
  uHaze: { value: 0.0005 },
  uTime: { value: 0 },
  uDusk: { value: 0 },
  uFocus: { value: new V3() },
  uNoise: { value: null },
  tGround: { value: null },
  tMask: { value: null },
  tRelief: { value: null },
  tSurf: { value: null },
  tSurfN: { value: null },
  tCrop: { value: null },
  uSkyUp: { value: new V3() },
  uMap: { value: new THREE.Vector4() }, // west, north and size of the map as three.js counts them
  tFarSh: { value: null },
  uFarM: { value: new THREE.Matrix4() },
  uFarN: { value: 1 },
  tTop: { value: null },
  uTop: { value: new THREE.Vector4(0, 0, 0, 0) },
  tMirror: { value: null },
  uMirM: { value: new THREE.Matrix4() },
  uMirOn: { value: 0 },
  uNight: { value: new THREE.Vector4(1, 1, 1, 0) }, // what is left of the sky's light at night, and how much it is night
};
// size of the map in metres: x east, y north (three.js: X = x, Z = -y). Houses are kept in squares of C metres, nx by ny of them
export const C = 80,
  EXT = {},
  setExt = ([x0, y0, x1, y1]) => {
    const w = x1 - x0,
      h = y1 - y0;
    Object.assign(EXT, { x0, y0, x1, y1, w, h, nx: Math.ceil(w / C), ny: Math.ceil(h / C) });
    U.uMap.value.set(x0, -y1, w, h);
  },
  keyOf = (x, y) => Math.floor((y - EXT.y0) / C) * EXT.nx + Math.floor((x - EXT.x0) / C); // number of the square around a point

/* ---------- chance ---------- */
export const rnd = (a, b) => a + Math.random() * (b - a),
  pick = a => a[(Math.random() * a.length) | 0];

/* ---------- loading ---------- */
export const progress = { done: 0, total: 1, cb: null };
const tick = n => {
  progress.done += n;
  progress.cb && progress.cb(Math.min(progress.done / progress.total, 1));
};
// a weak signal can drop a file: ask again before giving up
async function again(url, get) {
  for (const wait of [400, 1200, 3000, 0])
    try {
      const x = await get();
      tick(1);
      return x;
    } catch {
      if (wait) await new Promise(ok => setTimeout(ok, wait));
    }
  throw Object.assign(new Error('Could not load ' + url), { net: true });
}
// in a closed frame, as some preview pages use, the browser shows pictures but does not let us read their dots unless they come in as data
const closed = self.origin === 'null';
export const img = url =>
  again(url, async () => {
    const at = closed ? URL.createObjectURL(await (await fetch(url)).blob()) : url;
    return new Promise((ok, no) => {
      const i = new Image();
      i.decoding = 'async';
      i.onload = () => ok(i);
      i.onerror = no;
      i.src = at;
    });
  });
export const json = url =>
  again(url, async () => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    return r.json();
  });
export const text = url =>
  again(url, async () => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    return r.text();
  });
export const b64 = (s, T) => {
  if (typeof s !== 'string') return s; // made in the browser, see hero.js
  const b = atob(s),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new T(u.buffer);
};
// a list of points packed as whole numbers -> [[x, y], ...]
// plain numbers per pixel (what grows where): one channel, no smoothing
export function numbers(image, max) {
  let i = image;
  if (Math.max(i.width, i.height) > max) {
    const k = max / Math.max(i.width, i.height),
      [c, x] = cv(Math.floor(i.width * k), Math.floor(i.height * k));
    x.imageSmoothingEnabled = false;
    x.drawImage(image, 0, 0, c.width, c.height);
    i = c;
  }
  const t = new THREE.Texture(i);
  t.format = THREE.RedFormat;
  t.colorSpace = THREE.NoColorSpace;
  t.flipY = false;
  t.generateMipmaps = false;
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
const cv = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
};

const once = t => {
  t.onUpdate = () => {
    t.image.data = null;
    t.onUpdate = null;
  };
  return t;
}; // lets go of our copy once the graphics chip has it
// a tall strip of square pictures -> one texture with many layers
export function layers(image, n, S, alpha, srgb = true, F = S) {
  // F: size of each square in the picture
  const [c, x] = cv(S, S),
    D = new Uint8Array(S * S * 4 * n);
  for (let i = 0; i < n; i++) {
    x.drawImage(image, 0, i * F, F, F, 0, 0, S, S);
    const d = x.getImageData(0, 0, S, S).data;
    D.set(d, i * S * S * 4);
    if (alpha) {
      x.drawImage(alpha, 0, i * F, F, F, 0, 0, S, S);
      const a = x.getImageData(0, 0, S, S).data;
      for (let k = 0, o = i * S * S * 4; k < a.length; k += 4) D[o + k + 3] = a[k];
    }
  }
  const t = new THREE.DataArrayTexture(D, S, S, n);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return once(t);
}
// colour picture + transparency picture -> one texture
export function withAlpha(image, alpha) {
  const w = image.width,
    h = image.height,
    [c, x] = cv(w, h);
  x.drawImage(image, 0, 0);
  const d = x.getImageData(0, 0, w, h);
  x.drawImage(alpha, 0, 0);
  const a = x.getImageData(0, 0, w, h).data;
  for (let k = 0; k < a.length; k += 4) d.data[k + 3] = a[k];
  const t = new THREE.DataTexture(new Uint8Array(d.data.buffer), w, h);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return once(t);
}
export function picture(image, o = {}) {
  const t = new THREE.Texture(image);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.wrapS = t.wrapT = o.wrap || THREE.ClampToEdgeWrapping;
  t.anisotropy = o.aniso || 1;
  t.needsUpdate = true;
  return t;
}
export function noiseTexture() {
  // soft repeating noise in four channels
  const S = 128,
    D = new Uint8Array(S * S * 4);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let ch = 0; ch < 4; ch++) {
    const f = new Float32Array(S * S);
    for (let o = 0, g = [4, 8, 16, 4][ch], amp = 1; o < 4; o++, g *= 2, amp *= 0.55) {
      const n = g,
        L = Array.from({ length: n * n }, rnd);
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const u = (x / S) * n,
            v = (y / S) * n,
            i = u | 0,
            j = v | 0,
            a = u - i,
            b = v - j,
            s = a * a * (3 - 2 * a),
            t = b * b * (3 - 2 * b),
            q = (p, r) => L[(r % n) * n + (p % n)];
          f[y * S + x] += amp * ((q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t);
        }
    }
    let lo = 1e9,
      hi = -1e9;
    for (const v of f) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    for (let k = 0; k < f.length; k++) D[k * 4 + ch] = ((f[k] - lo) / (hi - lo)) * 255;
  }
  const t = new THREE.DataTexture(D, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/* ---------- shader pieces ---------- */
export const HAZE = `
uniform vec3 uFog[5]; uniform vec3 uSun; uniform float uHaze; uniform float uDusk; uniform float uTime;
vec3 hazeCol(vec3 d){ vec2 h=normalize(d.xz+vec2(1e-5)),s=normalize(uSun.xz); float c=dot(h,s),p=max(c,0.),p2=p*p,p8=p2*p2*p2*p2,p60=p8*p8*p8*p8*p8*p8*p8; return max(uFog[0]+uFog[1]*c+uFog[2]*c*c+uFog[3]*p8+uFog[4]*p60*.35,vec3(.004)); }
vec3 applyHaze(vec3 col,vec3 wp){ vec3 d=wp-cameraPosition; float L=length(d); float f=1.-exp(-pow(L*uHaze,1.22)); f*=mix(1.,.72,clamp(d.y/60.,0.,1.)); f*=1.-.75*smoothstep(.4,.9,-d.y/max(L,.001)); return mix(col,hazeCol(d/max(L,.001)),f); }`;
export const DITH = 'float dith(vec2 p){ return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715)))); }';
// leaf edges: sharp but smoothed by the screen's anti-aliasing; f = how much of the plant is shown
export const EDGE =
  DITH +
  'float edge(float a,float cut,float f){ float w=max(fwidth(a),1e-4); float e=clamp((a-cut)/w+.5,0.,1.); return e*clamp(f*1.25-(dith(gl_FragCoord.xy)*.25),0.,1.); }';
export const BUMP = `
vec3 bump(vec3 N,vec3 P,vec2 uv,vec3 m){ vec3 q0=dFdx(P),q1=dFdy(P); vec2 a=dFdx(uv),b=dFdy(uv); vec3 q1p=cross(q1,N),q0p=cross(N,q0); vec3 T=q1p*a.x+q0p*b.x,B=q1p*a.y+q0p*b.y; float d=max(dot(T,T),dot(B,B)); float s=d==0.?0.:inversesqrt(d); return normalize(T*s*m.x+B*s*m.y+N*m.z); }`;
const put = (s, at, add, before) => {
  if (!s.includes(at)) console.warn('missing chunk', at);
  return s.replace(at, before ? add + '\n' + at : at + '\n' + add);
};
/* Adds our own steps to a stock three.js material.
   h: vpars, vnormal, vbegin (may change `transformed`), vworld, fpars, fmap (sets diffuseColor), fnormal, frough, femit, fao, fend */
export function patch(m, h, uniforms = {}) {
  m.customProgramCacheKey = () => h.key;
  m.fog = false;
  if (FX.far && !h.depth) m.defines = { ...m.defines, FAR_SH: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uniforms);
    let v = s.vertexShader,
      f = s.fragmentShader;
    v = put(v, '#include <common>', 'varying vec3 vW;\n' + (h.vpars || ''));
    if (h.vnormal && v.includes('#include <beginnormal_vertex>')) v = put(v, '#include <beginnormal_vertex>', h.vnormal);
    if (h.vbegin) v = put(v, '#include <begin_vertex>', h.vbegin);
    v = put(
      v,
      '#include <project_vertex>',
      `{ vec4 w_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n w_=instanceMatrix*w_;\n#endif\n vW=(modelMatrix*w_).xyz; }\n` + (h.vworld || ''),
    );
    if (!h.depth) {
      f = put(f, '#include <common>', 'varying vec3 vW;\n' + HAZE + BUMP + (h.fpars || ''));
      if (h.fmap) f = f.replace('#include <map_fragment>', h.fmap);
      if (h.fnormal) f = put(f, '#include <normal_fragment_maps>', h.fnormal);
      if (h.frough) f = put(f, '#include <roughnessmap_fragment>', h.frough);
      if (h.fmetal) f = put(f, '#include <metalnessmap_fragment>', h.fmetal);
      if (h.femit) f = put(f, '#include <emissivemap_fragment>', h.femit);
      if (h.flight) f = put(f, '#include <lights_fragment_end>', h.flight);
      f = put(f, '#include <opaque_fragment>', 'gl_FragColor.rgb=applyHaze(gl_FragColor.rgb,vW);' + (h.fend || ''));
    } else {
      f = put(f, '#include <common>', 'varying vec3 vW;\n' + (h.fpars || ''));
      if (h.fmap) f = f.replace('#include <map_fragment>', h.fmap);
    }
    s.vertexShader = v;
    s.fragmentShader = f;
  };
  return m;
}
export const depthMat = (h, uniforms, o = {}) =>
  patch(
    new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, ...o }),
    { ...h, depth: true, key: h.key + '-d' },
    uniforms,
  );

/* ---------- ground height (metres) ---------- */
const sm = (a, b, x) => {
  x = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return x * x * (3 - 2 * x);
};
const roll = (x, y) => 0.55 * Math.sin(x / 71 + 1.3) * Math.cos(y / 93 + 0.4) + 0.3 * Math.sin((x + y) / 43 + 2.1) + 0.16 * Math.sin((x - 1.7 * y) / 27);
// relief picture (ground.py of each place): red = depth below the ground, green = how flat the land is
let RL = null,
  RN = 0,
  RM = 0;
export function setRelief(image) {
  const [c, x] = cv(image.width, image.height);
  x.drawImage(image, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  RN = c.width;
  RM = c.height;
  RL = new Uint8Array(RN * RM * 2);
  for (let i = 0; i < RN * RM; i++) {
    RL[i * 2] = d[i * 4];
    RL[i * 2 + 1] = d[i * 4 + 1];
  }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), RN, RM);
  t.colorSpace = THREE.NoColorSpace;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  U.tRelief.value = once(t);
}
// the same numbers for worker.js, which has no pictures
export const reliefData = () => ({ RL: RL.slice(), RN, RM }),
  useRelief = o => ({ RL, RN, RM } = o);
const rel = (x, y, k) => {
  const u = Math.min(Math.max(((x - EXT.x0) / EXT.w) * RN - 0.5, 0), RN - 1.001),
    v = Math.min(Math.max(((EXT.y1 - y) / EXT.h) * RM - 0.5, 0), RM - 1.001),
    i = u | 0,
    j = v | 0,
    a = u - i,
    b = v - j,
    o = (j * RN + i) * 2 + k,
    p = o + RN * 2;
  return ((RL[o] * (1 - a) + RL[o + 2] * a) * (1 - b) + (RL[p] * (1 - a) + RL[p + 2] * a) * b) / 255;
};
export const H = (x, y) => roll(x, y) * (1 - rel(x, y, 1)) - rel(x, y, 0) * 3;
export const WATER_Y = -0.6, // every pond has the same level
  depth = (x, y) => rel(x, y, 0) * 3 - 0.6; // of the water, in metres; below 0 = dry
// is x, y inside the outline p?
export function inside(p, x, y) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
  return r;
}

/* ---------- sky, sun and time of day ---------- */
const lerp = (a, b, t) => a + (b - a) * t;
const basis = (x, y, z) => [
  0.282095,
  0.488603 * y,
  0.488603 * z,
  0.488603 * x,
  1.092548 * x * y,
  1.092548 * y * z,
  0.315392 * (3 * z * z - 1),
  1.092548 * x * z,
  0.546274 * (x * x - y * y),
];
const DIRS = Array.from({ length: 24 }, (_, i) => {
  const y = 1 - (i + 0.5) / 12,
    r = Math.sqrt(1 - y * y),
    a = i * 2.39996;
  return new V3(r * Math.cos(a), y, r * Math.sin(a));
});
const FIT = (() => {
  // least-squares fit of the nine light terms from 24 directions
  const B = DIRS.map(d => basis(d.x, d.y, d.z)),
    n = 9,
    M = Array.from({ length: n }, (_, i) => [
      ...Array.from({ length: n }, (_, j) => B.reduce((s, r) => s + r[i] * r[j], 0)),
      ...Array.from({ length: n }, (_, j) => +(i === j)),
    ]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    [M[i], M[p]] = [M[p], M[i]];
    const d = M[i][i];
    for (let c = 0; c < 2 * n; c++) M[i][c] /= d;
    for (let r = 0; r < n; r++)
      if (r !== i) {
        const f = M[r][i];
        for (let c = 0; c < 2 * n; c++) M[r][c] -= f * M[i][c];
      }
  }
  return Array.from({ length: n }, (_, k) =>
    B.map(r => {
      let s = 0;
      for (let j = 0; j < n; j++) s += M[k][n + j] * r[j];
      return s;
    }),
  );
})();
export class Sky {
  constructor(scene, data, tex, shadowSize) {
    // the five skies run from 8.45 am to 6.24 pm; before that the evening ones serve again, with the sun on the other side
    const dawn = (i, h) => ({ ...data[i], h, az: 360 - data[i].az, row: i });
    this.d = [dawn(4, 6.7), dawn(3, 7.1), ...data.map((d, i) => ({ ...d, row: i }))];
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.probe = new THREE.LightProbe();
    this.dir = new V3();
    this.col = new THREE.Color();
    const c = this.sun.shadow;
    this.sun.castShadow = shadowSize > 0;
    if (shadowSize) c.mapSize.set(shadowSize, shadowSize);
    c.bias = -0.0005;
    c.radius = 1.5;
    scene.add(this.sun, this.sun.target, this.probe);
    tex.wrapS = THREE.RepeatWrapping;
    tex.colorSpace = THREE.NoColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    this.u = {
      tSky: { value: tex },
      uA: { value: 0 },
      uB: { value: 0 },
      uT: { value: 0 },
      uAz: { value: 0 },
      uDisc: { value: new V3() },
      uFog: U.uFog,
      uSun: U.uSun,
      uHaze: U.uHaze,
      uDusk: U.uDusk,
      uTime: U.uTime,
      uNoise: U.uNoise,
      uSkyUp: U.uSkyUp,
      uNight: U.uNight,
    };
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 24),
      new THREE.ShaderMaterial({
        uniforms: this.u,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader:
          'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position=vec4(p.xy,p.w*.999999,p.w); }',
        fragmentShader: `varying vec3 vD; uniform sampler2D tSky,uNoise; uniform float uA,uB,uT,uAz; uniform vec3 uDisc,uSkyUp; uniform vec4 uNight; ${HAZE}
      // thin winter clouds: a few small heaps low down, and long streaks high up
      vec4 cloud(vec3 d){ vec2 p=d.xz/(d.y+.10),w=vec2(uTime*.0016,uTime*.0006); vec4 a=texture2D(uNoise,p*.055+w),b=texture2D(uNoise,p*.21-w*1.6+a.rg*.06),e=texture2D(uNoise,p*.73+w*2.); float n=a.r*.62+b.g*.28+e.b*.14; float heap=smoothstep(.60,.80,n+.05*(1.-d.y)); vec2 h=vec2(p.x*.86+p.y*.5,p.y*.86-p.x*.5); vec4 f=texture2D(uNoise,h*vec2(.012,.075)+w*.7+a.gb*.03),g=texture2D(uNoise,h*vec2(.05,.42)+f.rg*.08); float streak=smoothstep(.50,.92,f.b*.75+g.a*.35)*.42; float t=clamp((n-.62)*3.6,0.,1.); return vec4(max(heap*.86,streak*(1.-heap)),t*heap,0.,0.); }
      vec3 smp(float i,vec2 q){ q.y=clamp(q.y,.004,.996); vec3 c=texture2D(tSky,vec2(q.x,(i+q.y)/5.)).rgb; return c*c*8.; }
      void main(){ vec3 d=normalize(vD); float el=max(asin(clamp(d.y,-1.,1.)),0.)/1.5707963; float az=atan(d.x,-d.z)-uAz; vec2 q=vec2(az/6.2831853+.5,1.-sqrt(el));
        vec3 c=mix(smp(uA,q),smp(uB,q),uT); vec3 hz=hazeCol(d); c=mix(c,c*vec3(.80,.93,1.12),smoothstep(.02,.5,d.y)*(1.-uDusk)); c*=uNight.rgb; c=mix(hz,c,smoothstep(-.005,.085,d.y));
        if(uNight.w>.01&&d.y>0.){ vec3 g=d*170.,id=floor(g),f=fract(g)-.5; float h=fract(sin(dot(id,vec3(12.7,78.2,37.7)))*43758.5); float st=step(.988,h)*smoothstep(.34,.05,length(f))*(.3+.7*fract(h*917.))*(.75+.25*sin(uTime*2.+h*900.)); c+=vec3(.75,.82,1.)*st*.55*uNight.w*smoothstep(.02,.25,d.y); }
        float s=max(dot(d,uSun),0.);
        if(d.y>.015){ vec4 k=cloud(d); vec3 lit=hazeCol(uSun)*.55+uFog[0]*.75+vec3(.05)*uNight.rgb; float th=k.y; vec3 cc=mix(lit*1.12,uSkyUp*.9+uFog[0]*.42,th*.62)+uDisc*pow(s,24.)*(1.-th)*.10; c=mix(c,cc,k.x*smoothstep(.015,.12,d.y)); } c+=uDisc*(smoothstep(.99986,.99994,s)*26.+pow(s,900.)*1.3+pow(s,90.)*.10);
        c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.012*c; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      }),
    );
    this.dome.frustumCulled = false;
    this.dome.renderOrder = 9;
    scene.add(this.dome);
    this.set(9);
  }
  set(h) {
    // h = clock hour, 0 to 24
    const D = this.d,
      night = h > 12 ? sm(18.45, 19.2, h) : 1 - sm(5.9, 6.65, h),
      N = [0.035, 0.055, 0.115].map(v => 1 + (v - 1) * night);
    U.uNight.value.set(...N, night);
    this.hour = h;
    U.uDusk.value = h > 12 ? sm(17.7, 18.3, h) : 1 - sm(6.8, 7.3, h);
    h = Math.min(Math.max(h, D[0].h), D[D.length - 1].h);
    let i = 0;
    while (i < D.length - 2 && h > D[i + 1].h) i++;
    const a = D[i],
      b = D[i + 1],
      t = (h - a.h) / (b.h - a.h),
      u = this.u;
    u.uA.value = a.row;
    u.uB.value = b.row;
    u.uT.value = t;
    const el = (lerp(a.el, b.el, t) * Math.PI) / 180,
      az = (lerp(a.az, b.az, t) * Math.PI) / 180;
    u.uAz.value = az;
    this.dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    // the moon takes over when the sun's light is gone
    const moon = night > 0.35,
      mk = Math.min(1, Math.max(0, (night - 0.35) / 0.5));
    if (moon) this.dir.set(0.46, 0.74, 0.49).normalize();
    U.uSun.value.copy(this.dir);
    const s = moon ? [0.42 * mk, 0.52 * mk, 0.74 * mk] : [0, 1, 2].map(k => lerp(a.sun[k], b.sun[k], t)),
      m = Math.max(...s, 1e-3);
    this.sun.color.setRGB(s[0] / m, s[1] / m, s[2] / m);
    this.sun.intensity = m;
    u.uDisc.value.set(s[0], s[1], s[2]).multiplyScalar(moon ? 0.24 : 0.55);
    a.fog.forEach((f, k) => U.uFog.value[k].set(...f.map((v, c) => lerp(v, b.fog[k][c], t) * N[c] * (k ? 1 - night : 1))));
    U.uSkyUp.value.set(...a.up.map((v, k) => lerp(v, b.up[k], t) * N[k]));
    // light from the whole sky, turned so that its bright side faces the sun
    const S2 = Math.hypot(this.dir.x, this.dir.z),
      sx = this.dir.x / S2,
      sz = this.dir.z / S2;
    for (let c = 0; c < 3; c++) {
      const v = DIRS.map(d => {
        const q = basis(d.x * sx + d.z * sz, d.y, -d.x * sz + d.z * sx);
        let o = 0;
        for (let k = 0; k < 9; k++) o += q[k] * lerp(a.sh[k][c], b.sh[k][c], t);
        return o;
      });
      FIT.forEach((row, k) => {
        let o = 0;
        for (let i = 0; i < v.length; i++) o += row[i] * v[i];
        this.probe.sh.coefficients[k].setComponent(c, o * (N[c] + night * [0.1, 0.12, 0.16][c])); // a little more than the sky gives, so that you can see people
      });
    }
  }
  follow(p, span) {
    // keep the shadow area around the rider, moving in whole shadow pixels
    const c = this.sun.shadow.camera;
    if (c.right !== span) {
      c.left = c.bottom = -span;
      c.right = c.top = span;
      this.reach = Math.max(160, span * 1.2);
      c.near = 1;
      c.far = this.reach * 2;
      c.updateProjectionMatrix();
      this.sun.shadow.normalBias = (2.6 * span) / Math.max(this.sun.shadow.mapSize.x, 1);
    }
    const g = (2 * span) / Math.max(this.sun.shadow.mapSize.x, 1),
      d = this.dir,
      r = new V3(d.z, 0, -d.x).normalize(),
      up = new V3().crossVectors(d, r),
      a = Math.round(p.dot(r) / g) * g,
      b = Math.round(p.dot(up) / g) * g,
      e = p.dot(d);
    const q = new V3().addScaledVector(r, a).addScaledVector(up, b).addScaledVector(d, e);
    this.sun.target.position.copy(q);
    this.sun.position.copy(q).addScaledVector(d, this.reach);
    this.sun.target.updateMatrixWorld();
    this.area = { r, up, a, b, span };
  }
  // can something in this box throw a shadow into the area around the rider?
  reaches({ min, max }) {
    const A = this.area;
    if (!A) return true;
    const test = (v, m) => {
      const mid = (v.x * (min.x + max.x) + v.y * (min.y + max.y) + v.z * (min.z + max.z)) / 2,
        half = (Math.abs(v.x) * (max.x - min.x) + Math.abs(v.y) * (max.y - min.y) + Math.abs(v.z) * (max.z - min.z)) / 2;
      return Math.abs(mid - m) < half + A.span;
    };
    return test(A.r, A.a) && test(A.up, A.b);
  }
}
// how far two rectangles { x, z, c, s, w, d } reach into each other, 0 if they do not
export const into = (a, b) => {
  const X = b.x - a.x,
    Z = b.z - a.z,
    U = [a, b].map(q => [
      [q.c, -q.s, q.w],
      [q.s, q.c, q.d],
    ]);
  let m = 1e9;
  for (const [x, z] of U.flat()) {
    const e = U.flat().reduce((t, [p, q, l]) => t + l * Math.abs(p * x + q * z), 0) - Math.abs(X * x + Z * z);
    if (e <= 0) return 0;
    m = Math.min(m, e);
  }
  return m;
};
