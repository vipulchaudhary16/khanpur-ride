// On foot and with company: getting down and back on, temple bells, the stair of the water tank, giving people a lift.
import { THREE, depth, pick } from './core.js';
import { bakePose, SPEC } from './ride.js';
import { onBridge } from './world.js';
const { Vector3: V3 } = THREE;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)),
  clamp = (v, a, b) => Math.min(Math.max(v, a), b);

// where a passenger sits: [left, up, forward], turned by; women sit sideways on two wheels
export const SEAT = { scooter: [0, 0.4, -0.7], bullet: [0, 0.42, -0.74], tractor: [0.74, 0.86, -0.66] };
const CYCLE = { man: 1.42, dada: 1.12, woman: 0.98 };

// the middle of the houses within a kilometre of a point: [x, y]
function middle(homes, x, y) {
  const near = [];
  for (let i = 0; i < homes.n; i++) {
    const p = [homes.P[i * 2] / 100, homes.P[i * 2 + 1] / 100];
    if (Math.hypot(p[0] - x, p[1] - y) < 1000) near.push(p);
  }
  return [0, 1].map(k => {
    const v = near.map(p => p[k]).sort((a, b) => a - b),
      at = f => v[Math.floor(f * (v.length - 1))];
    return (at(0.05) + at(0.95)) / 2;
  });
}

export class Foot {
  // place = the files of the village, places = the named spots on its map, homes = its houses
  constructor(scene, { ride, life, roads, solids, sound, talk, place, places, feet, crowd, stopFor, say, homes }) {
    Object.assign(this, { scene, ride, life, roads, solids, sound, talk, place, places, stopFor, say });
    ride.foot = this;
    this.crowd = Object.fromEntries(crowd.map(m => [m.name, m]));
    this.tank = feet.tank;
    if (this.tank) this.mid = middle(homes, this.tank.X, -this.tank.Z); // for the view from above
    this.max = 1e9; // how far away people want to go
    this.lift = null; // the passenger: { a, to, mesh }
    this.board = null; // someone walking up to the seat
    this.gone = [];
    this.bells = feet.bells.map(b => this.hang(b));
    this.spots = place.WAIT.map(([x, y, side]) => {
      const h =
          roads.at(x, y) ||
          roads.near(
            roads.list.reduce((a, r) => (roads.near(r, x, y).d < roads.near(a, x, y).d ? r : a)),
            x,
            y,
          ),
        q = roads.pos(h.r, h.s),
        l = side * (h.r.w / 2 + 0.8),
        p = { x: q.x - q.dy * l, y: q.y + q.dx * l };
      for (let i = 0; i < 4; i++) solids.push(p, 0.4, 1);
      return { x: p.x, y: p.y, ry: Math.atan2(q.x - p.x, p.y - q.y), t: 0, a: null };
    });
    this.spots.forEach(s => this.wait(s));
  }

  /* ---------- buttons: what can be done right here ---------- */
  acts() {
    const r = this.ride,
      o = [];
    if (r.up) {
      if (r.up.on === 'roof') {
        o.push({ id: 'top', t: r.up.top ? 'Back to the roof' : 'Top view', run: () => this.topView() });
        o.push({ id: 'down', t: 'Climb down', run: () => this.descend(), alt: 1 });
      }
      return o;
    }
    if (r.sand.fall) return o;
    if (r.mode === 'walk') {
      if (r.sand.near()) return [{ id: 'raise', t: 'Pick up the ' + (r.park.m === 'bullet' ? 'Bullet' : 'scooter'), run: () => r.sand.raise() }];
      const b = this.bellNear();
      if (b) o.push({ id: 'bell', t: 'Ring the bell', run: () => this.ring(b) });
      else if (this.atStair()) o.push({ id: 'climb', t: 'Climb the tank', run: () => this.climb() });
      else if (this.nearTank() && !this.toTank) o.push({ id: 'climb', t: 'Climb the tank', run: () => this.toStair() });
      if (r.park && !r.park.down && Math.hypot(r.park.x - r.x, r.park.y - r.y) < SPEC[r.park.m].rad + 2)
        o.push({ id: 'on', t: 'Get on', run: () => this.getOn(), alt: 1 });
      return o;
    }
    const v = Math.abs(r.v);
    if (!this.lift && !this.board && v < 1.5) {
      const a = this.asker();
      if (a) o.push({ id: 'lift', t: 'Give a lift', run: () => this.take(a) });
    }
    if (!o.length && !this.lift && !this.board && v < 1.5 && this.nearTank())
      o.push({
        id: 'climb',
        t: 'Climb the tank',
        run: () => {
          r.halt = 1;
          this.toTank = 1;
        },
      });
    if (this.lift && v < 1) o.push({ id: 'drop', t: 'Drop here', run: () => this.drop() });
    if (v < 3.2 && !this.board) o.push({ id: 'off', t: 'Get down', run: () => (r.halt = 1), alt: 1 });
    return o;
  }

