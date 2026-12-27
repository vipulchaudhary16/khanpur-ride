// The town around the rider. Squares of the map close by are built in full (worker.js does the work beside the page);
// everything further off is drawn as plain shapes with painted windows, so the whole town can be seen from a roof.
import { THREE, C, EXT, keyOf, patch, depthMat, reliefData, picture } from './core.js';
import { Mesher, archMaterial } from './mesher.js';
import { survey, drawLandmark, signer } from './buildings.js';
import { outline, paint, bareOf, SLAB } from './street.js';
import { spans } from './roadside.js';
import { Houses, Maker, baseOf, sorted } from './chunk.js';
import { wireMaterial, weedMaterial, buildPylons, Blocks } from './world.js';
import { Line, layTrack, trackFeet, findStation } from './train.js';
import { yardSolids, twigMaterial } from './yard.js';

const pack = (m, st = { P: [], N: [], T: [], I: [] }) => {
  const o = {
    n: m.n,
    ...sorted(m),
    I2: new Uint32Array(m.I2),
    sP: new Float32Array(st.P),
    sN: new Float32Array(st.N),
    sT: new Float32Array(st.T),
    sI: new Uint16Array(st.I),
    W: [],
    tI: [],
    gI: [],
  };
  for (const [k, w] of [
    ['P', 3],
    ['N', 4],
    ['T', 2],
    ['C', 4],
    ['L', 2],
  ])
    o[k] = m[k].slice(0, m.n * w);
  return o;
};

