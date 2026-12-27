// All sounds. Animals, birds, people, steps, horns, engines and water are short recordings from site/snd (who made them and
// under which licence: sound/README.md). They load when they are first needed. What has no recording is made in the browser:
// the Bullet beat by beat, wind, tyres, temple bells and drum, the train's horn, and the taps and clinks from shops and yards.
import { EXT, keyOf, rnd, pick } from './core.js';
const clamp = (v, a, b) => Math.min(Math.max(v, a), b),
  PEOPLE = new Set(['man', 'woman', 'dada', 'kid', 'panihari']);

// calls inside a recording: [where it starts, how long], in seconds
const CUT = {
  dog1: [
    [0, 0.5],
    [0, 0.95],
    [0, 1.75],
    [0.85, 0.9],
  ],
  dog2: [
    [0.1, 1.45],
    [2, 0.4],
    [3.68, 1.05],
    [0, 4.7],
  ],
  goat: [
    [0, 0.85],
    [1.15, 0.7],
    [1.9, 1.35],
  ],
  crow: [
    [0, 0.36],
    [0.6, 0.9],
    [0, 1.5],
    [1.78, 1.8],
  ],
  lapwing: [
    [0.05, 0.75],
    [0.05, 1.85],
    [1.17, 1.8],
    [3.2, 1.55],
    [5.27, 0.85],
    [5.27, 2.05],
  ],
  peacock: [
    [0, 1.6],
    [1.6, 1.8],
    [3.4, 1.85],
    [3.4, 3.7],
    [1.6, 5.5],
  ],
  sand: [
    [0, 0.46],
    [0.5, 0.46],
    [1, 0.46],
  ],
  hard: [
    [0, 0.44],
    [0.5, 0.44],
    [1, 0.44],
    [1.5, 0.44],
    [2, 0.44],
    [2.5, 0.44],
  ],
  metal: [
    [0, 0.45],
    [0.5, 0.45],
    [1, 0.45],
  ],
};
// birds: how often in the bazaar, among yards and in the fields; loudness; how far off they sit
const BIRDS = {
  crow: { at: [2.4, 2.4, 1.2], vol: 0.5, far: [16, 70], rate: [1.06, 1.2] },
  lapwing: { at: [0, 0.5, 2.6], vol: 0.45, far: [30, 90] },
};
// traffic: recording, its speed when standing and per metre a second, loudness, brightness, how much its tyres hiss
const ENGINE = {
  bike: ['bike', 1.0, 0.072, 0.5, 1500, 0.22],
  scooter: ['bike', 1.28, 0.078, 0.34, 1700, 0.18],
  rick: ['dug', 2.2, 0.12, 0.52, 2000, 0.18],
  chhakdo: ['dug', 1.4, 0.11, 0.95, 1700, 0.25],
  tractor: ['truck', 1.1, 0.085, 0.95, 1150, 0.2],
  jeep: ['truck', 1.5, 0.05, 0.42, 1000, 0.5],
  car: ['truck', 1.75, 0.045, 0.22, 800, 0.6],
  van: ['truck', 1.65, 0.05, 0.28, 900, 0.5],
  pickup: ['truck', 1.35, 0.05, 0.5, 1000, 0.5],
  bus: ['truck', 0.88, 0.045, 0.85, 1100, 0.75],
  truck: ['truck', 0.76, 0.04, 1.0, 1000, 0.85],
};
// horns: recording, speed, [starts, lengths], loudness
const HORN = {
  bike: ['horn2', 1.12, [[0, 0.22]], 0.5],
  scooter: ['horn2', 1.3, [[0, 0.2]], 0.45],
  rick: [
    'horn2',
    0.98,
    [
      [0, 0.16],
      [0.24, 0.3],
    ],
    0.5,
  ],
  chhakdo: ['horn1', 0.86, [[0, 0.4]], 0.6],
  jeep: [
    'horn1',
    0.95,
    [
      [0, 0.3],
      [0.42, 0.5],
    ],
    0.6,
  ],
  car: ['horn1', 1.05, [[0, 0.45]], 0.55],
  van: ['horn1', 1.12, [[0, 0.3]], 0.5],
  pickup: ['horn1', 0.92, [[0, 0.5]], 0.6],
};
// how many things may sound at once
const VOICES = 16;

// how far the edge of a pond is, and where; nothing when it is out of earshot
function shore(p, x, y) {
  let o = null,
    e = 70;
  for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i],
      [bx, by] = p[(i + 1) % p.length],
      dx = bx - ax,
      dy = by - ay,
      t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1),
      d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
    if (d < e) {
      e = d;
      o = { d, x: ax + t * dx, y: ay + t * dy };
    }
  }
  return o;
}

