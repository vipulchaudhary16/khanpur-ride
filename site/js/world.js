// Land: ground, roads, fields, crops, trees, canal, ponds, poles.
import { THREE, H, U, EXT, patch, depthMat, b64, smooth, WATER_Y, depth, HAZE, EDGE } from './core.js';
import { L, Mesher } from './build.js';
const { Vector3: V3, Color } = THREE;

/* ---------- the same height formula for shaders ---------- */
export const HG = `
uniform sampler2D tRelief;
float H_(vec2 w){ vec2 p=vec2(w.x,-w.y); vec2 rl=textureLod(tRelief,(w-vec2(${EXT.x0.toFixed(1)},${(-EXT.y1).toFixed(1)}))/vec2(${EXT.w.toFixed(1)},${EXT.h.toFixed(1)}),0.).rg;
 float h=.55*sin(p.x/71.+1.3)*cos(p.y/93.+.4)+.30*sin((p.x+p.y)/43.+2.1)+.16*sin((p.x-1.7*p.y)/27.); return h*(1.-rl.g)-rl.r*3.; }`;
const MP = `vec2 mapUV(vec2 w){ return (w-vec2(${EXT.x0.toFixed(1)},${(-EXT.y1).toFixed(1)}))/vec2(${EXT.w.toFixed(1)},${EXT.h.toFixed(1)}); }`;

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
const rut = u => 0.055 * Math.exp(-((u / 0.3) ** 2)) - 0.085 * Math.exp(-(((Math.abs(u) - 0.74) / 0.27) ** 2)) + 0.06 * Math.exp(-(((Math.abs(u) - 1.32) / 0.3) ** 2));
export const kindAt = (r, s) => (r.sand && s > r.sand ? 'dirt' : r.k);
const RAISE = { hwy: 0.62, rural: 0.42, village: 0.17, cc: 0.11, lane: 0.075, dirt: 0.08 },
  KIND = { hwy: 0, rural: 1, village: 2, cc: 3, lane: 4, dirt: 5 };