// place = the files of the village, see villages.js
export class Town {
  constructor(scene, data, rects, signs, roads, q, place) {
    this.scene = scene;
    this.q = q;
    const houses = (this.houses = new Houses(data.houses, place.zone)),
      S = survey(data);
    this.flags = S.flags;
    this.cattle = S.cattle;
    this.feet = S.feet;
    this.solids = S.solids;
    const all = [];
    for (let i = 0; i < houses.n; i++) {
      const b = houses.get(i);
      all.push(b);
      if (b.t !== 'market') this.solids.push({ x: b.x, z: -b.y, c: Math.cos(b.r), s: Math.sin(b.r), w: b.w / 2, d: b.d / 2 });
      else {
        // people and vehicles can go under an open shed, but not through its posts
        const long = b.w >= b.d,
          W = Math.max(b.w, b.d) / 2 - 0.25,
          D = Math.min(b.w, b.d) / 2 - 0.25,
          n = Math.max(2, Math.round(Math.max(b.w, b.d) / 6)),
          c = Math.cos(b.r),
          s = Math.sin(b.r);
        for (let i = 0; i <= n; i++)
          for (const e of [-1, 1]) {
            const u = -W + (2 * W * i) / n,
              [x, z] = long ? [u, e * D] : [e * D, u];
            this.solids.push({ x: b.x + x * c + z * s, z: -b.y - x * s + z * c, c, s, w: 0.18, d: 0.18 });
          }
      }
    }
    for (const s of yardSolids(data)) this.solids.push(s);
    const far = data.b.filter(b => !place.ALWAYS.includes(b.t)),
      near = { ...data, b: far };
    this.maker = new Maker(near, rects, roads, S.walls, place);
    this.lamps = this.maker.lamps;
    this.arch = archMaterial();
    this.wire = wireMaterial();
    this.twig = twigMaterial();
    this.weed = weedMaterial();
    this.sign = patch(new THREE.MeshLambertMaterial({ map: picture(signs, { aniso: q.aniso }), side: THREE.DoubleSide }), {
      key: 'sign',
      femit: 'totalEmissiveRadiance+=diffuseColor.rgb*uDusk*.22;',
    });
    this.on = new Map(); // square -> what is shown there, or null while it is being built
    this.queue = [];
    this.busy = 0;
    this.fines = [];
    this.casts = [];
    this.stamp = 0; // counts up when houses come or go, see Wide in look.js
    // what can be seen from far off is always there in full: landmarks close to each other as one shape, then kerbs and bridges
    const sets = new Map();
    for (const b of data.b)
      if (place.ALWAYS.includes(b.t)) {
        const k = Math.floor(b.x / 240) + ',' + Math.floor(b.y / 240);
        sets.has(k) || sets.set(k, []);
        sets.get(k).push((m, sign) => drawLandmark(m, b, sign));
      }
    sets.set('roads', spans(roads));
    for (const list of sets.values()) {
      const m = new Mesher(8192),
        st = { P: [], N: [], T: [], I: [] };
      for (const f of list) f(m, signer(rects, st));
      if (m.n) this.show(pack(m, st));
    }
    // long things along the roads that only this village has
    this.sides = [];
    if (place.sides) {
      const at = new Map(),
        V = {
          solids: this.solids,
          get(x, y) {
            const k = Math.floor(x / 160) + ',' + Math.floor(y / 160);
            at.has(k) || at.set(k, new Mesher(2048));
            return at.get(k);
          },
        };
      place.sides(scene, V, data, roads);
      for (const m of at.values()) if (m.n) this.sides.push(...this.show(pack(m)).parts.filter(p => p.name === 'arch'));
    }
    if (data.rail) {
      // the railway: its bank and rails are one long shape, the rest comes with the squares
      this.line = new Line(data.rail, roads);
      this.station = findStation(data, this.line);
      const m = new Mesher(16384);
      layTrack(m, this.line);
      this.show(pack(m)).parts[0].castShadow = false;
      this.casts.pop();
      const f = trackFeet(data, this.line, this.station);
      this.feet.floors.push(...f.floors);
      this.solids.push(...f.solids);
    }
    this.pylons = data.pylons ? buildPylons(scene, data, this.arch, this.wire) : () => {};
    this.shapes = new Shapes(scene, houses, all, far, place.FAR, q);
    this.start(near, rects, S.walls, place.world);
  }
  start(data, rects, walls, world) {
    try {
      const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      w.onmessage = ({ data: m }) => {
        if (m.ready) {
          this.w = w;
          return;
        }
        this.busy--;
        this.done(m.k, m.a);
      };
      w.onerror = e => {
        // not allowed here, or too old a browser: the page builds the squares itself, a little at a time
        e.preventDefault?.();
        this.w = null;
        this.alone = true;
        this.busy = 0;
        for (const [k, v] of this.on) if (!v) this.on.delete(k);
      };
      const { ext, houses, b, poles, roads, rail, boards, signs, places, fences, gates, things } = data;
      w.postMessage({ world, data: { ext, houses, b, poles, roads, rail, boards, signs, places, fences, gates, things }, rects, walls, relief: reliefData() });
    } catch {
      this.alone = true;
    }
  }
  // turns the arrays of one square into meshes
  show(a, k) {
    const o = { parts: [], fine: [], k };
    if (a.I.length || a.I2.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a.P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(a.N, 4, true));
      g.setAttribute('uv', new THREE.BufferAttribute(a.T, 2));
      g.setAttribute('aC', new THREE.BufferAttribute(a.C, 4, true));
      g.setAttribute('aL', new THREE.BufferAttribute(a.L, 2));
      g.setIndex(new THREE.BufferAttribute(a.I, 1));
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, this.arch);
      m.castShadow = m.receiveShadow = true;
      m.layers.enable(2); // layer 2: seen in the water of a pond
      this.casts.push(m);
      this.stamp++;
      m.onBeforeShadow = () => g.setDrawRange(0, a.cast);
      m.onAfterShadow = () => g.setDrawRange(0, Infinity);
      m.name = 'arch';
      o.parts.push(m);
      if (a.I2.length) {
        const h = new THREE.BufferGeometry();
        for (const n in g.attributes) h.setAttribute(n, g.attributes[n]);
        h.setIndex(new THREE.BufferAttribute(a.I2, 1));
        h.boundingSphere = g.boundingSphere;
        h.boundingBox = g.boundingBox;
        const f = new THREE.Mesh(h, this.arch);
        f.receiveShadow = true;
        f.name = 'fine';
        f.visible = false;
        f.layers.set(1); // layer 1: too small to show in a mirror
        o.fine.push(f);
        o.parts.push(f);
      }
    }
    if (a.sI.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a.sP, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(a.sN, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(a.sT, 2));
      g.setIndex(new THREE.BufferAttribute(a.sI, 1));
      const m = new THREE.Mesh(g, this.sign);
      m.receiveShadow = true;
      m.name = 'sign';
      o.parts.push(m);
    }
    for (const [k, mat, name] of [
      ['t', this.twig, 'twig'],
      ['g', this.weed, 'weed'],
    ]) {
      // dry branches of the thorn hedges; weeds along the walls
      if (!a[k + 'I'].length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a[k + 'P'], 3));
      g.setAttribute('normal', new THREE.BufferAttribute(a[k + 'N'], 4, true));
      g.setAttribute('uv', new THREE.BufferAttribute(a[k + 'T'], 2));
      g.setAttribute('aE', new THREE.BufferAttribute(a[k + 'E'], 1));
      g.setIndex(new THREE.BufferAttribute(a[k + 'I'], 1));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true;
      m.name = name;
      m.layers.set(1);
      m.visible = false;
      o.fine.push(m);
      o.parts.push(m);
    }
    if (a.W.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a.W, 3));
      const l = new THREE.LineSegments(g, this.wire);
      l.name = 'wire';
      o.parts.push(l);
    }
    for (const p of o.parts) {
      p.matrixAutoUpdate = false;
      if (p.name !== 'wire') p.renderOrder = -4;
      this.scene.add(p);
    }
    this.fines.push(...o.fine);
    return o;
  }
  done(k, a) {
    if (!this.on.has(k)) return; // the rider has gone somewhere else meanwhile
    this.on.set(k, this.show(a, k));
    this.shapes.hide(k, true);
  }
  drop(k) {
    const o = this.on.get(k);
    this.on.delete(k);
    if (!o) return;
    this.shapes.hide(k, false);
    for (const p of o.parts) {
      this.scene.remove(p);
      p.geometry.dispose();
    }
    for (const f of o.fine) this.fines.splice(this.fines.indexOf(f), 1);
    this.stamp++;
    if (o.parts[0]?.name === 'arch') this.casts.splice(this.casts.indexOf(o.parts[0]), 1);
  }
  // x, y = the camera; hx, hy = where it is heading. all = build everything now (for pictures)
  // hx, hy = where the ride is heading; all = everything at once; high = seen from high above
  update(x, y, hx = 0, hy = 0, all = false, sky, high = false) {
    const { q, on, maker } = this,
      R = q.houseNear,
      gap = (k, X = x, Y = y) => {
        const a = EXT.x0 + (k % EXT.nx) * C,
          b = EXT.y0 + Math.floor(k / EXT.nx) * C;
        return Math.hypot(Math.max(a - X, 0, X - a - C), Math.max(b - Y, 0, Y - b - C));
      };
    if (all || Math.hypot(x - (this.lx ?? 1e9), y - (this.ly ?? 1e9)) > 6) {
      this.lx = x;
      this.ly = y;
      this.pylons(x, y);
      for (const k of [...on.keys()]) if (gap(k) > R + 45) this.drop(k);
      this.queue = [];
      const i0 = Math.floor((x - R - EXT.x0) / C),
        i1 = Math.floor((x + R - EXT.x0) / C),
        j0 = Math.floor((y - R - EXT.y0) / C),
        j1 = Math.floor((y + R - EXT.y0) / C);
      for (let j = Math.max(j0, 0); j <= Math.min(j1, EXT.ny - 1); j++)
        for (let i = Math.max(i0, 0); i <= Math.min(i1, EXT.nx - 1); i++) {
          const k = j * EXT.nx + i,
            d = gap(k);
          if (d < R && !on.has(k) && maker.has(k)) this.queue.push([Math.min(d, gap(k, x + hx * 45, y + hy * 45) + 10), k]);
        }
      this.queue.sort((a, b) => b[0] - a[0]);
    }
    if (all) {
      // finish everything at once
      this.job = null;
      for (const [k, v] of on) if (!v) this.queue.push([0, k]);
      while (this.queue.length) {
        const [, k] = this.queue.pop(),
          g = maker.make(k);
        if (on.get(k)) continue;
        on.set(k, null);
        let o = g.next();
        while (!o.done) o = g.next();
        this.done(k, o.value);
      }
      this.busy = 0;
    } else if (this.w) {
      while (this.busy < 2 && this.queue.length) {
        const [, k] = this.queue.pop();
        if (on.has(k)) continue;
        on.set(k, null);
        this.busy++;
        this.w.postMessage({ k });
      }
    } else if (this.alone) {
      const t = performance.now();
      while (performance.now() - t < 3.5) {
        if (!this.job) {
          if (!this.queue.length) break;
          const [, k] = this.queue.pop();
          if (on.has(k)) continue;
          on.set(k, null);
          this.job = { k, g: maker.make(k) };
        }
        const o = this.job.g.next();
        if (o.done) {
          this.done(this.job.k, o.value);
          this.job = null;
        }
      }
    }
    this.shapes.blocks.update(x, y);
    for (const m of this.sides) {
      const { center: c, radius } = m.geometry.boundingSphere;
      m.visible = high || Math.hypot(c.x - x, c.z + y) - radius < q.treeFar;
    }
    if (sky) for (const m of this.casts) m.castShadow = sky.reaches(m.geometry.boundingBox);
    if (high || this.high) this.shapes.shadows(high ? sky : null);
    this.high = high;
    for (const f of this.fines) {
      // from the edge of its square, not from the middle
      const { min: a, max: b } = f.geometry.boundingBox || (f.geometry.computeBoundingBox(), f.geometry.boundingBox);
      f.visible = Math.hypot(Math.max(a.x - x, 0, x - b.x), Math.max(a.z + y, 0, -y - b.z)) < q.fine * (f.name === 'twig' ? 2.2 : f.name === 'weed' ? 0.7 : 1);
    }
  }
  // true while something close by is still missing
  get waiting() {
    return this.queue.length + this.busy + (this.job ? 1 : 0);
  }
}

