// Picture quality: the four levels, choosing one for this device, and the effects that make the picture look real.
import { THREE, U, DITH, WATER_Y, patch } from './core.js';
const { Vector2: V2, Vector3: V3, Vector4: V4, Matrix4: M4 } = THREE;

/* ---------- levels ---------- */
export const ORDER = ['low', 'medium', 'high', 'ultra'];
/* dpr = sharpest picture, shadow and span = size of the near shadow picture and the metres it covers, far = size of the far one,
   small = half-size textures, post = glow, soft corners (ao = looks per pixel) and sun rays, mirror = size of water reflections,
   the rest = how much grass, stones, trees, people and traffic, how far they go, and up to where houses are drawn in full (houseNear).
   roofs = how far tanks and stair heads on roofs are drawn, vehicles = where their plainer shapes begin */
// prettier-ignore
export const LEVELS = {
  low: {
    dpr: 1, shadow: 1024, span: 34, far: 0, top: 512, small: 1, normals: 256, aniso: 2, skip: 2, post: 0, ao: 0, mirror: 0,
    tufts: 46, tuftSpan: 38, bits: 28, bitSpan: 16, stones: 0, treeNear: 40, treeMax: 16, treeFar: 950, bushFar: 260, farPlants: 8000, shades: 50, cropFar: 380,
    houseNear: 90, roofs: [120, 550], fine: 30, lifeRange: 100, crowdNear: 9, people: 30, vehicles: [16, 54], cars: 12, carFar: 400, parkRange: 55,
  },
  medium: {
    dpr: 1.35, shadow: 1536, span: 42, far: 1024, top: 512, small: 0, normals: 256, aniso: 4, skip: 2, post: 0, ao: 0, mirror: 0,
    tufts: 62, tuftSpan: 46, bits: 40, bitSpan: 20, stones: 700, treeNear: 48, treeMax: 24, treeFar: 1200, bushFar: 340, farPlants: 12000, shades: 75, cropFar: 540,
    houseNear: 110, roofs: [150, 800], fine: 44, lifeRange: 125, crowdNear: 13, people: 42, vehicles: [24, 78], cars: 16, carFar: 460, parkRange: 85,
  },
  high: {
    dpr: 1.6, shadow: 2048, span: 50, far: 2048, top: 1024, small: 0, normals: 512, aniso: 8, skip: 1, post: 1, ao: 9, mirror: 0.5,
    tufts: 80, tuftSpan: 55, bits: 58, bitSpan: 26, stones: 1500, treeNear: 62, treeMax: 40, treeFar: 1700, bushFar: 520, farPlants: 20000, shades: 120, cropFar: 900,
    houseNear: 170, roofs: [230, 1300], fine: 80, lifeRange: 170, crowdNear: 26, people: 70, vehicles: [42, 130], cars: 24, carFar: 620, parkRange: 150,
  },
  ultra: {
    dpr: 2, shadow: 4096, span: 62, far: 4096, top: 1024, small: 0, normals: 512, aniso: 16, skip: 1, post: 2, ao: 16, mirror: 0.75,
    tufts: 120, tuftSpan: 72, bits: 80, bitSpan: 34, stones: 3200, treeNear: 84, treeMax: 60, treeFar: 2000, bushFar: 700, farPlants: 30000, shades: 180, cropFar: 1200,
    houseNear: 210, roofs: [320, 1800], fine: 115, lifeRange: 220, crowdNear: 36, people: 88, vehicles: [60, 180], cars: 30, carFar: 760, parkRange: 200,
  },
};
// Work for one picture, in thousand million sums: [whatever its size, for each million pixels]. Measured on an M4 Mac, where
// probe() says 1.5 (how: see CONTRIBUTING.md). BRAIN = how fast the processor must be, 1 = that Mac.
const NEED = { low: [3.3, 0.4], medium: [3, 1.5], high: [3.5, 3.9], ultra: [4.6, 4.8] },
  BRAIN = { low: 0.05, medium: 0.12, high: 0.2, ultra: 0.42 };

