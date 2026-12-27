// Land: ground, roads, fields, crops, trees, canal, ponds, poles.
import { THREE, H, U, EXT, patch, depthMat, b64, WATER_Y, depth, HAZE, EDGE } from './core.js';
import { L, Mesher } from './mesher.js';
const { Vector3: V3, Color } = THREE;

/* ---------- the same height formula for shaders ---------- */
const MAP = 'uniform vec4 uMap; vec2 mapUV(vec2 w){ return (w-uMap.xy)/uMap.zw; }',
  HG = `${MAP}
uniform sampler2D tRelief;
float H_(vec2 w){ vec2 p=vec2(w.x,-w.y); vec2 rl=textureLod(tRelief,mapUV(w),0.).rg;
 float h=.55*sin(p.x/71.+1.3)*cos(p.y/93.+.4)+.30*sin((p.x+p.y)/43.+2.1)+.16*sin((p.x-1.7*p.y)/27.); return h*(1.-rl.g)-rl.r*3.; }`;
export { HG };

/* ---------- roads ---------- */
export const onBridge = (r, s, m = 0) => !!r.br && r.br.some(b => s > b[0] - m && s < b[1] + m);
// the divided highway: true on the strip of earth down its middle
export const onMedian = (r, s) => !!r.med && r.med.some(b => s >= b[0] && s <= b[1]);
// the village road is tar at first and sand from the first houses on
// how deep the sand lies on a road at s metres: 0 firm, 1 the wheels sink in
export const deepAt = (r, s) => {
  let d = 0;
  for (const [a, b, k] of r.deep || []) {
    const e = Math.min(1, Math.max(0, Math.min(s - a, b - s) / 6));
    d = Math.max(d, k * e * e * (3 - 2 * e));
  }
  return d;
};
// the shape of deep sand across the road: two ruts, a ridge between them, sand pushed up at the sides
const rut = u =>
  0.055 * Math.exp(-((u / 0.3) ** 2)) - 0.085 * Math.exp(-(((Math.abs(u) - 0.74) / 0.27) ** 2)) + 0.06 * Math.exp(-(((Math.abs(u) - 1.32) / 0.3) ** 2));
export const kindAt = (r, s) => (r.sand && s > r.sand ? 'dirt' : r.k);
const RAISE = { hwy: 0.62, rural: 0.42, village: 0.17, cc: 0.11, lane: 0.075, dirt: 0.08 },
  KIND = { hwy: 0, rural: 1, village: 2, cc: 3, lane: 4, dirt: 5 };
// points come as a start and steps in centimetres
const unroll = r => {
  const d = b64(r.p, Int16Array),
    p = [[r.o[0] / 100, r.o[1] / 100, 0]];
  let [x, y] = r.o;
  for (let i = 0; i < d.length; i += 2) p.push([(x += d[i]) / 100, (y += d[i + 1]) / 100, 0]);
  r.p = p;
};
// height of a speed breaker at s metres along road r
const hump = (r, s) => {
  for (const b of r.hump) if (Math.abs(s - b) < 1.5) return 0.1 * Math.cos(((s - b) / 1.5) * 1.5708) ** 2;
  return 0;
};
export class Roads {
  // bumps: [road, metres along it] of every speed breaker
  constructor(list, bumps = []) {
    list.forEach(r => typeof r.p === 'string' && unroll(r));
    this.list = list;
    this.by = {};
    this.cell = new Map();
    list.forEach((r, ri) => {
      this.by[r.id] = r;
      r.i = ri;
      r.pr = [0, 1, 2, 3, 4, 5][KIND[r.k]];
      const n = r.p.length,
        y = r.p.map(p => H(p[0], p[1]));
      r.y = r.p.map((p, i) => {
        let s = 0,
          w = 0;
        for (let k = -3; k <= 3; k++) {
          const j = Math.min(Math.max(i + k, 0), n - 1),
            g = 4 - Math.abs(k);
          s += y[j] * g;
          w += g;
        }
        return s / w + RAISE[r.k] + p[2];
      });
      // a ring round a circle lies flat
      if (r.loop) r.y.fill(r.y.reduce((a, b) => a + b, 0) / n);
      r.s = [0];
      for (let i = 1; i < n; i++) r.s.push(r.s[i - 1] + Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]));
      r.len = r.s[n - 1];
      for (let i = 0; i < n - 1; i++) {
        const a = r.p[i],
          b = r.p[i + 1],
          m = r.w / 2 + 6;
        for (let X = Math.floor((Math.min(a[0], b[0]) - m) / 24); X <= Math.floor((Math.max(a[0], b[0]) + m) / 24); X++)
          for (let Y = Math.floor((Math.min(a[1], b[1]) - m) / 24); Y <= Math.floor((Math.max(a[1], b[1]) + m) / 24); Y++) {
            const k = X * 4096 + Y;
            this.cell.has(k) || this.cell.set(k, []);
            this.cell.get(k).push([r, i]);
          }
      }
    });
    for (const [id, s] of bumps) (this.by[id].hump = this.by[id].hump || []).push(s);
    // where roads end at a ring: `arms` of the ring, and `rim` on those roads (1 = at the start, 2 = at the end)
    for (const o of list)
      if (o.loop) {
        o.arms = [];
        for (const r of list)
          for (const end of r === o ? [] : [0, 1]) {
            const p = r.p[end ? r.p.length - 1 : 0];
            if (Math.abs(p[0] - o.p[0][0]) + Math.abs(p[1] - o.p[0][1]) > 80) continue;
            const h = this.near(o, p[0], p[1]);
            if (h.d > o.w / 2 + 2) continue;
            o.arms.push({ r, end, at: h.s });
            r.rim = (r.rim || 0) | (end ? 2 : 1);
          }
        // an open crossing without kerbs lies level with the ground round it; its roads rise from there over 130 m
        if (o.bare) {
          const low = RAISE[o.k] - 0.14;
          o.y = o.y.map(y => y - low);
          for (const { r, end } of o.arms)
            r.y = r.y.map((y, i) => {
              const t = Math.min(Math.max(1 - (end ? r.len - r.s[i] : r.s[i]) / 130, 0), 1);
              return y - low * t * t * (3 - 2 * t);
            });
        }
      }
    // side roads meet the bigger road at its height
    const ends = (r, i0, dir) => {
      const p = r.p[i0];
      let best = null;
      for (const [q, i] of this.cell.get(Math.floor(p[0] / 24) * 4096 + Math.floor(p[1] / 24)) || [])
        if (q !== r && (KIND[q.k] < KIND[r.k] || (KIND[q.k] === KIND[r.k] && q.i < r.i))) {
          const h = this.seg(q, i, p[0], p[1]);
          if (h.d < q.w / 2 + 2 && (!best || h.d < best.d)) best = h;
        }
      if (!best) return;
      const d0 = best.y - 0.03 - r.y[i0];
      for (let k = 0; k < r.p.length; k++) {
        const t = 1 - Math.abs(r.s[k] - r.s[i0]) / 22;
        if (t > 0) r.y[k] += d0 * t * t * (3 - 2 * t);
      }
    };
    [...list]
      .sort((a, b) => KIND[a.k] - KIND[b.k] || a.i - b.i)
      .forEach(r => {
        ends(r, 0);
        ends(r, r.p.length - 1);
      });
  }
  near(r, x, y) {
    let b = null;
    for (let i = 0; i < r.p.length - 1; i++) {
      const h = this.seg(r, i, x, y);
      if (!b || h.d < b.d) b = h;
    }
    return b;
  }
  seg(r, i, x, y) {
    const a = r.p[i],
      b = r.p[i + 1],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = dx * dx + dy * dy,
      t = Math.min(Math.max(((x - a[0]) * dx + (y - a[1]) * dy) / l, 0), 1),
      X = a[0] + dx * t,
      Y = a[1] + dy * t,
      m = Math.sqrt(l);
    return {
      r,
      i,
      t,
      d: Math.hypot(x - X, y - Y),
      lat: ((x - a[0]) * dy - (y - a[1]) * dx) / m,
      y: r.y[i] + (r.y[i + 1] - r.y[i]) * t,
      s: r.s[i] + m * t,
      dx: dx / m,
      dy: dy / m,
    };
  }
  at(x, y) {
    // best road under a point
    const c = this.cell.get(Math.floor(x / 24) * 4096 + Math.floor(y / 24));
    if (!c) return null;
    let b = null;
    for (const [r, i] of c) {
      const h = this.seg(r, i, x, y),
        e = h.d - r.w / 2;
      h.e = e;
      // on a road: the better road wins, then the piece whose middle is nearest
      h.q = e < 0.4 ? KIND[r.k] * 0.01 + Math.max(e, 0) + h.d * 1e-4 : e + 1;
      if (e < 3 && (!b || h.q < b.q)) b = h;
    }
    return b;
  }
  ground(x, y) {
    const g = H(x, y),
      h = this.at(x, y);
    if (!h) return { y: g, on: 0, h: null };
    const top = Math.max(h.y, g + 0.02) + (h.r.hump ? hump(h.r, h.s) : 0);
    if (h.e < 0.5) return { y: top, on: 1, h };
    const w = 1.2 + Math.max(1.5, (h.y - g + 0.3) * 2),
      t = Math.min(Math.max((h.e - 0.5) / w, 0), 1);
    return { y: g + (top - g) * (1 - t), on: 0, h };
  }
  pos(r, s, out = {}) {
    s = Math.min(Math.max(s, 0), r.len);
    let a = 0,
      b = r.s.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      r.s[m] <= s ? (a = m) : (b = m);
    }
    const t = (s - r.s[a]) / (r.s[b] - r.s[a]),
      p = r.p[a],
      q = r.p[b],
      m = r.s[b] - r.s[a];
    out.x = p[0] + (q[0] - p[0]) * t;
    out.y = p[1] + (q[1] - p[1]) * t;
    out.h = r.y[a] + (r.y[b] - r.y[a]) * t + (r.hump ? hump(r, s) : 0);
    out.dx = (q[0] - p[0]) / m;
    out.dy = (q[1] - p[1]) / m;
    return out;
  }
}

/* ---------- big blocks for what is far away ---------- */
export const SQ = 320, // side of one square of land
  BIG = 4; // squares along the side of a block
// Far off, all squares of a block are drawn as one plain shape; close by, each square chooses for itself.
export class Blocks {
  constructor(scene) {
    this.scene = scene;
    this.list = new Map();
  }
  // i, j count squares from the south-west corner of the map; pick(d) is called with the distance while the block is close
  add(i, j, mesh, pick) {
    const k = Math.floor(i / BIG) + ',' + Math.floor(j / BIG),
      X = EXT.x0 + i * SQ,
      Y = EXT.y0 + j * SQ,
      b = this.list.get(k) || { parts: [], box: [X, Y, X, Y], open: false };
    this.list.set(k, b);
    b.parts.push({ mesh, pick, box: [X, Y, X + SQ, Y + SQ] });
    b.box = [Math.min(b.box[0], X), Math.min(b.box[1], Y), Math.max(b.box[2], X + SQ), Math.max(b.box[3], Y + SQ)];
    this.scene.add(mesh);
    mesh.visible = false;
    return b;
  }
  // make(block) gives the one shape for the whole block
  done(make) {
    for (const b of this.list.values()) {
      b.whole = make(b);
      this.scene.add(b.whole);
    }
  }
  update(x, y) {
    const gap = ([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d));
    for (const b of this.list.values()) {
      const d = gap(b.box),
        open = d < (b.open ? 440 : 400);
      if (open !== b.open || b.first === undefined) {
        b.first = 1;
        b.open = open;
        b.whole.visible = !open;
        for (const p of b.parts) p.mesh.visible = open;
      }
      if (open) for (const p of b.parts) p.pick?.(gap(p.box));
      else b.far?.(d);
    }
  }
}
// several shapes with the same kinds of numbers per corner put into one
export const merge = list => {
  const g = new THREE.BufferGeometry(),
    first = list[0].attributes,
    n = list.reduce((s, g) => s + g.attributes.position.count, 0),
    I = new (n > 65535 ? Uint32Array : Uint16Array)(list.reduce((s, g) => s + g.index.count, 0));
  for (const k in first) {
    const a = first[k],
      A = new a.array.constructor(n * a.itemSize);
    let o = 0;
    for (const h of list) {
      A.set(h.attributes[k].array.subarray(0, h.attributes.position.count * a.itemSize), o);
      o += h.attributes.position.count * a.itemSize;
    }
    g.setAttribute(k, new THREE.BufferAttribute(A, a.itemSize, a.normalized));
  }
  let o = 0,
    c = 0;
  for (const h of list) {
    for (let i = 0; i < h.index.count; i++) I[o++] = h.index.array[i] + c;
    c += h.attributes.position.count;
  }
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.computeBoundingSphere();
  return g;
};