/* ---------- plain shapes for everything further off ---------- */
const FAR = `
varying vec4 vQ; varying vec4 vI; varying vec4 vWc; varying vec4 vRc;
uniform sampler2D uNoise; uniform vec3 uSkyUp; uniform vec4 uNight;
float h1(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float in1(float x,float a,float b,float w){ return clamp((x-a)/w+.5,0.,1.)*clamp((b-x)/w+.5,0.,1.); }
vec3 gay(float n){ return .5+.5*cos(6.2832*(n+vec3(0.,.33,.67))); }
float lit_;`;
class Shapes {
  // boxes: how a landmark of each type looks as a plain block (FAR in build.js of the village)
  constructor(scene, houses, all, marks, boxes, q) {
    const g0 = unitHouse(),
      G = 4, // squares per side of one group
      groups = new Map();
    this.at = new Map(); // square -> its group and place in it
    const put = (k, list) => {
      const i = k % EXT.nx,
        j = Math.floor(k / EXT.nx),
        g = Math.floor(j / G) * 1000 + Math.floor(i / G);
      groups.has(g) || groups.set(g, []);
      groups.get(g).push([k, list]);
    };
    const extra = new Map();
    for (const b of marks) {
      const o = boxes[b.t];
      if (!o) continue;
      const k = keyOf(b.x, b.y);
      extra.has(k) || extra.set(k, []);
      extra.get(k).push({
        ...b,
        side: 0,
        free: 3,
        o: { h: (b.f || 1) * o[0] + o[1], ridge: 0, wall: o[3] || [246, 230, 200], roof: SLAB, face: o[2], tank: o[2] ? 0 : 1, head: 0 },
      });
    }
    for (let k = 0; k < EXT.nx * EXT.ny; k++) {
      const n = houses.count[k],
        e = extra.get(k) || [];
      if (n || e.length) put(k, [...all.slice(houses.from[k], houses.from[k] + n), ...e]);
    }
    const form = {
        key: 'far-house',
        vpars: `attribute vec4 aA,aB,aW,aR,aS; attribute vec3 aP; varying vec4 vQ; varying vec4 vI; varying vec4 vWc; varying vec4 vRc;
  vec2 turn_(vec2 p){ float c=cos(aA.w),s=sin(aA.w); return vec2(p.x*c+p.y*s,-p.x*s+p.y*c); }`,
        vbegin: `{ vec3 p=position; float F=aP.x; vec3 l=vec3(p.x*aB.x,p.y*aB.y+aP.y*aB.w,p.z*aB.z);
  if(F>5.5&&F<6.5){ float t=floor(mod(aS.y,4.)+.5)-1.; l=vec3(p.x*1.1+t*aB.x*.225,aB.y-.55+p.y*1.55,p.z*1.1-aB.z*.175); if(abs(t)<.5) l=vec3(0.,-3.,0.); }
  if(F>6.5){ float t=floor(aS.y/4.+.02)-1.; l=vec3(p.x*2.2+t*max(0.,aB.x*.5-1.25),aB.y-.6+p.y*2.5,p.z*2.4-aB.z*.5+1.3); if(abs(t)<.5) l=vec3(0.,-3.,0.); }
  l*=aS.x>.5?1.:0.; transformed=vec3(turn_(l.xz)+aA.xz,aA.y+l.y).xzy;
  float f=F<3.5?mod(F+floor(aS.z+.5),4.):F; float wd=mod(F,2.)<.5?aB.x:aB.z;
  vQ=F<3.5?vec4(aP.z*wd,l.y,wd*.5,aB.y):vec4(l.x,l.z,aB.x,aB.y);
  vI=vec4(f,floor(aW.w*255.+.5),fract(aA.x*.137+aA.z*.071),F<3.5?aS.w:aB.z); vWc=vec4(aW.rgb,aB.w); vRc=vec4(aR.rgb,aR.w*3.1875); }`,
      },
      mat = patch(new THREE.MeshLambertMaterial(), {
        ...form,
        vnormal: `{ vec3 n_=normal; if(aP.x>3.5&&aP.x<5.5) n_=normalize(vec3(0.,aB.z*.5,(aP.x<4.5?1.:-1.)*aB.w+1e-4)); objectNormal=vec3(turn_(n_.xz),n_.y).xzy; }`,
        fpars: FAR,
        fmap: `{ float F=floor(vI.x+.5),K=vI.y,sd=floor(vI.z*997.+.5)/997.,W=vQ.z,E=vQ.w,B=floor(vRc.w+.5); vec2 p=vQ.xy; vec2 fw=fwidth(p)+1e-3; float px=max(fw.x,fw.y); lit_=0.;
  float ns=texture2D(uNoise,vec2(vW.x+vW.y*.6,vW.z-vW.y*.4)*.085).r,n2=texture2D(uNoise,vec2(vW.x-vW.z,vW.y*.35)*.21).g; vec3 w=pow(vWc.rgb,vec3(2.2)),c;
  if(F<3.5){
    bool front=F<.5; if(!front&&B>.5) w=B<1.5?vec3(.47,.44,.385):B<2.5?vec3(.40,.165,.095):vec3(.335,.305,.25);
    c=w*(.80+.26*ns)*(1.-.16*smoothstep(.45,.85,n2)); { float sx=vW.x+vW.z; float s1=texture2D(uNoise,vec2(sx*.31,vW.y*.021+.37)).r; c*=1.-.20*smoothstep(.50,.78,s1); } c*=mix(.62,1.,clamp(p.y/.7,0.,1.));
    float y0=.4,fh=3.08,fl=max(floor((p.y-y0)/fh),0.),y=p.y-y0-fl*fh; float top=E-.75; float up=floor(mod(vI.w,4.)+.02),shut=floor(vI.w/4.+.02);
    vec3 dark=vec3(.030,.029,.030),trim=mix(vec3(.80,.77,.70),w,.25);
    if(K>5.5&&K<6.5){ // open shed on posts
      float b=fract((p.x+W)/3.+.0); float post=in1(b*3.,0.,.26,px)+in1(p.y,E-.9,E,px)*.5; c=mix(vec3(.05,.045,.04)+.05*n2,vec3(.5,.48,.44),clamp(post,0.,1.)); c=mix(c,vec3(.55,.5,.44),in1(p.y,0.,.7,px));
    } else if(K>3.5&&K<4.5&&front){ c=mix(vec3(.06,.05,.04),c,1.-in1(p.y,0.,E-.35,px)*in1(abs(p.x),-1.,W-.12,px)); c=mix(c,vec3(.42,.36,.26),in1(p.y,0.,.6,px)*in1(abs(p.x),-1.,W*.8,px));
    } else if(K>2.5&&K<3.5){ // rolling doors, small windows under the roof
      float n=max(1.,floor(2.*W/9.+.5)),b=2.*W/n,x=(fract((p.x+W)/b)-.5)*b;
      if(front){ float d=in1(x,-1.5,1.5,px)*in1(p.y,-.1,3.05,px); vec3 s=mix(vec3(.16,.24,.38),vec3(.40,.20,.13),step(.5,h1(vec2(floor((p.x+W)/b),sd))))*(.85+.15*sin(p.y*50.)*step(px,.05)); c=mix(c,s,d); }
      else { float x2=(fract((p.x+W)/2.6)-.5)*2.6; c=mix(c,dark,in1(x2,-.5,.5,px)*in1(p.y,E-1.15,E-.55,px)); }
    } else if(K>4.5&&K<5.5){ if(front) c=mix(c,vec3(.10,.09,.10),in1(p.x+W*.3,-.4,.4,px)*in1(p.y,.0,1.85,px)); }
    else {
      float n=max(1.,floor(2.*W/2.3+.5)),b=2.*W/n,i=floor((p.x+W)/b),x=(fract((p.x+W)/b)-.5)*b,hh=h1(vec2(i+fl*7.,sd*91.));
      bool gf=fl<.5; bool shop=K>.5&&K<1.5; float body=step(p.y,top);
      if(front&&gf&&(shop||(K>6.5))){
        // open shop: rows of goods in the shade, or a shutter; the board above
        float o=in1(p.x,-W+.24,W-.24,px)*in1(p.y,.4,2.62,px); vec2 q=vec2(floor(p.x/.24),floor(p.y/.34)); vec3 gd=mix(vec3(.05),gay(h1(q+sd*17.))*.30,.75)*(.35+.65*smoothstep(2.7,1.,p.y)); gd=mix(gd,vec3(.10,.085,.075),smoothstep(.12,.4,px));
        if(shut>.5||K>6.5) gd=mix(vec3(.17,.23,.31),vec3(.38,.37,.33),step(.5,fract(sd*7.+i*.37*step(6.5,K))))*(.8+.2*sin(p.y*70.)*step(px,.04)); else lit_=o*.8*(1.-smoothstep(1.2,2.7,p.y)*.4);
        c=mix(c,gd,o); if(shop){ float bd=in1(p.x,-W+.08,W-.08,px)*in1(p.y,2.78,3.52,px); vec3 bc=pow(gay(fract(sd*13.7)),vec3(1.5))*.55+.03; float tx=in1(p.y,2.95,3.36,px)*step(.42,texture2D(uNoise,vec2(p.x*.9+sd*9.,.3+floor(p.y*7.)*.13)).r)*in1(p.x,-W*.75,W*.75,px)*(1.-smoothstep(.06,.3,px)*.6); bc=mix(bc,vec3(.85,.8,.55),tx); c=mix(c,bc,bd); lit_+=bd*.35; }
      } else if(front&&!gf&&body>.5&&((shop&&up<.5)||(K<.5&&up<.5)||K>6.5)){
        // balcony: a pale front, shade and doors behind it
        c*=mix(.62,1.,in1(y,2.55,9.,px)); float d=in1(x,-.5,.5,px)*in1(y,.12,2.25,px); c=mix(c,dark,d*.9); lit_=d*step(hh,.4); c=mix(c,trim*(.75+.25*sin(p.x*26.)*step(px,.1)),in1(y,.0,1.02,px)*(up<.5?.86:.7)); c=mix(c,trim*1.05,in1(y,.98,1.08,px)); c=mix(c,trim,in1(y,-.02,.14,px));
      } else if(front&&!gf&&body>.5&&shop&&up>1.5&&up<2.5){
        vec2 g=vec2(fract(p.x/1.05+.5)*1.05,y); float gl=in1(p.x,-W+.12,W-.12,px)*in1(y,.35,2.75,px); float br=1.-in1(g.x,.05,1.0,px)*(1.-in1(y,1.07,1.15,px))*(1.-in1(y,2.1,2.18,px)); c=mix(c,mix(vec3(.05,.07,.09),vec3(.5),br),gl); lit_=gl*(1.-br)*step(h1(vec2(floor(p.x/1.05),fl+sd)),.4)*.8;
      } else if(body>.5){
        bool some=front||hh>.45; bool dr=front&&gf&&!(K<2.5&&K>1.5?i>.5:abs(i-floor(n*.33))>.5);
        if(front&&gf&&W>1.9){ // porch in shade behind posts
          c*=mix(1.,.56,in1(p.y,.42,3.1,px)*step(K,2.5)); float pl=in1(abs(x),b*.5-.16,9.,px); c=mix(c,trim*.9,pl*in1(p.y,.42,3.1,px)*.8); }
        if(some||dr){ float hw=dr?.5:.58,lo=dr?.05:1.,hi=dr?2.15:2.2; float d=in1(x,-hw,hw,px)*in1(y,lo,hi,px); float fr=in1(x,-hw-.08,hw+.08,px)*in1(y,lo-.06,hi+.08,px); c=mix(c,trim,fr*.7*(1.-smoothstep(.05,.2,px))); vec3 in_=dr?mix(vec3(.12,.07,.045),vec3(.07,.13,.17),step(.5,fract(sd*31.))):dark; c=mix(c,in_,d); lit_=dr?0.:d*step(hh,.72)*step(.36,hh)*1.2; float sl=in1(x,-hw-.2,hw+.2,px)*in1(y,hi+.1,hi+.2,px); c=mix(c,trim,sl*.9); c*=1.-.3*in1(x,-hw-.2,hw+.2,px)*in1(y,hi-.05,hi+.1,px); }
        if(!gf) c=mix(c,trim,in1(y,-.02,.13,px)*.7);
        if(!front&&B>1.5&&B<2.5){ float n3=max(1.,floor(2.*W/3.3+.5)),b3=2.*W/n3,x3=fract((p.x+W)/b3)*b3; c=mix(c,vec3(.44,.415,.37),max(1.-in1(x3,.14,b3-.14,px),in1(y,-.2,.12,px)+in1(y,fh-.2,fh+.1,px))*.9); }
      }
      c=mix(c,trim,in1(p.y,E-.1,E+.2,px)*step(K,1.5)); c*=1.-.25*in1(p.y,top-.12,top,px);
    }
    float ft=smoothstep(.9,0.,p.y+(ns-.5)*.8); c=mix(c,vec3(.40,.285,.18)*(.65+.6*n2),ft*.45);
  } else if(F<5.5){ vec3 r=pow(vRc.rgb,vec3(2.2)); c=r*(.72+.42*ns)*(1.-.2*smoothstep(.45,.85,n2))*(.92+.16*n2);
    if(vWc.a<.01&&(K<3.5||K>6.5)){ // cement in patches, inside a low wall that shades it
      float e=min(vQ.z*.5-abs(p.x),vI.w*.5-abs(p.y)); c*=.84+.18*texture2D(uNoise,vW.xz*.31).r+.14*texture2D(uNoise,vW.zx*.12).g; c*=mix(.66,1.,clamp((e-.1)/.8,0.,1.)); c=mix(c,w*.9,in1(e,-1.,.12,px));
    } else { bool clay=vRc.r>vRc.g*1.35; float st=.5+.5*sin(p.x/(clay?.27:.32)*6.2832); c*=mix(.93,.78+.3*st,1.-smoothstep(.08,.3,px)); }
  }
  else if(F<6.5) c=sd<.72?vec3(.018,.018,.020):vec3(.62,.63,.60); else c=w*(.78+.24*ns);
  diffuseColor.rgb=c; }`,
        femit: 'totalEmissiveRadiance+=vec3(1.,.56,.22)*uDusk*(1.-.5*uNight.w)*lit_*.55;',
      }),
      dark = depthMat(form, {});
    this.groups = [];
    this.all = []; // every plain shape, for their shadows
    const mesh = (g, box) => {
      const m = new THREE.Mesh(g, mat);
      m.customDepthMaterial = dark;
      m.matrixAutoUpdate = false;
      m.name = 'far-house';
      m.layers.enable(2);
      m.renderOrder = -3;
      g.boundingBox = box;
      g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      this.all.push(m);
      return m;
    };
    // corners of the plain house: walls and roof, then the head of the stair, then the tank
    this.cut = [WALLS, WALLS + HEAD, Infinity];
    this.blocks = new Blocks(scene);
    for (const [key, list] of groups) {
      const N = list.reduce((s, [, l]) => s + l.length, 0),
        A = new Float32Array(N * 4),
        B = new Float32Array(N * 4),
        W = new Uint8Array(N * 4),
        R = new Uint8Array(N * 4),
        S = new Uint8Array(N * 4),
        g = new THREE.InstancedBufferGeometry(),
        box = new THREE.Box3(),
        V = new THREE.Vector3();
      let i = 0;
      for (const [k, l] of list) {
        this.at.set(k, [this.groups.length, i, l.length]);
        for (const b of l) {
          const o = b.o || outline(b),
            c = b.o ? { k: 0.5 } : paint(b),
            swap = (o.face === 3 || o.face === 6) && !b.o && b.d > b.w,
            bare = b.o ? 0 : bareOf(b),
            y = baseOf(b),
            [w, d] = swap ? [b.d, b.w] : [b.w, b.d];
          A.set([b.x, y, -b.y, b.r + (swap ? Math.PI / 2 : 0)], i * 4);
          B.set([w, o.h, d, o.ridge], i * 4);
          W.set([...o.wall.map(v => Math.min(v, 255)), o.face], i * 4);
          R.set([...o.roof, (bare === 1 && b.s & 1 ? 3 : bare) * 80], i * 4);
          // shown, what is on the roof, which way the front is, kind of upper floors and a closed shutter
          const up =
            b.t === 'dukan'
              ? c.k < 0.42
                ? 0
                : c.k < 0.66
                  ? 1
                  : c.k < 0.84
                    ? 2
                    : 3
              : b.t === 'ghar'
                ? c.k < 0.62
                  ? 0
                  : 1
                : b.t === 'flats' || b.t === 'arcade'
                  ? 0
                  : b.t === 'clinic'
                    ? 2
                    : 1;
          S.set([1, o.tank + 1 + (o.head + 1) * 4, swap ? 1 : 0, up + (o.shut ? 4 : 0)], i * 4);
          V.set(b.x, y, -b.y);
          box.expandByPoint(V);
          i++;
        }
      }
      for (const n in g0.attributes) g.setAttribute(n, g0.attributes[n]);
      g.setIndex(g0.index);
      g.instanceCount = N;
      g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4));
      g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4));
      g.setAttribute('aW', new THREE.InstancedBufferAttribute(W, 4, true));
      g.setAttribute('aR', new THREE.InstancedBufferAttribute(R, 4, true));
      g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4));
      const m = mesh(g, box.expandByScalar(16));
      this.groups.push(m);
      const b = this.blocks.add(key % 1000, Math.floor(key / 1000), m, d => g.setDrawRange(0, this.cut[d < q.roofs[0] ? 2 : 1]));
      (b.own ||= []).push(g);
    }
    // all houses of a block together, without their tanks
    this.blocks.done(b => {
      const g = new THREE.InstancedBufferGeometry(),
        N = b.own.reduce((s, o) => s + o.instanceCount, 0);
      for (const n in g0.attributes) g.setAttribute(n, g0.attributes[n]);
      g.setIndex(g0.index);
      g.instanceCount = N;
      for (const n of ['aA', 'aB', 'aW', 'aR', 'aS']) {
        const a = b.own[0].attributes[n],
          A = new a.array.constructor(N * 4);
        let o = 0;
        for (const s of b.own) {
          A.set(s.attributes[n].array, o);
          o += s.attributes[n].array.length;
        }
        g.setAttribute(n, new THREE.InstancedBufferAttribute(A, 4, a.normalized));
      }
      b.far = d => g.setDrawRange(0, this.cut[d < q.roofs[1] ? 1 : 0]);
      return mesh(
        g,
        b.own.reduce((box, s) => box.union(s.boundingBox), new THREE.Box3()),
      );
    });
  }
  // from high above, houses far from the middle throw shadows too
  shadows(sky) {
    for (const m of this.all) {
      m.receiveShadow = !!sky;
      m.castShadow = !!sky && sky.reaches(m.geometry.boundingBox);
    }
  }
  hide(k, off) {
    const a = this.at.get(k);
    if (!a) return;
    const s = this.groups[a[0]].geometry.attributes.aS;
    for (let i = a[1]; i < a[1] + a[2]; i++) s.array[i * 4] = off ? 0 : 1;
    s.clearUpdateRanges();
    s.needsUpdate = true;
  }
}
// box with a roof that can be flat or have a ridge, a water tank and the head of a stair.
// aP = part (0-3 walls, 4 5 roof, 6 tank, 7 stair head), 1 at the ridge, place along the wall from its left end (-.5 to .5)
let WALLS = 0,
  HEAD = 0;