/* ---------- what can this device do? ---------- */
// Browsers tell little about a phone, and an iPhone almost nothing, so this also times a small job on both chips (about 0.15 s)
export function probe() {
  const o = { gpu: '', rate: 0, brain: 1, half: false, ok: false };
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!g) return o;
    o.ok = true;
    const e = g.getExtension('WEBGL_debug_renderer_info');
    o.gpu = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    o.half = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'));
    const sh = (t, s) => {
        const x = g.createShader(t);
        g.shaderSource(x, '#version 300 es\nprecision highp float;' + s);
        g.compileShader(x);
        return x;
      },
      p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, 'void main(){ gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }'));
    // 64 rounds of four sums on four numbers = 2048 sums a pixel
    g.attachShader(
      p,
      sh(
        g.FRAGMENT_SHADER,
        'out vec4 o; void main(){ vec4 a=gl_FragCoord.xyxy*.001,b=a.yzwx,c=a.zwxy+.3,d=vec4(.7); for(int i=0;i<64;i++){ a=a*b+c; b=b*.61+d; c=c*a.yxwz+.13; d=fract(d)*c+a; } o=fract(a+b+c+d); }',
      ),
    );
    g.linkProgram(p);
    g.useProgram(p);
    g.enable(g.BLEND); // see-through layers, or phone chips skip the ones that end up hidden
    g.blendColor(0, 0, 0, 0.5);
    g.blendFunc(g.CONSTANT_ALPHA, g.ONE_MINUS_CONSTANT_ALPHA);
    const px = new Uint8Array(4),
      run = n => {
        const t = performance.now();
        for (let i = 0; i < n; i++) g.drawArrays(g.TRIANGLES, 0, 3);
        g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); // waits until the chip is done
        return performance.now() - t;
      };
    run(1);
    const end = performance.now() + 150;
    let n = 1;
    do {
      const t = Math.max(run(n), 0.05);
      if (t > 3) o.rate = Math.max(o.rate, (n * 512 * 512 * 64 * 32) / 1e9 / t); // thousand million sums per ms
      if (t < 12) n = Math.min(n * 2, 512);
    } while (performance.now() < end);
    g.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {}
  // the processor: how many small matrix sums in 12 ms, 1 = an M4 Mac
  const A = new Float32Array(16).fill(0.31),
    B = new Float32Array(16).fill(0.27),
    C = new Float32Array(16);
  let k = 0;
  const t0 = performance.now();
  let t1 = t0;
  while (t1 - t0 < 14) {
    for (let r = 0; r < 400; r++)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) C[i * 4 + j] = A[i * 4] * B[j] + A[i * 4 + 1] * B[4 + j] + A[i * 4 + 2] * B[8 + j] + A[i * 4 + 3] * B[12 + j];
    k += 400;
    t1 = performance.now();
  }
  o.brain = k / (t1 - t0) / 26000;
  return o;
}
const best = touch => (touch ? 2 : 3); // Ultra on a phone only if somebody asks for it
export const work = (k, scale = 1) => {
  const px = (innerWidth * innerHeight * Math.min(devicePixelRatio || 1, LEVELS[k].dpr) ** 2 * scale * scale) / 1e6;
  return NEED[k][0] + NEED[k][1] * px;
};
// a level drawn in `ms`: could this device do the next one up?
export function room(k, ms, scale, touch) {
  const i = ORDER.indexOf(k) + 1;
  return i <= best(touch) && (ms * work(ORDER[i])) / work(k, scale) < (touch ? 8 : 10);
}
// the best level this device should manage with some room to spare
export function choose(p, touch) {
  const n = navigator,
    net = n.connection || {},
    most = touch ? 10 : 12; // ms of the 16.7 there are: a phone gets hot and slows down
  let top = best(touch);
  if (n.deviceMemory && n.deviceMemory <= 2) top = 0;
  else if (n.deviceMemory && n.deviceMemory <= 4) top = 1;
  if (n.hardwareConcurrency <= (n.deviceMemory ? 4 : 2)) top = Math.min(top, 1); // an iPhone always says 4
  if (net.saveData || /2g/.test(net.effectiveType || '')) top = 0;
  else if (net.effectiveType === '3g') top = Math.min(top, 1);
  if (!p.half) top = Math.min(top, 1);
  for (let i = top; i > 0; i--) {
    const k = ORDER[i];
    if (work(k) / Math.max(p.rate, 1e-3) < most && BRAIN[k] < p.brain) return k;
  }
  return 'low';
}