  /* ---------- getting down and on ---------- */
  // a free place to stand beside the vehicle, or null
  beside(r, out) {
    const c = Math.cos(r.ry),
      s = Math.sin(r.ry);
    for (const [l, f] of [
      [out, 0],
      [-out, 0],
      [out, -1.3],
      [-out, -1.3],
      [0, -2.4],
    ]) {
      const p = { x: r.x + c * l + s * f, y: r.y + s * l - c * f },
        q = { ...p },
        b = this.roads.at(p.x, p.y),
        dry = b && b.e < 0.2;
      this.solids.push(q, 0.36, 1);
      if (Math.hypot(q.x - p.x, q.y - p.y) > 0.3) continue;
      if (!dry && depth(q.x, q.y) > 0.1) continue;
      if (!(dry && onBridge(b.r, b.s, 14)) && r.canalAt(q.x, q.y) < 0.8) continue;
      return q;
    }
    return null;
  }
  getDown() {
    const r = this.ride,
      m = r.mode,
      p = this.beside(r, m === 'tractor' ? 1.75 : 0.85);
    const tank = this.toTank;
    this.toTank = 0;
    if (!p) return this.say('અહીં જગ્યા નથી', 'No room to get down here. Ride a little further');
    r.park = { m, x: r.x, y: r.y, h: r.h, ry: r.ry, pit: r.pit, rol: r.rol, st: 0.22, road: r.road, s: r.s, lat: r.latr };
    r.mode = 'walk';
    r.v = r.st = r.lean = 0;
    r.x = p.x;
    r.y = p.y;
    r.h = r.land(p.x, p.y).y;
    if (tank) return this.toStair();
    this.changed();
    this.say('ચાલતા ફરો', 'Walk anywhere. Come back here to get on again', 4);
  }
  getOn() {
    const r = this.ride,
      p = r.park;
    r.park = null;
    r.mode = p.m;
    Object.assign(r, { x: p.x, y: p.y, h: p.h, ry: p.ry, pit: p.pit, rol: p.rol, v: 0, st: 0, lean: 0 });
    if (this.lift && this.lift.off) this.seat();
    this.changed();
  }
  // the bike fell over: whoever sat behind stands beside it, and sits down again when you get on
  thrown(side) {
    const L = this.lift,
      r = this.ride;
    this.board = null;
    if (!L) return;
    const p = r.sand.next(r.park, side, 1.5, -1.1);
    L.off = 1;
    if (L.mesh) L.mesh.visible = false;
    Object.assign(L.a, {
      x: p.x,
      y: p.y,
      h: this.roads.ground(p.x, p.y).y,
      ry: Math.atan2(r.x - p.x, p.y - r.y),
      clip: 'stand',
      rate: 0.16,
      road: null,
      fix: 1,
      board: 1,
    });
    this.life.A.push(L.a);
  }