/* ---------- ground + road material ---------- */
export function groundMaterial(road, lite) {
  const fr = `precision highp sampler2DArray; uniform sampler2D tGround,tMask,uNoise,tTop,tRelief; uniform vec4 uTop; float gAO; uniform sampler2DArray tSurf,tSurfN; ${road ? 'varying vec4 vR; varying float vLift;' : ''} ${MAP} vec3 gN; vec2 gUV; float gRo;
    vec3 det(vec2 p,float l,vec3 mean){ vec2 u=p/2.7,v=vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8)/9.1; vec3 a=texture(tSurf,vec3(u,l)).rgb,b=texture(tSurf,vec3(v,l)).rgb; return mix(a,b,.42)/mean; }`;
  const fm = `vec2 P=vW.xz; vec2 mp=mapUV(P); vec4 ns=texture2D(uNoise,P*.021),nf=texture2D(uNoise,P*.137); vec3 mac=texture2D(tGround,mp).rgb; float D=distance(vW,cameraPosition); float rl_=texture2D(tRelief,mp).r; mac=mix(mac,vec3(.36,.265,.16)*(.85+.3*ns.b),smoothstep(.08,.16,rl_)*smoothstep(-.9,-.25,vW.y+.6)); // the bank is sand, not pond
    float id=floor(texture2D(tMask,mp+(nf.rg-.5)*.0007).r*255.+.5); float l=14.; vec3 mean=vec3(.552,.392,.231); bool crop=(id>.5&&id<5.5)||(id>7.5&&id<8.5); bool town=id>10.5; if(crop){ l=15.; mean=vec3(.342,.209,.112); } else if(id>5.5&&id<6.5){ l=17.; mean=vec3(.305,.188,.102); } else if((id>6.5&&id<7.5)||(id>8.5&&id<9.5&&ns.r>.56)){ l=16.; mean=vec3(.413,.314,.162); }
    if(crop) mac=mix(vec3(.335,.225,.135)*(.80+.45*ns.b),mac,smoothstep(16.,44.,D));
    // ploughed land: the furrows wear away in places and run out towards the edge of the field
    float fu=1.; if(id>5.5&&id<6.5){ fu=.12+.62*smoothstep(.22,.62,ns.b); ${lite ? '' : 'vec2 e_=mapUV(vec2(1.5,1.1))-mapUV(vec2(0.)); fu*=1.-.45*(step(.5,abs(floor(texture2D(tMask,mp+e_).r*255.+.5)-6.))+step(.5,abs(floor(texture2D(tMask,mp-e_).r*255.+.5)-6.)));'} }
    vec3 dt=det(P,l,mean); vec3 alb=mac*mix(vec3(1.),dt,.92*fu); alb*=.90+.22*nf.b; if(town){ alb=mix(alb,alb*vec3(.86,.88,.92),smoothstep(.35,.7,ns.g)); ${lite ? '' : 'alb*=mix(vec3(1.),texture(tSurf,vec3(P/1.7,13.)).rgb/vec3(.162,.153,.142),.42*(1.-smoothstep(12.,40.,D)));'} } gUV=P/2.7; gN=texture(tSurfN,vec3(gUV,l)).xyz; gRo=gN.z; gN=vec3(gN.x*2.-1.,1.-gN.y*2.,1.); float bs=town?.62:1.5*fu;
    ${
      lite
        ? ''
        : `if(id>10.5&&id<11.5){ // open ground: the prints of feet and hooves, and bits of litter
      float n_=1.-smoothstep(7.,32.,D); if(n_>0.){ float pr=0.; vec2 tl=vec2(0.);
        for(int i=0;i<4;i++){ float f=float(i); vec2 g=P*mat2(.8,.6,-.6,.8)*(1.5+.55*f)+f*7.31+(ns.rg-.5)*1.4,c=mod(floor(g),97.); vec2 h=fract(sin(vec2(dot(c,vec2(12.9898,78.233)),dot(c,vec2(39.346,11.135)))+f*5.1)*437.585); vec2 q=fract(g)-.5-(h-.5)*.55; float a=h.x*6.28,ca=cos(a),sa=sin(a); vec2 w=vec2(q.x*ca+q.y*sa,q.y*ca-q.x*sa)/vec2(.15+.07*h.y,.24); float k=exp(-dot(w,w)*1.6)*(.35+.65*h.y); k*=1.-smoothstep(.3,.5,max(abs(q.x),abs(q.y))); pr+=k; tl+=q*k*(3.6-.4*f); }
        alb*=1.+(.10-.20*pr)*n_; gN.xy+=tl*n_*vec2(1.,-1.)*.75;
        float gr=smoothstep(.56,.74,texture2D(uNoise,P*.043).g*.6+ns.g*.4); alb=mix(alb,alb*vec3(.80,.84,.62),gr*.6);
        vec2 g=P*1.3+3.7,c=mod(floor(g),89.); vec2 h=fract(sin(vec2(dot(c,vec2(26.65,9.373)),dot(c,vec2(17.41,61.17))))*437.585); if(h.x>.80-.25*smoothstep(.45,.7,ns.g)){ vec2 q=fract(g)-.5-(h.yx-.5)*.7; float a=h.y*40.,ca=cos(a),sa=sin(a); vec2 w=abs(vec2(q.x*ca+q.y*sa,q.y*ca-q.x*sa)); float t=step(w.x,.03+.07*h.y)*step(w.y,.02+.05*fract(h.y*7.)); float u=fract(h.y*13.); vec3 col=u<.55?vec3(.72,.69,.64):u<.68?vec3(.20,.36,.58):u<.78?vec3(.58,.16,.13):u<.86?vec3(.70,.55,.15):vec3(.22,.15,.10); alb=mix(alb,col,t*.85*n_); } } }`
    }
    ${
      road
        ? `{ float k=floor(vR.w+.5),u=vR.x,au=abs(u),hw=vR.z,v=vR.y; if(k<5.5){ float sh=(1.-smoothstep(hw+.5,hw+2.2,au))*smoothstep(.0,.12,vLift+(ns.a-.5)*.05); vec3 sm_=mix(vec3(.505,.355,.212),mac,k<.5?smoothstep(0.,.25,-vR.w):0.)*(.82+.36*ns.b); alb=mix(alb,sm_*mix(vec3(1.),${lite ? 'dt' : 'det(P,14.,vec3(.552,.392,.231))'},.92)*(.90+.22*nf.b),sh); } float rg=k<.5?.14:k<1.5?.55:k<2.5?.7:k<3.5?.30:1.1; float ba=k<.5?clamp(-vR.w/.45,0.,1.):0.; float on=1.-smoothstep(-.16-1.1*ba,.16+.5*ba,au-hw+((nf.r-.5)*.9+(ns.g-.5)*.9)*(rg+1.3*ba)); if(k>5.5) on=0.;
      vec2 ru=vec2(u,v); vec4 rn=texture2D(uNoise,ru*vec2(.11,.017)),rf=texture2D(uNoise,ru*.31); vec3 c; vec3 bn; vec3 sand=vec3(.56,.41,.26);
      if(k<2.5){ vec2 q=ru/3.; c=texture(tSurf,vec3(q,13.)).rgb; bn=texture(tSurfN,vec3(q,13.)).xyz; c*=k<.5?.80:k<1.5?1.05:1.18; c*=.86+.30*rn.g; float dv=step(.1,vR.w)*step(vR.w,.4),mid=(hw+1.2)*.5; float lane=k<.5?(dv>.5?abs(abs(au-mid)-1.8):abs(au-2.4)):au; float tr=exp(-pow((abs(lane-.0)-.80)/.30,2.)); c*=1.-.13*tr*(.6+.6*rn.r)*(1.-ba); float pt=smoothstep(.70,.73,texture2D(uNoise,vec2(u*.10,v*.045)).b)*(k<.5?.25:1.); c=mix(c,c*vec3(.70,.70,.72),pt*.7);
        float du=smoothstep(hw-1.25,hw+.1,au+(rf.r-.5)*1.1)*(k<.5?.45:.75)+(k>.5?.22:.05)*smoothstep(.5,.8,rf.g)*(1.-tr*.7); c=mix(c,sand*(.8+.4*rf.b),clamp(du,0.,.92));
        if(k<.5){ float w=smoothstep(.22,.50,rf.r+.25); float m=step(dv>.5?abs(au-mid):au,.065)*step(mod(v,9.),3.)+step(abs(au-(hw-.32)),.06); c=mix(c,vec3(.72,.72,.68),m*w*.88*(1.-smoothstep(0.,.45,ba)));
          // worn: no lines, no lanes, one sheet of tar under fine dust, thicker in some places and swept thin where most wheels pass
          if(ba>.004){ vec4 wn=texture2D(uNoise,P*.0125+.37),wf=texture2D(uNoise,P*.23); vec3 ta=mix(texture(tSurf,vec3(P/3.,13.)).rgb,texture(tSurf,vec3(P.yx/.9,13.)).rgb,.6); float gr=clamp(ta.g/.153-1.,-.7,1.2); // the stones of the tar show through the dust
 vec3 cw=mix(vec3(.150,.140,.128),ta*.92,.62)*(.88+.24*wn.r); float th=wn.b+(wf.r-.5)*.34+(wn.g-.5)*.3; vec4 wg=texture2D(uNoise,P*1.9); cw=mix(cw,vec3(.385,.30,.213)*(.80+.40*wf.b)*(.86+.28*wg.r),clamp(.36+.34*smoothstep(.36,.80,th)-.30*gr,.05,.85)); cw*=1.+.20*gr; c=mix(c,cw,smoothstep(0.,.75,ba)); } }
        else if(k<1.5) c=mix(c,vec3(.70,.69,.64),step(au,.05)*step(mod(v,9.),3.)*smoothstep(.30,.62,rf.r+.2)*.36); }
      else if(k<3.5){ vec2 q=ru/1.16; c=texture(tSurf,vec3(q,12.)).rgb*(.92+.25*rn.g); bn=texture(tSurfN,vec3(q,12.)).xyz; c=mix(c,sand*(.85+.3*rf.b),clamp(.18+.75*smoothstep(.45,.75,rf.g)*.6+.5*smoothstep(hw-.6,hw+.1,au),0.,.85)); }
      else { vec2 q=ru/2.6; c=texture(tSurf,vec3(q,14.)).rgb*(k<4.5?1.06:1.)*(.9+.2*rn.g); bn=texture(tSurfN,vec3(q,14.)).xyz; float tr=exp(-pow((au-.74)/.30,2.)); c*=mix(1.,1.10,tr); float dp=k>4.5?clamp((vR.w-5.)*2.5,0.,1.):0.; if(k>4.5){ float gs=(1.-smoothstep(.15,.42,au+(rf.r-.5)*.5)); c=mix(c,vec3(.36,.30,.15)*(.7+.6*rf.g),gs*.55*(1.-dp)); } bn=mix(bn,vec3(.5,.5,.9),tr*.7*(1.-dp));
        if(dp>.01){ // deep and loose: pale, churned by wheels and hooves
          vec2 q1=ru*vec2(.47,.33),q2=ru*vec2(1.31,1.07); vec2 e_=vec2(.012,0.); float h0=texture2D(uNoise,q1).r+.45*texture2D(uNoise,q2).g; vec2 g_=vec2(texture2D(uNoise,q1+e_.xy).r+.45*texture2D(uNoise,q2+e_.xy*2.).g-h0,texture2D(uNoise,q1+e_.yx).r+.45*texture2D(uNoise,q2+e_.yx*2.).g-h0);
          c=mix(c,vec3(.625,.475,.315)*(.80+.34*h0),dp*.72); c*=1.-dp*(.13*exp(-pow((au-.74)/.20,2.))+.16*smoothstep(.95,.55,h0)); bn.xy=mix(bn.xy,clamp(vec2(.5)+g_*vec2(-2.6,2.6),0.,1.),dp*.8*(1.-smoothstep(14.,50.,D))); }
        // tyre marks: thin ones of motorbikes that wander, and a tractor's pair with its lugs
        float nr=1.-smoothstep(9.,42.,D); if(nr>0.){ float fw=max(fwidth(u),.004),tk=0.; for(int i=0;i<4;i++){ float f=float(i); vec4 w=texture2D(uNoise,vec2(v*.0062+f*.37,f*.173+.05)); float o=(w.r-.5)*hw*2.6+(f-1.5)*hw*.34,d=abs(u-o); tk+=(1.-smoothstep(.030,.045+fw,d))*(.55+.45*smoothstep(.3,.7,abs(fract(v*11.+d*16.)-.5)*2.))*smoothstep(.36,.52,w.b)*.8; }
          float o=(texture2D(uNoise,vec2(v*.0035,.71)).g-.5)*hw*1.2,d=abs(abs(u-o)-.62),tw=1.-smoothstep(.12,.15+fw,d); float lg=smoothstep(.25,.6,abs(fract(v*5.2+d*3.4)-.5)*2.); tk+=tw*(.35+.65*lg)*smoothstep(.40,.58,texture2D(uNoise,vec2(v*.011,.33)).a)*.9; tk*=nr*(.55+.6*rf.b)*(1.-.45*dp); c*=1.-.30*min(tk,1.); bn.xy=mix(bn.xy,vec2(.5+.18*sign(fract(v*5.2)-.5),.5),min(tk,1.)*.5); } }
      alb=mix(alb,c,on); gN=mix(gN,vec3(bn.x*2.-1.,1.-bn.y*2.,1.),on); gUV=mix(gUV,ru/3.,step(.5,on)); }`
        : ''
    }
    { float up=vW.y-(${WATER_Y.toFixed(2)})+(nf.r-.5)*.12; if(up<.45){ float we=step(.02,rl_)*(1.-smoothstep(.02,.34,up)); alb*=1.-we*vec3(.42,.45,.49); gN.xy*=1.-.6*we; } } // wet sand at the water's edge
    diffuseColor.rgb=alb; gN.xy*=1.-smoothstep(18.,70.,D);
    // shade beside walls and under roofs, from a picture of the village seen from above
    gAO=1.; if(uTop.w>0.){ vec2 tp=vec2(P.x-uTop.x,uTop.y-P.y)*uTop.z; float ed=max(abs(tp.x-.5),abs(tp.y-.5)); if(ed<.5) gAO=1.-(textureLod(tTop,tp,uTop.w-.4).r*.34+textureLod(tTop,tp,uTop.w+1.2).r*.36)*(1.-smoothstep(.42,.5,ed)); }`;
  const h = {
    key: road ? 'road' : 'land',
    vpars: road ? 'attribute vec4 aR; varying vec4 vR; varying float vLift;' + HG : '',
    vbegin: road ? 'vR=aR; vLift=position.y-H_(position.xz);' : '',
    fpars: fr,
    fmap: fm,
    fnormal:
      (road ? 'if(vR.w<5.5) normal=normalize(mix((viewMatrix*vec4(0.,1.,0.,0.)).xyz,normal,smoothstep(.0,.16,vLift)));' : '') +
      'normal=bump(normal,-vViewPosition,vW.xz,vec3(gN.xy*bs,1.));',
    flight: 'reflectedLight.indirectDiffuse*=gAO; reflectedLight.directDiffuse*=mix(1.,gAO,.25);',
    fend: road
      ? 'if(vR.w<2.5){ vec3 V_=normalize(vW-cameraPosition),R_=reflect(V_,vec3(0.,1.,0.)); float g_=pow(max(dot(R_,uSun),0.),18.)*.35*(1.-uDusk); gl_FragColor.rgb+=hazeCol(uSun)*g_*.16*pow(1.-max(-V_.y,0.),6.); }'
      : '',
  };
  return patch(new THREE.MeshLambertMaterial(), h);
}
const lay = (g, o) => {
  const m = new THREE.Mesh(g, o);
  m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  return m;
};