export class Sound {
  constructor() {
    this.on = true;
    this.got = {}; // recordings: name -> decoded sound, or 0 while it loads
    this.at = {}; // name of an event -> when it is due next
    this.live = 0;
    this.x = this.y = 0; // where the listener is, and which way it looks
    this.rx = 1;
    this.ry = 0;
    this.fx = 0;
    this.fy = 1;
    this.dense = 0;
    this.vol = 1;
    this.low = 1; // everything else goes quieter while somebody talks
  }
  start() {
    this.want = true;
    if (!this.on) return;
    if (this.c) {
      this.c.resume();
      return;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    const c = (this.c = new A());
    c.resume();
    this.out = c.createGain();
    this.out.gain.value = this.on ? 0.9 * this.vol : 0;
    const k = c.createDynamicsCompressor();
    k.threshold.value = -16;
    k.ratio.value = 5;
    this.out.connect(k);
    k.connect(c.destination);
    this.end = k;
    this.mouth = c.createGain();
    this.mouth.gain.value = this.on ? 1.5 * this.vol : 0;
    this.mouth.connect(k);
    const S = c.sampleRate,
      nb = c.createBuffer(1, S * 3, S),
      d = nb.getChannelData(0);
    let p = 0;
    for (let i = 0; i < d.length; i++) {
      p = p * 0.97 + (Math.random() * 2 - 1) * 0.24;
      d[i] = p + (Math.random() * 2 - 1) * 0.1;
    }
    this.noise = nb;
    // echo between walls; how much of it is heard follows how built-up the place is
    const ir = c.createBuffer(2, S * 1.4, S);
    for (let ch = 0; ch < 2; ch++) {
      const e = ir.getChannelData(ch);
      let l = 0;
      for (let i = 0; i < e.length; i++) {
        l += (Math.random() * 2 - 1 - l) * (0.75 - (0.5 * i) / e.length);
        e[i] = l * Math.pow(1 - i / e.length, 3.6);
      }
    }
    this.rev = c.createConvolver();
    this.rev.buffer = ir;
    this.echo = c.createGain();
    this.echo.gain.value = 0.3;
    this.rev.connect(this.echo);
    this.echo.connect(this.out);
    this.scooter = this.loop(this.engine(25, [96, 210, 415, 800], [0.9, 0.7, 0.45, 0.25], 0.03, 0.05));
    this.tractor = this.loop(this.engine(11, [52, 104, 190, 420], [1.0, 0.8, 0.5, 0.28], 0.05, 0.25));
    this.thumper();
    this.wind = this.hiss('lowpass', 420, 0.4);
    this.leaf = this.hiss('bandpass', 2600, 0.5); // wind in leaves and dry stalks
    this.water = this.hiss('bandpass', 700, 0.6); // the tube well
    this.hum();
    this.kit();
    this.slots = [];
    this.beds = {};
    this.last = c.currentTime;
  }

  /* ---------- recordings ---------- */
  // the recording if it is there; asks for it if not
  clip(name) {
    const b = this.got[name];
    if (b === undefined) {
      this.got[name] = 0;
      fetch(`snd/${name}.mp3`)
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then(a => new Promise((ok, no) => this.c.decodeAudioData(a, ok, no)))
        .then(b => (this.got[name] = b))
        .catch(() => (this.got[name] = null));
    }
    return b || null;
  }
  // a recording that can go round: its last part fades into its beginning
  round(name) {
    const k = 'round ' + name;
    if (this.got[k]) return this.got[k];
    const b = this.clip(name);
    if (!b) return null;
    const S = b.sampleRate,
      x = b.getChannelData(0),
      a = Math.floor(S * 0.06),
      f = Math.floor(S * Math.min(0.4, b.duration * 0.12)),
      n = x.length - a * 2 - f,
      o = this.c.createBuffer(1, n, S),
      y = o.getChannelData(0);
    for (let i = 0; i < n; i++) y[i] = x[a + i];
    for (let i = 0; i < f; i++) {
      const q = i / f;
      y[i] = y[i] * Math.sqrt(q) + x[a + n + i] * Math.sqrt(1 - q);
    }
    return (this.got[k] = o);
  }

  /* ---------- where a sound comes from ---------- */
  where(x, y) {
    const dx = x - this.x,
      dy = y - this.y,
      d = Math.hypot(dx, dy) || 1e-3;
    return { d, pan: clamp(((dx * this.rx + dy * this.ry) / d) * Math.min(1, d / 2.5) * 0.85, -0.85, 0.85), front: (dx * this.fx + dy * this.fy) / d };
  }
  // loudness and brightness after d metres; r = metres at which it is as loud as given; houses in between muffle it
  far(d, r, front = 1) {
    const walls = this.dense * clamp((d - 12) / 60, 0, 1);
    return {
      g: (r / Math.max(r, d)) * (1 - 0.45 * walls),
      f: clamp((15000 / (1 + d / 55)) * (1 - 0.6 * walls) * (front < 0 ? 1 + front * 0.35 : 1), 350, 16000),
    };
  }
  pan(p) {
    const c = this.c;
    if (!c.createStereoPanner) return c.createGain();
    const n = c.createStereoPanner();
    n.pan.value = p;
    return n;
  }
  // a way out for one sound: brightness -> loudness -> side -> speakers and echo
  way({ x, y, vol = 1, r = 6, pan, wet = 1, f }) {
    const c = this.c,
      w = x === undefined ? { d: 0, pan: pan ?? 0, front: 1 } : this.where(x, y),
      e = this.far(w.d, r, w.front),
      l = c.createBiquadFilter(),
      g = c.createGain(),
      p = this.pan(w.pan);
    l.type = 'lowpass';
    l.frequency.value = f || e.f;
    l.Q.value = 0.3;
    g.gain.value = vol * e.g;
    l.connect(g);
    g.connect(p);
    p.connect(this.out);
    if (wet) {
      const s = c.createGain();
      // far sounds are mostly echo
      s.gain.value = wet * (0.6 + Math.min(1.2, w.d / 40));
      p.connect(s);
      s.connect(this.rev);
      return { to: l, g, p, s, vol: vol * e.g };
    }
    return { to: l, g, p, vol: vol * e.g };
  }
  // one call out of a recording; returns false while it is still loading
  play(name, o = {}) {
    const b = this.clip(name);
    if (!b) return false;
    if (this.live >= VOICES && !o.must) return true;
    const c = this.c,
      w = this.way(o),
      s = c.createBufferSource(),
      e = c.createGain(),
      rate = o.rate || 1,
      [a, n] = o.cut || (CUT[name] ? pick(CUT[name]) : [0, b.duration]),
      t = c.currentTime + 0.01 + (o.after || 0),
      L = Math.min(n, b.duration - a) / rate;
    if (w.vol < 0.0015) return true;
    s.buffer = b;
    s.playbackRate.value = rate;
    s.connect(e);
    e.connect(w.to);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(1, t + 0.006);
    e.gain.setValueAtTime(1, t + Math.max(0.01, L - 0.05));
    e.gain.linearRampToValueAtTime(0, t + L);
    s.start(t, a, L * rate + 0.05);
    s.stop(t + L + 0.02);
    this.live++;
    s.onended = () => {
      this.live--;
      w.p.disconnect();
      w.s && w.s.disconnect();
    };
    return true;
  }
  // a recording that goes on: loudness, speed, side and brightness can be changed any time
  bed(key, name, { vol = 0, rate = 1, pan = 0, f = 16000, wet = 0, from = 0, t = 0.12 } = {}) {
    let b = this.beds[key];
    if (!b) {
      if (vol < 0.002) return null;
      const r = this.round(name);
      if (!r) return null;
      const c = this.c,
        s = c.createBufferSource(),
        l = c.createBiquadFilter(),
        g = c.createGain(),
        p = this.pan(pan);
      s.buffer = r;
      s.loop = true;
      s.playbackRate.value = rate;
      l.type = 'lowpass';
      l.frequency.value = f;
      l.Q.value = 0.3;
      g.gain.value = 0;
      s.connect(l);
      l.connect(g);
      g.connect(p);
      p.connect(this.out);
      if (wet) {
        const e = c.createGain();
        e.gain.value = wet;
        p.connect(e);
        e.connect(this.rev);
      }
      s.start(0, (from || Math.random()) * r.duration * 0.95);
      b = this.beds[key] = { s, l, g, p, quiet: 0 };
    }
    this.set(b.g.gain, vol, t);
    this.set(b.s.playbackRate, rate, t);
    this.set(b.l.frequency, f, t);
    b.p.pan && this.set(b.p.pan, pan, t);
    // stops for good after a few silent seconds
    b.quiet = vol < 0.002 ? b.quiet || this.c.currentTime : 0;
    if (b.quiet && this.c.currentTime - b.quiet > 3) {
      b.s.stop();
      b.p.disconnect();
      delete this.beds[key];
      return null;
    }
    return b;
  }

  /* ---------- engines ---------- */
  engine(hz, F, G, dec, nz) {
    const c = this.c,
      S = c.sampleRate,
      n = 12,
      L = Math.floor((S * n) / hz),
      b = c.createBuffer(1, L, S),
      d = b.getChannelData(0);
    for (let k = 0; k < n; k++) {
      const o = Math.floor((k * S) / hz + (rnd(-0.03, 0.03) * S) / hz),
        a = rnd(0.82, 1.1),
        ph = F.map(() => rnd(0, 0.6));
      for (let i = 0; i < (S / hz) * 1.6; i++) {
        const t = i / S,
          e = Math.exp(-t / dec),
          at = Math.min(1, t / 0.0016);
        let v = 0;
        F.forEach((f, j) => (v += G[j] * Math.sin(6.2832 * f * t + ph[j]) * Math.exp((-t / dec) * (1 + j * 0.55))));
        v += (Math.random() * 2 - 1) * nz * e * e;
        d[(o + i + L) % L] += v * a * at;
      }
    }
    let m = 0;
    for (const v of d) m = Math.max(m, Math.abs(v));
    for (let i = 0; i < L; i++) d[i] = Math.tanh((d[i] / m) * 1.7) * 0.8;
    return b;
  }
  loop(b) {
    const c = this.c,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = b;
    s.loop = true;
    f.type = 'lowpass';
    f.frequency.value = 900;
    g.gain.value = 0;
    s.connect(f);
    f.connect(g);
    g.connect(this.out);
    s.start();
    return { s, f, g };
  }
  // The Bullet: one big cylinder that fires once in two turns. Every beat is played on its own, so it
  // stays a deep "dug" however fast they come. A loop would turn into a whine when sped up.
  thumper() {
    const c = this.c,
      S = c.sampleRate,
      buf = (len, f) => {
        const b = c.createBuffer(1, Math.floor(S * len), S),
          d = b.getChannelData(0);
        let m = 0;
        for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs((d[i] = f(i / S))));
        for (let i = 0; i < d.length; i++) d[i] *= (0.95 / m) * Math.min(1, (d.length - i) / (S * 0.02));
        return b;
      },
      ring = (t, f, dec, ph) => (t < 0 ? 0 : Math.sin(6.2832 * f * t + ph) * Math.exp(-t / dec)),
      beat = hard =>
        buf(0.26, t => {
          // the push itself falls from 118 to 60 Hz; the rest is the pipe ringing, which small phone speakers can play
          const q = u => (u < 0 ? 0 : Math.sin(6.2832 * (60 * u + 58 * 0.017 * (1 - Math.exp(-u / 0.017)))) * Math.exp(-u / 0.05));
          lp += (Math.random() * 2 - 1 - lp) * 0.32;
          const v =
            1.15 * q(t) -
            0.4 * q(t - 0.013) +
            0.8 * ring(t, f1, 0.034, 0.2) +
            0.85 * ring(t, f1 * 1.72, 0.027, 0.5) +
            0.7 * ring(t, f1 * 2.9, 0.018, 0.1) +
            0.42 * ring(t, f1 * 4.7, 0.011, 0.8) +
            lp * (0.22 + hard * 0.9) * Math.exp(-t / (0.008 + hard * 0.012));
          return Math.tanh(v * (1.5 + hard)) * Math.min(1, t / 0.0012);
        });
    let lp = 0,
      f1 = 168;
    this.beats = Array.from({ length: 7 }, () => ((f1 = rnd(158, 180)), beat(0)));
    this.pops = Array.from({ length: 3 }, () => ((f1 = rnd(185, 215)), beat(1)));
    this.tick = buf(0.03, t => ring(t, 2350, 0.0035, 0) + 0.6 * ring(t - 0.004, 3300, 0.0022, 0));
    this.crank = buf(0.34, t => {
      lp += (Math.random() * 2 - 1 - lp) * 0.5;
      return lp * Math.sin((Math.min(t, 0.34) / 0.34) * 3.1416) ** 2 * (0.55 + 0.45 * Math.sign(Math.sin(6.2832 * 38 * t)));
    });
    this.buf = buf;
    this.ring = ring;
    const f = c.createBiquadFilter(),
      p = c.createBiquadFilter(),
      g = c.createGain();
    f.type = 'lowpass';
    f.frequency.value = 900;
    f.Q.value = 0.4;
    p.type = 'peaking';
    p.frequency.value = 330;
    p.Q.value = 0.7;
    p.gain.value = 2;
    g.gain.value = 0;
    f.connect(p);
    p.connect(g);
    g.connect(this.out);
    this.bul = { f, g, on: 0, rpm: 0, gear: 0, next: 0, cut: 0, n: 0 };
  }
  shot(b, t, vol, rate = 1) {
    const s = this.c.createBufferSource(),
      g = this.c.createGain();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.value = vol;
    s.connect(g);
    g.connect(this.bul.f);
    s.start(t);
  }
  bullet(on, v, go, t) {
    const B = this.bul,
      TOP = [6.4, 11, 16.5, 24.5], // metres a second at 4200 turns a minute in each gear
      dt = Math.min(0.1, t - (B.t || t));
    B.t = t;
    if (!on) {
      if (B.on) this.set(B.g.gain, (B.on = 0), 0.04);
      return;
    }
    if (!B.on) {
      // kick start: the lever goes down, two slow beats, then it catches
      Object.assign(B, { on: 1, rpm: 0, gear: 0, cut: 0, n: 0, next: t + 1.02, up: t + 1.0 });
      this.shot(this.crank, t + 0.05, 0.5);
      this.shot(pick(this.beats), t + 0.3, 0.5, 0.9);
      this.shot(this.crank, t + 0.5, 0.6);
      this.shot(pick(this.beats), t + 0.76, 0.7, 0.92);
      B.rpm = 1500;
    }
    if (t < B.up) {
      this.set(B.g.gain, 0.3, 0.02);
      return;
    }
    const at = g => (4200 * v) / TOP[g];
    if (t > B.cut) {
      if (B.gear < 3 && at(B.gear) > 2350 + 1250 * go) {
        B.gear++;
        B.cut = t + 0.3;
      } else if (B.gear && at(B.gear) < 1250 + 500 * go) {
        B.gear--;
        B.cut = t + 0.2;
      }
    }
    const shift = t < B.cut,
      pull = shift ? 0 : go,
      idle = 790 + 35 * Math.sin(t * 1.7) + 25 * Math.sin(t * 4.1),
      want = Math.max(idle + (v < 2.5 ? go * 1100 : 0), at(B.gear));
    B.rpm += (want - B.rpm) * Math.min(1, dt * (want > B.rpm ? 7 : 4.5));
    const busy = Math.min(1, Math.max(0, (B.rpm - 800) / 2600)),
      slack = !shift && go < 0.05 && busy > 0.3;
    // many beats a second add up, so each one gets quieter as they come faster
    this.set(B.g.gain, (0.29 + 0.05 * pull) * (1 - 0.45 * busy), 0.05);
    this.set(B.f.frequency, 1100 + busy * 900 + pull * 1300, 0.06);
    if (B.next < t) B.next = t + 0.01;
    while (B.next < t + 0.17) {
      // at idle the beat limps: uneven gaps, now and then a weak one
      const limp = 1 - busy,
        gap = (120 / Math.max(B.rpm, 500)) * (1 + rnd(-0.055, 0.055) * limp * limp + (B.n % 4 === 3 ? 0.07 * limp : 0)),
        weak = limp > 0.8 && Math.random() < 0.09;
      if (slack && Math.random() < 0.07) this.shot(pick(this.pops), B.next, rnd(0.35, 0.7));
      else this.shot(pick(this.beats), B.next, (weak ? 0.35 : rnd(0.82, 1)) * (slack ? 0.62 : 0.72 + 0.28 * pull), rnd(0.97, 1.03) * (1 + 0.1 * busy));
      if (limp > 0.35) this.shot(this.tick, B.next + gap * 0.5, 0.09 * limp);
      B.next += gap;
      B.n++;
    }
  }
  hiss(type, fr, q) {
    const c = this.c,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      p = this.pan(0);
    s.buffer = this.noise;
    s.loop = true;
    f.type = type;
    f.frequency.value = fr;
    f.Q.value = q;
    g.gain.value = 0;
    s.connect(f);
    f.connect(g);
    g.connect(p);
    p.connect(this.out);
    s.start(0, rnd(0, 2));
    return { s, f, g, p };
  }
  // the hum of a transformer: mains and its overtones
  hum() {
    const c = this.c,
      g = c.createGain();
    g.gain.value = 0;
    for (const [f, a] of [
      [100, 1],
      [200, 0.5],
      [300, 0.35],
      [600, 0.12],
    ]) {
      const o = c.createOscillator(),
        h = c.createGain();
      o.frequency.value = f;
      h.gain.value = a;
      o.connect(h);
      h.connect(g);
      o.start();
    }
    g.connect(this.out);
    this.mains = g;
  }
  set(p, v, t = 0.08) {
    // most values hardly change from one moment to the next
    if (!Number.isFinite(v) || Math.abs(v - (p.was ?? 1e9)) < Math.abs(v) * 0.012 + 1e-5) return;
    p.was = v;
    p.setTargetAtTime(v, this.c.currentTime, t);
  }