/* ---------- skin, cloth, gold and fur ---------- */
// For people and animals: vC = colour, vP = place on the body, vQ = 0 for fixed colours, above for dyed cloth.
// uKind: 0 person, 1 woman in printed cloth, 2 animal, 3 the rider
export const BODY = {
  fpars: `uniform sampler2D uNoise; uniform float uKind; varying vec3 vC,vP; varying float vQ; vec4 kB_; vec2 fN_;
    float like_(vec3 c,vec3 k,float a,float b){ return 1.-smoothstep(a,b,distance(c/(c.r+c.g+c.b+1e-4),k)); }`,
  fmap: `{ vec3 c=vC; float D=distance(vW,cameraPosition),nr=1.-smoothstep(9.,34.,D),lum=c.r+c.g+c.b; kB_=vec4(0.); fN_=vec2(0.);
    if(uKind>1.5&&uKind<2.5){ vec2 u=vec2(vP.z+vP.x*.3,vP.y); vec4 a=texture2D(uNoise,u*vec2(.45,.7)),b=texture2D(uNoise,vec2(vP.z*.9+vP.y*1.4,vP.y*3.6-vP.x*2.2)*1.6); vec4 b2=texture2D(uNoise,vec2(vP.z*1.3+vP.y*2.,vP.y*2.6-vP.x*2.2)*3.1); c+=vec3(.021,.0185,.0165)*smoothstep(.02,.035,lum)*(1.-smoothstep(.06,.2,lum)); c*=(.88+.22*a.r)*mix(1.,.90+.10*b.g+.12*(b2.g-.5),nr); c=mix(c,c*vec3(.84,.72,.58),(.25+.5*a.b)*smoothstep(1.2,.15,vP.y)); fN_=(b2.rb-.5)*.45*nr; kB_.w=1.; }
    else { float cl=step(.5,vQ),sk=(1.-cl)*like_(c,vec3(.60,.265,.135),.06,.12)*step(.06,lum),au=(1.-cl)*(1.-sk)*like_(c,vec3(.62,.335,.045),.05,.10)*step(.35,lum),ha=(1.-cl)*(1.-smoothstep(.02,.06,lum)); kB_=vec4(sk,au,ha,0.); float w=(1.-sk)*(1.-au)*(1.-ha);
      vec2 u=vec2(vP.x*1.15+vP.z*.85,vP.y),e=vec2(.012,0.); vec2 k=vec2(1.15,.17); float h=texture2D(uNoise,u*k).r*.65+texture2D(uNoise,u*k*2.3+.3).g*.35,hx=texture2D(uNoise,(u+e.xy)*k).r*.65+texture2D(uNoise,(u+e.xy)*k*2.3+.3).g*.35; float fo=w*(uKind>2.5?.55:1.)*(1.-.6*smoothstep(1.5,2.4,lum))*(1.-smoothstep(16.,60.,D)); fN_=vec2((h-hx)*11.,0.)*fo; c*=mix(1.,.62+.76*h,fo*.8); c*=1.+(texture2D(uNoise,u*7.).b-.5)*.16*w*nr;
      if(uKind>.5&&uKind<1.5&&cl>.5){ float fd=1.-smoothstep(5.,17.,D); vec2 g=vP.y<.98?vec2(atan(vP.x,vP.z)*4.1380,vP.y*17.):u*vec2(15.,17.); g.x+=.5*mod(floor(g.y),2.); vec2 q=fract(g)-.5; float dt=1.-smoothstep(.13,.19,length(q)); c=mix(c,mix(c*2.2+.05,vec3(.72,.44,.12),.55),dt*fd*.62); float hm=smoothstep(.045,.055,vP.y)*(1.-smoothstep(.125,.135,vP.y)); c=mix(c,vec3(.62,.36,.09)*(.65+.35*step(.5,fract(u.x*26.))),hm*.8*(1.-smoothstep(20.,50.,D))); }
      c=mix(c,vec3(dot(c,vec3(.3,.55,.15))),sk*.20)*(1.-sk*(.10+.16*(texture2D(uNoise,vP.xy*2.3).r-.4))); }
    diffuseColor.rgb=c; }`,
  fnormal: 'normal=bump(normal,-vViewPosition,uKind>1.5&&uKind<2.5?vec2(vP.z,vP.y):vec2(vP.x*1.15+vP.z*.85,vP.y),vec3(fN_,1.));',
  // sunlight shines a little through skin, and skin, hair, gold and cloth each catch it in their own way
  flight: `{ vec3 v=normalize(vViewPosition),l=directLight.direction,li=directLight.color*RECIPROCAL_PI; float nl=dot(normal,l),nh=max(dot(normal,normalize(l+v)),0.),rm=pow(1.-clamp(dot(normal,v),0.,1.),3.),on=smoothstep(-.05,.15,nl); vec3 c=diffuseColor.rgb;
    reflectedLight.directDiffuse+=kB_.x*li*c*vec3(.34,.13,.07)*smoothstep(-.45,.1,nl)*(1.-smoothstep(.05,.55,nl));
    reflectedLight.directDiffuse+=li*on*(kB_.x*(pow(nh,22.)*.10+pow(nh,90.)*.12)+kB_.z*pow(nh,34.)*vec3(.30,.26,.22)+kB_.y*vec3(1.,.72,.30)*(pow(nh,24.)*1.6+pow(nh,140.)*5.)+kB_.w*pow(nh,14.)*.05);
    if(kB_.y>.01){ vec3 r=inverseTransformDirection(reflect(-v,normal),viewMatrix); reflectedLight.indirectDiffuse+=kB_.y*vec3(.9,.62,.24)*hazeCol(r)*.35; }
    reflectedLight.indirectDiffuse*=1.+rm*(.55+kB_.w*.5); reflectedLight.directDiffuse*=1.+rm*.35*(1.-kB_.x); }`,
};
// the rider's own body, already bent into the riding pose
export const riderMaterial = side =>
  patch(
    new THREE.MeshLambertMaterial({ side }),
    { key: 'rider', vpars: 'attribute vec3 color; varying vec3 vC,vP; varying float vQ;', vbegin: 'vC=color; vP=position; vQ=0.;', ...BODY },
    { uKind: { value: 3 } },
  );