export function buildLand(scene, lite, waters) {
  // ground in squares: few points when far, many close by, twice as many round a pond so that its shore keeps its shape
  const mat = groundMaterial(false, lite),
    G = new Blocks(scene),
    S = SQ,
    na = Math.ceil(EXT.w / S),
    nb = Math.ceil(EXT.h / S),
    box = waters.map(w => [0, 1].map(k => [Math.min(...w.p.map(p => p[k])) - 12, Math.max(...w.p.map(p => p[k])) + 12])),
    index = {};
  let left = 0;
  const idx = N => {
    if (index[N]) return index[N];
    const I = [],
      n = N + 1,
      e = [i => i, i => N * n + (N - i), i => (N - i) * n, i => i * n + N];
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const a = j * n + i;
        I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    // a skirt hangs from every edge, so no gap shows next to a plainer square
    e.forEach((f, k) => {
      for (let i = 0; i < N; i++) {
        const a = f(i),
          b = f(i + 1),
          c = n * n + k * n + i;
        I.push(a, b, c, b, c + 1, c);
      }
    });
    return (index[N] = new THREE.Uint16BufferAttribute(I, 1));
  };
  const make = (x0, z0, N) => {
    const n = N + 1,
      P = new Float32Array((n * n + 4 * n) * 3),
      Q = new Int8Array((n * n + 4 * n) * 4),
      e = 1.5;
    let o = 0;
    const put = (x, z, dy) => {
      const nx = H(x - e, -z) - H(x + e, -z),
        nz = H(x, -z + e) - H(x, -z - e),
        m = Math.hypot(nx, 2 * e, nz);
      P[o * 3] = x;
      P[o * 3 + 1] = H(x, -z) - dy;
      P[o * 3 + 2] = z;
      Q[o * 4] = (nx / m) * 127;
      Q[o * 4 + 1] = ((2 * e) / m) * 127;
      Q[o * 4 + 2] = (nz / m) * 127;
      o++;
    };
    const d = S / N;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) put(x0 + i * d, z0 + j * d, 0);
    for (let i = 0; i <= N; i++) put(x0 + i * d, z0, 1.2);
    for (let i = 0; i <= N; i++) put(x0 + S - i * d, z0 + S, 1.2);
    for (let i = 0; i <= N; i++) put(x0, z0 + S - i * d, 1.2);
    for (let i = 0; i <= N; i++) put(x0 + S, z0 + i * d, 1.2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Q, 4, true));
    g.setIndex(idx(N));
    g.computeBoundingSphere();
    return g;
  };
  for (let a = 0; a < na; a++)
    for (let b = 0; b < nb; b++) {
      const x0 = EXT.x0 + a * S,
        z0 = -EXT.y1 + b * S,
        wet = box.some(([X, Y]) => X[0] < x0 + S && X[1] > x0 && Y[0] < -z0 && Y[1] > -z0 - S),
        m = lay(make(x0, z0, wet ? 40 : 16), mat);
      m.name = 'land';
      m.renderOrder = 7;
      const u = { c: m.geometry, f: null };
      const pick = d => {
        if (d < 110) {
          if (!u.f && left-- > 0) u.f = make(x0, z0, wet ? 80 : 40);
          m.geometry = u.f || u.c;
        } else {
          m.geometry = u.c;
          if (u.f && d > 380) {
            u.f.dispose();
            u.f = null;
          }
        }
      };
      pick.wet = wet;
      pick.at = [x0, z0];
      G.add(a, nb - 1 - b, m, pick);
    }
  G.done(b => {
    const m = lay(merge(b.parts.map(p => (lite && !p.pick.wet ? make(...p.pick.at, 8) : p.mesh.geometry))), mat);
    m.name = 'land';
    m.renderOrder = 7;
    return m;
  });
  const R = 9000,
    far = new THREE.BufferGeometry(),
    r0 = EXT.x0,
    r1 = EXT.x1,
    z0 = -EXT.y1,
    z1 = -EXT.y0,
    y = -0.9,
    P = [],
    q = (a, b, c, d) => P.push(a, y, b, a, y, d, c, y, b, c, y, b, a, y, d, c, y, d);
  q(r0 - R, z0 - R, r1 + R, z0 + 6);
  q(r0 - R, z1 - 6, r1 + R, z1 + R);
  q(r0 - R, z0, r0 + 6, z1);
  q(r1 - 6, z0, r1 + R, z1);
  far.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  far.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      P.map((_, i) => +(i % 3 === 1)),
      3,
    ),
  );
  {
    const m = lay(far, mat);
    m.renderOrder = 8;
    m.frustumCulled = false;
    scene.add(m);
  }
  return {
    mat,
    update(c, all) {
      left = all ? 99 : 1;
      G.update(c.x, -c.z);
    },
  };
}