function unitHouse() {
  const P = [],
    N = [],
    A = [],
    I = [],
    face = (part, n, pts, ridge = []) => {
      const o = P.length / 3;
      pts.forEach((p, i) => {
        P.push(...p.slice(0, 3));
        N.push(...n);
        A.push(part, ridge[i] || 0, p[3] || 0);
      });
      for (let i = 2; i < pts.length; i++) I.push(o, o + i - 1, o + i);
    },
    h = 0.5;
  face(
    0,
    [0, 0, 1],
    [
      [-h, 0, h, -h],
      [h, 0, h, h],
      [h, 1, h, h],
      [-h, 1, h, -h],
    ],
  );
  face(
    1,
    [1, 0, 0],
    [
      [h, 0, h, -h],
      [h, 0, -h, h],
      [h, 1, -h, h],
      [h, 1, 0, 0],
      [h, 1, h, -h],
    ],
    [0, 0, 0, 1, 0],
  );
  face(
    2,
    [0, 0, -1],
    [
      [h, 0, -h, -h],
      [-h, 0, -h, h],
      [-h, 1, -h, h],
      [h, 1, -h, -h],
    ],
  );
  face(
    3,
    [-1, 0, 0],
    [
      [-h, 0, -h, -h],
      [-h, 0, h, h],
      [-h, 1, h, h],
      [-h, 1, 0, 0],
      [-h, 1, -h, -h],
    ],
    [0, 0, 0, 1, 0],
  );
  face(
    4,
    [0, 1, 0],
    [
      [-h, 1, h],
      [h, 1, h],
      [h, 1, 0],
      [-h, 1, 0],
    ],
    [0, 0, 1, 1],
  );
  face(
    5,
    [0, 1, 0],
    [
      [-h, 1, 0],
      [h, 1, 0],
      [h, 1, -h],
      [-h, 1, -h],
    ],
    [1, 1, 0, 0],
  );
  WALLS = I.length;
  face(
    7,
    [0, 0, 1],
    [
      [-h, 0, h],
      [h, 0, h],
      [h, 1, h],
      [-h, 1, h],
    ],
  );
  face(
    7,
    [1, 0, 0],
    [
      [h, 0, h],
      [h, 0, -h],
      [h, 1, -h],
      [h, 1, h],
    ],
  );
  face(
    7,
    [0, 0, -1],
    [
      [h, 0, -h],
      [-h, 0, -h],
      [-h, 1, -h],
      [h, 1, -h],
    ],
  );
  face(
    7,
    [-1, 0, 0],
    [
      [-h, 0, -h],
      [-h, 0, h],
      [-h, 1, h],
      [-h, 1, -h],
    ],
  );
  face(
    7,
    [0, 1, 0],
    [
      [-h, 1, h],
      [h, 1, h],
      [h, 1, -h],
      [-h, 1, -h],
    ],
  );
  HEAD = I.length - WALLS;
  const n = 7,
    c = (i, r = h) => [Math.sin((i / n) * 6.2832) * r, Math.cos((i / n) * 6.2832) * r];
  for (let i = 0; i < n; i++) {
    const [a, b] = c(i),
      [e, f] = c(i + 1),
      [x, z] = c(i + 0.5, 1);
    face(
      6,
      [x, 0, z],
      [
        [a, 0, b],
        [e, 0, f],
        [e, 0.8, f],
        [a, 0.8, b],
      ],
    );
    face(
      6,
      [x * 0.5, 0.86, z * 0.5],
      [
        [a, 0.8, b],
        [e, 0.8, f],
        [0, 1, 0],
      ],
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('aP', new THREE.Float32BufferAttribute(A, 3));
  g.setIndex(I);
  return g;
}