  /* ---------- small sounds of shops and yards, each made when it is first heard ---------- */
  kit() {
    const { buf, ring } = this,
      N = () => Math.random() * 2 - 1,
      ringing = (len, F, dec, hit = 0.004) => {
        const P = F.map(() => rnd(0, 6)),
          A = F.map((_, i) => rnd(0.5, 1) / (1 + i * 0.35));
        return buf(
          len,
          t => F.reduce((s, f, i) => s + A[i] * ring(t, f, dec / (1 + i * 0.5), P[i]), 0) * Math.min(1, t / 0.0006) + N() * Math.exp(-t / hit) * 0.8,
        );
      };
    let a = 0,
      b = 0;
    this.kits = {
      // spatula on the iron plate, glasses at the tea stall, steel pots, hammer on iron, a goldsmith's little hammer
      tawa: () => [ringing(0.16, [1480, 2310, 3620, 5100], 0.03), ringing(0.16, [1610, 2480, 3900], 0.026)],
      glass: () => [ringing(0.3, [2900, 5200, 7900], 0.07), ringing(0.3, [3350, 5900, 8600], 0.06)],
      pots: () => [ringing(0.7, [620, 1330, 2140, 3320, 4700], 0.16), ringing(0.8, [510, 1170, 1980, 2900], 0.2)],
      iron: () => [ringing(0.55, [980, 2070, 3490, 5210], 0.12), ringing(0.55, [1140, 2360, 3810], 0.1)],
      gold: () => [ringing(0.09, [3900, 6400], 0.014), ringing(0.09, [4200, 7000], 0.012)],
      // bat on ball, wet cloth on stone, wood, the chaff cutter going through stalks
      bat: () => [buf(0.14, t => ring(t, 640, 0.012, 0) + 0.7 * ring(t, 1180, 0.009, 1) + 0.4 * ring(t, 260, 0.02, 0) + N() * Math.exp(-t / 0.002))],
      slap: () => [0, 1].map(() => buf(0.16, t => (a += (N() - a) * 0.4) * Math.exp(-t / 0.028) * 2 + 0.6 * ring(t, 170, 0.02, 0))),
      wood: () => [ringing(0.12, [420, 910, 1500], 0.018), ringing(0.12, [360, 820, 1390], 0.02)],
      chop: () => [0, 1].map(() => buf(0.24, t => (a += (N() - a) * 0.75) * Math.exp(-(((t - 0.07) / 0.045) ** 2)) * (0.6 + 0.4 * Math.sin(t * 900)))),
      // oil and dough, a sewing machine's stitch, the pump handle, a wheel over a bump
      fry: () => [buf(1.6, t => (N() * 0.35 + (Math.random() < 0.004 ? N() * 5 : 0)) * Math.sin((t / 1.6) * 3.1416))],
      stitch: () => [buf(0.05, t => ring(t, 1900, 0.004, 0) + 0.7 * ring(t - 0.012, 1250, 0.006, 1) + N() * Math.exp(-t / 0.003) * 0.6)],
      squeak: () =>
        [0, 1].map(i =>
          buf(0.42, t => Math.sin((t / 0.42) * 3.1416) * Math.sin(6.2832 * (820 + i * 140) * t + 9 * Math.sin(t * 7)) * (0.6 + 0.4 * Math.sin(t * 260))),
        ),
      thud: () => [buf(0.22, t => ring(t, 74, 0.05, 0) + 0.7 * ring(t, 118, 0.03, 1) + (b += (N() - b) * 0.12) * 2.2 * Math.exp(-t / 0.03))],
      rattle: () => [
        buf(0.2, t => (ring(t, 1730, 0.014, 0) + ring(t - 0.035, 2210, 0.012, 1) + ring(t - 0.06, 1480, 0.014, 2) + 0.4 * ring(t - 0.09, 2600, 0.01, 0)) * 0.7),
      ],
      // bells on a camel's neck and on a cow's
      ghughra: () => [
        ringing(0.22, [3120, 4870, 6900], 0.05, 0.002),
        ringing(0.22, [3480, 5400, 7600], 0.045, 0.002),
        ringing(0.22, [2830, 4420, 6300], 0.05, 0.002),
      ],
      ghanti: () => [ringing(0.5, [690, 1420, 2310, 3260], 0.09, 0.002), ringing(0.5, [760, 1530, 2480], 0.08, 0.002)],
      // two rail joints under one bogie, the drum of the evening aarti
      clack: () => [
        buf(
          0.34,
          t =>
            ring(t, 180, 0.02, 0) +
            0.8 * ring(t, 520, 0.012, 1) +
            0.5 * ring(t, 1300, 0.008, 0) +
            0.8 * (ring(t - 0.15, 170, 0.02, 0) + 0.8 * ring(t - 0.15, 480, 0.012, 1)) +
            N() * 0.5 * (Math.exp(-t / 0.004) + (t > 0.15 ? Math.exp(-(t - 0.15) / 0.004) : 0)),
        ),
      ],
      drum: () => [
        buf(
          0.4,
          t =>
            Math.sin(6.2832 * (88 * t + 34 * 0.03 * (1 - Math.exp(-t / 0.03)))) * Math.exp(-t / 0.12) +
            0.3 * ring(t, 230, 0.04, 0) +
            N() * 0.35 * Math.exp(-t / 0.004),
        ),
        buf(0.25, t => ring(t, 240, 0.045, 0) + 0.5 * ring(t, 410, 0.03, 0) + N() * 0.35 * Math.exp(-t / 0.004)),
      ],
      ting: () => [ringing(0.6, [2150, 3260, 5340], 0.15, 0.002)],
    };
  }
  tap(name, o = {}) {
    if (this.live >= VOICES && !o.must) return;
    const c = this.c,
      w = this.way(o),
      s = c.createBufferSource(),
      t = c.currentTime + 0.01 + (o.after || 0);
    if (w.vol < 0.0012) return;
    let K = this.kits[name];
    if (K.call) K = this.kits[name] = K();
    s.buffer = o.i === undefined ? pick(K) : K[o.i];
    s.playbackRate.value = o.rate || rnd(0.96, 1.05);
    s.connect(w.to);
    s.start(t);
    this.live++;
    s.onended = () => {
      this.live--;
      w.p.disconnect();
      w.s && w.s.disconnect();
    };
  }