export function buildRoads(scene, roads, canals, lite) {
  const mat = groundMaterial(true, lite);
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -1;
  mat.polygonOffsetUnits = -1;
  const squares = new Map(),
    shape = ({ P, N, R, I }) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N), 4, true));
      g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 4));
      g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    };
  // plain = the outline seen from far away
  const strip = (pts, k, hw, sect, plain, loop) => {
    band(pts, k, hw, sect, 0, loop);
    band(pts, k, hw, plain || sect, 1, loop);
  };
  const band = (pts, k, hw, sect, far, loop) => {
    const last = pts.length - 1,
      by = i => pts[loop ? (i + last) % last : Math.min(Math.max(i, 0), last)];
    // pts:[x,y,height,s]; cut into pieces, and all pieces in one square of the map make one mesh
    for (let a = 0; a < pts.length - 1; a += 24) {
      const seg = pts.slice(a, a + 25),
        i = Math.min(Math.max(Math.floor((seg[0][0] - EXT.x0) / SQ), 0), Math.ceil(EXT.w / SQ) - 1),
        j = Math.min(Math.max(Math.floor((seg[0][1] - EXT.y0) / SQ), 0), Math.ceil(EXT.h / SQ) - 1),
        key = i + ',' + j,
        m = sect(seg[0]).length;
      squares.has(key) || squares.set(key, { i, j, two: [0, 1].map(() => ({ P: [], N: [], R: [], I: [] })) });
      const { P, N, R, I } = squares.get(key).two[far],
        o0 = P.length / 3;
      seg.forEach((p, i) => {
        const A = by(a + i - 1),
          B = by(a + i + 1),
          dx = B[0] - A[0],
          dy = B[1] - A[1],
          l = Math.hypot(dx, dy) || 1,
          nx = dy / l,
          ny = -dx / l,
          C = sect(p, nx, ny).map(([u, y]) => [p[0] + nx * u, y, -(p[1] + ny * u), u]);
        C.forEach((c, j) => {
          const E = C[Math.max(j - 1, 0)],
            F = C[Math.min(j + 1, m - 1)],
            du = F[3] - E[3],
            dh = F[1] - E[1],
            q = Math.hypot(du, dh);
          P.push(c[0], c[1], c[2]);
          N.push((-dh / q) * nx * 127, (du / q) * 127, (dh / q) * ny * 127, 0);
          R.push(c[3], p[3], p[5] ?? hw, (p[6] ?? k) + (p[7] || 0) * 0.4);
        });
      });
      for (let i = 0; i < seg.length - 1; i++)
        for (let j = 0; j < m - 1; j++) {
          const o = o0 + i * m + j;
          I.push(o, o + 1, o + m, o + 1, o + m + 1, o + m);
        }
    }
  };
  // an open crossing without lines (`bare`): its tar is worn and dusty, and so are the roads that end there, less and less over 130 m;
  // on the last 55 m they get wider
  const dusty = new Map(roads.list.filter(r => r.bare).flatMap(o => o.arms.map(a => [a.r, a.end])));
  const worn = (r, s, reach = 130) => {
    if (r.bare) return 1;
    if (!dusty.has(r)) return 0;
    const t = Math.min(Math.max(1 - (dusty.get(r) ? r.len - s : s) / reach, 0), 1);
    return t * t * (3 - 2 * t);
  };
  const pieces = roads.list.flatMap(r => {
    const m = r.sand ? r.s.findIndex(s => s >= r.sand) : r.p.length - 1;
    return [[r, r.k, 0, m], ...(r.sand ? [[r, 'dirt', m, r.p.length - 1]] : [])];
  });
  for (const [r, kind, i0, i1] of pieces) {
    const k = KIND[kind],
      half = r.w / 2,
      cam = k < 3 ? 0.05 : 0.02,
      lift = (6 - KIND[r.k]) * 0.006 + (r.loop ? 0.014 : 0),
      // what the shader reads: 0.25 = highway with two halves, 0 to -0.45 = more and more worn, else the kind of road
      look = s => (k ? k : worn(r, s) ? -0.45 * worn(r, s) : r.med && s > r.med[0][0] - 1 && s < r.med[r.med.length - 1][1] + 1 ? 0.25 : 0),
      // roads widen where they run into an open crossing
      line = r.p
        .map((p, i) => [
          p[0],
          p[1],
          r.y[i] + lift,
          r.s[i],
          onBridge(r, r.s[i]),
          half + (r.loop ? 0 : 4 * worn(r, r.s[i], 55) ** 2),
          look(r.s[i]),
          deepAt(r, r.s[i]),
        ])
        .slice(i0, i1 + 1);
    // where nothing as big goes on, the road runs out in a round, ragged end
    for (const e of [0, 1]) {
      const n = line.length - 1,
        p = line[e ? n : 0],
        q = line[e ? n - 1 : 1],
        l = Math.hypot(p[0] - q[0], p[1] - q[1]),
        L = Math.min(half * 0.95, l * 0.8, 2.6);
      if (
        r.sand ||
        r.loop ||
        (roads.cell.get(Math.floor(p[0] / 24) * 4096 + Math.floor(p[1] / 24)) || []).some(
          ([o, i]) => o !== r && KIND[o.k] <= KIND[r.k] && roads.seg(o, i, p[0], p[1]).d < o.w / 2 + 1.5,
        )
      )
        continue;
      const cap = [0, 0.4, 0.72, 0.92, 1].map(t => {
        const f = 1 - (L / l) * (1 - t);
        return [
          q[0] + (p[0] - q[0]) * f,
          q[1] + (p[1] - q[1]) * f,
          q[2] + (p[2] - q[2]) * f,
          q[3] + (p[3] - q[3]) * f,
          p[4],
          half * Math.max(Math.sqrt(1 - t * t), 0.06),
          p[6],
        ];
      });
      e ? line.splice(n, 1, ...cap) : line.splice(0, 1, ...cap.reverse());
    }
    strip(
      line,
      k,
      half,
      (p, nx = 0, ny = 0) => {
        const g = u => H(p[0] + nx * u, p[1] + ny * u),
          hw = p[5];
        if (p[4]) return [-hw - 0.55, -hw - 0.5, -hw * 0.55, 0, hw * 0.55, hw + 0.5, hw + 0.55].map((u, i) => [u, p[2] - (i % 6 ? 0 : 0.35)]);
        const e = hw + 0.9 + Math.max(1.4, (p[2] - g(0) + 0.25) * 2),
          Q = [
            [-e, 0],
            [-hw - 0.9, 1],
            [-hw * 0.55, 1],
            [0, 1],
            [hw * 0.55, 1],
            [hw + 0.9, 1],
            [e, 0],
          ];
        if (r.deep) Q.splice(2, 3, ...[-1.3, -0.96, -0.74, -0.5, -0.24, 0, 0.24, 0.5, 0.74, 0.96, 1.3].map(u => [u, 1]));
        const dp = p[7] ? p[7] * (0.85 + 0.3 * Math.sin(p[3] * 0.41) * Math.sin(p[3] * 0.17 + 1)) : 0;
        return Q.map(([u, t]) => [
          u,
          t
            ? dp * rut(u) + Math.max(p[2] - cam * Math.pow(Math.abs(u) / hw, 2) * (Math.abs(u) > hw ? 1.6 : 1), g(u) + 0.03)
            : g(u) - (depth(p[0] + nx * u * 2, p[1] + ny * u * 2) > 0 ? 0.9 : 0.22),
        ]);
      },
      p => [-1, 1].map(q => [q * (Math.max(half, p[5]) + 0.9), p[2] + 0.12]),
      r.loop,
    );
  }
  // canal: earth banks outside, concrete lining inside, water between
  const M = new Mesher();
  M.dust = false;
  const wp = [],
    wi = [];
  for (const { p: canal, hw } of canals) {
    let s = 0;
    const C = canal.map((p, i) => {
        if (i) s += Math.hypot(p[0] - canal[i - 1][0], p[1] - canal[i - 1][1]);
        return [p[0], p[1], 0, s];
      }),
      top = 2.95;
    for (const q of [1, -1])
      strip(q > 0 ? C : [...C].reverse().map(p => [p[0], p[1], 0, s - p[3]]), 6, 1, (p, nx = 0, ny = 0) => {
        const g = u => H(p[0] + nx * u, p[1] + ny * u);
        return [
          [hw - 0.2, H(p[0], p[1]) + top],
          [hw, g(hw) + top],
          [hw + 6.4, g(hw + 6) + top],
          [hw + 12.6, g(hw + 12.6) - 0.25],
        ];
      });
    const W = [],
      tall = canal.length;
    for (let i = 0; i < tall; i++) {
      const A = canal[Math.max(i - 1, 0)],
        B = canal[Math.min(i + 1, tall - 1)],
        l = Math.hypot(B[0] - A[0], B[1] - A[1]),
        nx = (B[1] - A[1]) / l,
        ny = -(B[0] - A[0]) / l,
        p = canal[i],
        y = H(p[0], p[1]);
      W.push({ nx, ny, y });
    }
    const at = (i, u, y) => [canal[i][0] + W[i].nx * u, W[i].y + y, -(canal[i][1] + W[i].ny * u)];
    for (let i = 0; i < tall - 1; i++)
      for (const q of [1, -1]) {
        const a = at(i, q * (hw + 0.05), top + 0.03),
          b = at(i + 1, q * (hw + 0.05), top + 0.03),
          c = at(i + 1, q * (hw - 5), 0.3),
          d = at(i, q * (hw - 5), 0.3);
        q > 0
          ? M.quad(d, c, b, a, L.concrete, [236, 232, 222], [0.55, 0.55, 1, 1], { u: i * 3 })
          : M.quad(c, d, a, b, L.concrete, [236, 232, 222], [0.55, 0.55, 1, 1], { u: i * 3 });
        const e = at(i, q * (hw + 0.5), top + 0.1),
          f = at(i + 1, q * (hw + 0.5), top + 0.1),
          a2 = at(i, q * (hw + 0.05), top + 0.1),
          b2 = at(i + 1, q * (hw + 0.05), top + 0.1);
        q > 0 ? M.quad(a2, b2, f, e, L.concrete, [236, 232, 222]) : M.quad(b2, a2, e, f, L.concrete, [236, 232, 222]);
        q > 0 ? M.quad(a, b, b2, a2, L.concrete) : M.quad(b, a, a2, b2, L.concrete);
        q > 0
          ? M.quad(at(i + 1, hw + 0.5, top - 0.1), at(i, hw + 0.5, top - 0.1), e, f, L.concrete)
          : M.quad(at(i, -hw - 0.5, top - 0.1), at(i + 1, -hw - 0.5, top - 0.1), f, e, L.concrete);
      }
    const w0 = wp.length / 3;
    for (let i = 0; i < tall; i++) {
      wp.push(...at(i, -hw + 2.1, 1.62), ...at(i, hw - 2.1, 1.62));
      if (i) {
        const o = w0 + i * 2;
        wi.push(o - 2, o - 1, o, o - 1, o + 1, o);
      }
    }
  }
  const B = new Blocks(scene),
    put = g => {
      const o = lay(g, mat);
      o.name = 'road';
      o.renderOrder = 6;
      return o;
    };
  for (const { i, j, two } of squares.values()) {
    const [near, plain] = two.map(shape),
      o = put(near),
      b = B.add(i, j, o, d => (o.geometry = d < 300 ? near : plain));
    (b.plain ||= []).push(plain);
  }
  B.done(b => put(merge(b.plain)));
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
  wg.setIndex(wi);
  wg.computeBoundingSphere();
  return { mat, lining: M, water: wg, update: (x, y) => B.update(x, y) };
}