  /* ---------- the water tank ---------- */
  atStair() {
    const T = this.tank,
      r = this.ride;
    return T && Math.hypot(r.x - T.x, -r.y - T.z) < 2.6;
  }
  nearTank() {
    const T = this.tank,
      r = this.ride;
    return T && Math.hypot(r.x - T.x, -r.y - T.z) < 28;
  }
  // walks to the stair by itself and goes up
  toStair() {
    const T = this.tank,
      r = this.ride;
    let p = null;
    for (let i = 0; i < 16 && !p; i++) {
      const a = T.ry + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.39,
        q = { x: T.x + Math.sin(a) * 1.7, y: -(T.z + Math.cos(a) * 1.7) };
      if (r.room(q.x, q.y, 0.37)) p = q;
    }
    const ok =
      p &&
      r.goBy(p, () => {
        const near = Math.hypot(r.x - p.x, r.y - p.y) < 1.6;
        near ? this.climb() : this.say('ટાંકી ઉપર', 'Walk to the stair of the tank to climb', 4);
        this.changed();
      });
    this.changed();
    ok ? this.say('ટાંકી તરફ', 'Walking to the stair', 3) : this.say('ટાંકી ઉપર', 'Walk to the stair of the tank to climb', 4);
  }
  // the whole village from high above the tank, and back
  topView() {
    const r = this.ride,
      U = r.up;
    U.top = U.top ? 0 : 1;
    U.zoom = 1;
    r.v = r.st = 0;
    r.look.x = r.look.y = 0;
    this.changed();
    if (U.top) this.say('આખું ગામ', 'Drag to turn. ' + (matchMedia('(pointer: coarse)').matches ? 'Pinch' : 'Scroll') + ' to come closer or go higher', 5);
  }
  zoomTop(k) {
    const U = this.ride.up;
    U.zoom = clamp(U.zoom * k, 0.35, 2.2);
  }
  step(i) {
    // a step of the winding stair: where feet stand and which way they face going up
    const T = this.tank,
      a = T.ry + i * T.turn;
    return { x: T.x + Math.sin(a) * 0.62, y: -(T.z + Math.cos(a) * 0.62), h: T.y + (i * T.top) / T.N, ry: a + Math.PI / 2 };
  }
  climb() {
    this.ride.up = { on: 'walk', to: this.step(0), then: { on: 'stair', i: 0, dir: 1 } };
    this.say('ટાંકી ઉપર', 'Going up. Push forward to climb faster', 3);
  }
  descend() {
    const T = this.tank,
      a = Math.atan2(T.x - T.X, T.z - T.Z);
    this.ride.up = {
      on: 'walk',
      to: { x: T.X + Math.sin(a) * (T.R - 0.55), y: -(T.Z + Math.cos(a) * (T.R - 0.55)), h: T.y + T.top },
      then: { on: 'walk', to: this.step(T.N), then: { on: 'stair', i: T.N, dir: -1 } },
    };
  }
  // moves the rider while off the ground
  aloft(dt) {
    const r = this.ride,
      T = this.tank,
      U = r.up,
      I = r.in;
    r.acc = r.yaw = r.pit = r.rol = r.lean = 0;
    r.road = null;
    r.rough = 0;
    if (U.on === 'walk') {
      const dx = U.to.x - r.x,
        dy = U.to.y - r.y,
        d = Math.hypot(dx, dy),
        n = Math.min(d, 1.6 * dt);
      if (d > 0.02) {
        r.x += (dx / d) * n;
        r.y += (dy / d) * n;
        r.ry += wrap(Math.atan2(dx, -dy) - r.ry) * Math.min(1, dt * 8);
      }
      r.v = 1.4;
      r.odo += n;
      if (U.to.h !== undefined) r.h += (U.to.h - r.h) * Math.min(1, dt * 8);
      if (d < 0.05) r.up = U.then;
    } else if (U.on === 'stair') {
      if (I.stop > 0.2) U.dir = -1;
      else if (I.go > 0.2) U.dir = 1;
      const push = I.stop > 0.2 || I.go > 0.2 || I.run;
      const i = clamp(U.i + U.dir * dt * (push ? 5.6 : 3.4), 0, T.N),
        p = this.step(i);
      r.odo += Math.abs(i - U.i) * 0.71; // two steps to a full stride
      U.i = i;
      Object.assign(r, { x: p.x, y: p.y, h: p.h, v: 1 });
      r.ry += wrap(p.ry + (U.dir < 0 ? Math.PI : 0) - r.ry) * Math.min(1, dt * 9);
      if (U.dir > 0 && U.i >= T.N) {
        const a = Math.atan2(T.x - T.X, T.z - T.Z);
        r.up = {
          on: 'walk',
          to: { x: T.X + Math.sin(a) * (T.R - 0.75), y: -(T.Z + Math.cos(a) * (T.R - 0.75)), h: T.y + T.top },
          then: { on: 'roof', face: 1 },
        };
        this.say(this.place.TANK.gu, this.place.TANK.en, 5);
        this.talk.tell(['roof']);
      } else if (U.dir < 0 && U.i <= 0) {
        const a = Math.atan2(T.x - T.X, T.z - T.Z);
        r.up = {
          on: 'walk',
          to: { x: T.x + Math.sin(a) * 1.9, y: -(T.z + Math.cos(a) * 1.9), h: r.land(T.x + Math.sin(a) * 1.9, -(T.z + Math.cos(a) * 1.9)).y },
          then: null,
        };
      }
    } else if (U.top) {
      // stands still while you look from above
      r.v = r.st = 0;
      this.zoomTop(Math.exp(((I.stop > 0 ? 1 : 0) - (I.go > 0 ? 1 : 0)) * dt * 0.9));
      r.look.x -= I.turn * dt * 1.2;
    } else {
      // free to walk on the roof, inside the railing
      const top = I.run ? 2.6 : r.hero.pace;
      r.v += clamp((I.go > 0 ? I.go * top : I.stop > 0 ? -0.9 : 0) - r.v, -8 * dt, 5 * dt);
      r.st += (I.turn - r.st) * Math.min(1, dt * 12);
      r.ry -= r.st * 2.4 * dt;
      if (U.face) {
        // turns to the village first
        const [x, y] = this.place.TANK.look,
          e = wrap(Math.atan2(x - r.x, r.y - y) - r.ry);
        r.ry += e * Math.min(1, dt * 2.2);
        if (Math.abs(e) < 0.03 || I.turn || I.go) U.face = 0;
      }
      r.x += Math.sin(r.ry) * r.v * dt;
      r.y -= Math.cos(r.ry) * r.v * dt;
      r.odo += r.v * dt;
      const dx = r.x - T.X,
        dz = -r.y - T.Z,
        d = Math.hypot(dx, dz);
      if (d > T.R) {
        r.x = T.X + (dx / d) * T.R;
        r.y = -(T.Z + (dz / d) * T.R);
      }
      r.h = T.y + T.top + 0.35 * (1 - Math.min(d, T.R) / 4.3);
    }
    r.stride();
    r.pose(dt);
  }