  /* ---------- made-up voices, for what has no recording ---------- */
  buzz(t, dur, f, o, form, q = 6) {
    const c = this.c,
      s = c.createOscillator(),
      w = this.way(o),
      g = c.createGain();
    s.type = 'sawtooth';
    f.forEach(([k, v], i) => (i ? s.frequency.linearRampToValueAtTime(v, t + k * dur) : s.frequency.setValueAtTime(v, t)));
    form.forEach(([fr, a]) => {
      const b = c.createBiquadFilter(),
        h = c.createGain();
      b.type = 'bandpass';
      b.frequency.value = fr;
      b.Q.value = q;
      h.gain.value = a;
      s.connect(b);
      b.connect(h);
      h.connect(g);
    });
    g.connect(w.to);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + dur * 0.2);
    g.gain.setValueAtTime(1, t + dur * 0.65);
    g.gain.linearRampToValueAtTime(0, t + dur);
    s.start(t);
    s.stop(t + dur + 0.05);
    s.onended = () => w.p.disconnect();
  }
  peacock(x, y) {
    if (this.play('peacock', { x, y, vol: 0.55, r: 16, wet: 1.4 })) return;
    const t = this.c.currentTime + 0.05,
      n = 2 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++)
      this.buzz(
        t + i * 0.95,
        0.72,
        [
          [0, 520],
          [0.25, 860],
          [0.6, 980],
          [1, 560],
        ],
        { x, y, vol: 0.4, r: 14 },
        [
          [980, 1],
          [1900, 0.7],
          [3000, 0.3],
        ],
        4,
      );
  }
  whistle(x, y) {
    // a pressure cooker in somebody's kitchen
    const c = this.c,
      t = c.currentTime + 0.05,
      n = rnd(1.1, 1.9),
      w = this.way({ x, y, vol: 0.3, r: 7 }),
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass';
    f.Q.value = 9;
    f.frequency.setValueAtTime(2100, t);
    f.frequency.linearRampToValueAtTime(3300, t + 0.25);
    f.frequency.linearRampToValueAtTime(3050, t + n);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(2.4, t + 0.2);
    g.gain.setValueAtTime(2.4, t + n * 0.7);
    g.gain.exponentialRampToValueAtTime(0.01, t + n);
    s.connect(f);
    f.connect(g);
    g.connect(w.to);
    s.start(t, rnd(0, 1));
    s.stop(t + n + 0.05);
    s.onended = () => w.p.disconnect();
  }
  bell(d = 1, f = 642, o = {}) {
    if (!this.c || !this.on) return;
    const c = this.c,
      t = c.currentTime + 0.03 + (o.after || 0),
      g = c.createGain(),
      w = this.way({ pan: rnd(-0.3, 0.3), wet: 1.6, r: 10, ...o, vol: 0.2 * d });
    g.gain.value = 1;
    g.connect(w.to);
    let last;
    for (const [m, a, k] of [
      [0.5, 0.35, 3.2],
      [1, 1, 2.6],
      [1.19, 0.55, 2.0],
      [1.56, 0.45, 1.6],
      [2.0, 0.5, 1.3],
      [2.67, 0.35, 0.9],
      [3.6, 0.22, 0.6],
      [5.1, 0.14, 0.35],
    ]) {
      const q = c.createOscillator(),
        h = c.createGain();
      q.frequency.value = f * m;
      h.gain.setValueAtTime(a * 0.3, t);
      h.gain.exponentialRampToValueAtTime(0.0004, t + k);
      q.connect(h);
      h.connect(g);
      q.start(t);
      q.stop(t + k + 0.1);
      last = last || q;
    }
    last.onended = () => w.p.disconnect();
  }

  /* ---------- horns ---------- */
  honk(kind, o = {}) {
    if (kind === 'truck' || kind === 'bus') {
      // pressure horn: two trumpets blown in turn
      const n = Math.random() < 0.5 ? [1, 1.26, 1, 1.26] : [1, 1, 1.5];
      n.forEach((m, i) =>
        this.trumpet([204 * m, 256 * m], (i === n.length - 1 ? 0.5 : 0.16) * (kind === 'bus' ? 1.2 : 1), { ...o, vol: 0.42 * (o.vol || 1), r: 16 }, i * 0.2),
      );
      return;
    }
    const [name, rate, L, vol] = HORN[kind] || HORN.bike,
      k = o.rate || rnd(0.97, 1.03);
    for (const cut of o.short ? L.slice(0, 1) : L)
      if (!this.play(name, { r: 9, ...o, vol: vol * (o.vol || 1), rate: rate * k, cut: [0.02, cut[1] * rate], after: cut[0], must: o.must }))
        return this.trumpet([430 * rate, 520 * rate], 0.25, { r: 9, ...o, vol: 0.25 * (o.vol || 1) });
  }
  // trumpets driven by air: buzzing tones that slide up into pitch
  trumpet(F, dur, o, after = 0) {
    const c = this.c,
      t = c.currentTime + 0.02 + after,
      w = this.way({ wet: 1.3, ...o }),
      g = c.createGain(),
      l = c.createBiquadFilter();
    l.type = 'lowpass';
    l.frequency.setValueAtTime(700, t);
    l.frequency.linearRampToValueAtTime(o.f1 || 3000, t + 0.07);
    l.Q.value = 0.8;
    l.connect(g);
    g.connect(w.to);
    let s;
    for (const f of F) {
      s = c.createOscillator();
      s.type = 'sawtooth';
      s.frequency.setValueAtTime(f * 0.94, t);
      s.frequency.exponentialRampToValueAtTime(f, t + 0.06);
      s.frequency.setValueAtTime(f, t + dur);
      s.frequency.exponentialRampToValueAtTime(f * 0.95, t + dur + 0.08);
      s.connect(l);
      s.start(t);
      s.stop(t + dur + 0.12);
    }
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.55 / Math.sqrt(F.length), t + 0.03);
    g.gain.setValueAtTime(0.55 / Math.sqrt(F.length), t + dur);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.09);
    s.onended = () => {
      w.p.disconnect();
      w.s && w.s.disconnect();
    };
  }
  /* ---------- made in the browser: coins, water, fodder, milk in the pail, a fall in the sand ---------- */
  voice(pan, vol, wet) {
    const c = this.c,
      g = c.createGain();
    g.gain.value = 0;
    let o = g;
    if (c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      o = p;
    }
    const v = c.createGain();
    v.gain.value = vol;
    o.connect(v);
    v.connect(this.out);
    if (wet) v.connect(this.rev);
    return g;
  }
  tone(t, dur, f, vol, pan, type = 'sine', wet = 1) {
    const c = this.c,
      o = c.createOscillator(),
      g = this.voice(pan, vol, wet);
    o.type = type;
    f.forEach(([k, v], i) => (i ? o.frequency.exponentialRampToValueAtTime(v, t + k * dur) : o.frequency.setValueAtTime(v, t)));
    o.connect(g);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + Math.min(0.02, dur * 0.2));
    g.gain.setValueAtTime(1, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  }
  // a dove far away, the bird people here like best
  dove() {
    const t = this.c.currentTime + 0.05,
      pan = rnd(-0.9, 0.9),
      v = rnd(0.014, 0.034),
      f = rnd(480, 560);
    for (const [a, d, m] of [
      [0, 0.16, 1],
      [0.24, 0.3, 1.12],
      [0.62, 0.22, 1],
      [0.9, 0.22, 0.97],
    ])
      this.tone(
        t + a,
        d,
        [
          [0, f * m],
          [0.5, f * m * 1.05],
          [1, f * m * 0.94],
        ],
        v,
        pan,
      );
  }
  // a cow says that she has had enough
  moo(d = 1) {
    this.play('cow3', { vol: 0.5 * d, must: 1, rate: rnd(0.82, 0.95) });
  }
  // money or goods change hands
  coin() {
    if (!this.c || !this.on || this.c.state !== 'running') return;
    const t = this.c.currentTime;
    [1318, 1976, 2637].forEach((f, i) =>
      this.tone(
        t + i * 0.075,
        i === 2 ? 0.34 : 0.12,
        [
          [0, f],
          [1, f * 0.995],
        ],
        0.06,
        0.1,
        'triangle',
        1,
      ),
    );
  }
  // short noise through a band: milk into the pail, water, dry straw
  splash(t, dur, f0, f1, vol, q = 1.2) {
    const c = this.c,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = this.voice(0, vol, 0.1);
    s.buffer = this.noise;
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(f);
    f.connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(1, t + dur * 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.start(t, rnd(0, 1.2), dur + 0.05);
  }
  // one pull: the stream rings on the bare pail and sounds deeper and softer as it fills
  squirt(full, k) {
    if (!this.c || !this.on || this.c.state !== 'running') return;
    const t = this.c.currentTime;
    this.splash(t, 0.2, 3800 - 2300 * full, 2300 - 1500 * full, 0.3 * (0.35 + 0.65 * k), 1.6);
    if (full < 0.3)
      this.tone(
        t,
        0.16,
        [
          [0, 1150 - 900 * full],
          [1, 1080 - 900 * full],
        ],
        0.035 * (1 - full * 3),
        0,
        'triangle',
        0.3,
      );
  }
  // fodder is lifted and laid down, or water runs into the bucket
  rustle(water) {
    if (!this.c || !this.on || this.c.state !== 'running') return;
    const t = this.c.currentTime;
    if (water) for (let i = 0; i < 4; i++) this.splash(t + i * 0.13, 0.3, 900 + 200 * i, 1500 + 260 * i, 0.16, 1.4);
    else for (const d of [0, 0.09, 0.21]) this.splash(t + d, 0.16, 5200, 3200, 0.14, 0.7);
  }
  // a bike goes over in the sand: a dull blow, sand that slides, and loose metal
  crash(m) {
    if (!this.c || !this.on || this.c.state !== 'running') return;
    const c = this.c,
      t = c.currentTime + 0.34,
      big = m === 'bullet' ? 1 : 0.75;
    this.tone(
      t,
      0.3,
      [
        [0, 92],
        [1, 38],
      ],
      0.42 * big,
      0,
      'sine',
      0.2,
    );
    const s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = this.voice(0, 0.3 * big, 0.2);
    s.buffer = this.noise;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(700, t - 0.3);
    f.frequency.linearRampToValueAtTime(2400, t);
    f.frequency.exponentialRampToValueAtTime(240, t + 0.6);
    s.connect(f);
    f.connect(g);
    g.gain.setValueAtTime(0.0001, t - 0.3);
    g.gain.exponentialRampToValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    s.start(t - 0.3, rnd(0, 0.8), 1.1);
    for (const [d, h, v] of [
      [0.01, 610, 0.09],
      [0.05, 987, 0.06],
      [0.13, 742, 0.05],
      [0.24, 1230, 0.03],
    ])
      this.tone(
        t + d,
        0.16,
        [
          [0, h * big],
          [1, h * big * 0.97],
        ],
        v,
        rnd(-0.3, 0.3),
        'triangle',
        0.6,
      );
  }
  // a foot comes down: on sand, a hard floor or the iron stair of the tank. The boy's shoe is heavy, the uncle's softer, the girl's anklets chime
  tread(R, v) {
    if (!this.c || !this.on || this.c.state !== 'running') return;
    const c = this.c,
      boy = R.who !== 'girl',
      soft = R.who === 'uncle' ? 0.7 : 1,
      stair = R.up?.on === 'stair',
      floor = this.inside || !!R.floorAt?.(R.x, R.y),
      name = stair ? 'metal' : R.up || floor || ['hwy', 'rural', 'cc'].includes(R.kind) ? 'hard' : 'sand',
      k = 0.7 + 0.3 * Math.min(1, v / 2);
    this.side = -(this.side || 1);
    this.play(name, {
      vol: { metal: 0.3, hard: floor ? 0.1 : 0.2, sand: 0.22 }[name] * (boy ? soft : 0.75) * k * rnd(0.8, 1.1),
      pan: 0.12 * this.side,
      rate: rnd(0.92, 1.08) * (boy ? 1 : 1.08),
      wet: floor || stair ? 0.8 : 0.15,
      must: 1,
    });
    const t = c.currentTime + 0.01,
      w = this.way({ vol: (boy ? 0.12 * soft : 0.028) * k, wet: boy ? 0 : 1, f: 16000 });
    let last;
    // the boy: one low thump. The girl: a handful of tiny bells, not quite together
    for (let i = 0; i < (boy ? 1 : 7); i++) {
      const o = c.createOscillator(),
        g = c.createGain(),
        at = boy ? t : t + Math.random() * 0.055,
        d = boy ? 0.11 : rnd(0.07, 0.22);
      o.frequency.setValueAtTime(boy ? 105 : rnd(3300, 7600), t);
      if (boy) o.frequency.exponentialRampToValueAtTime(58, t + d);
      g.gain.setValueAtTime(0, t);
      g.gain.setValueAtTime(boy ? 1 : rnd(0.4, 1), at);
      g.gain.exponentialRampToValueAtTime(0.001, at + d);
      o.connect(g);
      g.connect(w.to);
      o.start(t);
      o.stop(at + d + 0.02);
      if (!last || at + d > last.end) last = Object.assign(o, { end: at + d });
    }
    last.onended = () => {
      w.p.disconnect();
      w.s && w.s.disconnect();
    };
  }
  horn(m) {
    if (!this.c || !this.on) return;
    if (m === 'tractor') this.honk('chhakdo', { must: 1, vol: 0.9 });
    else if (m === 'bullet') this.honk('bike', { must: 1, rate: 0.8 });
    else this.honk('scooter', { must: 1 });
  }
  duck(v) {
    this.low = v;
    if (this.c && this.on) this.set(this.out.gain, 0.9 * this.vol * v, 0.12);
  }
  mute(on) {
    // off: fades out, then stops the sound engine completely
    this.on = on;
    clearTimeout(this.off);
    if (on) {
      if (this.want) this.start();
      if (this.c) {
        this.set(this.out.gain, 0.9 * this.vol * this.low, 0.05);
        this.set(this.mouth.gain, 1.5 * this.vol, 0.05);
      }
    } else if (this.c) {
      this.set(this.out.gain, 0, 0.03);
      this.set(this.mouth.gain, 0, 0.03);
      this.off = setTimeout(() => this.c.suspend(), 250);
    }
  }

  /* ---------- every frame ---------- */
  // true when the event is due; the next one comes a to b seconds later
  due(k, a, b) {
    const t = this.c.currentTime;
    if (this.at[k] === undefined) this.at[k] = t + rnd(0.2, 1) * b;
    if (t < this.at[k]) return false;
    this.at[k] = t + rnd(a, b);
    return true;
  }
  update(W, dusk) {
    const c = this.c;
    if (!c || !this.on || c.state !== 'running') return;
    const t = c.currentTime,
      dt = t - this.last;
    if (dt < 0.03) return; // thirty times a second is enough
    this.last = t;
    const R = W.ride,
      L = W.life,
      playing = W.play,
      e = W.cam.matrixWorld.elements,
      v = Math.abs(R.v);
    // listens from where the rider is, looking the way the camera looks
    this.x = playing ? R.x : W.cam.position.x;
    this.y = playing ? R.y : -W.cam.position.z;
    const n = Math.hypot(e[0], e[2]) || 1;
    this.rx = e[0] / n;
    this.ry = -e[2] / n;
    this.fx = -this.ry;
    this.fy = this.rx;
    if (this.due('place', 0.8, 0.8)) this.survey(W);
    this.set(this.echo.gain, 0.16 + 0.24 * this.dense + (this.inside ? 0.3 : 0), 0.4);
    this.own(R, v, playing, t);
    this.weather(W, dusk, playing, t);
    this.traffic(L, dt, playing, R);
    this.creatures(W, dusk, v, playing);
    this.around(W, dusk, playing);
    this.train(W.rail, dt);
    this.temples(W, dusk);
    this.crowd(L, dusk);
  }
  // now and then: what kind of place this is, and what stands close enough to be heard
  survey({ life: L, town, ride: R, hour }) {
    this.hour = hour;
    this.dense = L.crowded(this.x, this.y);
    this.zone = L.zoneAt(this.x, this.y);
    this.zi = this.dense > 0.45 ? 0 : this.dense > 0.05 ? 1 : 2;
    this.things = [];
    this.homes = [];
    this.shops = [];
    const k0 = keyOf(this.x, this.y);
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const q = this.square(k0 + j * EXT.nx + i, L, town);
        this.things.push(...q.things);
        for (const b of q.homes) if (Math.hypot(b.x - this.x, b.y - this.y) < 60) this.homes.push(b);
        for (const b of q.shops) if (Math.hypot(b.x - this.x, b.y - this.y) < 32) this.shops.push(b);
      }
    // the nearest pond
    this.pond = null;
    for (const p of this.ponds || []) {
      const d = shore(p, this.x, this.y);
      if (d && (!this.pond || d.d < this.pond.d)) this.pond = d;
    }
    this.inside = R.mode === 'walk' && !!R.floorAt?.(R.x, R.y)?.top;
  }
  // what one 80 m square of the town holds, looked up once
  square(k, L, town) {
    const M = (this.squares = this.squares || new Map());
    let q = M.get(k);
    if (!q) {
      q = { things: L.stuff.get(k) || [], homes: [], shops: [] };
      const a = town.houses.from[k] || 0;
      for (let i = a; i < a + (town.houses.count[k] || 0); i++) {
        const b = town.houses.get(i);
        if (b.k) q.shops.push({ x: b.x + Math.sin(b.r) * (b.d / 2 + 0.5), y: b.y - Math.cos(b.r) * (b.d / 2 + 0.5), k: b.k });
        else q.homes.push({ x: b.x, y: b.y });
      }
      if (M.size > 200) M.clear();
      M.set(k, q);
    }
    return q;
  }
  own(R, v, playing, t) {
    const go = playing ? clamp(R.acc / 2.5, 0, 1) : 0,
      m = playing ? R.mode : 'none',
      real = this.bed('own', 'bike', {
        vol: m === 'scooter' ? 0.17 + 0.15 * go + 0.06 * Math.min(v / 10, 1) : 0,
        rate: 0.95 + v * 0.082 + go * 0.4,
        f: 900 + go * 2600 + v * 110,
        t: 0.1,
      }),
      diesel = this.bed('ownd', 'truck', { vol: m === 'tractor' ? 0.3 + 0.16 * go : 0, rate: 1 + v * 0.1 + go * 0.3, f: 800 + go * 1500, t: 0.14 });
    // the made-up engine alone until the recording is there, then only for body
    this.set(this.scooter.g.gain, m === 'scooter' ? (0.1 + 0.13 * go + 0.05 * Math.min(v / 10, 1)) * (real ? 0.45 : 1) : 0);
    this.scooter.s.playbackRate.setTargetAtTime(0.72 + v * 0.085 + go * 0.35, t, 0.12);
    this.set(this.scooter.f.frequency, 520 + go * 1500 + v * 60);
    this.set(this.tractor.g.gain, m === 'tractor' ? (0.26 + 0.16 * go) * (diesel ? 0.75 : 1) : 0);
    this.tractor.s.playbackRate.setTargetAtTime(0.85 + v * 0.1 + go * 0.3, t, 0.16);
    this.set(this.tractor.f.frequency, 620 + go * 900);
    this.bullet(m === 'bullet', v, go, t);
    // self-start of the scooter and the tractor
    if (m !== this.was) {
      if (m === 'scooter' || m === 'tractor') for (let i = 0; i < 4; i++) this.shot(this.crank, t + 0.02 + i * 0.11, 0.35, m === 'tractor' ? 0.7 : 1.5);
      if (m === 'scooter' || m === 'tractor') this.set(this.bul.g.gain, 0.4, 0.01);
      this.was = m;
    }
    const rough = playing ? R.rough || 0 : 0,
      drives = m !== 'walk' && m !== 'none';
    // rattles over holes and stones
    if (drives && rough > 0.35 && v > 1.5 && this.due('jolt', 0.25 / rough, 2.4 / rough))
      this.tap('rattle', { vol: 0.05 * Math.min(1, v / 6) * (m === 'tractor' ? 2 : 1), pan: rnd(-0.2, 0.2), rate: m === 'tractor' ? 0.6 : rnd(0.9, 1.2) });
    // both wheels over a speed breaker
    if (drives && R.road?.hump) {
      for (const b of R.road.hump)
        if (this.road === R.road && (this.s - b) * (R.s - b) <= 0 && v > 0.4) {
          const g = clamp(v / 7, 0.15, 1);
          this.tap('thud', { vol: 0.9 * g, must: 1 });
          this.tap('thud', { vol: 0.8 * g, after: 1.3 / Math.max(v, 1), rate: 0.92, must: 1 });
          this.tap('rattle', { vol: 0.25 * g, after: 0.05, rate: m === 'tractor' ? 0.6 : 1 });
        }
    }
    this.road = R.road;
    this.s = R.s;
    if (drives && R.bump > 0.12 && this.due('bump', 0.4, 0.4)) this.tap('thud', { vol: R.bump, must: 1 });
  }
  weather(W, dusk, playing, t) {
    // gusts: slow and never the same
    const g = 0.5 + 0.28 * Math.sin(t * 0.31) + 0.16 * Math.sin(t * 0.83 + 1.3) + 0.1 * Math.sin(t * 0.127 + 4),
      open = 1 - 0.65 * this.dense,
      high = playing && W.ride.up?.on === 'roof' ? 2.4 : 1;
    // only on foot: on a vehicle any steady hiss (wind, tyres, air) sounds like a radio between two stations
    const foot = playing && W.ride.mode === 'walk' ? 1 : 0,
      flow = W.life.flow,
      f = foot && flow ? this.where(flow.x, flow.y) : null;
    this.set(this.wind.g.gain, (0.008 + 0.024 * g) * open * high * foot, 0.5);
    this.set(this.wind.f.frequency, 260 + 260 * g, 0.5);
    this.set(this.leaf.g.gain, 0.008 * Math.max(0, g - 0.25) * open * high * foot, 0.6);
    // the tube well in the field
    this.set(this.water.g.gain, f ? 0.09 * Math.max(0, 1 - f.d / 22) ** 2 : 0, 0.3);
    if (f?.d < 30 && this.water.p.pan) this.set(this.water.p.pan, f.pan, 0.3);
    // crickets come with the dark
    const vol = dusk > 0.15 ? 0.055 * dusk * (1 - 0.6 * this.dense) : 0;
    this.bed('cr1', 'crickets', { vol, pan: -0.6, f: 9000, t: 0.8 });
    this.bed('cr2', 'crickets', { vol: vol * 0.8, rate: 0.9, pan: 0.6, f: 8000, t: 0.8 });
    // ripples at a pond
    const p = this.pond,
      k = p ? clamp(1 - p.d / 45, 0, 1) : 0,
      w = p ? this.where(p.x, p.y) : { pan: 0 };
    this.bed('lap', 'lap', { vol: 0.24 * k * k, pan: w.pan, f: 5000, t: 0.4 });
  }
  /* ---------- traffic ---------- */
  traffic(L, dt, playing, R) {
    const N = this.max || 4,
      Q = [];
    for (const q of L.V) {
      if (q.off || q.x === undefined) continue;
      const d = Math.hypot(q.x - this.x, q.y - this.y);
      if (q.kind === 'cart') {
        this.cart(q, d);
        continue;
      }
      const E = ENGINE[q.kind];
      if (!E || d > (E[3] > 0.8 ? 190 : 120)) continue;
      Q.push({ q, d, E, v: q.v || 0, w: (E[3] * (0.75 + (q.v || 0) * 0.03)) / (1 + (d / 9) ** 1.5) });
    }
    Q.sort((a, b) => b.w - a.w);
    Q.length = Math.min(Q.length, N);
    const t = this.c.currentTime;
    for (const s of this.slots) s.keep = 0;
    for (const o of Q) {
      let s = this.slots.find(s => s.q === o.q && s.kind === o.q.kind);
      if (!s) {
        const b = this.round(o.E[0]);
        if (!b) continue;
        s = this.motor(o.q, b);
        this.slots.push(s);
      }
      s.keep = 1;
      const [, r0, rv, loud, f0, hiss] = o.E,
        { q, d, v } = o,
        w = this.where(q.x, q.y),
        e = this.far(d, 5.5, w.front),
        // towards or away from the listener: the pitch falls as it goes by
        near = s.d === undefined ? 0 : clamp((s.d - d) / dt, -40, 40);
      s.near = (s.near || 0) + (near - (s.near || 0)) * 0.25;
      s.d = d;
      const a = v - (s.v ?? v);
      s.v = v;
      s.go = (s.go || 0) + (clamp((a / dt) * 0.7, 0, 1) - (s.go || 0)) * 0.12;
      const vol = loud * (0.5 + 0.5 * Math.min(1, v / 9) + 0.35 * s.go) * e.g;
      this.set(s.g.gain, vol * 0.85, 0.07);
      this.set(s.s.playbackRate, r0 * (1 + 0.02 * Math.sin(t * 1.3 + s.k)) * (1 + (rv / r0) * v) * (1 + 0.18 * s.go) * (1 + s.near / 330), 0.07);
      this.set(s.l.frequency, Math.min(e.f, f0 * (1 + 0.09 * v + 0.8 * s.go)), 0.07);
      this.set(s.h.gain, hiss * Math.min(1, (v / 16) ** 2) * e.g * 0.9, 0.07);
      s.p.pan && this.set(s.p.pan, w.pan, 0.06);
    }
    this.slots = this.slots.filter(s => {
      if (s.keep) return true;
      this.set(s.g.gain, 0, 0.08);
      this.set(s.h.gain, 0, 0.08);
      s.s.stop(t + 0.5);
      s.n.stop(t + 0.5);
      s.s.onended = () => s.p.disconnect();
      return false;
    });
    // horns: often in the bazaar, and whoever comes up behind you or finds you in the way
    const close = Q.filter(o => o.d < 60);
    if (close.length && this.due('horn', this.dense > 0.35 ? 2.2 : 7, this.dense > 0.35 ? 9 : 26)) {
      const { q, d } = pick(close);
      if (q.v > 0.6 || d < 14) this.honk(q.kind, { x: q.x, y: q.y, vol: 0.8 });
    }
    if (playing)
      for (const { q, d } of close) {
        const s = Math.sin(q.ry ?? 0),
          c = -Math.cos(q.ry ?? 0),
          f = (R.x - q.x) * s + (R.y - q.y) * c;
        if (f > 2 && d < 7 + q.v * 1.6 && Math.abs((R.x - q.x) * c - (R.y - q.y) * s) < 1.6 && !(q.beep > t)) {
          q.beep = t + rnd(3, 7);
          this.honk(q.kind, { x: q.x, y: q.y });
        }
      }
  }
  motor(q, b) {
    const c = this.c,
      s = c.createBufferSource(),
      l = c.createBiquadFilter(),
      g = c.createGain(),
      n = c.createBufferSource(),
      m = c.createBiquadFilter(),
      h = c.createGain(),
      p = this.pan(0),
      e = c.createGain();
    s.buffer = b;
    s.loop = true;
    l.type = 'lowpass';
    l.frequency.value = 800;
    g.gain.value = 0;
    s.connect(l);
    l.connect(g);
    g.connect(p);
    // its tyres on the road
    n.buffer = this.noise;
    n.loop = true;
    m.type = 'bandpass';
    m.frequency.value = 850;
    m.Q.value = 0.5;
    h.gain.value = 0;
    n.connect(m);
    m.connect(h);
    h.connect(p);
    p.connect(this.out);
    e.gain.value = 0.35;
    p.connect(e);
    e.connect(this.rev);
    s.start(0, rnd(0, b.duration * 0.9));
    n.start(0, rnd(0, 2));
    return { q, kind: q.kind, s, l, g, n, h, p, k: rnd(0, 6) };
  }
  cart(q, d) {
    // a camel cart: little bells at every step, the axle complains
    if (d > 45 || q.v < 0.2) return;
    if (this.due('cart', 0.3, 0.75)) this.tap('ghughra', { x: q.x, y: q.y, vol: rnd(0.08, 0.2), r: 6 });
    if (this.due('axle', 1.4, 3.8)) this.tap('squeak', { x: q.x, y: q.y, vol: 0.07, r: 6, rate: rnd(0.55, 0.8) });
  }
  /* ---------- animals and birds ---------- */
  creatures({ life: L, ride: R }, dusk, v, playing) {
    // calls come from an animal that really stands there
    if (this.due('herd', 0.9, 1.1)) {
      const H = (this.herd = { cow: [], buffalo: [], goat: [], dog: [], mor: [], camel: [] });
      const see = a => {
        if (H[a.k] && !a.statue && !a.out) {
          const d = Math.hypot(a.x - this.x, a.y - this.y);
          if (d < (a.k === 'mor' ? 280 : 75)) H[a.k].push({ a, d });
        }
      };
      for (const { a: l } of L.sq.values()) l.forEach(see);
      L.A.forEach(see);
    }
    const H = this.herd;
    if (H) {
      const one = l => {
          // nearer ones more often
          const s = l.reduce((s, o) => s + 1 / (6 + o.d), 0);
          let k = Math.random() * s;
          for (const o of l) if ((k -= 1 / (6 + o.d)) <= 0) return o.a;
          return l[0].a;
        },
        many = l => 1 + 3 / (1 + l.length);
      if (H.cow.length && this.due('cow', 7 * many(H.cow), 14 * many(H.cow))) {
        const a = one(H.cow);
        this.play(pick(['cow1', 'cow2']), { x: a.x, y: a.y, vol: 0.4, r: 7, rate: rnd(0.88, 1.06) / Math.sqrt(a.s || 1) });
      }
      if (H.buffalo.length && this.due('buffalo', 8 * many(H.buffalo), 18 * many(H.buffalo))) {
        const a = one(H.buffalo);
        this.play('cow3', { x: a.x, y: a.y, vol: 0.4, r: 7, rate: rnd(0.78, 0.95) });
      }
      if (H.goat.length && this.due('goat', 3 * many(H.goat), 9 * many(H.goat))) {
        const a = one(H.goat);
        this.play('goat', { x: a.x, y: a.y, vol: 0.32, r: 6, rate: rnd(0.95, 1.2) });
      }
      // neck bells of cattle that walk
      const w = H.cow.concat(H.goat).filter(o => o.a.road && o.d < 24);
      if (w.length && this.due('ghanti', 0.5, 1.8)) {
        const a = one(w);
        this.tap('ghanti', { x: a.x, y: a.y, vol: rnd(0.05, 0.12), r: 5 });
      }
      if (H.dog.length) {
        // a street dog runs its mouth at whoever drives by; others answer after dark
        const n = H.dog.find(o => o.d < 9);
        if (n && playing && v > 3 && R.mode !== 'walk' && this.due('dogme', 9, 25))
          this.play('dog1', { x: n.a.x, y: n.a.y, vol: 0.5, r: 6, rate: rnd(0.85, 1) });
        else if (this.due('dog', 14 - 6 * dusk, 46 - 24 * dusk)) {
          const a = one(H.dog);
          this.play(pick(['dog1', 'dog2']), { x: a.x, y: a.y, vol: 0.42, r: 7, rate: rnd(0.8, 1.02) });
        }
      }
      if (H.mor.length && this.due('mor', 16, 42)) {
        const a = one(H.mor);
        this.peacock(a.x, a.y);
      }
    }
    if (this.zi === 2 && this.due('dove', 12, 30 * (1 + dusk * 5))) this.dove();
    // birds: which ones depends on the place. No sparrows: quick high chirps got on people's nerves
    if (this.zi !== undefined && this.due('bird', 0.5, 2.6 * (1 + dusk * 5))) {
      const L = Object.entries(BIRDS),
        s = L.reduce((s, [, b]) => s + b.at[this.zi], 0);
      let k = Math.random() * s;
      const [name, b] = L.find(([, b]) => (k -= b.at[this.zi]) <= 0) || L[0],
        a = rnd(0, 6.28),
        d = rnd(...b.far),
        o = { x: this.x + Math.sin(a) * d, y: this.y + Math.cos(a) * d, vol: b.vol * rnd(0.6, 1), r: 10 };
      this.play(name, { ...o, rate: rnd(...(b.rate || [0.97, 1.03])) });
    }
  }
  /* ---------- people ---------- */
  crowd(L, dusk) {
    let n = 0,
      sx = 0;
    for (const a of L.near)
      if (PEOPLE.has(a.k)) {
        const w = this.where(a.x, a.y),
          g = 1 / (1 + (w.d / 8) ** 2);
        n += g;
        sx += w.pan * g;
      }
    // the talk of everybody close by, and in the bazaar that of the next streets
    const vol = (0.36 * Math.sqrt(Math.min(n, 14) / 14) + 0.11 * clamp((this.dense - 0.3) / 0.6, 0, 1)) * (L.late ? 0.12 : 1 - 0.35 * dusk),
      p = n > 0.1 ? sx / n : 0,
      f = 1400 + 3400 * Math.min(1, n / 7);
    this.bed('talk1', 'murmur', { vol, pan: clamp(p * 0.6 - 0.45, -0.9, 0.9), f, wet: 0.35, t: 0.35, from: 0.05 });
    this.bed('talk2', 'murmur', { vol: vol * 0.9, rate: 0.96, pan: clamp(p * 0.6 + 0.45, -0.9, 0.9), f, wet: 0.35, t: 0.35, from: 0.55 });
  }
  /* ---------- shops, yards, kitchens ---------- */
  around({ life: L }, dusk, playing) {
    let fire = 0,
      fw = null,
      hum = 0;
    for (const o of this.things || []) {
      const d = Math.hypot(o.x - this.x, o.y - this.y);
      if (d > 36) continue;
      const at = { x: o.x, y: o.y },
        k = o.k + o.i;
      if (o.k === 'dp') hum = Math.max(hum, 0.016 / (1 + (d / 3) ** 2));
      else if (o.k === 'chulo' && d < 16 && (dusk > 0.1 || o.q % 3 === 0)) {
        const g = 1 / (1 + (d / 3) ** 2);
        if (g > fire) [fire, fw] = [g, at];
      } else if (o.k === 'laari' && d < 24) {
        // food carts: spatula on the plate, something in the oil
        if (o.q % 3 === 0 && this.due(k, 1.2, 6))
          for (let i = 0, t = 0, n = 2 + ((Math.random() * 6) | 0); i < n; i++, t += rnd(0.11, 0.17))
            this.tap('tawa', { ...at, vol: rnd(0.1, 0.22), r: 4, after: t });
        else if (o.q % 3 === 1 && this.due(k, 1.6, 4)) this.tap('fry', { ...at, vol: 0.12, r: 4, rate: 1 });
      } else if (o.k === 'pump' && d < 30 && o.q % 2 === 0) {
        // somebody fills a pot at the hand pump
        if (this.due(k, 14, 34)) {
          for (let i = 0; i < 7; i++) {
            this.tap('squeak', { ...at, vol: 0.1, r: 5, after: i * 0.8, i: i % 2 });
            this.tap('pots', { ...at, vol: 0.03, r: 5, after: i * 0.8 + 0.36, rate: 0.6 });
          }
          this.play('pour', { ...at, vol: 0.4, r: 5, after: 0.9, rate: 0.9 });
        }
      } else if (o.k === 'tub' && d < 26 && this.due(k, 12, 40))
        for (let i = 0, n = 4 + ((Math.random() * 6) | 0); i < n; i++) this.tap('slap', { ...at, vol: rnd(0.2, 0.34), r: 5, after: i * rnd(0.72, 0.8) });
      else if (o.k === 'cutter' && d < 32 && o.q % 3 === 0 && this.due(k, 16, 50))
        for (let i = 0; i < 12; i++) this.tap('chop', { ...at, vol: 0.2, r: 5, after: i * 0.46, i: i % 2 });
      else if (o.k === 'cricket' && this.due(k, 5, 15))
        this.tap('bat', { x: o.x + Math.sin(o.r || 0) * -7, y: o.y + Math.cos(o.r || 0) * 7, vol: 0.5, r: 7, wet: 1.2 });
    }
    this.set(this.mains.gain, hum, 0.3);
    const w = fw ? this.where(fw.x, fw.y) : { pan: 0 };
    this.bed('fire', 'fire', { vol: 0.2 * fire, pan: w.pan, f: 9000, t: 0.3 });
    const day = dusk < 0.7;
    if (day)
      for (const s of this.shops || []) {
        const d = Math.hypot(s.x - this.x, s.y - this.y),
          at = { x: s.x, y: s.y },
          k = 's' + Math.round(s.x * 3) + s.k;
        if (d > 26) continue;
        if (s.k === 'cha' && this.due(k, 2, 8))
          for (let i = 0, n = 1 + ((Math.random() * 3) | 0); i < n; i++) this.tap('glass', { ...at, vol: rnd(0.06, 0.14), r: 4, after: i * rnd(0.1, 0.3) });
        else if (s.k === 'farsan' && this.due(k, 1.8, 4.5)) this.tap('fry', { ...at, vol: 0.13, r: 4, rate: 1 });
        else if ((s.k === 'garage' || s.k === 'lokhand') && this.due(k, 5, 17))
          for (let i = 0, n = 3 + ((Math.random() * 7) | 0), g = rnd(0.32, 0.5); i < n; i++)
            this.tap('iron', { ...at, vol: rnd(0.14, 0.26), r: 4.5, after: i * g, i: (s.x | 0) & 1 });
        else if (s.k === 'soni' && this.due(k, 5, 15)) for (let i = 0; i < 9; i++) this.tap('gold', { ...at, vol: 0.09, r: 3, after: i * 0.19 });
        else if (s.k === 'vasan' && this.due(k, 4, 14)) this.tap('pots', { ...at, vol: 0.16, r: 4 });
        else if (s.k === 'darji' && this.due(k, 4, 11))
          for (let i = 0, n = 14 + ((Math.random() * 18) | 0); i < n; i++) this.tap('stitch', { ...at, vol: 0.1, r: 3, after: i * 0.072 });
      }
    // the belt-driven flour mill and, far out in the fields, a diesel pump
    const mill = (this.shops || []).find(s => s.k === 'lot' && day),
      m = mill && this.where(mill.x, mill.y);
    this.bed('mill', 'dug', {
      vol: m ? 0.2 * this.far(m.d, 5).g : 0,
      rate: 1.75,
      pan: m ? m.pan : 0,
      f: m ? Math.min(2600, this.far(m.d, 5).f) : 1500,
      wet: 0.3,
      t: 0.25,
    });
    if (this.zi === 2) {
      // one engine in some of the 600 m squares of land
      let b = null;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const X = Math.floor(this.x / 600) + i,
            Y = Math.floor(this.y / 600) + j,
            h = Math.abs(Math.sin(X * 127.1 + Y * 311.7) * 43758.5) % 1;
          if (h > 0.45) continue;
          const x = (X + 0.2 + 0.6 * ((h * 7) % 1)) * 600,
            y = (Y + 0.2 + 0.6 * ((h * 13) % 1)) * 600,
            d = Math.hypot(x - this.x, y - this.y);
          if (d > 60 && d < 520 && (!b || d < b.d)) b = { x, y, d };
        }
      const w = b && this.where(b.x, b.y);
      this.bed('field', 'dug', {
        vol: b ? 0.05 * Math.min(1, 150 / b.d) * clamp((520 - b.d) / 150, 0, 1) : 0,
        rate: 0.86,
        pan: w ? w.pan : 0,
        f: 900,
        wet: 0.6,
        t: 0.6,
      });
    } else this.bed('field', 'dug', { vol: 0, t: 0.6 });
    // kitchens before noon and in the evening
    const h = this.hour || 12,
      cook = (h > 9.5 && h < 12.4) || h > 17.4;
    if (cook && this.homes?.length > 3 && this.due('cooker', 14, 45)) {
      const b = pick(this.homes);
      this.whistle(b.x, b.y);
    }
    if (this.homes?.length > 3 && this.due('kitchen', 9, 30)) {
      const b = pick(this.homes);
      this.tap('pots', { x: b.x, y: b.y, vol: 0.1, r: 5, rate: rnd(0.8, 1.3) });
    }
  }
  /* ---------- railway ---------- */
  train(T, dt) {
    if (!T) return;
    const on = T.on && T.d < 900,
      w = on ? this.where(T.x ?? this.x, T.y ?? this.y) : { pan: 0, front: 1 },
      g = on ? 1 / (1 + (T.d / 26) ** 1.35) : 0,
      go = on ? Math.min(1, T.v / 11) : 0;
    this.bed('train', 'train', {
      vol: on ? 0.75 * g * (0.12 + 0.88 * go) : 0,
      rate: 0.62 + 0.42 * go,
      pan: w.pan * 0.8,
      f: on ? clamp(9000 / (1 + T.d / 60), 260, 9000) : 1000,
      wet: 0.35,
      t: 0.2,
    });
    // the diesel in front
    this.bed('loco', 'truck', {
      vol: on ? 0.4 * g : 0,
      rate: 0.55 + 0.12 * go,
      pan: w.pan * 0.8,
      f: on ? clamp(2400 / (1 + T.d / 90), 200, 2400) : 800,
      wet: 0.35,
      t: 0.25,
    });
    if (!on) return;
    // wheels over the joints: two bogies, one after the other
    if (T.v > 1 && T.d < 160) {
      this.rails = (this.rails || 0) + T.v * dt;
      if (this.rails > 11.5) {
        this.rails = 0;
        this.tap('clack', { x: T.x ?? this.x, y: T.y ?? this.y, vol: 0.5, r: 9, rate: clamp(0.75 + T.v * 0.022, 0.75, 1.1) });
      }
    }
    if (T.horn > 0 && !this.blew) {
      // two chimes together, heard over the whole town
      const d = Math.hypot((T.hx ?? T.x ?? this.x) - this.x, (T.hy ?? T.y ?? this.y) - this.y);
      this.trumpet([311, 370, 415], Math.min(2.2, T.horn), {
        x: T.hx ?? T.x ?? this.x,
        y: T.hy ?? T.y ?? this.y,
        vol: 0.85,
        r: 45,
        wet: 1.6,
        f1: d < 200 ? 2600 : 1500,
      });
    }
    this.blew = T.horn > 0;
    // the bell while the gate comes down
    if (T.bell < 130 && this.due('gate', 0.42, 0.42)) this.tap('ting', { x: T.bx ?? this.x, y: T.by ?? this.y, vol: 0.4, r: 9, rate: 1 });
  }
  /* ---------- temples ---------- */
  temples(W, dusk) {
    let b = null,
      e = 160;
    for (const o of this.bells || []) {
      const d = Math.hypot(o.x - this.x, -o.z - this.y);
      if (d < e) {
        e = d;
        b = o;
      }
    }
    if (!b) return;
    const at = { x: b.x, y: -b.z };
    if (dusk > 0.45) {
      // evening aarti: hand bell and drum, a minute on, a while off
      const t = this.c.currentTime,
        q = t % 95;
      if (q < 62 && this.due('aarti', 0.29, 0.29)) {
        const i = (this.beat = ((this.beat || 0) + 1) % 8);
        this.tap('ting', { ...at, vol: (i % 2 ? 0.2 : 0.34) * rnd(0.85, 1.1), r: 11, rate: rnd(0.81, 0.83), after: rnd(0, 0.015), wet: 1.6 });
        if (i % 4 === 0) this.tap('drum', { ...at, vol: 0.8, r: 12, i: 0, rate: 1, wet: 1.4 });
        else if (i === 3 || i === 6 || i === 7) this.tap('drum', { ...at, vol: 0.45, r: 12, i: 1, rate: 1, wet: 1.4 });
        if (i === 0) this.rung?.(b, 1);
      }
    } else if (this.due('bell', 4, 13)) this.rung?.(b, 0.9);
  }
}
