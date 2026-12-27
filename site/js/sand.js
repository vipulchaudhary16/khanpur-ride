// Deep sand on the road to the house: the bike gets slow and shaky, and falls when it goes too fast, turns hard or brakes in it.
// The rider sits in the sand, gets up and lifts the bike. How deep the sand is, is in `deep` of the road in village.json.
import { THREE, U } from './core.js';
import { deepAt } from './world.js';
const clamp = (v, a, b) => Math.min(Math.max(v, a), b),
  ease = (a, b, x) => ((x = clamp((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x));
const FLAT = 1.24, // how far over a fallen bike lies
  LIFT = { scooter: 0.13, bullet: 0.17 }, // the handlebar and the engine hold it off the ground
  SIT = 1.9, // seconds in the sand
  RISE = 1.25,
  STAND = 13 / 14, // last frame of the clip "up"
  LIFTS = { scooter: 1.15, bullet: 1.8 }; // seconds to put it back on its wheels

/* ---------- sand that flies ---------- */
export class Dust {
  constructor(scene, n = 150) {
    this.n = n;
    this.i = 0;
    this.v = new Float32Array(n * 3);
    this.a = { p: new Float32Array(n * 3).fill(-99), s: new Float32Array(n * 3) }; // s = size, age, how long it lives
    this.a.s.fill(1);
    const g = (this.g = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(this.a.p, 3));
    g.setAttribute('aS', new THREE.BufferAttribute(this.a.s, 3));
    this.m = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uSkyUp: U.uSkyUp, uDusk: U.uDusk, uH: { value: 700 } },
        vertexShader:
          'attribute vec3 aS; uniform float uH; varying float vA; void main(){ float t=clamp(aS.y/aS.z,0.,1.); vA=(1.-t)*(1.-t)*smoothstep(0.,.08,t); vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(uH*aS.x*(.45+1.6*t)/max(-p.z,.3),uH*.6); }',
        fragmentShader:
          'uniform vec3 uSkyUp; uniform float uDusk; varying float vA; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.||vA<.01) discard; gl_FragColor=vec4(vec3(.72,.55,.37)*mix(1.,.16,uDusk),(1.-r)*(1.-r)*vA*.42);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
      }),
    );
    this.m.frustumCulled = false;
    this.m.visible = false;
    this.m.renderOrder = 4;
    scene.add(this.m);
    this.left = 0;
  }
  puff(x, y, z, vx, vy, vz, size, life) {
    const i = this.i++ % this.n;
    this.a.p.set([x, y, z], i * 3);
    this.v.set([vx, vy, vz], i * 3);
    this.a.s.set([size, 0, life], i * 3);
    this.left = Math.max(this.left, life);
  }
  update(dt) {
    this.left -= dt;
    this.m.visible = this.left > 0;
    if (!this.m.visible) return;
    this.m.material.uniforms.uH.value = innerHeight;
    const { p, s } = this.a,
      k = Math.exp(-dt * 2.6);
    for (let i = 0; i < this.n; i++) {
      s[i * 3 + 1] += dt;
      if (s[i * 3 + 1] > s[i * 3 + 2]) continue;
      for (let j = 0; j < 3; j++) p[i * 3 + j] += (this.v[i * 3 + j] = this.v[i * 3 + j] * k - (j === 1 ? dt * 0.5 : 0)) * dt;
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.aS.needsUpdate = true;
  }
}