  /* ---------- bells ---------- */
  hang(b) {
    const g = new THREE.Group(),
      s = b.s,
      brass = (this.brass = this.brass || new THREE.MeshLambertMaterial({ color: 0xc98f2e, emissive: 0x2a1a04, side: THREE.DoubleSide })),
      iron = (this.iron = this.iron || new THREE.MeshLambertMaterial({ color: 0x4a4038 })),
      add = (geo, m, y) => {
        const o = new THREE.Mesh(geo, m);
        o.position.y = y;
        o.castShadow = true;
        g.add(o);
        return o;
      },
      H = 0.27 * s,
      chain = Math.max(b.len - H, 0.02);
    add(new THREE.CylinderGeometry(0.011, 0.011, chain, 5), iron, -chain / 2);
    add(
      new THREE.LatheGeometry(
        [
          [0.175, 0],
          [0.17, 0.02],
          [0.135, 0.07],
          [0.115, 0.15],
          [0.1, 0.21],
          [0.055, 0.25],
          [0.02, 0.27],
          [0, 0.27],
        ].map(([x, y]) => new THREE.Vector2(x * s, y * s)),
        20,
      ),
      brass,
      -b.len,
    );
    const c = add(new THREE.SphereGeometry(0.035 * s, 8, 6), iron, -b.len - 0.01);
    g.position.set(b.x, b.y, b.z);
    g.visible = false;
    this.scene.add(g);
    return { ...b, g, c, a: 0, w: 0, hits: 0, dir: new V3(1, 0, 0) };
  }
  bellNear() {
    const r = this.ride;
    let o = null,
      d = 1.55;
    for (const b of this.bells) {
      const e = Math.hypot(b.x - r.x, -b.z - r.y);
      if (e < d && Math.abs(b.y - b.len - r.h - 2) < 0.9) {
        d = e;
        o = b;
      }
    }
    return o;
  }
  // d = how loud; the bell swings away from whoever rings it
  ring(b, d = 1, from = this.ride) {
    const dx = b.x - from.x,
      dz = b.z + from.y,
      m = Math.hypot(dx, dz);
    if (m > 0.15) b.dir.set(dx / m, 0, dz / m);
    b.w += 2.5;
    b.hits = 2;
    b.d = d;
    this.sound.bell(d, 660 / b.s, { x: b.x, y: -b.z });
    if (from === this.ride) this.ride.arm = 0.6;
  }
  swing(b, dt) {
    if (!b.a && !b.w) return;
    const k = 9.8 / Math.max(b.len, 0.4),
      a = b.a;
    b.w += (-k * Math.sin(b.a) - 0.75 * b.w) * dt;
    b.a = clamp(b.a + b.w * dt, -0.8, 0.8);
    // the clapper strikes again as the bell comes back
    if (b.hits && a * b.a < 0 && Math.abs(b.w) > 0.7) {
      b.hits--;
      this.sound.bell(b.d * (0.3 + 0.22 * b.hits), 660 / b.s, { x: b.x, y: -b.z });
    }
    if (Math.abs(b.a) < 0.002 && Math.abs(b.w) < 0.004) b.a = b.w = 0;
    b.g.quaternion.setFromAxisAngle(new V3(-b.dir.z, 0, b.dir.x), b.a);
    b.c.position.x = b.dir.x * b.a * -0.12;
    b.c.position.z = b.dir.z * b.a * -0.12;
  }