export function waterMaterial(pond) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uFlow: { value: new THREE.Vector2(0.02, 0.05) }, uDeep: { value: new Color(0.055, 0.085, 0.07) } },
    fog: false,
    defines: pond ? { POND: 1 } : {},
    transparent: !!pond, // thin water at the shore lets the sand show through
    side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vW; uniform sampler2D uNoise,tMirror; uniform mat4 uMirM; uniform float uMirOn; uniform vec2 uFlow; uniform vec3 uDeep,uSkyUp; ${HAZE} ${HG}
    void main(){ vec2 p=vW.xz; vec3 V=vW-cameraPosition; float D=length(V); V/=D; vec2 f=uFlow*uTime; vec2 a=texture2D(uNoise,p*.09+f).rg-.5,b=texture2D(uNoise,p*.31-f*1.7).gb-.5,c=texture2D(uNoise,p*1.1+f*2.3).br-.5; vec2 g=(a*.5+b*.35+c*.25)*mix(.30,.06,smoothstep(10.,220.,D)); vec3 N=normalize(vec3(g.x,1.,g.y)); float nv=max(dot(-V,N),0.); float F=.03+.97*pow(1.-nv,5.); vec3 R=reflect(V,N); R.y=abs(R.y);
      vec3 sky=mix(hazeCol(R),uSkyUp,smoothstep(0.,.75,R.y)); vec3 dp=uDeep*(uFog[0]+uSkyUp)*1.6;
      #ifdef POND
      float wd=${WATER_Y.toFixed(2)}-H_(p); float sh=1.-smoothstep(.0,.75,wd+(b.x+c.x)*.25); dp=mix(dp,vec3(.27,.19,.105)*(uFog[0]*.8+uSkyUp*.5+hazeCol(uSun)*.25),sh*.8);
      if(uMirOn>.5){ vec4 q=uMirM*vec4(vW,1.); vec2 u=q.xy/q.w; vec3 r=(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz; vec2 o=vec2(r.x*.05,r.z*.11+r.x*.03); sky=texture2D(tMirror,clamp(u+o,.002,.998)).rgb*.6+texture2D(tMirror,clamp(u+o*1.9+vec2(0.,.004),.002,.998)).rgb*.4; F=max(F,.05)*1.12; }
      else { float az=atan(R.x,R.z),tl=texture2D(uNoise,vec2(az*1.9,.37)).r*.6+texture2D(uNoise,vec2(az*7.,.61)).g*.4; sky=mix(sky,hazeCol(R)*vec3(.30,.36,.25),(1.-smoothstep(.2,1.,R.y/(.035+.10*tl)))*.62); }
      F*=1.-.35*sh;
      #endif
      vec3 col=mix(dp,sky,clamp(F+.06,0.,1.));
      #ifdef POND
      // green scum: small patches that gather in some parts of the pond, soft from far off
      float w=smoothstep(60.,300.,D),sc=smoothstep(.50-.12*w,.66+.16*w,texture2D(uNoise,p*.017+.2).g+.25*b.r+(texture2D(uNoise,p.yx*.0037+.6).r-.5)*1.1); col=mix(col,vec3(.085,.115,.035)*(uFog[0]+uSkyUp)*(.8+.5*c.r),sc*(.5-.15*w)*(1.-sh));
      #endif
      float s=max(dot(R,uSun),0.); col+=hazeCol(uSun)*(pow(s,420.)*6.+pow(s,60.)*.25)*(1.-uDusk*.8);
      float al=1.;
      #ifdef POND
      al=smoothstep(-.02,.22,wd+(c.x+b.y)*.10);
      #endif
      gl_FragColor=vec4(applyHaze(col,vW),al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}
// the same outline, d metres further out
function wider(P, d) {
  const n = P.length,
    turn = Math.sign(P.reduce((s, p, i) => s + p[0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * p[1], 0));
  return P.map((p, i) => {
    const a = P[(i + n - 1) % n],
      b = P[(i + 1) % n],
      u = [p[1] - a[1], a[0] - p[0]],
      v = [b[1] - p[1], p[0] - b[0]],
      lu = Math.hypot(...u) || 1,
      lv = Math.hypot(...v) || 1,
      m = [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv],
      k = (turn * d * 2) / Math.max(m[0] * m[0] + m[1] * m[1], 1.2);
    return [p[0] + m[0] * k, p[1] + m[1] * k];
  });
}
export function buildWater(scene, data, canalGeo) {
  const mat = waterMaterial(),
    m = new THREE.Mesh(canalGeo, mat);
  scene.add(m);
  const ponds = [];
  const still = waterMaterial(true);
  still.uniforms.uTime = U.uTime;
  still.uniforms.uFlow = { value: new THREE.Vector2(0.004, 0.006) };
  still.uniforms.uDeep = { value: new Color(0.075, 0.085, 0.05) };
  for (const { p: P } of data.waters) {
    const s = new THREE.Shape(wider(P, 6).map(p => new THREE.Vector2(p[0], p[1]))), // the sheet runs on under the bank
      g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2);
    const q = new THREE.Mesh(g, still);
    q.position.y = WATER_Y;
    q.updateMatrixWorld();
    scene.add(q);
    ponds.push(q);
  }
  return ponds;
}

/* ---------- plants: shared look ---------- */
const LEAFY = k => `{ vec3 sv=normalize((viewMatrix*vec4(uSun,0.)).xyz); normal=normalize(normal+sv*${k}); }`,
  GLOW = 'float back=pow(max(dot(normalize(vW-cameraPosition),uSun),0.),3.); reflectedLight.directDiffuse*=1.+back*vec3(1.1,1.25,.35);';
// sunlight that comes through the leaves, so that the shaded side of a crown is a deep green, not black
const THROUGH = k => `reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.050,.066,.020)*${k};`;
const LEAFC = 'vec3 dusty(vec3 c){ return mix(vec3(dot(c,vec3(.30,.55,.15))),c,.74)*vec3(1.04,.97,.86); }';
const A2C = { alphaToCoverage: true, side: THREE.DoubleSide };
const WIND =
  'uniform float uTime; vec3 wind(vec3 w,float k){ float t=uTime*1.25; float g=sin(t+w.x*.11+w.z*.07)+.5*sin(t*2.3+w.x*.35-w.z*.27); return vec3(g*.055,0.,g*.035)*k; }';

/* ---------- crops ---------- */
//            width height density of tufts, layer(side), layer(top)
const CROPS = [
  [2.4, 2.25, 0.15, 0, 1, 1.72],
  [1.2, 1.45, 0.62, 2, 3, 1.18],
  [0.8, 0.36, 0.95, 4, 5, 0.25],
  [1.0, 0.52, 1, 6, 7, 0.36],
  [0.8, 0.42, 1, 8, 9, 0.31],
];
export function buildCrops(scene, data, q) {
  const SZ = 240,
    cells = new Map(),
    cell = (x, y) => {
      const i = Math.floor(x / SZ),
        j = Math.floor(y / SZ),
        k = i + ',' + j;
      cells.has(k) || cells.set(k, { x: (i + 0.5) * SZ, y: (j + 0.5) * SZ, F: [], H: [], M: null });
      return cells.get(k);
    },
    FD = data.fields,
    fc = b64(FD.c, Uint8Array),
    fa = b64(FD.a, Uint8Array),
    fm = b64(FD.m, Uint8Array),
    fp = b64(FD.p, Int16Array),
    he = b64(data.hedges, Int16Array);
  for (let i = 0, o = 0; i < FD.n; o += fm[i++]) {
    if (fc[i] > 4) continue; // orchards are bushes, not rows
    let x = 0,
      y = 0;
    for (let k = 0; k < fm[i]; k++) {
      x += fp[(o + k) * 2];
      y += fp[(o + k) * 2 + 1];
    }
    cell(x / fm[i] / 4, y / fm[i] / 4).F.push([i, o]);
  }
  for (let i = 0; i < he.length; i += 4) cell(he[i] / 4, he[i + 1] / 4).H.push(i);
  const quad = (c, a, b, y0, h, u0, u1, l, kind) => {
    const i = c.P.length / 3,
      ya = H(a[0], a[1]),
      yb = H(b[0], b[1]);
    c.P.push(a[0], ya + y0, -a[1], b[0], yb + y0, -b[1], b[0], yb + y0 + h, -b[1], a[0], ya + y0 + h, -a[1]);
    c.T.push(u0, 0, l, kind, u1, 0, l, kind, u1, 1, l, kind, u0, 1, l, kind);
    c.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  const line = (c, a, b, w, h, l, kind, y0 = -0.03) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.ceil(d / 34)),
      o = (a[0] * 7.3 + a[1] * 3.1) % 1;
    for (let i = 0; i < n; i++) {
      const p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      quad(c, p(i / n), p((i + 1) / n), y0, h, o + (d * i) / n / w, o + (d * (i + 1)) / n / w, l, kind);
    }
  };
  const rows = (p, a, sp, f) => {
    const c = Math.cos(a),
      s = Math.sin(a),
      R = p.map(v => [v[0] * c + v[1] * s, -v[0] * s + v[1] * c]);
    let lo = 1e9,
      hi = -1e9;
    for (const v of R) {
      lo = Math.min(lo, v[1]);
      hi = Math.max(hi, v[1]);
    }
    for (let y = lo + sp * 0.5; y < hi; y += sp) {
      const X = [];
      for (let i = 0; i < R.length; i++) {
        const A = R[i],
          B = R[(i + 1) % R.length];
        if (A[1] > y !== B[1] > y) X.push(A[0] + ((y - A[1]) / (B[1] - A[1])) * (B[0] - A[0]));
      }
      X.sort((m, n) => m - n);
      for (let i = 0; i + 1 < X.length; i += 2) if (X[i + 1] - X[i] > 2) f([X[i] * c - y * s, X[i] * s + y * c], [X[i + 1] * c - y * s, X[i + 1] * s + y * c]);
    }
  };
  const plant = q => {
    const g = { P: [], T: [], I: [] },
      c = { P: [], T: [], I: [] };
    for (const [i, o] of q.F) {
      const f = { c: fc[i], a: fa[i] / 40, p: Array.from({ length: fm[i] }, (_, k) => [fp[(o + k) * 2] / 4, fp[(o + k) * 2 + 1] / 4]) },
        [w, h, , ls, lt, ht] = CROPS[f.c],
        n = f.p.length;
      for (let i = 0; i < n; i++) line(c, f.p[i], f.p[(i + 1) % n], w, h, ls, 1);
      if (f.c < 2) rows(f.p, f.a, f.c ? 4.2 : 3.4, (a, b) => line(c, a, b, w, h, ls, 1));
      const sh = f.p.map(p => new THREE.Vector2(p[0], p[1])),
        I = THREE.ShapeUtils.triangulateShape(sh, []),
        e = g.P.length / 3,
        tw = f.c === 0 ? 2.4 : f.c === 1 ? 1.2 : f.c === 3 ? 1 : 0.8,
        [X, Y] = f.p[0]; // counted from the field's own corner, so the numbers stay small and exact
      f.p.forEach(p => {
        g.P.push(p[0], H(p[0], p[1]) + ht, -p[1]);
        g.T.push(((p[0] - X) * Math.cos(f.a) + (p[1] - Y) * Math.sin(f.a)) / tw, (-(p[0] - X) * Math.sin(f.a) + (p[1] - Y) * Math.cos(f.a)) / tw, lt, 0);
      });
      I.forEach(t => g.I.push(e + t[0], e + t[1], e + t[2]));
    }
    for (const i of q.H) {
      const a = [he[i] / 4, he[i + 1] / 4],
        b = [he[i + 2] / 4, he[i + 3] / 4],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = ((b[1] - a[1]) / d) * 0.28,
        ny = (-(b[0] - a[0]) / d) * 0.28;
      line(c, a, b, 2.4, 1.3, 11, 2, -0.08);
      line(c, [a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], 2.4, 1.15, 11, 2, -0.08);
    }
    return [
      [c, sideM],
      [g, topM],
    ]
      .filter(([c]) => c.I.length)
      .map(([c, mat]) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(c.P, 3));
        g.setAttribute('aT', new THREE.Float32BufferAttribute(c.T, 4));
        const N = new Int8Array((c.P.length / 3) * 4);
        for (let i = 1; i < N.length; i += 4) N[i] = 127;
        g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
        g.setIndex(c.P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(c.I, 1) : new THREE.Uint16BufferAttribute(c.I, 1));
        g.computeBoundingSphere();
        const m = lay(g, mat);
        m.name = 'crop';
        m.renderOrder = -1;
        scene.add(m);
        return m;
      });
  };
  const base = {
    vpars: 'attribute vec4 aT; varying vec4 vT; ' + WIND,
    vbegin: 'vT=aT; if(aT.w>.5&&aT.w<1.5) transformed+=wind(position,aT.y*1.2);',
    fpars: `precision highp sampler2DArray; uniform sampler2DArray tCrop; uniform sampler2D uNoise; varying vec4 vT; ${EDGE}`,
  };
  const sideM = patch(new THREE.MeshLambertMaterial(A2C), {
    ...base,
    key: 'crop-s',
    // leaves and crops that come right up to the camera melt away
    fmap: `float lay_=floor(vT.z+.5); vec4 na=texture2D(uNoise,vec2(vT.x*.043+vW.y*.02,.3+vW.x*.011)),nb=texture2D(uNoise,vec2(vT.x*.21,vW.z*.013)); float vy=vT.y/(.80+.30*na.r); vec4 t_=texture(tCrop,vec3(vT.x,1.-clamp(vy,.004,.996),lay_),-.7); float D=distance(vW,cameraPosition); float near_=vT.w<1.5?smoothstep(8.,18.,D):1.; float a_=t_.a*(1.+min(D*.010,.8))*step(vy,.998); float cv=edge(a_,.42,near_); cv*=smoothstep(.7,2.4,D); if(cv<.03) discard; vec3 c_=t_.rgb*(.74+.55*nb.g); c_=mix(c_,c_*vec3(1.12,1.0,.72),na.g*.7); diffuseColor=vec4(c_,cv);`,
    fnormal: 'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);' + LEAFY('.75'),
    flight: 'reflectedLight.indirectDiffuse*=.72+.28*vT.y; reflectedLight.directDiffuse*=.62+.38*vT.y;' + GLOW,
  });
  const topM = patch(new THREE.MeshLambertMaterial(A2C), {
    ...base,
    key: 'crop-t',
    vbegin: 'vT=aT;',
    // the same picture once more, larger and turned, hides that it repeats; the noise makes some parts of a field drier
    fmap: `float lay_=floor(vT.z+.5); vec3 c_=mix(texture(tCrop,vec3(vT.xy,lay_)).rgb,texture(tCrop,vec3(mat2(.21,.13,-.13,.21)*vT.xy+.37,lay_)).rgb,.5); float D=distance(vW,cameraPosition); vec4 n_=texture2D(uNoise,vW.xz*.017); float hole=smoothstep(.72,.80,n_.g); float cv=edge(1.,.5,smoothstep(12.,24.,D)*(1.-hole*.9)); if(cv<.03) discard; diffuseColor.a=cv; c_*=mix(vec3(.90,.97,.90),vec3(1.24,1.12,1.0),n_.r)*(.80+.40*n_.b); if(lay_<4.) c_*=1.12; diffuseColor.rgb=c_;`,
    fnormal: LEAFY('.62'),
    flight: 'reflectedLight.indirectDiffuse*=.86;' + GLOW,
  });
  // plants close to the rider: a square of tufts that moves along and looks up which crop grows there
  const N = q.tufts,
    R = q.tuftSpan,
    G = new THREE.InstancedBufferGeometry(),
    P = [],
    T = [],
    I = [];
  for (const a of [0, 1.9]) {
    const c = Math.cos(a) / 2,
      s = Math.sin(a) / 2,
      i = P.length / 3;
    P.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s);
    T.push(0, 0, 1, 0, 1, 1, 0, 1);
    I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  G.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
  G.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      P.map((_, i) => +(i % 3 === 1)),
      3,
    ),
  );
  G.setIndex(I);
  const O = new Float32Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    O[i * 4] = (((i % N) + Math.random()) / N) * R;
    O[i * 4 + 1] = ((((i / N) | 0) + Math.random()) / N) * R;
    O[i * 4 + 2] = Math.random();
    O[i * 4 + 3] = Math.random();
  }
  G.setAttribute('aO', new THREE.InstancedBufferAttribute(O, 4));
  G.instanceCount = N * N;
  const tv = `attribute vec4 aO; varying vec4 vT; uniform sampler2D tMask,uNoise; uniform vec3 uFocus; ${WIND} ${HG} varying float vN;`,
    tb = `{ vec2 p=aO.xy+${R.toFixed(1)}*floor((uFocus.xz-aO.xy)/${R.toFixed(1)}+.5); float id=floor(textureLod(tMask,mapUV(p),0.).r*255.+.5); vec4 n_=textureLod(uNoise,p*.017,0.); vec4 n2=textureLod(uNoise,p*.05,0.); vec2 wh=vec2(0.); float l=0.,dn=0.;
    ${CROPS.map((c, i) => `if(id>${i + 0.5}&&id<${i + 1.5}){ wh=vec2(${c[0].toFixed(2)},${c[1].toFixed(2)}); l=${c[3].toFixed(1)}; dn=${c[2].toFixed(2)}; if(n_.g>.74) dn*=.3; }`).join('\n')}
    if(id<.5||id>5.5){ wh=vec2(.9,.58); l=10.; dn=id>10.5?smoothstep(.50,.78,n2.r)*.30:id>9.5?0.:id>8.5?smoothstep(.46,.70,n2.r)*.50:id<.5?smoothstep(.60,.84,n2.r)*.16:id>6.5&&id<7.5?.62:.12; if(id>10.5||id<.5) wh*=.55+.5*n_.b; }
    float r=distance(p,uFocus.xz); float k=smoothstep(${(R * 0.5).toFixed(1)},${(R * 0.5 - 7).toFixed(1)},r)*step(aO.z,dn)*(.78+.5*aO.w); vT=vec4(uv,l,aO.w); float an=aO.w*6.28; vec3 q=vec3(position.x*cos(an)-position.z*sin(an),position.y,position.x*sin(an)+position.z*cos(an))*vec3(wh.x,wh.y,wh.x)*k; transformed=vec3(p.x+q.x,H_(p)+q.y-.02,p.y+q.z); transformed+=wind(transformed,uv.y*uv.y*wh.y*1.1); }`;
  const th = {
    key: 'tuft',
    vpars: tv,
    vbegin: tb,
    fpars: `precision highp sampler2DArray; uniform sampler2DArray tCrop; uniform sampler2D uNoise; varying vec4 vT; ${EDGE}`,
    // every plant gets its own ragged outline, or it looks like cut cardboard
    fmap: `vec4 t_=texture(tCrop,vec3(vT.x,1.-clamp(vT.y,.004,.996),floor(vT.z+.5)),-.8); float D=distance(vW,cameraPosition); vec2 o_=vT.xy+vT.w*vec2(17.3,9.1); float ex=abs(vT.x*2.-1.); ex+=(texture2D(uNoise,o_*.055).r-.5)*.9+(texture2D(uNoise,o_*.19).g-.5)*.55+.28*smoothstep(.55,1.,vT.y)*ex; float cv=edge(t_.a*(1.+min(D*.016,.5))*(1.-smoothstep(.60,.86,ex+.22*(vT.y-.35))),.42,1.); cv*=smoothstep(.7,2.4,D); if(cv<.03) discard; diffuseColor=vec4(t_.rgb*(.78+.44*vT.w),cv);`,
    fnormal: 'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);' + LEAFY('.75'),
    flight: 'reflectedLight.indirectDiffuse*=.50+.50*vT.y; reflectedLight.directDiffuse*=.42+.58*vT.y;' + GLOW,
  };
  const tm = new THREE.Mesh(G, patch(new THREE.MeshLambertMaterial(A2C), th));
  tm.name = 'tuft';
  tm.layers.set(1);
  tm.renderOrder = -1;
  tm.frustumCulled = false;
  tm.receiveShadow = true;
  scene.add(tm);
  // small stones, bits of brick, dry leaves and scraps on the ground around the rider
  {
    const n = q.bits,
      R = q.bitSpan,
      g = new THREE.InstancedBufferGeometry(),
      V = [
        [1, 0.1, 0.1],
        [0.2, 0.05, 1],
        [-0.9, 0.12, 0.35],
        [-0.35, 0.08, -0.95],
        [0.1, 0.8, -0.05],
      ],
      P = [],
      Q = [];
    for (let i = 0; i < 4; i++) {
      const A = V[4],
        B = V[(i + 1) % 4],
        C = V[i],
        e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
        f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]],
        m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        k = (m[1] < 0 ? -1 : 1) / Math.hypot(...m);
      P.push(...A, ...(m[1] < 0 ? [...C, ...B] : [...B, ...C]));
      for (let j = 0; j < 3; j++) Q.push(m[0] * k, m[1] * k, m[2] * k);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
    const O = new Float32Array(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      O[i * 4] = (((i % n) + Math.random()) / n) * R;
      O[i * 4 + 1] = ((((i / n) | 0) + Math.random()) / n) * R;
      O[i * 4 + 2] = Math.random();
      O[i * 4 + 3] = Math.random();
    }
    g.setAttribute('aO', new THREE.InstancedBufferAttribute(O, 4));
    g.instanceCount = n * n;
    const bm = new THREE.Mesh(
      g,
      patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), {
        key: 'bits',
        vpars: `attribute vec4 aO; varying vec3 vB; uniform sampler2D tMask,uNoise; uniform vec3 uFocus; ${HG}`,
        vbegin: `{ vec2 fo=mix(cameraPosition.xz,uFocus.xz,${((R * 0.36) / (q.tuftSpan * 0.34)).toFixed(3)}); vec2 p=aO.xy+${R.toFixed(1)}*floor((fo-aO.xy)/${R.toFixed(1)}+.5); float id=floor(textureLod(tMask,mapUV(p),0.).r*255.+.5); vec4 n2=textureLod(uNoise,p*.043+.31,0.);
    float dn=id>10.5?.16+.70*smoothstep(.42,.72,n2.g):id>9.5?0.:id>8.5?.40:id>5.5?.30:id<.5?.10+.60*smoothstep(.45,.75,n2.g):.05;
    float k=step(aO.z,dn)*(1.-smoothstep(${(R * 0.36).toFixed(1)},${(R * 0.5).toFixed(1)},distance(p,fo))); float a=aO.w*6.2832,t=fract(aO.w*37.7),u=fract(aO.w*91.3),sz=mix(.012,.052,u*u*u); vec3 c=mix(vec3(.30,.235,.165),vec3(.50,.42,.32),fract(aO.w*13.1)),d=vec3(sz,sz*(.7+.6*fract(aO.w*5.7)),sz*1.15);
    bool town=id>10.5; if(t>.93&&town){ d=vec3(.035,.012,.05)*(.7+u); float h=fract(aO.w*211.); c=h<.35?vec3(.72,.72,.70):h<.5?vec3(.10,.24,.55):h<.62?vec3(.60,.10,.09):h<.74?vec3(.65,.48,.08):h<.86?vec3(.12,.36,.20):vec3(.45,.47,.50); }
    else if(t>.80){ d=vec3(.022,.006,.045)*(.7+u*.9); c=mix(vec3(.20,.12,.055),vec3(.40,.28,.12),fract(aO.w*17.)); }
    else if(t>.72&&(town||id<.5)){ d=vec3(.04,.028,.055)*(.5+u); c=vec3(.38,.145,.085)*(.8+.4*fract(aO.w*17.)); }
    vB=c*(.72+.36*position.y); vec3 v=position*d*k; transformed=vec3(p.x+v.x*cos(a)-v.z*sin(a),H_(p)+v.y-.004,p.y+v.x*sin(a)+v.z*cos(a)); }`,
        fpars: 'varying vec3 vB;',
        fmap: 'diffuseColor.rgb=vB;',
        fnormal: 'if(!gl_FrontFacing) normal=-normal;',
      }),
    );
    bm.name = 'bits';
    bm.layers.set(1);
    bm.frustumCulled = false;
    bm.receiveShadow = true;
    bm.renderOrder = -1;
    scene.add(bm);
  }
  return {
    update(x, y, all) {
      const F = q.cropFar,
        want = [];
      for (const c of cells.values()) {
        const d = Math.hypot(Math.max(Math.abs(c.x - x) - SZ / 2, 0), Math.max(Math.abs(c.y - y) - SZ / 2, 0));
        if (c.M) {
          if (d > F + 150) {
            c.M.forEach(m => (scene.remove(m), m.geometry.dispose()));
            c.M = null;
          }
        } else if (d < F) want.push([d, c]);
      }
      if (!want.length) return;
      want.sort((a, b) => a[0] - b[0]);
      for (const [, c] of all ? want : want.slice(0, 1)) c.M = plant(c);
    },
  };
}