/* ---------- soft shade where feet and wheels touch the ground ---------- */
const FOOT = {
  cow: [0.42, 0.95],
  buffalo: [0.5, 1.1],
  camel: [0.5, 1.2],
  goat: [0.24, 0.5],
  dog: [0.18, 0.42],
  mor: [0.2, 0.3],
  kid: [0.26, 0.26],
  bike: [0.3, 1],
  scooter: [0.32, 0.95],
  bullet: [0.3, 1.1],
  tractor: [1, 1.9],
  trolley: [1.1, 1.6],
  car: [0.95, 2],
  jeep: [0.98, 2.1],
  bus: [1.35, 5],
  truck: [1.3, 4.4],
  cart: [1, 1.5],
  rick: [0.65, 1.3],
  chhakdo: [0.75, 1.6],
  van: [0.8, 1.8],
  pickup: [0.9, 2.3],
  sitter: [0.4, 0.4],
};
export class Contact {
  constructor(scene, strength, cap = 500) {
    const g = new THREE.InstancedBufferGeometry(),
      mk = s => {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s);
        a.setUsage(THREE.DynamicDrawUsage);
        return a;
      };
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    g.setAttribute('aA', (this.a = mk(4)));
    g.setAttribute('aB', (this.b = mk(2)));
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uK: { value: strength } },
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -6,
        vertexShader:
          'attribute vec4 aA; attribute vec2 aB; varying vec2 q_; varying float f_; void main(){ q_=position.xz; float c=cos(aA.w),s=sin(aA.w); vec2 p=position.xz*(aB*1.35+.12); vec4 w=vec4(aA.x+p.x*c+p.y*s,aA.y+.025,aA.z-p.x*s+p.y*c,1.); f_=1.-smoothstep(45.,90.,distance(w.xyz,cameraPosition)); gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader:
          'uniform float uK; varying vec2 q_; varying float f_; void main(){ float r=length(q_); gl_FragColor=vec4(.02,.013,.006,uK*f_*pow(1.-smoothstep(.0,1.,r),1.2)); }',
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 2;
    m.name = 'contact';
    this.g = g;
    this.cap = cap;
    this.n = 0;
    scene.add(m);
  }
  add(kind, x, h, y, ry) {
    if (this.n >= this.cap) return;
    const i = this.n++;
    this.a.array.set([x, h, -y, ry], i * 4);
    this.b.array.set(FOOT[kind] || [0.3, 0.3], i * 2);
  }
  end() {
    this.g.instanceCount = this.n;
    this.n = 0;
    this.a.needsUpdate = this.b.needsUpdate = true;
  }
}

/* ---------- small stones and bits of straw on the ground ---------- */
// They stay where they are: the graphics chip gives each patch of ground round you the same stones every time.
export function stones(scene, q, HG) {
  if (!q.stones) return;
  const b = new THREE.IcosahedronGeometry(1, 0),
    g = new THREE.InstancedBufferGeometry(),
    n = q.stones,
    S = q.stones > 2000 ? 54 : 38,
    A = new Float32Array(n * 4);
  g.setAttribute('position', b.getAttribute('position'));
  g.setAttribute('normal', b.getAttribute('normal'));
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n * 4; i++) A[i] = r() * (i % 4 < 2 ? S : 1);
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(A, 4));
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    patch(new THREE.MeshLambertMaterial(), {
      key: 'stone',
      vpars: `attribute vec4 aO; uniform sampler2D tTop; uniform vec4 uTop; varying vec3 vC; ${HG} vec3 tn_(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); }`,
      vnormal: 'objectNormal=tn_(normalize(normal*vec3(1.,1.6,1.)),aO.z*40.);',
      vbegin: `vec2 g_=floor((cameraPosition.xz-aO.xy)/${S}.+.5)*${S}.+aO.xy; float st_=step(.72,aO.w),z_=.008+.040*pow(fract(aO.w*7.3),5.),e_=1.-smoothstep(${S * 0.34},${S * 0.48},distance(g_,cameraPosition.xz));
        vec2 t_=vec2(g_.x-uTop.x,uTop.y-g_.y)*uTop.z; e_*=1.-step(.25,textureLod(tTop,t_,0.).r);
        vec3 p_=position*(1.+.35*sin(position.yzx*5.+aO.z*60.))*mix(vec3(1.,.62,.8)*z_,vec3(.055,.0035,.0035)*(.5+aO.z),st_); transformed=tn_(p_,aO.z*40.)*e_+vec3(g_.x,H_(g_)+z_*.12,g_.y);
        vC=mix(mix(vec3(.30,.22,.14),vec3(.46,.39,.31),fract(aO.z*9.)),vec3(.62,.47,.22),st_);`,
      fpars: 'varying vec3 vC;',
      fmap: 'diffuseColor.rgb=vC;',
    }),
  );
  m.receiveShadow = true;
  m.frustumCulled = false;
  m.name = 'stones';
  scene.add(m);
}