  /* ---------- a lift ---------- */
  wait(s) {
    const a = this.life.put(pick(['man', 'dada', 'woman', 'man']), s.x, s.y, s.ry, 'stand');
    a.hail = 1;
    s.a = a;
    s.t = 0;
  }
  asker() {
    // whoever stands or walks nearest beside the vehicle
    const r = this.ride;
    let o = null,
      d = 4.6;
    for (const a of this.life.near) {
      if (!CYCLE[a.k] || a.board || a.tag || !(a.hail || a.road)) continue;
      const e = Math.hypot(a.x - r.x, a.y - r.y) - (a.hail ? 1.2 : 0);
      if (e < d) {
        d = e;
        o = a;
      }
    }
    return o;
  }
  take(a) {
    const r = this.ride,
      way = i => Math.hypot(this.places[i].x - r.x, this.places[i].y - r.y),
      all = this.place
        .goals(r.x)
        .filter(i => this.places[i] && way(i) > 170)
        .sort((a, b) => way(a) - way(b)),
      far = all.filter((i, n) => n < 3 || way(i) < this.max);
    this.board = { a, t: 0, to: this.places[pick(far)], back: { road: a.road, clip: a.clip, rate: a.rate } };
    a.board = 1;
    a.road = null;
    a.clip = 'walk';
    a.rate = 1.5 / CYCLE[a.k];
    r.v = 0;
    this.say(this.board.to.gu + ' જવું છે', 'They want to go to: ' + this.board.to.en, 4);
    this.talk.person(a, 'to_' + this.board.to.id);
  }
  boarding(dt) {
    const B = this.board,
      a = B.a,
      r = this.ride,
      c = Math.cos(r.ry),
      s = Math.sin(r.ry);
    if (r.mode === 'walk' || Math.abs(r.v) > 0.7) {
      // rode off: they stay behind
      this.board = null;
      a.board = 0;
      Object.assign(a, B.back);
      if (a.road) this.onRoad(a);
      return;
    }
    B.t += dt;
    const w = r.mode === 'tractor' ? 1.5 : 0.62,
      dx = a.x - r.x,
      dy = a.y - r.y,
      l = dx * c + dy * s,
      f = dx * s - dy * c,
      // round the back when coming from the right
      [tl, tf] = l < 0 && f > -1.6 ? [-w - 0.4, -2.0] : l < 0.3 ? [w, -2.1] : [w, -0.55],
      X = r.x + c * tl + s * tf - a.x,
      Y = r.y + s * tl - c * tf - a.y,
      d = Math.hypot(X, Y),
      n = Math.min(d, 1.7 * dt);
    if (d > 0.01) {
      a.x += (X / d) * n;
      a.y += (Y / d) * n;
      a.ry += wrap(Math.atan2(X, -Y) - a.ry) * Math.min(1, dt * 8);
    }
    a.h = this.roads.ground(a.x, a.y).y;
    if ((l > 0.3 && d < 0.12) || B.t > 9) {
      this.board = null;
      this.life.A.splice(this.life.A.indexOf(a), 1);
      for (const q of this.spots) if (q.a === a) q.a = null;
      this.lift = { a, to: B.to, stop: this.stopFor(B.to) };
      this.seat();
      this.changed();
    }
  }
  seat() {
    const L = this.lift,
      r = this.ride,
      m = r.mode === 'walk' ? r.park && r.park.m : r.mode;
    if (L.mesh) L.mesh.removeFromParent();
    if (!m) return;
    if (L.off && r.mode !== 'walk') {
      L.off = 0;
      this.life.A.splice(this.life.A.indexOf(L.a), 1);
      if (L.mesh) L.mesh.visible = true;
    }
    if (!L.mesh) {
      L.mesh = new THREE.Mesh(bakePose(this.crowd[L.a.k], 'pillion', [L.a.c1, L.a.c2, L.a.c3]), r.bodyMat);
      L.mesh.castShadow = L.mesh.receiveShadow = true;
    }
    const [x, y, z] = SEAT[m];
    L.mesh.position.set(x, y, z);
    L.mesh.rotation.y = m === 'tractor' ? -0.95 : L.a.k === 'woman' ? Math.PI / 2 : 0;
    (m === 'tractor' ? r.tr : (m === 'bullet' ? r.bu : r.sc).lean).add(L.mesh);
  }
  onRoad(a) {
    // walks on along the nearest road from where they stand
    let h = this.roads.at(a.x, a.y);
    if (!h || h.r.k === 'hwy')
      for (const q of this.roads.list) {
        if (q.k === 'hwy') continue;
        const e = this.roads.near(q, a.x, a.y);
        if (!h || h.r.k === 'hwy' || e.d < h.d) h = e;
      }
    const q = this.roads.pos(h.r, h.s);
    a.dir = a.dir || (Math.random() < 0.5 ? 1 : -1);
    a.lat = clamp((-(a.x - q.x) * q.dy + (a.y - q.y) * q.dx) * a.dir, -h.r.w / 2 - 0.8, h.r.w / 2 + 0.8);
    Object.assign(a, { road: h.r, s_: h.s, fix: 0, hail: 0, seen: 1, wob: 0, clip: 'walk', sp: a.sp || 1, rate: (a.sp || 1) / CYCLE[a.k] });
  }
  drop(there) {
    const L = this.lift,
      r = this.ride,
      v = r.mode === 'walk' ? r.park : r,
      a = L.a;
    this.lift = null;
    if (L.off) this.life.A.splice(this.life.A.indexOf(a), 1);
    if (L.mesh) {
      L.mesh.removeFromParent();
      L.mesh.geometry.dispose();
    }
    const p = (v && this.beside(Object.assign(Object.create(r), v), v.m === 'tractor' || r.mode === 'tractor' ? 1.8 : 1.1)) || r;
    Object.assign(a, { x: p.x, y: p.y, ry: r.ry, board: 0, h: this.roads.ground(p.x, p.y).y });
    this.onRoad(a);
    this.life.A.push(a);
    this.gone.push(a);
    this.dropped = performance.now();
    this.changed();
    this.talk.person(a, there ? this.calls(a, 'thanks_') : 'walk');
    there ? this.say('આભાર! રામ રામ', 'Dropped at ' + L.to.en + '. They say thank you', 4) : this.say('ભલે, અહીંથી ચાલી જઈશ', 'They will walk from here', 3);
    if (there && this.paid) this.paid();
  }
  // which recording: people say "bhai", "ben" or "kaka". The old man has no "kaka", he says "bhai" to the uncle
  calls(a, id) {
    const w = this.ride.who;
    return id + (w === 'uncle' && !this.talk.has(a.k, id + w) ? 'boy' : w);
  }
  left() {
    const L = this.lift,
      r = this.ride;
    return Math.min(Math.hypot(L.stop.x - r.x, L.stop.y - r.y), Math.max(0, Math.hypot(L.to.x - r.x, L.to.y - r.y) - 12));
  }