export class Sand {
  constructor(scene, { ride, foot, sound, say }) {
    Object.assign(this, { r: ride, foot, sound, say });
    ride.sand = this;
    this.dust = new Dust(scene);
    this.w = 0; // how shaky: at 1 it falls
    this.deep = 0;
    this.t = 0;
    this.fall = null;
    this.told = this.warned = -1e9;
  }
  get bike() {
    return this.r.mode === 'scooter' || this.r.mode === 'bullet';
  }
  // how deep the sand is under the wheels; firmer in the tracks that the tractors pressed
  under() {
    const r = this.r;
    let d = r.road && r.road.deep ? deepAt(r.road, r.s) : 0;
    if (d) d *= 1 - 0.45 * Math.exp(-(((Math.abs(r.latr) - 0.74) / 0.27) ** 2));
    return (this.deep = d);
  }
  // once a frame while riding: shakes the handlebar, and tips over when it is too much
  shake(dt, I) {
    const r = this.r,
      v = Math.abs(r.v),
      d = this.bike ? this.deep : 0;
    let to =
      d *
      (0.16 + 0.34 * Math.max(0, v - 3.3) + 1.5 * Math.abs(r.st) * Math.min(1, v / 3) + 0.4 * (I.stop || 0) * Math.min(1, v / 5)) *
      (r.mode === 'scooter' ? 1.08 : 0.92);
    if (r.auto) to = Math.min(to, 0.62); // it knows the road
    this.w += (to - this.w) * Math.min(1, dt * (to > this.w ? 1.15 : 1.7));
    if (this.w < 0.01) return 0;
    this.t += dt;
    const go = Math.min(1, v / 2.2),
      now = performance.now();
    r.st += this.w * go * (1.5 * Math.sin(this.t * 6.3) + 1.0 * Math.sin(this.t * 10.7 + 1)) * dt;
    if (d > 0.35 && !r.auto && now - this.told > 240000) {
      this.told = this.warned = now;
      this.foot.talk.tell(['sand']) || this.say('ઊંડી રેતી', 'Deep sand. Go slow, turn gently and stay in the wheel tracks', 5);
    } else if (this.w > 0.62 && !r.auto && now - this.warned > 5000) {
      this.warned = now;
      this.say('ધીમે, ધીમે!', 'Slow down or you will fall', 2.2);
    }
    // the back wheel throws sand
    if (d > 0.3 && v > 0.8 && Math.random() < dt * 26 * Math.min(1, v / 4)) {
      const s = Math.sin(r.ry),
        c = -Math.cos(r.ry);
      this.dust.puff(
        r.x - s * 0.72,
        r.h + 0.06,
        -(r.y - c * 0.72),
        -s * v * 0.3 + (Math.random() - 0.5) * 0.6,
        0.5 + Math.random() * 0.7,
        c * v * 0.3 + (Math.random() - 0.5) * 0.6,
        0.22 + Math.random() * 0.2,
        0.7 + Math.random() * 0.5,
      );
    }
    if (this.w > 1 && v > 1.2) this.tip();
    return this.w * go * 0.15 * Math.sin(this.t * 6.3 + 0.7);
  }
  tip() {
    const r = this.r,
      q = Math.abs(r.lean) > 0.03 ? r.lean : -r.st || 1;
    this.fall = { t: 0, m: r.mode, side: Math.sign(q) || 1, a: r.lean, x: r.x, y: r.y };
    r.halt = 0;
    this.w = 0;
    this.sound.crash(r.mode);
    this.foot.changed();
  }
  // which clip the person is in right now, for ride.pose
  get clip() {
    const F = this.fall;
    if (!F || this.r.mode !== 'walk') return null;
    const low = this.r.who === 'girl' ? 0.62 : 0.47; // how far down to reach the bike
    if (F.up) return { clip: 'up', ph: STAND * (F.t < 0.3 ? 1 - (1 - low) * ease(0, 0.3, F.t) : low + (1 - low) * ease(0.35, 1, (F.t - 0.3) / F.up)) };
    return { clip: 'up', ph: STAND * ease(0, 1, (F.t - SIT) / RISE) };
  }
  // instead of the normal riding while something falls or is lifted
  step(dt) {
    const F = this.fall,
      r = this.r;
    F.t += dt;
    // chose another vehicle, or jumped to another place meanwhile
    if (Math.hypot(r.x - F.x, r.y - F.y) > 3 || (r.mode === 'walk' ? !r.park || r.park.m !== F.m : r.mode !== F.m)) {
      this.fall = null;
      return;
    }
    if (F.up) this.lifting(F, dt);
    else if (r.mode !== 'walk') {
      // over it goes, still sliding
      const k = clamp(F.t / 0.46, 0, 1);
      r.lean = F.a + (F.side * FLAT - F.a) * k * k;
      this.lift = LIFT[F.m] * k * k;
      r.v *= Math.exp(-dt * 4.5);
      r.st += (-F.side * 0.5 - r.st) * Math.min(1, dt * 7);
      r.ry += F.side * r.v * 0.22 * dt;
      const p = { x: r.x + Math.sin(r.ry) * r.v * dt, y: r.y - Math.cos(r.ry) * r.v * dt };
      r.solids.push(p, 0.6, false);
      r.x = p.x;
      r.y = p.y;
      r.odo += r.v * dt * 0.5;
      r.h += (r.land(r.x, r.y).y - r.h) * Math.min(1, dt * 14);
      if (k > 0.72) this.thrown(F);
    } else {
      const k = F.t - F.hit;
      r.park.down = F.side * (FLAT - 0.45 * Math.exp(-k * 13) * Math.abs(Math.cos(k * 15)));
      if (F.t > SIT + RISE) {
        this.fall = null;
        this.foot.changed();
        this.say('પડી ગયા!', 'Go to the bike and pick it up. Slower next time', 4.5);
      }
    }
    F.x = r.x;
    F.y = r.y;
    r.pose(dt);
  }
  thrown(F) {
    const r = this.r,
      v = r.v;
    F.hit = F.t;
    r.park = {
      m: F.m,
      x: r.x,
      y: r.y,
      h: r.h,
      ry: r.ry,
      pit: 0,
      rol: 0,
      st: -F.side * 0.5,
      road: r.road,
      s: r.s,
      lat: r.latr,
      down: F.side * FLAT,
      lift: LIFT[F.m],
    };
    r.mode = 'walk';
    const p = this.next(r.park, F.side, 1.2, 0.45);
    r.x = p.x;
    r.y = p.y;
    r.h = r.land(p.x, p.y).y;
    r.ry = r.park.ry + F.side * 0.35;
    r.v = r.st = r.lean = this.lift = 0;
    r.bump = 1;
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * 6.283,
        q = 0.3 + Math.random() * 1.7;
      this.dust.puff(
        r.park.x + Math.cos(a) * 0.5,
        r.h + 0.08 + Math.random() * 0.2,
        -r.park.y + Math.sin(a) * 0.5,
        Math.cos(a) * q + Math.sin(r.ry) * v * 0.3,
        0.3 + Math.random() * 1.2,
        Math.sin(a) * q - -Math.cos(r.ry) * v * 0.3,
        0.45 + Math.random() * 0.75,
        0.9 + Math.random() * 1.1,
      );
    }
    navigator.vibrate?.([70, 40, 110]);
    this.foot.thrown(F.side);
    this.fell && this.fell();
    this.foot.talk.tell(['fell']);
    this.foot.changed();
  }
  // a place beside the bike, on the side to which its top lies
  next(k, side, l, f) {
    const c = Math.cos(k.ry),
      s = Math.sin(k.ry),
      at = q => ({ x: k.x - q * l * c + f * s, y: k.y - q * l * s - f * c }),
      p = at(side);
    this.r.solids.push(p, 0.36, 1);
    return p;
  }
  near() {
    const r = this.r,
      k = r.park;
    return !this.fall && r.mode === 'walk' && k && k.down && Math.hypot(k.x - r.x, k.y - r.y) < 2.6;
  }
  raise() {
    const r = this.r;
    this.fall = {
      t: 0,
      m: r.park.m,
      up: LIFTS[r.park.m],
      side: Math.sign(r.park.down),
      to: this.next(r.park, Math.sign(r.park.down), 0.95, 0.1),
      x: r.x,
      y: r.y,
    };
    r.v = r.st = 0;
    this.foot.changed();
  }
  lifting(F, dt) {
    const r = this.r,
      k = r.park,
      e = Math.min(1, dt * 9),
      u = clamp((F.t - 0.35) / F.up, 0, 1),
      // it comes up slowly, sinks back a little, then goes over the top
      h = clamp(u * 1.12 - 0.12 * Math.sin(u * 9.4) * (1 - u), 0, 1);
    r.x += (F.to.x - r.x) * e;
    r.y += (F.to.y - r.y) * e;
    r.h += (r.land(r.x, r.y).y - r.h) * e;
    const a = Math.atan2(k.x - r.x, -(k.y - r.y)) - r.ry;
    r.ry += Math.atan2(Math.sin(a), Math.cos(a)) * e;
    k.down = F.side * FLAT + (-0.13 - F.side * FLAT) * h * h * (3 - 2 * h);
    k.lift = LIFT[F.m] * (1 - ease(0.2, 0.9, h));
    if (u < 1) return;
    delete k.down;
    delete k.lift;
    this.fall = null;
    this.sound.tread(this.r, 2);
    this.foot.changed();
    this.say('ચાલો, બેસી જાઓ', 'Get on. Slowly here, in the wheel tracks', 4);
  }
}