// weeds at the foot of walls: cards cut from the picture of dry grass (10) and of green grass (6)
export const weedMaterial = () =>
  patch(new THREE.MeshLambertMaterial(A2C), {
    key: 'weed',
    vpars: 'attribute float aE; varying vec3 vU; ' + WIND,
    vbegin: 'vU=vec3(uv,aE); transformed+=wind(position,uv.y*uv.y*.35);',
    fpars: `precision highp sampler2DArray; uniform sampler2DArray tCrop; varying vec3 vU; ${EDGE}`,
    fmap: `vec4 t_=texture(tCrop,vec3(vU.x,1.-clamp(vU.y,.004,.996),floor(vU.z)),-.8); float D=distance(vW,cameraPosition); float cv=edge(t_.a*(1.+min(D*.02,.7)),.42,1.); if(cv<.03) discard; diffuseColor=vec4(t_.rgb*(.72+.5*fract(vU.z)),cv);`,
    fnormal: 'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);' + LEAFY('.75'),
    flight: 'reflectedLight.indirectDiffuse*=.50+.50*vU.y; reflectedLight.directDiffuse*=.42+.58*vU.y;' + GLOW,
  });

/* ---------- trees and bushes ---------- */
export function buildPlants(scene, data, meta, leafT, farT, q, roads) {
  const dec = o => {
    const p = b64(o.p, Int16Array),
      d = b64(o.d, Uint8Array),
      A = [];
    for (let i = 0; i < o.n; i++) A.push({ sp: d[i * 3], x: p[i * 2] / 4, y: p[i * 2 + 1] / 4, s: d[i * 3 + 1] / 200, r: d[i * 3 + 2] / 255, h: NaN });
    return A;
  };
  const T = dec(data.trees),
    B = dec(data.bushes);
  const N0 = q.treeNear,
    near = [],
    cells = new Map(),
    CS = 40;
  T.forEach(t => {
    const k = Math.floor(t.x / CS) + ',' + Math.floor(t.y / CS);
    cells.has(k) || cells.set(k, []);
    cells.get(k).push(t);
  });
  // far pictures (also used for bushes at every distance)
  const FC = 160,
    fcells = new Map(),
    fput = (t, k) => {
      const i = Math.floor(t.x / FC) * 4096 + Math.floor(t.y / FC);
      fcells.has(i) || fcells.set(i, [[], []]);
      fcells.get(i)[k].push(t);
    };
  T.forEach(t => fput(t, 0));
  B.forEach(t => fput(t, 1));
  const all = q.farPlants,
    G = new THREE.InstancedBufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  G.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  G.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  G.setIndex([0, 1, 2, 0, 2, 3]);
  const A2 = new Float32Array(all * 4),
    C2 = new Float32Array(all * 4),
    A3 = new Float32Array(q.shades * 4),
    C3 = new Float32Array(q.shades * 4),
    TP = meta.trees,
    BP = meta.bushes,
    att = a => {
      const b = new THREE.InstancedBufferAttribute(a, 4);
      b.setUsage(THREE.DynamicDrawUsage);
      return b;
    };
  G.setAttribute('aA', att(A2));
  G.setAttribute('aB', att(C2));
  G.instanceCount = 0;
  // seen from high above, the cards lean back towards you
  const farH = {
    key: 'far',
    vpars: `attribute vec4 aA,aB; varying vec2 vU; varying vec3 vN3; varying float vF,vH,vB;`,
    vbegin: `{ vec3 d=cameraPosition-aA.xyz; float D=length(d.xz); vec3 f=vec3(d.x,0.,d.z)/max(D,.01),r=vec3(f.z,0.,-f.x); float isT=step(5.,aB.z); float an=atan(f.x,f.z)+aB.w*6.2831853; float c=aB.x+(isT>.5?mod(floor(an/6.2831853*8.+.5),8.):floor(aB.w*2.99)); vU=(vec2(mod(c,8.),floor(c/8.))+vec2(mix(uv.x,1.-uv.x,step(.5,fract(aB.w*7.))*(1.-isT)),1.-uv.y)*.99+.005)/vec2(8.,6.);
      float s=aA.w*aB.y; { float E_=isT>.5?${q.treeFar.toFixed(1)}:${q.bushFar.toFixed(1)}; s*=1.-smoothstep(E_-80.,E_-10.,D); } vec3 v=normalize(d),u=normalize(mix(vec3(0.,1.,0.),vec3(0.,1.,0.)-v*v.y,smoothstep(24.,60.,d.y)*step(.01,1.-v.y))); transformed=aA.xyz+r*position.x*s+vec3(0.,s,0.)+u*(position.y*2.-1.)*s; vN3=normalize(r*position.x*.9+vec3(0.,position.y*1.5-.35,0.)+f*.55); vF=isT>.5?smoothstep(${(N0 - 7).toFixed(1)},${(N0 - 3.5).toFixed(1)},D+max(d.y-45.,0.)*2.):1.; vH=aB.w; vB=isT<.5&&aB.x<37.5?(aB.z>3.5?2.:1.):0.; }`,
    fpars: `uniform sampler2D tFar; varying vec2 vU; varying vec3 vN3; varying float vF,vH,vB; ${EDGE} ${LEAFC}`,
    fmap: `vec4 t_=texture2D(tFar,vU,-.6); float D=distance(vW,cameraPosition); float cv=edge(t_.a*(1.+min(D*.004,.9)),.42,vF); if(cv<.03) discard; diffuseColor=vec4(dusty(t_.rgb)*(.84+.34*fract(vH*13.7))*mix(vec3(1.),vec3(1.10,1.02,.84),fract(vH*5.3))*(vB>1.5?vec3(.50,.60,.42):mix(vec3(1.),vec3(.62,.83,.55),vB)),cv);`, // baval is a fresh green
    fnormal: 'normal=normalize((viewMatrix*vec4(vN3,0.)).xyz);' + LEAFY('.42'),
    flight: GLOW + THROUGH('.8'),
  };
  const far = new THREE.Mesh(G, patch(new THREE.MeshLambertMaterial(A2C), farH, { tFar: { value: farT } }));
  far.name = 'far';
  far.renderOrder = -1;
  far.frustumCulled = false;
  scene.add(far);
  // soft shade under far trees
  const SG = new THREE.InstancedBufferGeometry();
  SG.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
  SG.setIndex([0, 2, 1, 0, 3, 2]);
  SG.setAttribute('aA', att(A3));
  SG.setAttribute('aB', att(C3));
  SG.instanceCount = 0;
  // in a thicket one shade per patch is enough, and none that a road strip would cut off
  const dark = new Set(),
    lit = t => {
      if (t.lit === undefined) {
        const k = Math.floor(t.x / 6) + ',' + Math.floor(t.y / 6);
        t.lit = !(dark.has(k) || [-3.5, 0, 3.5].some(a => roads.at(t.x + a, t.y) || roads.at(t.x, t.y + a)));
        t.lit && dark.add(k);
      }
      return t.lit;
    };
  // bushes on the strip in the middle of a highway stand on the road, not on the ground under it
  const strip = roads.list.some(r => r.med),
    foot = (t, bush) => {
      const e = strip && bush && roads.at(t.x, t.y);
      return e && e.r.med ? e.y + 0.2 : H(t.x, t.y);
    };
  let fx = 1e9,
    fy = 1e9;
  const fill = (x, y) => {
    fx = x;
    fy = y;
    let n = 0,
      s = 0;
    const F = [q.treeFar + 50, q.bushFar + 50],
      K = Math.ceil(F[0] / FC),
      X = Math.floor(x / FC),
      Y = Math.floor(y / FC),
      L_ = [];
    for (let i = -K; i <= K; i++)
      for (let j = -K; j <= K; j++) {
        const c = fcells.get((X + i) * 4096 + Y + j);
        if (c) L_.push([Math.hypot((X + i + 0.5) * FC - x, (Y + j + 0.5) * FC - y), c]);
      }
    L_.sort((a, b) => a[0] - b[0]); // nearest squares first, in case there is not room for all
    for (const [d, c] of L_)
      for (const k of [0, 1]) {
        if (d > F[k] + FC * 0.72) continue;
        for (const t of c[k]) {
          if (n >= all) break;
          if (t.h !== t.h) t.h = foot(t, k);
          const o = n++ * 4;
          A2[o] = t.x;
          A2[o + 1] = t.h - k * 0.05;
          A2[o + 2] = -t.y;
          A2[o + 3] = t.s;
          C2[o] = k ? BP[t.sp & 3].cell : t.sp * 8;
          C2[o + 1] = k ? BP[t.sp & 3].half : TP[t.sp].half;
          C2[o + 2] = k ? (t.sp > 3 ? 4 : 3) : 8; // 4: dusty and dark, in a thicket by the road
          C2[o + 3] = t.r;
          if (d < 520 && s < q.shades && (!k || lit(t))) {
            const e = s++ * 4;
            for (let i = 0; i < 4; i++) {
              A3[e + i] = A2[o + i];
              C3[e + i] = C2[o + i];
            }
          }
        }
      }
    for (const [g, m] of [
      [G, n],
      [SG, s],
    ]) {
      g.instanceCount = m;
      for (const a of [g.attributes.aA, g.attributes.aB]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, m * 4);
        a.needsUpdate = true;
      }
    }
  };
  const shade = new THREE.Mesh(
    SG,
    new THREE.ShaderMaterial({
      uniforms: { ...U, uK: { value: 1 } },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: `attribute vec4 aA,aB; varying vec2 vP; varying float vK; uniform vec3 uSun; ${HG} void main(){ float s=aA.w*aB.y; float D=distance(cameraPosition.xz,aA.xz)+max(cameraPosition.y-aA.y-45.,0.)*.9; float t=min(length(uSun.xz)/max(uSun.y,.05),3.2); vec2 h=normalize(uSun.xz); vec2 c=aA.xz-h*t*s*.62; float a=s*.72,b=s*(.72+t*.42); vec2 p=c+h*position.z*b+vec2(h.y,-h.x)*position.x*a; vP=position.xz; float n=aB.z>5.?${(N0 - 4).toFixed(1)}:0.; vK=(aB.z>5.?1.:.7)*smoothstep(n,n+9.,D)*(1.-smoothstep(260.,420.,D)); if(vK<=0.) p=aA.xz; gl_Position=projectionMatrix*viewMatrix*vec4(p.x,H_(p)+.05,p.y,1.); }`,
      fragmentShader:
        'varying vec2 vP; varying float vK; uniform float uK; void main(){ float r=length(vP); gl_FragColor=vec4(.05,.04,.05,(1.-smoothstep(.45,1.,r))*.50*vK*uK); }',
    }),
  );
  shade.name = 'shade';
  shade.frustumCulled = false;
  shade.renderOrder = 2;
  scene.add(shade);
  // near trees: real trunk + leaf clusters
  const MAX = q.treeMax,
    M4 = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    Y = new V3(0, 1, 0),
    S = new V3(),
    W = new V3(),
    leafH = {
      key: 'leaf',
      vpars: `attribute float aS; varying vec2 vU; varying float vA,vD; varying vec3 vN3; ${WIND}`,
      vnormal: '',
      vbegin: `vU=uv; vA=aS; { vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vec3 o=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vD=distance(o.xz,cameraPosition.xz); transformed+=wind(w.xyz,min(position.y*.16,1.6))+vec3(sin(uTime*3.1+w.x*2.1+w.y*1.7),sin(uTime*2.7+w.z*2.3),0.)*.018; }`,
      fpars: `uniform sampler2D tLeaf; varying vec2 vU; varying float vA,vD; ${EDGE} ${LEAFC}`,
      fmap: `vec4 t_=texture2D(tLeaf,vU,-.8); vec3 V_=vW-cameraPosition; float D=length(V_); float fc=abs(dot(normalize(cross(dFdx(vW),dFdy(vW))),V_/D)); float cv=edge(t_.a*(1.+min(D*.010,.6)),.42,1.-smoothstep(${(N0 - 3.5).toFixed(1)},${N0.toFixed(1)},vD))*smoothstep(.10,.34,fc); cv*=smoothstep(.7,2.4,D); if(cv<.03) discard; diffuseColor=vec4(dusty(t_.rgb)*(.74+.42*vA),cv);`,
      fnormal: 'if(!gl_FrontFacing) normal=-normal;' + LEAFY('.34'),
      flight:
        'reflectedLight.indirectDiffuse*=mix(vec3(.46,.52,.36),vec3(1.),vA); reflectedLight.directDiffuse*=mix(.6,1.,vA);' + GLOW + THROUGH('(.35+.65*vA)'),
    };
  const lu = { tLeaf: { value: leafT } },
    leafM = patch(new THREE.MeshLambertMaterial(A2C), leafH, lu),
    leafD = depthMat(
      {
        key: 'leaf',
        vpars: leafH.vpars,
        vbegin: leafH.vbegin,
        fpars: 'uniform sampler2D tLeaf; varying vec2 vU;',
        fmap: 'if(texture2D(tLeaf,vU).a<.42) discard;',
      },
      lu,
    );
  const barkM = patch(new THREE.MeshLambertMaterial(), {
    key: 'bark',
    vpars: 'attribute vec3 aC; varying vec3 vC; varying float vD; varying vec3 vN3;',
    vbegin:
      'vC=pow(aC,vec3(2.2)); vN3=normalize(mat3(instanceMatrix)*normal); vD=distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz,cameraPosition.xz);',
    fpars: `precision highp sampler2DArray; uniform sampler2DArray tSurf,tSurfN; varying vec3 vC,vN3; varying float vD; vec2 bu; ${EDGE}`,
    fmap: `if(dith(gl_FragCoord.xy)<smoothstep(${(N0 - 3.5).toFixed(1)},${N0.toFixed(1)},vD)) discard; vec3 an=abs(vN3); bu=vec2(an.x>an.z?vW.z:vW.x,vW.y)/1.1; vec3 b_=texture(tSurf,vec3(bu.x,-bu.y,20.)).rgb/vec3(.162,.117,.084); diffuseColor.rgb=vC*mix(vec3(1.),b_,.85)*1.15;`,
    fnormal: 'vec3 bn=texture(tSurfN,vec3(bu.x,-bu.y,20.)).xyz*2.-1.; normal=bump(normal,-vViewPosition,bu,vec3(bn.xy*1.2,1.));',
  });
  meta.trees.forEach(t => {
    const g = new THREE.BufferGeometry(),
      l = t.leaf,
      p = b64(l.p, Int16Array),
      P = new Float32Array(p.length),
      sc = 1e-3;
    for (let i = 0; i < p.length; i++) P[i] = p[i] * sc;
    const n = b64(l.n, Int8Array),
      u = b64(l.u, Uint16Array),
      a = b64(l.c, Uint8Array),
      un = new Float32Array(u.length);
    for (let i = 0; i < u.length; i++) un[i] = u[i] / 65535;
    const nn = new Int8Array((n.length / 3) * 4);
    for (let i = 0; i < n.length / 3; i++) {
      nn[i * 4] = n[i * 3];
      nn[i * 4 + 1] = n[i * 3 + 1];
      nn[i * 4 + 2] = n[i * 3 + 2];
    }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(un, 2));
    g.setAttribute('aS', new THREE.BufferAttribute(a, 1, true));
    g.setIndex(new THREE.BufferAttribute(b64(l.i, Uint16Array), 1));
    const k = t.trunk,
      kp = b64(k.p, Int16Array),
      KP = new Float32Array(kp.length);
    for (let i = 0; i < kp.length; i++) KP[i] = kp[i] * sc;
    const kn = b64(k.n, Int8Array),
      KN = new Float32Array(kn.length);
    for (let i = 0; i < kn.length; i++) KN[i] = kn[i] / 127;
    for (let i = 0; i < kn.length; i += 3) if (!kn[i] && !kn[i + 1] && !kn[i + 2]) KN[i + 1] = 1; // a few have no direction: broken pixels
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.BufferAttribute(KP, 3));
    h.setAttribute('normal', new THREE.BufferAttribute(KN, 3));
    h.setAttribute('aC', new THREE.BufferAttribute(b64(k.c, Uint8Array), 3, true));
    h.setIndex(new THREE.BufferAttribute(b64(k.i, Uint16Array), 1));
    const a1 = new THREE.InstancedMesh(g, leafM, MAX),
      a2 = new THREE.InstancedMesh(h, barkM, MAX);
    a1.customDepthMaterial = leafD;
    a1.name = 'leaf';
    a2.name = 'trunk';
    for (const m of [a1, a2]) {
      m.renderOrder = -2;
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.count = 0;
      scene.add(m);
    }
    near.push([a1, a2]);
  });
  const trunks = new Map();
  T.forEach(t => {
    const k = Math.floor(t.x / 12) * 4096 + Math.floor(t.y / 12);
    trunks.has(k) || trunks.set(k, []);
    trunks.get(k).push({ x: t.x, y: t.y, r: [0.34, 0.55, 0.22, 1.35][t.sp] * t.s });
  });
  let lx = 1e9,
    ly = 1e9;
  return {
    T,
    B,
    shade,
    trunks,
    // high: from far above the pictures do for all trees
    update(x, y, force, high) {
      if (force || Math.hypot(x - fx, y - fy) > 38) fill(x, y);
      if (high) x = y = 1e6;
      if (!force && Math.hypot(x - lx, y - ly) < 3) return;
      lx = x;
      ly = y;
      const c = [0, 0, 0, 0],
        R = N0 + 3,
        X = Math.floor(x / CS),
        Z = Math.floor(y / CS),
        r = Math.ceil(R / CS);
      const L_ = [];
      for (let i = -r; i <= r; i++)
        for (let j = -r; j <= r; j++)
          for (const t of cells.get(X + i + ',' + (Z + j)) || []) {
            const d = Math.hypot(t.x - x, t.y - y);
            if (d < R) L_.push([d, t]);
          }
      L_.sort((a, b) => a[0] - b[0]);
      for (const [, t] of L_) {
        if (c[t.sp] >= MAX) continue;
        if (t.h !== t.h) t.h = H(t.x, t.y);
        M4.compose(W.set(t.x, t.h - 0.06, -t.y), Q.setFromAxisAngle(Y, -t.r * 6.2831853), S.setScalar(t.s));
        near[t.sp].forEach(m => m.setMatrixAt(c[t.sp], M4));
        c[t.sp]++;
      }
      near.forEach((p, i) =>
        p.forEach(m => {
          m.count = c[i];
          m.instanceMatrix.needsUpdate = true;
        }),
      );
    },
  };
}