  /* ---------- every frame ---------- */
  update(dt) {
    const r = this.ride,
      ride = r.mode !== 'walk';
    if (r.halt) {
      if (!ride) r.halt = 0;
      else if (Math.abs(r.v) < 0.25) {
        r.halt = 0;
        this.getDown();
      }
    }
    if (r.arm > 0) r.arm -= dt;
    for (const b of this.bells) {
      b.g.visible = Math.hypot(b.x - r.x, -b.z - r.y) < 70;
      this.swing(b, dt);
    }
    if (this.board) this.boarding(dt);
    for (const s of this.spots) {
      const d = Math.hypot(s.x - r.x, s.y - r.y);
      if (!s.a) {
        s.t += dt;
        if (s.t > 40 && d > 180) this.wait(s);
        continue;
      }
      const a = s.a;
      if (a.board || !a.hail) continue;
      const call = ride && !this.lift && !this.board && d < 48;
      a.clip = call ? 'hail' : 'stand';
      a.rate = call ? 0.8 : 0.16;
      a.ry += wrap((call ? Math.atan2(r.x - a.x, a.y - r.y) : s.ry) - a.ry) * Math.min(1, dt * 4);
      if (call && d < 24 && !r.auto && performance.now() - (a.asked || -1e9) > 25000 && this.talk.person(a, this.calls(a, 'ask_'), 1))
        a.asked = performance.now();
      if (call && d < 26 && !this.told && !r.auto) {
        this.told = 1;
        this.say('લિફ્ટ જોઈએ છે', 'Stop beside the person with a raised hand to give a lift', 4.5);
      }
    }
    if (this.lift && ride) {
      const d = this.left();
      if (d < 30 && !this.lift.near) {
        this.lift.near = 1;
        this.say('અહીં ઉતારજો', 'Stop here', 3);
        this.talk.person(this.lift.a, 'stop');
      }
      if (d < 16 && Math.abs(r.v) < 0.8) this.drop(1);
    }
    // people dropped long ago go home
    if (this.gone.length > 6) {
      const a = this.gone[0];
      if (Math.hypot(a.x - r.x, a.y - r.y) > 200) {
        this.gone.shift();
        const i = this.life.A.indexOf(a);
        if (i >= 0 && !a.wk) this.life.A.splice(i, 1); // the others belong to the crowd, which finds them a new place
      }
    }
  }
}