/* ---------- small helpers ---------- */
const VS = 'varying vec2 uv_; void main(){ uv_=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
  tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  full = (uniforms, fragmentShader, defines = {}) => {
    const m = new THREE.Mesh(
        tri,
        new THREE.ShaderMaterial({ uniforms, defines, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false }),
      ),
      s = new THREE.Scene();
    m.frustumCulled = false;
    s.add(m);
    s.u = uniforms;
    s.matrixWorldAutoUpdate = false;
    return s;
  };

/* ---------- shadows far from the rider, and shade on the ground beside walls ---------- */
// Drawn only now and then, when you have moved on, the sun has, or houses have come or gone. Buildings and walls only: trees have
// their own soft shade. The houses built in full change all the time, so town.casts is asked each time; the plain ones further off are
// drawn with a material of their own.
export class Wide {
  constructor(R, town, size, top) {
    this.R = R;
    this.span = 230;
    this.x = this.z = 1e9;
    this.sun = new V3();
    this.scene = new THREE.Scene();
    this.scene.matrixWorldAutoUpdate = false;
    const mk = (side, frag) =>
      new THREE.ShaderMaterial({
        side,
        vertexShader: 'attribute vec2 aL; varying float vY; void main(){ vY=aL.y; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        fragmentShader: 'varying float vY; ' + frag,
      });
    this.deep = mk(THREE.BackSide, 'void main(){ gl_FragColor=vec4(1.); }');
    this.over = mk(THREE.DoubleSide, 'void main(){ if(vY<.3) discard; gl_FragColor=vec4(1.); }'); // steps and floors make no shade
    this.town = town;
    this.own = new Map(); // a house square -> its twin in this scene
    this.t = 0;
    this.cam = new THREE.OrthographicCamera(-this.span, this.span, this.span, -this.span, 1, 900);
    this.topCam = new THREE.OrthographicCamera(-this.span, this.span, this.span, -this.span, 1, 400);
    if (size) {
      const d = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
      d.compareFunction = THREE.LessEqualCompare;
      d.minFilter = d.magFilter = THREE.LinearFilter;
      this.rt = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, depthTexture: d, generateMipmaps: false });
      U.tFarSh.value = d;
      U.uFarN.value = size;
    }
    this.tp = new THREE.WebGLRenderTarget(top, top, {
      format: THREE.RedFormat,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    U.tTop.value = this.tp.texture;
  }
  // takes over the houses that are there now
  gather() {
    const now = new Set(this.town.casts);
    for (const [m, w] of this.own)
      if (!now.has(m)) {
        this.scene.remove(w);
        this.own.delete(m);
      }
    for (const m of now)
      if (this.own.has(m))
        this.own.get(m).geometry = m.geometry; // a house can be rebuilt, see khanpur/ghar.js
      else {
        const w = new THREE.Mesh(m.geometry, this.deep);
        w.matrixAutoUpdate = false;
        w.onBeforeRender = m.onBeforeShadow; // without what stands inside the houses
        w.onAfterRender = m.onAfterShadow;
        this.scene.add(w);
        this.own.set(m, w);
      }
    for (const m of this.town.shapes.all)
      if (!this.plain?.has(m)) {
        (this.plain ||= new Map()).set(m, new THREE.Mesh(m.geometry, m.customDepthMaterial));
        this.plain.get(m).matrixAutoUpdate = false;
        this.scene.add(this.plain.get(m));
      }
  }
  update(p, dir, force) {
    const t = performance.now(),
      fresh = this.town.stamp !== this.stamp && t - this.t > 500,
      far = fresh || Math.hypot(p.x - this.x, p.z - this.z) > 34,
      turned = this.sun.dot(dir) < 0.99996;
    if (!far && !turned && !force) return false;
    this.t = t;
    this.stamp = this.town.stamp;
    this.gather();
    const { R } = this,
      s = this.span,
      rt = R.getRenderTarget(),
      auto = R.shadowMap.autoUpdate;
    R.shadowMap.autoUpdate = false;
    this.x = p.x;
    this.z = p.z;
    this.sun.copy(dir);
    if (this.rt) {
      const c = this.cam;
      c.position.set(p.x, 0, p.z).addScaledVector(dir, 450);
      c.up.set(0, 1, 0);
      c.lookAt(p.x, 0, p.z);
      c.updateMatrixWorld();
      for (const w of this.own.values()) w.material = this.deep;
      for (const [m, w] of this.plain) w.visible = m.visible;
      R.setRenderTarget(this.rt);
      R.clear();
      R.render(this.scene, c);
      U.uFarM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    }
    if (far || force) {
      const c = this.topCam;
      c.position.set(p.x, 200, p.z);
      c.up.set(0, 0, -1);
      c.lookAt(p.x, 0, p.z);
      c.updateMatrixWorld();
      for (const w of this.own.values()) w.material = this.over;
      for (const w of this.plain.values()) w.visible = false; // that far off nobody sees it
      const col = R.getClearColor(new THREE.Color()),
        al = R.getClearAlpha();
      R.setClearColor(0, 0);
      R.setRenderTarget(this.tp);
      R.clear();
      R.render(this.scene, c);
      R.setClearColor(col, al);
      U.uTop.value.set(p.x - s, p.z + s, 1 / (2 * s), Math.log2(this.tp.width / 256));
    }
    R.setRenderTarget(rt);
    R.shadowMap.autoUpdate = auto;
    return true;
  }
}