/* ---------- light on the ground at dusk: street lamps and the headlight ---------- */
export function buildGlow(scene, lamps, roads) {
  const G = new THREE.BufferGeometry(),
    n = 9,
    R = 8.5,
    MAX = 36,
    K = (n + 1) * (n + 1),
    P = new Float32Array(MAX * K * 3),
    Q = new Float32Array(MAX * K * 2),
    I = [];
  for (let l = 0; l < MAX; l++)
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const o = l * K + j * (n + 1) + i;
        Q[o * 2] = (i / n) * 2 - 1;
        Q[o * 2 + 1] = (j / n) * 2 - 1;
        if (i && j) I.push(o - n - 2, o - 1, o - n - 1, o - n - 1, o - 1, o);
      }
  G.setAttribute('position', new THREE.BufferAttribute(P, 3));
  G.setAttribute('aQ', new THREE.BufferAttribute(Q, 2));
  G.setIndex(I);
  G.setDrawRange(0, 0);
  let lx = 1e9,
    ly = 1e9;
  // pools of light under the lamps close by
  const pools = (x, y) => {
    if (U.uDusk.value < 0.02 || Math.hypot(x - lx, y - ly) < 30) return;
    lx = x;
    ly = y;
    const N = lamps
      .map(p => [Math.hypot(p[0] - x, -p[2] - y), p])
      .filter(q => q[0] < 230)
      .sort((a, b) => a[0] - b[0])
      .slice(0, MAX);
    N.forEach(([, p], l) => {
      for (let k = 0; k < K; k++) {
        const X = p[0] + Q[k * 2] * R,
          Z = p[2] + Q[k * 2 + 1] * R,
          o = (l * K + k) * 3;
        P[o] = X;
        P[o + 1] = Math.max(roads.ground(X, -Z).y, WATER_Y) + 0.06;
        P[o + 2] = Z;
      }
    });
    G.attributes.position.needsUpdate = true;
    G.setDrawRange(0, N.length * n * n * 6);
  };
  const o = {
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    },
    fs = c => `varying vec2 vP; uniform float uDusk; void main(){ ${c} #include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;
  const m = new THREE.Mesh(
    G,
    new THREE.ShaderMaterial({
      ...o,
      uniforms: U,
      vertexShader: 'attribute vec2 aQ; varying vec2 vP; void main(){ vP=aQ; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: fs('float r=length(vP); float a=pow(max(1.-r,0.),1.8); gl_FragColor=vec4(vec3(1.,.90,.68)*a*uDusk*.30,1.);\n'),
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 3;
  scene.add(m);
  const g = new THREE.PlaneGeometry(2, 2, 6, 12);
  g.rotateX(-Math.PI / 2);
  const b = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      ...o,
      uniforms: U,
      vertexShader: 'varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: fs(
        'float t=clamp((vP.y+1.)*.5,0.,1.); float w=mix(.16,.62,sqrt(t)); float x=vP.x/w; float a=exp(-x*x*1.6)*smoothstep(0.,.34,t)*pow(max(1.-t,0.),1.3); gl_FragColor=vec4(vec3(1.,.90,.70)*a*uDusk*.40,1.);\n',
      ),
    }),
  );
  b.scale.set(3.4, 1, 9);
  b.renderOrder = 3;
  b.frustumCulled = false;
  b.userData.pools = m;
  b.userData.update = pools;
  scene.add(b);
  return b;
}
/* ---------- poles, lamps and wires ---------- */
const GREY = [186, 190, 194],
  POLE = [226, 220, 208],
  STEEL = [96, 92, 90];
// where the wires hang on a pole. 0 = big line along a road, 1 = street line with lamps, 2 = fence post, 3 = highway lamp for both
// sides, 4 = for one side
const HANG = {
  0: [-0.85, 0, 0.85].map(x => [x, 8.5]),
  1: [7.1, 6.78, 6.46, 6.14].map(y => [-0.2, y]),
  2: [1.35, 0.75].map(y => [0, y]),
  3: [],
  4: [],
};
// poles stand with the road on their left; p = east, north, direction of the road
export function buildPoles(data, V, roads) {
  const lamps = [];
  for (const { k, p: run } of data.poles)
    run.forEach((p, i) => {
      const [x, y, a] = p,
        c = Math.cos(a + Math.PI / 2),
        s = Math.sin(a + Math.PI / 2),
        foot = q => (q[3] ??= roads.ground(q[0], q[1]).y - 0.3),
        at = (q, u, h) => {
          const c = Math.cos(q[2] + Math.PI / 2),
            s = Math.sin(q[2] + Math.PI / 2);
          return [q[0] + u * c, foot(q) + h, -q[1] - u * s];
        },
        sides = k === 3 ? [1, -1] : [1], // where its lamps are
        reach = k > 2 ? 2.6 : 1.1;
      if (k > 2 || (k === 1 && i % 2 === 0)) for (const o of sides) lamps.push([x + c * reach * o, 0, -(y + s * reach * o)]);
      V.add(x, y, (m, sign, wires) => {
        m.at(x, foot(p), -y, a + Math.PI / 2);
        if (k > 2) {
          m.box(-0.2, 0.2, 0, 0.55, -0.2, 0.2, L.concrete, POLE);
          m.pole([0, 0.5, 0], [0, 8.2, 0], 0.075, L.flat, GREY, 6);
          for (const o of sides) {
            const [u, v] = [2.0 * o, 2.75 * o].sort((a, b) => a - b);
            m.pole([0, 8.1, 0], [2.1 * o, 8.75, 0], 0.04, L.flat, GREY, 5);
            m.box(u, v, 8.7, 8.8, -0.13, 0.13, L.flat, [196, 198, 202], { skip: 'u' });
            m.quad([u + 0.05, 8.695, -0.1], [v - 0.05, 8.695, -0.1], [v - 0.05, 8.695, 0.1], [u + 0.05, 8.695, 0.1], L.lamp, [250, 246, 232]);
          }
          return;
        }
        if (k === 2) m.box(-0.055, 0.055, 0, 1.6, -0.055, 0.055, L.concrete, POLE, { ao0: 0.7 });
        else pole(m, k, i % 2 === 0);
        const q = run[i - 1];
        if (!q || Math.hypot(q[0] - x, q[1] - y) > 80) return;
        for (const [u, Y] of HANG[k]) {
          const A = at(q, u, Y),
            B = at(p, u, Y),
            sag = [4, 2.8, 0][k],
            parts = sag ? 6 : 1;
          let o = A;
          for (let n = 1; n <= parts; n++) {
            const t = n / parts,
              r = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - sag * t * (1 - t), A[2] + (B[2] - A[2]) * t];
            wires.push(...o, ...r);
            o = r;
          }
        }
      });
    });
  return lamps;
}
// an electricity pole: k 0 with a cross bar, 1 for a street, every second one of those with a lamp
function pole(m, k, lamp) {
  const big = k === 0,
    h = big ? 8.6 : 7.4;
  if (big) m.box(-0.075, 0.075, 0, h, -0.11, 0.11, L.concrete, POLE, { ao0: 0.7 });
  else {
    // the street poles look like a ladder: two legs with holes between them
    const C = [214, 204, 192];
    m.box(-0.13, 0.13, 0, 1.9, -0.07, 0.07, L.concrete, C, { ao0: 0.7 });
    for (const s of [-1, 1]) m.box(s * 0.1 - 0.035, s * 0.1 + 0.035, 1.9, h, -0.06, 0.06, L.concrete, C, { ao0: 1, skip: 'u' });
    m.fine(() => {
      for (let y = 2.35; y < h; y += 0.66) m.box(-0.07, 0.07, y, y + 0.2, -0.05, 0.05, L.concrete, C, { ao0: 0.9, skip: 'lr' });
    });
  }
  const knob = (X, Y) =>
    m.fine(() =>
      m.lathe(
        [
          [0.03, Y - 0.12],
          [0.055, Y - 0.07],
          [0.03, Y],
        ],
        X,
        0,
        6,
        L.flat,
        [232, 228, 220],
      ),
    );
  if (big) {
    m.box(-0.95, 0.95, h - 0.35, h - 0.28, -0.04, 0.04, L.flat, STEEL);
    m.fine(() => {
      for (const s of [-1, 1]) m.pole([0, h - 0.95, 0], [s * 0.7, h - 0.34, 0], 0.018, L.flat, STEEL, 4);
    });
  } else for (const [, Y] of HANG[1]) m.box(-0.22, -0.07, Y - 0.04, Y + 0.01, -0.03, 0.03, L.flat, STEEL);
  HANG[k].forEach(([X, Y]) => knob(X, Y));
  if (k === 1 && lamp) {
    m.pole([0, h - 0.15, 0], [1.0, h + 0.25, 0], 0.025, L.flat, [120, 122, 126]);
    m.box(0.8, 1.35, h + 0.2, h + 0.27, -0.1, 0.1, L.flat, GREY, { skip: 'u' });
    m.quad([0.84, h + 0.195, -0.08], [1.32, h + 0.195, -0.08], [1.32, h + 0.195, 0.08], [0.84, h + 0.195, 0.08], L.lamp, [250, 246, 232]);
  }
}
export const wireMaterial = () => patch(new THREE.LineBasicMaterial({ color: 0x1c1b1d, transparent: true, opacity: 0.62 }), { key: 'wire', vworld: '' });

/* ---------- the big power lines: lattice towers where they really stand ---------- */
export function buildPylons(scene, data, arch, wire) {
  const T = data.pylons.flat(),
    HT = 25,
    C = [168, 172, 176],
    w = y => 2.3 * (1 - y / HT) + 0.42 * (y / HT),
    N = 9,
    Y = i => HT * (1 - Math.pow(1 - i / N, 1.25)),
    arms = [
      [16, 3.6],
      [19, 3.2],
      [22, 2.8],
    ];
  const tower = plain => {
    // in full close by; from far away the four legs and the arms are enough
    const m = new Mesher(plain ? 256 : 4096);
    m.dust = false;
    m.at(0, 0, 0, 0);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        m.pole([a * w(0), -0.3, b * w(0)], [a * w(HT), HT, b * w(HT)], plain ? 0.13 : 0.09, L.flat, C, plain ? 3 : 4);
        if (!plain) m.box(a * w(0) - 0.4, a * w(0) + 0.4, -0.3, 0.35, b * w(0) - 0.4, b * w(0) + 0.4, L.concrete, POLE);
      }
    if (plain) {
      for (const [y, r] of arms) m.pole([-r, y, 0], [r, y, 0], 0.12, L.flat, C, 3);
      return m.geometry();
    }
    for (let i = 0; i < N; i++) {
      const y0 = Y(i),
        y1 = Y(i + 1),
        p = w(y0),
        q = w(y1);
      for (const s of [-1, 1]) {
        m.pole([-p, y0, s * p], [q, y1, s * q], 0.04, L.flat, C, 3);
        m.pole([p, y0, s * p], [-q, y1, s * q], 0.04, L.flat, C, 3);
        m.pole([s * p, y0, -p], [s * q, y1, q], 0.04, L.flat, C, 3);
        m.pole([s * p, y0, p], [s * q, y1, -q], 0.04, L.flat, C, 3);
      }
    }
    for (const [y, r] of arms)
      for (const s of [-1, 1]) {
        for (const b of [-1, 1]) m.pole([s * w(y), y, b * w(y)], [s * r, y + 0.1, 0], 0.05, L.flat, C, 3);
        m.pole([s * w(y + 1.3), y + 1.3, 0], [s * r, y + 0.1, 0], 0.05, L.flat, C, 3);
        m.pole([s * r, y + 0.1, 0], [s * r, y - 1.1, 0], 0.07, L.flat, [120, 84, 66], 5);
      }
    return m.geometry();
  };
  const two = [0, 1].map(plain => {
      const I = new THREE.InstancedMesh(tower(plain), arch, T.length);
      I.frustumCulled = false;
      I.name = 'pylon';
      scene.add(I);
      return I;
    }),
    M = new THREE.Matrix4();
  for (const t of T) t[3] = H(t[0], t[1]);
  const lines = [];
  for (const run of data.pylons)
    for (let i = 1; i < run.length; i++) {
      const at = (t, u, y) => [t[0] + u * Math.cos(t[2] + Math.PI / 2), t[3] + y, -t[1] - u * Math.sin(t[2] + Math.PI / 2)],
        a = run[i - 1],
        b = run[i],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      for (const [u, y] of [
        [0, HT],
        ...arms.flatMap(([y, r]) => [
          [r, y - 1.1],
          [-r, y - 1.1],
        ]),
      ]) {
        const A = at(a, u, y),
          B = at(b, u, y);
        let o = A;
        for (let k = 1; k <= 12; k++) {
          const t = k / 12,
            sag = d * (y === HT ? 0.07 : 0.1),
            r = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - sag * t * (1 - t), A[2] + (B[2] - A[2]) * t];
          lines.push(...o, ...r);
          o = r;
        }
      }
    }
  const q = new THREE.BufferGeometry();
  q.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  const o = new THREE.LineSegments(q, wire);
  o.frustumCulled = false;
  scene.add(o);
  return (x, y) => {
    two.forEach(I => (I.count = 0));
    for (const t of T) {
      const I = two[Math.hypot(t[0] - x, t[1] - y) < 420 ? 0 : 1];
      // the arms (local x) stand square to the line
      M.makeRotationY(t[2] + Math.PI / 2).setPosition(t[0], t[3], -t[1]);
      I.setMatrixAt(I.count++, M);
    }
    for (const I of two) I.instanceMatrix.needsUpdate = true;
  };
}