export class Roads {
  constructor(list) {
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
    // side roads meet the bigger road at its height
    const ends = (r, i0, dir) => {
      const p = r.p[i0];
      let best = null;
      for (const q of list)
        if (q !== r && (KIND[q.k] < KIND[r.k] || (KIND[q.k] === KIND[r.k] && q.i < r.i))) {
          const h = this.near(q, p[0], p[1]);
          if (h && h.d < q.w / 2 + 2 && (!best || h.d < best.d)) best = h;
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
      if (e < 3 && (!b || (e < 0.4 ? KIND[r.k] * 0.01 + Math.max(e, 0) : e + 1) < (b.e < 0.4 ? KIND[b.r.k] * 0.01 + Math.max(b.e, 0) : b.e + 1)))
        b = h;
    }
    return b;
  }
  ground(x, y) {
    const g = H(x, y),
      h = this.at(x, y);
    if (!h) return { y: g, on: 0, h: null };
    const top = Math.max(h.y, g + 0.02);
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
    out.h = r.y[a] + (r.y[b] - r.y[a]) * t;
    out.dx = (q[0] - p[0]) / m;
    out.dy = (q[1] - p[1]) / m;
    return out;
  }
}

/* ---------- ground + road material ---------- */
export function groundMaterial(road, lite) {
  const fr = `precision highp sampler2DArray; uniform sampler2D tGround,tMask,uNoise,tTop,tRelief; uniform vec4 uTop; float gAO; uniform sampler2DArray tSurf,tSurfN; ${road ? 'varying vec4 vR; varying float vLift;' : ''} ${MP} vec3 gN; vec2 gUV; float gRo;
    vec3 det(vec2 p,float l,vec3 mean){ vec2 u=p/2.7,v=vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8)/9.1; vec3 a=texture(tSurf,vec3(u,l)).rgb,b=texture(tSurf,vec3(v,l)).rgb; return mix(a,b,.42)/mean; }`;
  const fm = `vec2 P=vW.xz; vec2 mp=mapUV(P); vec4 ns=texture2D(uNoise,P*.021),nf=texture2D(uNoise,P*.137); vec3 mac=texture2D(tGround,mp).rgb; float D=distance(vW,cameraPosition); float rl_=texture2D(tRelief,mp).r; mac=mix(mac,vec3(.36,.265,.16)*(.85+.3*ns.b),smoothstep(.08,.16,rl_)*smoothstep(-.9,-.25,vW.y+.6)); // the bank is sand, not pond
    float id=floor(texture2D(tMask,mp+(nf.rg-.5)*.0007).r*255.+.5); float l=14.; vec3 mean=vec3(.552,.392,.231); bool crop=(id>.5&&id<5.5)||(id>7.5&&id<8.5); if(crop){ l=15.; mean=vec3(.342,.209,.112); } else if(id>5.5&&id<6.5){ l=17.; mean=vec3(.305,.188,.102); } else if((id>6.5&&id<7.5)||(id>8.5&&id<9.5&&ns.r>.56)){ l=16.; mean=vec3(.413,.314,.162); }
    if(crop) mac=mix(vec3(.335,.225,.135)*(.80+.45*ns.b),mac,smoothstep(16.,44.,D));
    vec3 dt=det(P,l,mean); vec3 alb=mac*mix(vec3(1.),dt,.92); alb*=.90+.22*nf.b; gUV=P/2.7; gN=texture(tSurfN,vec3(gUV,l)).xyz; gRo=gN.z; gN=vec3(gN.x*2.-1.,1.-gN.y*2.,1.); float bs=1.5;
    ${lite ? '' : `if(id>10.5&&id<11.5){ // open ground: the prints of feet and hooves, and bits of litter
      float n_=1.-smoothstep(7.,32.,D); if(n_>0.){ float pr=0.; vec2 tl=vec2(0.);
        for(int i=0;i<4;i++){ float f=float(i); vec2 g=P*mat2(.8,.6,-.6,.8)*(1.5+.55*f)+f*7.31+(ns.rg-.5)*1.4,c=mod(floor(g),97.); vec2 h=fract(sin(vec2(dot(c,vec2(12.9898,78.233)),dot(c,vec2(39.346,11.135)))+f*5.1)*437.585); vec2 q=fract(g)-.5-(h-.5)*.55; float a=h.x*6.28,ca=cos(a),sa=sin(a); vec2 w=vec2(q.x*ca+q.y*sa,q.y*ca-q.x*sa)/vec2(.15+.07*h.y,.24); float k=exp(-dot(w,w)*1.6)*(.35+.65*h.y); k*=1.-smoothstep(.3,.5,max(abs(q.x),abs(q.y))); pr+=k; tl+=q*k*(3.6-.4*f); }
        alb*=1.+(.10-.20*pr)*n_; gN.xy+=tl*n_*vec2(1.,-1.)*.75;
        float gr=smoothstep(.56,.74,texture2D(uNoise,P*.043).g*.6+ns.g*.4); alb=mix(alb,alb*vec3(.80,.84,.62),gr*.6);
        vec2 g=P*1.3+3.7,c=mod(floor(g),89.); vec2 h=fract(sin(vec2(dot(c,vec2(26.65,9.373)),dot(c,vec2(17.41,61.17))))*437.585); if(h.x>.80-.25*smoothstep(.45,.7,ns.g)){ vec2 q=fract(g)-.5-(h.yx-.5)*.7; float a=h.y*40.,ca=cos(a),sa=sin(a); vec2 w=abs(vec2(q.x*ca+q.y*sa,q.y*ca-q.x*sa)); float t=step(w.x,.03+.07*h.y)*step(w.y,.02+.05*fract(h.y*7.)); float u=fract(h.y*13.); vec3 col=u<.55?vec3(.72,.69,.64):u<.68?vec3(.20,.36,.58):u<.78?vec3(.58,.16,.13):u<.86?vec3(.70,.55,.15):vec3(.22,.15,.10); alb=mix(alb,col,t*.85*n_); } } }`}
    ${
      road
        ? `{ float k=floor(vR.w+.5),u=vR.x,au=abs(u),hw=vR.z,v=vR.y; if(k<5.5){ float sh=(1.-smoothstep(hw+.5,hw+2.2,au))*smoothstep(.0,.12,vLift+(ns.a-.5)*.05); vec3 sm_=vec3(.505,.355,.212)*(.82+.36*ns.b); alb=mix(alb,sm_*mix(vec3(1.),${lite ? 'dt' : 'det(P,14.,vec3(.552,.392,.231))'},.92)*(.90+.22*nf.b),sh); } float rg=k<.5?.14:k<1.5?.55:k<2.5?.7:k<3.5?.30:1.1; float on=1.-smoothstep(-.16,.16,au-hw+((nf.r-.5)*.9+(ns.g-.5)*.9)*rg); if(k>5.5) on=0.;
      vec2 ru=vec2(u,v); vec4 rn=texture2D(uNoise,ru*vec2(.11,.017)),rf=texture2D(uNoise,ru*.31); vec3 c; vec3 bn; vec3 sand=vec3(.56,.41,.26);
      if(k<2.5){ vec2 q=ru/3.; c=texture(tSurf,vec3(q,13.)).rgb; bn=texture(tSurfN,vec3(q,13.)).xyz; c*=k<.5?.80:k<1.5?1.05:1.18; c*=.86+.30*rn.g; float dv=step(.1,vR.w)*step(vR.w,.4),mid=(hw+1.2)*.5; float lane=k<.5?(dv>.5?abs(abs(au-mid)-1.8):abs(au-2.4)):au; float tr=exp(-pow((abs(lane-.0)-.80)/.30,2.)); c*=1.-.13*tr*(.6+.6*rn.r); float pt=smoothstep(.70,.73,texture2D(uNoise,vec2(u*.10,v*.045)).b)*(k<.5?.25:1.); c=mix(c,c*vec3(.70,.70,.72),pt*.7);
        float du=smoothstep(hw-1.25,hw+.1,au+(rf.r-.5)*1.1)*(k<.5?.45:.75)+(k>.5?.22:.05)*smoothstep(.5,.8,rf.g)*(1.-tr*.7); c=mix(c,sand*(.8+.4*rf.b),clamp(du,0.,.92));
        if(k<.5){ float w=smoothstep(.22,.50,rf.r+.25); float m=step(dv>.5?abs(au-mid):au,.065)*step(mod(v,9.),3.)+step(abs(au-(hw-.32)),.06); c=mix(c,vec3(.72,.72,.68),m*w*.88); }
        else if(k<1.5) c=mix(c,vec3(.70,.69,.64),step(au,.05)*step(mod(v,9.),3.)*smoothstep(.30,.62,rf.r+.2)*.36); }
      else if(k<3.5){ vec2 q=ru/1.8; c=texture(tSurf,vec3(q,12.)).rgb*(.92+.25*rn.g); bn=texture(tSurfN,vec3(q,12.)).xyz; c=mix(c,sand*(.85+.3*rf.b),clamp(.18+.75*smoothstep(.45,.75,rf.g)*.6+.5*smoothstep(hw-.6,hw+.1,au),0.,.85)); }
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
  // ground in squares, coarse when far
  const mat = groundMaterial(false, lite),
    G = new THREE.Group(),
    nx = 11,
    nz = 10,
    W = EXT.w / nx,
    S = EXT.h / nz;
  const idx = (N, k) => {
    const I = [];
    for (let j = 0; j < N; j += k)
      for (let i = 0; i < N; i += k) {
        const a = j * (N + 1) + i,
          b = a + k,
          c = a + k * (N + 1),
          d = c + k;
        I.push(a, c, b, b, c, d);
      }
    return I;
  };
  // squares with a pond in them get twice the detail, so that the shore and the banks keep their shape
  const I = q => new THREE.Uint16BufferAttribute(idx(...q), 1),
    plain = [I([40, 1]), I([40, 5])],
    shore = [I([80, 1]), I([80, 2])],
    box = waters.map(w => [0, 1].map(k => [Math.min(...w.p.map(p => p[k])) - 12, Math.max(...w.p.map(p => p[k])) + 12])),
    items = [];
  for (let a = 0; a < nx; a++)
    for (let b = 0; b < nz; b++) {
      const x0 = EXT.x0 + a * W,
        z0 = -EXT.y1 + b * S,
        wet = box.some(([X, Y]) => X[0] < x0 + W && X[1] > x0 && Y[0] < -z0 && Y[1] > -z0 - S),
        step = wet ? 80 : 40,
        [fine, coarse] = wet ? shore : plain,
        P = [],
        N = [];
      for (let j = 0; j <= step; j++)
        for (let i = 0; i <= step; i++) {
          const x = x0 + (i * W) / step,
            z = z0 + (j * S) / step,
            y = H(x, -z),
            e = 1.5,
            nx = H(x - e, -z) - H(x + e, -z),
            nz = H(x, -z + e) - H(x, -z - e),
            m = Math.hypot(nx, 2 * e, nz);
          P.push(x, y, z);
          N.push(nx / m, (2 * e) / m, nz / m);
        }
      if (wet)
        for (let i = 1; i < step; i += 2)
          for (const [o, d] of [
            [i, 1],
            [step * (step + 1) + i, 1],
            [i * (step + 1), step + 1],
            [i * (step + 1) + step, step + 1],
          ])
            P[o * 3 + 1] = (P[(o - d) * 3 + 1] + P[(o + d) * 3 + 1]) / 2; // no gaps next to a plainer square
      const p = new THREE.Float32BufferAttribute(P, 3),
        q = new THREE.Float32BufferAttribute(N, 3),
        mk = I => {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', p);
          g.setAttribute('normal', q);
          g.setIndex(I);
          g.computeBoundingSphere();
          return g;
        };
      const m = lay(mk(fine), mat);
      m.name = 'land';
      m.renderOrder = 7;
      m.userData = { f: m.geometry, c: mk(coarse), x: x0 + W / 2, z: z0 + S / 2 };
      items.push(m);
      G.add(m);
    }
  const R = 9000,
    far = new THREE.BufferGeometry(),
    r0 = EXT.x0,
    r1 = EXT.x1,
    z0 = -EXT.y1,
    z1 = -EXT.y0,
    y = -0.9,
    P = [],
    q = (a, b, c, d) => P.push(a, y, b, a, y, d, c, y, b, c, y, b, a, y, d, c, y, d);
  q(-R, -R, R, z0 + 6);
  q(-R, z1 - 6, R, R);
  q(-R, z0, r0 + 6, z1);
  q(r1 - 6, z0, R, z1);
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
    G.add(m);
  }
  scene.add(G);
  return {
    mat,
    update(c) {
      for (const m of items) {
        const u = m.userData,
          k = Math.max(Math.abs(u.x - c.x), Math.abs(u.z - c.z)) < S / 2 + 90;
        m.geometry = k ? u.f : u.c;
      }
    },
  };
}

export function buildRoads(scene, roads, canals, lite) {
  const mat = groundMaterial(true, lite);
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -1;
  mat.polygonOffsetUnits = -1;
  const parts = [];
  const strip = (pts, k, hw, sect, pr) => {
    // pts:[x,y,height,s]; cut into pieces so far ones can be skipped
    for (let a = 0; a < pts.length - 1; a += 44) {
      const seg = pts.slice(a, a + 45),
        P = [],
        N = [],
        R = [],
        I = [],
        m = sect(seg[0]).length;
      seg.forEach((p, i) => {
        const A = pts[Math.max(a + i - 1, 0)],
          B = pts[Math.min(a + i + 1, pts.length - 1)],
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
          N.push((-dh / q) * nx, du / q, (dh / q) * ny);
          R.push(c[3], p[3], hw, k + (p[5] || 0) * 0.4);
        });
      });
      for (let i = 0; i < seg.length - 1; i++)
        for (let j = 0; j < m - 1; j++) {
          const o = i * m + j;
          I.push(o, o + 1, o + m, o + 1, o + m + 1, o + m);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 4));
      g.setIndex(I);
      g.computeBoundingSphere();
      const o = lay(g, mat);
      o.name = 'road';
      o.renderOrder = pr;
      o.position.y = 0;
      parts.push(o);
      scene.add(o);
    }
  };
  const pieces = roads.list.flatMap(r => {
    const m = r.sand ? r.s.findIndex(s => s >= r.sand) : r.p.length - 1;
    return [[r, r.k, 0, m], ...(r.sand ? [[r, 'dirt', m, r.p.length - 1]] : [])];
  });
  for (const [r, kind, i0, i1] of pieces) {
    const k = KIND[kind],
      hw = r.w / 2,
      cam = k < 3 ? 0.05 : 0.02,
      lift = (6 - KIND[r.k]) * 0.006;
    strip(
      r.p.map((p, i) => [p[0], p[1], r.y[i] + lift, r.s[i], onBridge(r, r.s[i]), deepAt(r, r.s[i])]).slice(i0, i1 + 1),
      r.med ? 0.25 : k, // 0.25 = highway with two halves
      hw,
      (p, nx = 0, ny = 0) => {
        const g = u => H(p[0] + nx * u, p[1] + ny * u);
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
        const dp = p[5] ? p[5] * (0.85 + 0.3 * Math.sin(p[3] * 0.41) * Math.sin(p[3] * 0.17 + 1)) : 0;
        return Q.map(([u, t]) => [
          u,
          t ? dp * rut(u) + Math.max(p[2] - cam * Math.pow(Math.abs(u) / hw, 2) * (Math.abs(u) > hw ? 1.6 : 1), g(u) + 0.03) : g(u) - (depth(p[0] + nx * u * 2, p[1] + ny * u * 2) > 0 ? 0.9 : 0.22),
        ]);
      },
      6 - k,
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
    strip(
      q > 0 ? C : [...C].reverse().map(p => [p[0], p[1], 0, s - p[3]]),
      6,
      1,
      (p, nx = 0, ny = 0) => {
        const g = u => H(p[0] + nx * u, p[1] + ny * u);
        return [
          [hw - 0.2, H(p[0], p[1]) + top],
          [hw, g(hw) + top],
          [hw + 6.4, g(hw + 6) + top],
          [hw + 12.6, g(hw + 12.6) - 0.25],
        ];
      },
      0,
    );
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
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
  wg.setIndex(wi);
  wg.computeBoundingSphere();
  return { mat, lining: M, water: wg, parts };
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
      vec3 col=mix(dp,sky,clamp(F+.06,0.,1.)); float s=max(dot(R,uSun),0.); col+=hazeCol(uSun)*(pow(s,420.)*6.+pow(s,60.)*.25)*(1.-uDusk*.8);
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
export function buildCrops(scene, data, roads, q) {
  const cs = new Map(),
    SZ = 300,
    get = (x, y, a) => {
      const k = Math.floor(x / SZ) + ',' + Math.floor(y / SZ) + a;
      cs.has(k) || cs.set(k, { P: [], T: [], I: [], a, N: [] });
      return cs.get(k);
    };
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
      for (let i = 0; i + 1 < X.length; i += 2)
        if (X[i + 1] - X[i] > 2) f([X[i] * c - y * s, X[i] * s + y * c], [X[i + 1] * c - y * s, X[i + 1] * s + y * c]);
    }
  };
  const orchard = [];
  for (const f of data.fields) {
    let cx = 0,
      cy = 0;
    for (const p of f.p) {
      cx += p[0];
      cy += p[1];
    }
    cx /= f.p.length;
    cy /= f.p.length;
    const D = CROPS[f.c];
    if (
      f.c === 7 &&
      ['main', 'app', 'farm', 'west', 'southtrk', 'nh'].some(r => {
        const h = roads.near(roads.by[r], cx, cy);
        return h.d < 170;
      })
    )
      rows(f.p, f.a, 4.6, (a, b) => {
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = 2; s < d; s += 3.9) orchard.push([a[0] + ((b[0] - a[0]) * s) / d, a[1] + ((b[1] - a[1]) * s) / d]);
      });
    if (!D) continue;
    const [w, h, , ls, lt, ht] = D,
      g = get(cx, cy, 't'),
      c = get(cx, cy, 's'),
      n = f.p.length;
    for (let i = 0; i < n; i++) line(c, f.p[i], f.p[(i + 1) % n], w, h, ls, 1);
    if (f.c < 2) rows(f.p, f.a, f.c ? 4.2 : 3.4, (a, b) => line(c, a, b, w, h, ls, 1));
    const sh = f.p.map(p => new THREE.Vector2(p[0], p[1])),
      I = THREE.ShapeUtils.triangulateShape(sh, []),
      o = g.P.length / 3,
      tw = f.c === 0 ? 2.4 : f.c === 1 ? 1.2 : f.c === 3 ? 1 : 0.8;
    f.p.forEach(p => {
      g.P.push(p[0], H(p[0], p[1]) + ht, -p[1]);
      g.T.push((p[0] * Math.cos(f.a) + p[1] * Math.sin(f.a)) / tw, (-p[0] * Math.sin(f.a) + p[1] * Math.cos(f.a)) / tw, lt, 0);
    });
    I.forEach(t => g.I.push(o + t[0], o + t[1], o + t[2]));
  }
  for (const l of data.hedges)
    for (let i = 0; i + 1 < l.length; i++) {
      const a = l[i],
        b = l[i + 1],
        c = get(a[0], a[1], 's'),
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = ((b[1] - a[1]) / d) * 0.28,
        ny = (-(b[0] - a[0]) / d) * 0.28;
      line(c, a, b, 2.4, 1.3, 11, 2, -0.08);
      line(c, [a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], 2.4, 1.15, 11, 2, -0.08);
    }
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
    fmap: `vec4 t_=texture(tCrop,vec3(vT.xy,floor(vT.z+.5))); float D=distance(vW,cameraPosition); vec4 n_=texture2D(uNoise,vW.xz*.017); float hole=smoothstep(.72,.80,n_.g); float cv=edge(1.,.5,smoothstep(12.,24.,D)*(1.-hole*.9)); if(cv<.03) discard; diffuseColor.a=cv; vec3 c_=t_.rgb; float lay_=floor(vT.z+.5); c_=mix(c_,c_*vec3(1.05,.98,.9)*1.15,n_.r); if(lay_<4.) c_*=1.12; diffuseColor.rgb=c_*(.88+.24*texture2D(uNoise,vW.xz*.09).b);`,
    fnormal: LEAFY('.62'),
    flight: 'reflectedLight.indirectDiffuse*=.86;' + GLOW,
  });
  for (const c of cs.values()) {
    if (!c.I.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(c.P, 3));
    g.setAttribute('aT', new THREE.Float32BufferAttribute(c.T, 4));
    const N = new Int8Array((c.P.length / 3) * 4);
    for (let i = 1; i < N.length; i += 4) N[i] = 127;
    g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
    g.setIndex(c.P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(c.I, 1) : new THREE.Uint16BufferAttribute(c.I, 1));
    g.computeBoundingSphere();
    const m = lay(g, c.a === 's' ? sideM : topM);
    m.name = 'crop';
    m.renderOrder = -1;
    scene.add(m);
  }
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
  const tv = `attribute vec4 aO; varying vec4 vT; uniform sampler2D tMask,uNoise; uniform vec3 uFocus; ${WIND} ${HG} ${MP} varying float vN;`,
    tb = `{ vec2 p=aO.xy+${R.toFixed(1)}*floor((uFocus.xz-aO.xy)/${R.toFixed(1)}+.5); float id=floor(textureLod(tMask,mapUV(p),0.).r*255.+.5); vec4 n_=textureLod(uNoise,p*.017,0.); vec4 n2=textureLod(uNoise,p*.05,0.); vec2 wh=vec2(0.); float l=0.,dn=0.;
    ${CROPS.map((c, i) => `if(id>${i + 0.5}&&id<${i + 1.5}){ wh=vec2(${c[0].toFixed(2)},${c[1].toFixed(2)}); l=${c[3].toFixed(1)}; dn=${c[2].toFixed(2)}; if(n_.g>.74) dn*=.3; }`).join('\n')}
    if(id<.5||id>5.5){ wh=vec2(.9,.58); l=10.; dn=id>9.5?0.:id>8.5?smoothstep(.46,.70,n2.r)*.50:id<.5?smoothstep(.70,.86,n2.r)*.10:id>6.5&&id<7.5?.62:.12; }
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
  tm.renderOrder = -1;
  tm.frustumCulled = false;
  tm.receiveShadow = true;
  scene.add(tm);
  return { orchard };
}

/* ---------- trees and bushes ---------- */
export function buildPlants(scene, data, meta, leafT, farT, q, roads) {
  const dec = o => {
    const p = b64(o.p, Int16Array),
      d = b64(o.d, Uint8Array),
      A = [];
    for (let i = 0; i < o.n; i++) A.push({ sp: d[i * 3], x: p[i * 2] / 8, y: p[i * 2 + 1] / 8, s: d[i * 3 + 1] / 200, r: d[i * 3 + 2] / 255 });
    return A;
  };
  const T = dec(data.trees),
    B = dec(data.bushes).concat(
      (data.orchard || []).map((p, i) => ({ sp: 2 + (i % 2), x: p[0], y: p[1], s: 0.62 + ((i * 37) % 20) / 100, r: (i * 0.381) % 1, o: 1 })),
    );
  T.forEach(t => (t.h = H(t.x, t.y)));
  B.forEach(t => {
    const m = t.sp > 1 && t.s < 0.41 && roads.at(t.x, t.y);
    t.h = m && m.r.med ? m.y + 0.2 : H(t.x, t.y);
  });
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
  const all = T.length + B.length,
    G = new THREE.InstancedBufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  G.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  G.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  G.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new Float32Array(all * 4),
    C = new Float32Array(all * 4),
    TP = meta.trees,
    BP = meta.bushes;
  T.forEach((t, i) => {
    A.set([t.x, t.h, -t.y, t.s], i * 4);
    C.set([t.sp * 8, TP[t.sp].half, 8, t.r], i * 4);
  });
  B.forEach((t, j) => {
    const i = T.length + j;
    A.set([t.x, t.h - 0.05, -t.y, t.s], i * 4);
    C.set([BP[t.sp].cell, BP[t.sp].half, 3, t.r], i * 4);
  });
  const order = Array.from({ length: all }, (_, i) => i).sort(() => Math.random() - 0.5),
    A2 = new Float32Array(all * 4),
    C2 = new Float32Array(all * 4);
  order.forEach((o, i) => {
    A2.set(A.subarray(o * 4, o * 4 + 4), i * 4);
    C2.set(C.subarray(o * 4, o * 4 + 4), i * 4);
  });
  G.setAttribute('aA', new THREE.InstancedBufferAttribute(A2, 4));
  G.setAttribute('aB', new THREE.InstancedBufferAttribute(C2, 4));
  G.instanceCount = all;
  // seen from high above, the cards lean back towards you
  const farH = {
    key: 'far',
    vpars: `attribute vec4 aA,aB; varying vec2 vU; varying vec3 vN3; varying float vF,vH,vB;`,
    vbegin: `{ vec3 d=cameraPosition-aA.xyz; float D=length(d.xz); vec3 f=vec3(d.x,0.,d.z)/max(D,.01),r=vec3(f.z,0.,-f.x); float isT=step(5.,aB.z); float an=atan(f.x,f.z)+aB.w*6.2831853; float c=aB.x+(isT>.5?mod(floor(an/6.2831853*8.+.5),8.):floor(aB.w*2.99)); vU=(vec2(mod(c,8.),floor(c/8.))+vec2(mix(uv.x,1.-uv.x,step(.5,fract(aB.w*7.))*(1.-isT)),1.-uv.y)*.99+.005)/vec2(8.,6.);
      float s=aA.w*aB.y; if(D>${q.treeFar.toFixed(1)}||(isT<.5&&D>${(q.treeFar * 0.55).toFixed(1)})) s=0.; vec3 v=normalize(d),u=normalize(mix(vec3(0.,1.,0.),vec3(0.,1.,0.)-v*v.y,smoothstep(24.,60.,d.y)*step(.01,1.-v.y))); transformed=aA.xyz+r*position.x*s+vec3(0.,s,0.)+u*(position.y*2.-1.)*s; vN3=normalize(r*position.x*.9+vec3(0.,position.y*1.5-.35,0.)+f*.55); vF=isT>.5?smoothstep(${(N0 - 7).toFixed(1)},${(N0 - 3.5).toFixed(1)},D+max(d.y-45.,0.)*2.):1.; vH=aB.w; vB=isT<.5&&aB.x<37.5?1.:0.; }`,
    fpars: `uniform sampler2D tFar; varying vec2 vU; varying vec3 vN3; varying float vF,vH,vB; ${EDGE} ${LEAFC}`,
    fmap: `vec4 t_=texture2D(tFar,vU,-.6); float D=distance(vW,cameraPosition); float cv=edge(t_.a*(1.+min(D*.004,.9)),.42,vF); if(cv<.03) discard; diffuseColor=vec4(dusty(t_.rgb)*(.84+.34*fract(vH*13.7))*mix(vec3(1.),vec3(1.10,1.02,.84),fract(vH*5.3))*mix(vec3(1.),vec3(.62,.83,.55),vB),cv);`, // baval is a fresh green
    fnormal: 'normal=normalize((viewMatrix*vec4(vN3,0.)).xyz);' + LEAFY('.42'),
    flight: GLOW,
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
  // in a thicket one shade per patch is enough, and none that a road strip would cut off
  const dark = new Set(),
    lit = order.map((_, i) => i).filter(i => {
      const o = order[i];
      if (o < T.length) return true;
      const t = B[o - T.length],
        k = Math.floor(t.x / 6) + ',' + Math.floor(t.y / 6);
      if (dark.has(k) || [-3.5, 0, 3.5].some(a => roads.at(t.x + a, t.y) || roads.at(t.x, t.y + a))) return false;
      dark.add(k);
      return true;
    }),
    A3 = new Float32Array(lit.length * 4),
    C3 = new Float32Array(lit.length * 4);
  lit.forEach((o, i) => {
    A3.set(A2.subarray(o * 4, o * 4 + 4), i * 4);
    C3.set(C2.subarray(o * 4, o * 4 + 4), i * 4);
  });
  SG.setAttribute('aA', new THREE.InstancedBufferAttribute(A3, 4));
  SG.setAttribute('aB', new THREE.InstancedBufferAttribute(C3, 4));
  SG.instanceCount = lit.length;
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
      flight: 'reflectedLight.indirectDiffuse*=vA; reflectedLight.directDiffuse*=mix(.55,1.,vA);' + GLOW,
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
    for (let i = 0; i < kn.length; i += 3) if (!kn[i] && !kn[i + 1] && !kn[i + 2]) KN[i + 1] = 1; // a corner without a direction would draw as a broken, glowing pixel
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
    update(x, y, force) {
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

/* ---------- poles, wires, milestones, boards ---------- */
/* light on the ground at dusk: street lamps and the headlight */
export function buildGlow(scene, lamps, roads) {
  const G = new THREE.BufferGeometry(),
    P = [],
    Q = [],
    I = [],
    n = 9,
    R = 8.5;
  for (const p of lamps) {
    const o = P.length / 3;
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * 2 - 1,
          v = (j / n) * 2 - 1,
          x = p[0] + u * R,
          z = p[2] + v * R;
        P.push(x, Math.max(roads.ground(x, -z).y, WATER_Y) + 0.06, z);
        Q.push(u, v);
        if (i && j) {
          const d = o + j * (n + 1) + i,
            c = d - 1,
            b = d - n - 1,
            a = b - 1;
          I.push(a, c, b, b, c, d);
        }
      }
  }
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  G.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 2));
  G.setIndex(I);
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
  scene.add(b);
  return b;
}
export function buildPoles(scene, data, V, roads) {
  const lines = [],
    lamps = [];
  data.poles.forEach(run => {
    let last = null;
    run.p.forEach((p, i) => {
      const g = roads.ground(p[0], p[1]).y,
        m = V.get(p[0], p[1]);
      if (run.k === 2) {
        // concrete fence post with two wires
        m.at(p[0], g - 0.2, -p[1], p[2]);
        m.box(-0.055, 0.055, 0, 1.6, -0.055, 0.055, L.concrete, [226, 214, 198], { ao0: 0.7 });
        const W = [0.75, 1.35].map(y => m.w(0, y, 0));
        if (last && Math.hypot(W[0][0] - last[0][0], W[0][2] - last[0][2]) < 7) W.forEach((b, j) => lines.push(...last[j], ...b));
        last = W;
        return;
      }
      if (run.k === 3) {
        // street light in the middle of the highway, one arm over each side
        m.at(p[0], g, -p[1], p[2] + Math.PI / 2);
        m.box(-0.2, 0.2, 0, 0.4, -0.2, 0.2, L.concrete, [226, 220, 208]);
        m.pole([0, 0.3, 0], [0, 8.4, 0], 0.075, L.flat, [186, 190, 194], 6);
        for (const s of [-1, 1]) {
          m.pole([0, 8.3, 0], [0, 8.9, s * 1.9], 0.04, L.flat, [186, 190, 194], 5);
          m.box(-0.13, 0.13, 8.84, 8.94, Math.min(s * 1.8, s * 2.6), Math.max(s * 1.8, s * 2.6), L.flat, [196, 198, 202], { skip: 'u' });
          const z0 = s * 1.85,
            z1 = s * 2.55;
          m.quad([-0.1, 8.835, Math.min(z0, z1)], [0.1, 8.835, Math.min(z0, z1)], [0.1, 8.835, Math.max(z0, z1)], [-0.1, 8.835, Math.max(z0, z1)], L.lamp, [250, 246, 232]);
          if (i % 2 === 0) lamps.push(m.w(0, 8.8, s * 3.4));
        }
        return;
      }
      const big = run.k === 0,
        h = big ? 8.6 : 7.4;
      m.at(p[0], g - 0.3, -p[1], p[2] + Math.PI / 2);
      if (big) m.box(-0.11, 0.11, 0, h, -0.075, 0.075, L.concrete, [226, 220, 208], { ao0: 0.7 });
      else {
        // the village poles look like a ladder: two legs with holes between them
        const C = [214, 204, 192];
        m.box(-0.13, 0.13, 0, 1.9, -0.07, 0.07, L.concrete, C, { ao0: 0.7 });
        for (const s of [-1, 1]) m.box(s * 0.1 - 0.035, s * 0.1 + 0.035, 1.9, h, -0.06, 0.06, L.concrete, C, { ao0: 1, skip: 'u' });
        m.fine(() => {
          for (let y = 2.35; y < h; y += 0.66) m.box(-0.07, 0.07, y, y + 0.2, -0.05, 0.05, L.concrete, C, { ao0: 0.9, skip: 'lr' });
        });
      }
      const arm = (y, w) => m.box(-w, w, y, y + 0.07, -0.04, 0.04, L.flat, [96, 92, 90]),
        ins = [];
      if (big) {
        arm(h - 0.35, 0.95);
        for (const x of [-0.85, 0, 0.85]) {
          m.lathe(
            [
              [0.03, h - 0.28],
              [0.055, h - 0.24],
              [0.04, h - 0.18],
              [0.055, h - 0.14],
              [0.02, h - 0.08],
            ],
            x,
            0,
            8,
            L.flat,
            [236, 232, 224],
          );
          ins.push([x, h - 0.1, 0]);
        }
      } else {
        for (const y of [h - 0.3, h - 0.62, h - 0.94, h - 1.26]) {
          m.box(0.11, 0.22, y, y + 0.05, -0.03, 0.03, L.flat, [96, 92, 90]);
          m.lathe(
            [
              [0.03, y - 0.05],
              [0.05, y],
              [0.03, y + 0.06],
            ],
            0.2,
            0,
            6,
            L.flat,
            [226, 222, 214],
          );
          ins.push([0.2, y, 0]);
        }
        if (i % 2 === 0) {
          m.pole([0, h - 0.15, 0], [0, h + 0.25, 1.0], 0.025, L.flat, [120, 122, 126]);
          m.box(-0.1, 0.1, h + 0.2, h + 0.27, 0.8, 1.35, L.flat, [190, 192, 196], { skip: 'u' });
          m.quad([-0.08, h + 0.195, 0.84], [0.08, h + 0.195, 0.84], [0.08, h + 0.195, 1.32], [-0.08, h + 0.195, 1.32], L.lamp, [250, 246, 232]);
          const w = m.w(0, h, 1.1);
          lamps.push(w);
        }
      }
      const W = ins.map(q => m.w(...q));
      if (last && Math.hypot(W[0][0] - last[0][0], W[0][2] - last[0][2]) < 70)
        W.forEach((b, j) => {
          const a = last[j];
          let q = a;
          for (let k = 1; k <= 6; k++) {
            const t = k / 6,
              s = big ? 1.0 : 0.7,
              r = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - s * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
            lines.push(...q, ...r);
            q = r;
          }
        });
      last = W;
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  const mat = patch(new THREE.LineBasicMaterial({ color: 0x1c1b1d, transparent: true, opacity: 0.62 }), { key: 'wire', vworld: '' });
  scene.add(new THREE.LineSegments(g, mat));
  return lamps;
}