/* ---------- the village upside down in the ponds ---------- */
export class Mirror {
  constructor(R, scene, ponds, k) {
    Object.assign(this, { R, scene, k });
    this.box = ponds.map(m => new THREE.Box3().setFromObject(m));
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.cam = new THREE.PerspectiveCamera();
    this.cam.layers.set(2);
    this.fr = new THREE.Frustum();
    U.tMirror.value = this.rt.texture;
  }
  size(w, h) {
    this.rt.setSize(Math.max(4, Math.round(w * this.k)), Math.max(4, Math.round(h * this.k)));
  }
  update(cam) {
    const y = WATER_Y,
      { R, cam: v } = this,
      p = cam.position;
    this.fr.setFromProjectionMatrix(M_.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const on = p.y > y + 0.1 && this.box.some(b => b.distanceToPoint(p) < 420 && this.fr.intersectsBox(b));
    U.uMirOn.value = on ? 1 : 0;
    if (!on) return;
    const at = cam.getWorldDirection(A_).add(p),
      up = B_.set(0, 1, 0).applyQuaternion(cam.quaternion);
    v.position.set(p.x, 2 * y - p.y, p.z);
    v.up.set(up.x, -up.y, up.z).negate();
    at.y = 2 * y - at.y;
    v.lookAt(at);
    v.updateMatrixWorld();
    v.projectionMatrix.copy(cam.projectionMatrix);
    U.uMirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // cut away what is under the water
    const pl = P_.setFromNormalAndCoplanarPoint(C_.set(0, 1, 0), A_.set(0, y - 0.02, 0)).applyMatrix4(v.matrixWorldInverse),
      e = v.projectionMatrix.elements,
      c = Q_.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant),
      q = S_.set((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    c.multiplyScalar(2 / c.dot(q));
    e[2] = c.x;
    e[6] = c.y;
    e[10] = c.z + 1;
    e[14] = c.w;
    v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const auto = R.shadowMap.autoUpdate;
    R.shadowMap.autoUpdate = false;
    U.uMirOn.value = 0;
    R.setRenderTarget(this.rt);
    R.clear();
    R.render(this.scene, v);
    R.setRenderTarget(null);
    U.uMirOn.value = 1;
    R.shadowMap.autoUpdate = auto;
  }
}
const M_ = new M4(),
  A_ = new V3(),
  B_ = new V3(),
  C_ = new V3(),
  P_ = new THREE.Plane(),
  Q_ = new V4(),
  S_ = new V4();

/* ---------- effects on the finished picture ---------- */
const AO = `
uniform sampler2D tD; uniform vec2 uPx,uT; uniform vec2 uNF; varying vec2 uv_; ${DITH}
float lz(float z){ return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); }
vec3 at(vec2 u){ float d=lz(textureLod(tD,u,0.).r); return vec3((u*2.-1.)*uT*d,-d); }
void main(){
  float z=textureLod(tD,uv_,0.).r,D=lz(z); if(D>170.){ gl_FragColor=vec4(1.); return; }
  vec3 P=vec3((uv_*2.-1.)*uT*D,-D);
  vec3 r=at(uv_+vec2(uPx.x,0.))-P,l=P-at(uv_-vec2(uPx.x,0.)),u=at(uv_+vec2(0.,uPx.y))-P,d=P-at(uv_-vec2(0.,uPx.y));
  vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
  float R=mix(.75,3.2,smoothstep(5.,70.,D)),R2=R*R,ph=dith(gl_FragCoord.xy)*6.2831853; vec2 k=R/(2.*D*uT); k=min(k,vec2(.22)); float s=0.;
  for(int i=0;i<LOOKS;i++){ float a=(float(i)+.6)/float(LOOKS),t=float(i)*2.39996+ph; vec3 v=at(uv_+vec2(cos(t),sin(t))*k*a)-P; float vv=dot(v,v),vn=dot(v,N)-.012-.0022*D,f=max(1.-vv/R2,0.); s+=f*f*max(vn,0.)/(vv+.015); }
  float a=max(1.-s*R*1.5/float(LOOKS),0.); a=mix(a,1.,smoothstep(110.,170.,D)); gl_FragColor=vec4(a,a,a,1.); }`,
  SOFT = `
uniform sampler2D tA,tD; uniform vec2 uPx; uniform vec2 uNF; varying vec2 uv_;
float lz(vec2 u){ float z=textureLod(tD,u,0.).r; return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); }
void main(){ float D=lz(uv_),s=0.,w=0.; for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec2 u=uv_+(vec2(x,y)-1.5)*uPx; float k=max(1.-abs(lz(u)-D)/(.05*D+.05),0.)+1e-3; s+=textureLod(tA,u,0.).r*k; w+=k; } gl_FragColor=vec4(vec3(s/w),1.); }`,
  BRIGHT = `
uniform sampler2D tC; uniform vec2 uPx; varying vec2 uv_;
vec3 g(vec2 o){ vec3 c=min(texture2D(tC,uv_+o*uPx).rgb,vec3(40.)); float l=max(c.r,max(c.g,c.b)); if(!(l>=0.)) return vec3(0.); return c*(smoothstep(1.1,3.2,l)+.035)/(1.+l*.08); }
void main(){ gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.); }`,
  DOWN = `
uniform sampler2D tC; uniform vec2 uPx; varying vec2 uv_;
void main(){ vec3 c=texture2D(tC,uv_).rgb*4.; c+=texture2D(tC,uv_+uPx).rgb+texture2D(tC,uv_-uPx).rgb+texture2D(tC,uv_+vec2(uPx.x,-uPx.y)).rgb+texture2D(tC,uv_+vec2(-uPx.x,uPx.y)).rgb; gl_FragColor=vec4(c*.125,1.); }`,
  UP = `
uniform sampler2D tC,tB; uniform vec2 uPx; varying vec2 uv_;
void main(){ vec3 c=vec3(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++) c+=texture2D(tB,uv_+vec2(x,y)*uPx).rgb*(x==0?2.:1.)*(y==0?2.:1.); gl_FragColor=vec4(texture2D(tC,uv_).rgb+c/16.,1.); }`,
  RAYS = `
uniform sampler2D tD; uniform vec2 uSunAt; uniform float uAsp; varying vec2 uv_; ${DITH}
void main(){ vec2 d=(uSunAt-uv_); float L=length(d*vec2(uAsp,1.)); d*=min(1.,.75/max(L,.001)); float s=0.,j=dith(gl_FragCoord.xy); for(int i=0;i<18;i++){ vec2 u=uv_+d*(float(i)+j)/18.; s+=step(.9999995,textureLod(tD,u,0.).r)*step(0.,u.x)*step(u.x,1.)*step(u.y,1.)*(1.-float(i)/22.); } gl_FragColor=vec4(vec3(s/10.5*exp(-L*1.9)),1.); }`,
  LAST = `
uniform sampler2D tC,tA,tB,tR; uniform vec2 uPx; uniform vec4 uK; uniform vec3 uSunC; varying vec2 uv_; ${DITH}
void main(){ vec3 c=texture2D(tC,uv_).rgb;
#ifdef SHARP
  vec3 n=(texture2D(tC,uv_+vec2(uPx.x,0.)).rgb+texture2D(tC,uv_-vec2(uPx.x,0.)).rgb+texture2D(tC,uv_+vec2(0.,uPx.y)).rgb+texture2D(tC,uv_-vec2(0.,uPx.y)).rgb)*.25; c=max(c+clamp(c-n,-.12*(c+.02),.12*(c+.02))*1.1,0.);
#endif
  float a=texture2D(tA,uv_).r,l=dot(c,vec3(.25,.6,.15)); c*=mix(1.,a,uK.x*(1.-.45*smoothstep(.35,1.3,l)))*mix(vec3(1.),vec3(1.03,1.,.96),1.-a);
  c+=texture2D(tB,uv_).rgb*uK.y; c+=uSunC*texture2D(tR,uv_).r*uK.z;
  vec2 v=uv_-.5; c*=1.-dot(v,v)*uK.w;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(dith(gl_FragCoord.xy)-.5)/255.;
}`;
export class Post {
  constructor(R, q) {
    this.R = R;
    this.q = q;
    const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.main = rt({ depthBuffer: true, samples: Math.min(4, R.capabilities.maxSamples), depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    const D = { value: this.main.depthTexture },
      C = { value: this.main.texture },
      u8 = { type: THREE.UnsignedByteType };
    this.a = rt(u8);
    this.b = rt(u8);
    this.m = Array.from({ length: 5 }, () => rt());
    this.w = Array.from({ length: 4 }, () => rt());
    this.r = rt(u8);
    const nf = { value: new V2() },
      px = () => ({ value: new V2() });
    this.ao = full({ tD: D, uPx: px(), uT: px(), uNF: nf }, AO, { LOOKS: q.ao });
    this.soft = full({ tA: { value: this.a.texture }, tD: D, uPx: px(), uNF: nf }, SOFT);
    this.bright = full({ tC: C, uPx: px() }, BRIGHT);
    this.down = full({ tC: { value: null }, uPx: px() }, DOWN);
    this.up = full({ tC: { value: null }, tB: { value: null }, uPx: px() }, UP);
    this.rays = full({ tD: D, uSunAt: px(), uAsp: { value: 1 } }, RAYS);
    this.last = full(
      {
        tC: C,
        tA: { value: this.b.texture },
        tB: { value: this.w[0].texture },
        tR: { value: this.r.texture },
        uPx: px(),
        uK: { value: new V4(1, 0.09, 0, 0.32) },
        uSunC: { value: new V3() },
      },
      LAST,
      q.post > 1 ? { SHARP: 1 } : {},
    );
    this.last.children[0].material.toneMapped = true;
  }
  size(w, h) {
    if (this.W === w && this.H === h) return;
    this.W = w;
    this.H = h;
    const s = (t, k) => t.setSize(Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k)));
    s(this.main, 1);
    s(this.a, 2);
    s(this.b, 2);
    s(this.r, 4);
    this.m.forEach((t, i) => s(t, 2 << i));
    this.w.forEach((t, i) => s(t, 2 << i));
  }
  pass(s, to) {
    this.R.setRenderTarget(to);
    this.R.render(s, flat);
  }
  draw(scene, cam, sky, plain) {
    const { R, main, W, H } = this,
      auto = R.shadowMap.autoUpdate;
    R.setRenderTarget(main);
    R.render(scene, cam);
    this.info = { ...R.info.render };
    R.shadowMap.autoUpdate = false;
    this.last.u.uPx.value.set(1 / W, 1 / H);
    const K = this.last.u.uK.value;
    if (plain) {
      K.set(0, 0, 0, K.w);
      this.pass(this.last, null);
      R.shadowMap.autoUpdate = auto;
      return;
    }
    const ty = Math.tan((cam.fov * Math.PI) / 360) / cam.zoom;
    this.ao.u.uNF.value.set(cam.near, cam.far);
    this.ao.u.uT.value.set(ty * cam.aspect, ty);
    this.ao.u.uPx.value.set(2 / W, 2 / H);
    this.soft.u.uPx.value.set(2 / W, 2 / H);
    this.pass(this.ao, this.a);
    this.pass(this.soft, this.b);
    // glow: smaller and smaller copies, added back together
    this.bright.u.uPx.value.set(1 / W, 1 / H);
    this.pass(this.bright, this.m[0]);
    for (let i = 1; i < 5; i++) {
      const f = this.m[i - 1];
      this.down.u.tC.value = f.texture;
      this.down.u.uPx.value.set(1 / f.width, 1 / f.height);
      this.pass(this.down, this.m[i]);
    }
    for (let i = 3; i >= 0; i--) {
      const f = i === 3 ? this.m[4] : this.w[i + 1];
      this.up.u.tC.value = this.m[i].texture;
      this.up.u.tB.value = f.texture;
      this.up.u.uPx.value.set(1 / f.width, 1 / f.height);
      this.pass(this.up, this.w[i]);
    }
    // light falling past roofs and leaves when you look towards the sun
    const d = sky.dir,
      v = A_.copy(d).transformDirection(cam.matrixWorldInverse),
      s = B_.copy(cam.position).addScaledVector(d, 2000).project(cam),
      k = v.z < -0.15 ? Math.min(1, (-v.z - 0.15) * 2.5) * Math.max(0, 1 - Math.max(Math.abs(s.x), Math.abs(s.y)) / 2.4) : 0;
    K.z = 0.4 * k;
    if (k > 0) {
      this.rays.u.uSunAt.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5);
      this.rays.u.uAsp.value = W / H;
      this.pass(this.rays, this.r);
      const c = sky.sun.color;
      this.last.u.uSunC.value.set(c.r, c.g, c.b).multiplyScalar(Math.min(1.4, sky.sun.intensity * 0.45));
    }
    this.pass(this.last, null);
    R.shadowMap.autoUpdate = auto;
  }
}
