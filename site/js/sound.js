// All sounds are made in the browser: engines, a light wind on foot, birds, peacock, cattle, temple bell, water, horn.
const rnd = (a, b) => a + Math.random() * (b - a);
export class Sound {
  constructor() {
    this.on = true;
    this.vol = 1;
    this.low = 1; // everything else goes quieter while somebody talks
    this.t = 0;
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
    this.out.connect(k);
    k.connect(c.destination);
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
    // short room echo for bell and birds
    const ir = c.createBuffer(2, S * 1.6, S);
    for (let ch = 0; ch < 2; ch++) {
      const e = ir.getChannelData(ch);
      for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / e.length, 3.4);
    }
    this.rev = c.createConvolver();
    this.rev.buffer = ir;
    const rg = c.createGain();
    rg.gain.value = 0.35;
    this.rev.connect(rg);
    rg.connect(this.out);
    this.scooter = this.loop(this.engine(25, [96, 210, 415, 800], [0.9, 0.7, 0.45, 0.25], 0.03, 0.05));
    this.tractor = this.loop(this.engine(11, [52, 104, 190, 420], [1.0, 0.8, 0.5, 0.28], 0.05, 0.25));
    this.truck = this.loop(this.engine(24, [60, 120, 240, 520], [0.8, 0.8, 0.5, 0.3], 0.034, 0.2));
    this.thumper();
    this.wind = this.hiss('lowpass', 420, 0.4);
    this.water = this.hiss('bandpass', 700, 0.6);
    this.cricket();
    this.nb = c.currentTime + 1.5;
    this.np = c.currentTime + rnd(6, 14);
    this.nc = c.currentTime + rnd(4, 9);
    this.nt = 0;
  }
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
          lp += ((Math.random() * 2 - 1) - lp) * 0.32;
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
      lp += ((Math.random() * 2 - 1) - lp) * 0.5;
      return lp * Math.sin((Math.min(t, 0.34) / 0.34) * 3.1416) ** 2 * (0.55 + 0.45 * Math.sign(Math.sin(6.2832 * 38 * t)));
    });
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
      pick = a => a[(Math.random() * a.length) | 0],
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
      g = c.createGain();
    s.buffer = this.noise;
    s.loop = true;
    f.type = type;
    f.frequency.value = fr;
    f.Q.value = q;
    g.gain.value = 0;
    s.connect(f);
    f.connect(g);
    g.connect(this.out);
    s.start(0, rnd(0, 2));
    return { s, f, g };
  }
  cricket() {
    const c = this.c,
      o = c.createOscillator(),
      a = c.createGain(),
      l = c.createOscillator(),
      lg = c.createGain(),
      g = c.createGain();
    o.frequency.value = 4350;
    l.type = 'square';
    l.frequency.value = 17;
    lg.gain.value = 0.5;
    a.gain.value = 0.5;
    l.connect(lg);
    lg.connect(a.gain);
    o.connect(a);
    a.connect(g);
    g.gain.value = 0;
    g.connect(this.out);
    o.start();
    l.start();
    this.cr = g;
  }
  set(p, v, t = 0.08) {
    p.setTargetAtTime(v, this.c.currentTime, t);
  }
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
  bird() {
    const t = this.c.currentTime + 0.05,
      k = Math.random(),
      pan = rnd(-0.9, 0.9),
      v = rnd(0.012, 0.04);
    if (k < 0.5) {
      const f = rnd(2900, 4300),
        n = 2 + ((Math.random() * 5) | 0);
      for (let i = 0; i < n; i++)
        this.tone(
          t + i * rnd(0.11, 0.15),
          0.07,
          [
            [0, f * rnd(0.95, 1.1)],
            [0.5, f * 1.25],
            [1, f * 0.85],
          ],
          v,
          pan,
        );
    } else if (k < 0.78) {
      const f = rnd(480, 560);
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
          v * 1.5,
          pan,
        );
    } else {
      const f = rnd(1800, 2400);
      for (const [a, m] of [
        [0, 1],
        [0.16, 1.3],
        [0.3, 1.12],
        [0.46, 1.45],
      ])
        this.tone(
          t + a,
          0.12,
          [
            [0, f * m],
            [1, f * m * 0.92],
          ],
          v,
          pan,
        );
    }
  }
  buzz(t, dur, f, vol, pan, form, q = 6) {
    const c = this.c,
      o = c.createOscillator(),
      g = this.voice(pan, vol, 1);
    o.type = 'sawtooth';
    f.forEach(([k, v], i) => (i ? o.frequency.linearRampToValueAtTime(v, t + k * dur) : o.frequency.setValueAtTime(v, t)));
    form.forEach(([fr, a]) => {
      const b = c.createBiquadFilter(),
        h = c.createGain();
      b.type = 'bandpass';
      b.frequency.value = fr;
      b.Q.value = q;
      h.gain.value = a;
      o.connect(b);
      b.connect(h);
      h.connect(g);
    });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + dur * 0.2);
    g.gain.setValueAtTime(1, t + dur * 0.65);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  peacock() {
    const t = this.c.currentTime + 0.05,
      p = rnd(-0.8, 0.8);
    for (let i = 0; i < 2 + ((Math.random() * 3) | 0); i++)
      this.buzz(
        t + i * 0.95,
        0.72,
        [
          [0, 520],
          [0.25, 860],
          [0.6, 980],
          [1, 560],
        ],
        0.11,
        p,
        [
          [980, 1],
          [1900, 0.7],
          [3000, 0.3],
        ],
        4,
      );
  }
  moo(d = 1) {
    const t = this.c.currentTime + 0.05;
    this.buzz(
      t,
      rnd(1.2, 1.9),
      [
        [0, 98],
        [0.3, 128],
        [0.7, 122],
        [1, 92],
      ],
      0.42 * d,
      rnd(-0.7, 0.7),
      [
        [320, 1],
        [640, 0.6],
        [1150, 0.22],
      ],
      5,
    );
  }
  bell(d = 1, f = 642) {
    if (!this.c || !this.on) return;
    const c = this.c,
      t = c.currentTime + 0.03,
      g = this.voice(rnd(-0.3, 0.3), 0.2 * d, 1);
    g.gain.setValueAtTime(1, t);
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
      const o = c.createOscillator(),
        h = c.createGain();
      o.frequency.value = f * m;
      h.gain.setValueAtTime(a * 0.3, t);
      h.gain.exponentialRampToValueAtTime(0.0004, t + k);
      o.connect(h);
      h.connect(g);
      o.start(t);
      o.stop(t + k + 0.1);
    }
  }
  // money or goods change hands
  coin() {
    if (!this.c || !this.on || this.c.state !== 'running') return;
    const t = this.c.currentTime;
    [1318, 1976, 2637].forEach((f, i) => this.tone(t + i * 0.075, i === 2 ? 0.34 : 0.12, [[0, f], [1, f * 0.995]], 0.06, 0.1, 'triangle', 1));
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
    if (full < 0.3) this.tone(t, 0.16, [[0, 1150 - 900 * full], [1, 1080 - 900 * full]], 0.035 * (1 - full * 3), 0, 'triangle', 0.3);
  }
  // fodder is lifted and laid down, or water runs into the bucket
  rustle(water) {
    if (!this.c || !this.on || this.c.state !== 'running') return;
    const t = this.c.currentTime;
    if (water) for (let i = 0; i < 4; i++) this.splash(t + i * 0.13, 0.3, 900 + 200 * i, 1500 + 260 * i, 0.16, 1.4);
    else for (const d of [0, 0.09, 0.21]) this.splash(t + d, 0.16, 5200, 3200, 0.14, 0.7);
  }
  // a foot comes down: anklets for the girl, a heavy shoe for the boy, a softer leather one for the uncle
  tread(who, v) {
    if (!this.c || !this.on || this.c.state !== 'running') return;
    const c = this.c,
      t = c.currentTime + 0.01,
      shoe = who !== 'girl',
      hard = Math.min(1.3, 0.6 + v * 0.25) * (who === 'uncle' ? 0.7 : 1),
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = this.voice(0, (shoe ? 0.2 : 0.05) * hard, 0);
    s.buffer = this.noise;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(shoe ? 900 : 1600, t);
    f.frequency.exponentialRampToValueAtTime(shoe ? 160 : 500, t + 0.12);
    s.connect(f);
    f.connect(g);
    g.gain.setValueAtTime(1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    s.start(t, rnd(0, 1.5), 0.2);
    if (shoe) return this.tone(t, 0.11, [[0, 105], [1, 58]], 0.13 * hard, 0, 'sine', 0);
    // chham: a handful of tiny bells, not quite together
    const b = this.voice(0, 0.028 * hard, 1);
    b.gain.setValueAtTime(1, t);
    for (let i = 0; i < 7; i++) {
      const o = c.createOscillator(),
        h = c.createGain(),
        w = t + Math.random() * 0.055,
        d = rnd(0.07, 0.22);
      o.frequency.value = rnd(3300, 7600);
      h.gain.setValueAtTime(0, t);
      h.gain.setValueAtTime(rnd(0.4, 1), w);
      h.gain.exponentialRampToValueAtTime(0.001, w + d);
      o.connect(h);
      h.connect(b);
      o.start(w);
      o.stop(w + d + 0.02);
    }
  }
  // a bike goes over in the sand: a dull blow, sand that slides, and loose metal
  crash(m) {
    if (!this.c || !this.on || this.c.state !== 'running') return;
    const c = this.c,
      t = c.currentTime + 0.34,
      big = m === 'bullet' ? 1 : 0.75;
    this.tone(t, 0.3, [[0, 92], [1, 38]], 0.42 * big, 0, 'sine', 0.2);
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
    for (const [d, h, v] of [[0.01, 610, 0.09], [0.05, 987, 0.06], [0.13, 742, 0.05], [0.24, 1230, 0.03]]) this.tone(t + d, 0.16, [[0, h * big], [1, h * big * 0.97]], v, rnd(-0.3, 0.3), 'triangle', 0.6);
  }
  horn(m) {
    if (!this.c || !this.on) return;
    const c = this.c,
      t = c.currentTime,
      g = this.voice(0, 0.16, 1);
    for (const f of m === 'tractor' ? [262, 330] : m === 'bullet' ? [345, 415] : [430, 520]) {
      const o = c.createOscillator(),
        l = c.createBiquadFilter();
      o.type = 'square';
      o.frequency.value = f;
      l.type = 'lowpass';
      l.frequency.value = 2300;
      o.connect(l);
      l.connect(g);
      o.start(t);
      o.stop(t + 0.42);
    }
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + 0.012);
    g.gain.setValueAtTime(1, t + 0.32);
    g.gain.linearRampToValueAtTime(0, t + 0.4);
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
  update(R, L, dusk, places, playing) {
    const c = this.c;
    if (!c || !this.on || c.state !== 'running') return;
    const v = Math.abs(R.v),
      go = playing ? Math.min(1, Math.max(0, R.acc / 2.5)) : 0,
      m = playing ? R.mode : 'none',
      t = c.currentTime;
    this.set(this.scooter.g.gain, m === 'scooter' ? 0.1 + 0.13 * go + 0.05 * Math.min(v / 10, 1) : 0);
    this.scooter.s.playbackRate.setTargetAtTime(0.72 + v * 0.085 + go * 0.35, t, 0.12);
    this.set(this.scooter.f.frequency, 520 + go * 1500 + v * 60);
    this.bullet(m === 'bullet', v, go, t);
    this.set(this.tractor.g.gain, m === 'tractor' ? 0.26 + 0.16 * go : 0);
    this.tractor.s.playbackRate.setTargetAtTime(0.85 + v * 0.1 + go * 0.3, t, 0.16);
    this.set(this.tractor.f.frequency, 620 + go * 900);
    // a light wind on foot only: on a vehicle any steady hiss (wind, tyres, air) sounds like a radio between two stations
    this.set(this.wind.g.gain, m === 'walk' ? 0.022 + 0.01 * Math.sin(t * 0.31) : 0, 0.4);
    const d = Math.max(0, R.canalAt(R.x, R.y));
    // the tube well is only heard on foot or when nearly standing: while driving it would be one more hiss
    const w = L.flow && v < 2.5 ? Math.max(0, 1 - Math.hypot(L.flow.x - R.x, L.flow.y - R.y) / 22) : 0;
    this.set(this.water.g.gain, Math.max(d < 60 ? 0.07 * Math.pow(1 - d / 60, 2) : 0, 0.09 * w * w), 0.3);
    this.set(this.cr.gain, dusk * 0.01, 0.5);
    let n = null;
    for (const q of L.V) if (q.kind !== 'cart' && (!n || q.d < n.d)) n = q;
    const k = n ? Math.max(0, 1 - n.d / 70) : 0;
    this.set(this.truck.g.gain, k * k * (n && n.kind === 'bike' ? 0.1 : 0.22));
    if (n)
      this.truck.s.playbackRate.setTargetAtTime(
        ({ bike: 1.5, car: 1.1, jeep: 1.0, bus: 0.8, truck: 0.72, tractor: 0.5 }[n.kind] || 1) *
          (0.8 + n.v * 0.02) *
          (1 + Math.max(-0.08, Math.min(0.08, ((n.pd ?? n.d) - n.d) * 0.05))),
        t,
        0.1,
      );
    if (n) n.pd = n.d;
    if (t > this.nb) {
      this.bird();
      this.nb = t + rnd(0.7, 4.2) * (1 + dusk * 5);
    }
    if (t > this.np) {
      const p = L.A.filter(a => a.mor && Math.hypot(a.x - R.x, a.y - R.y) < 260);
      if (p.length) this.peacock();
      this.np = t + rnd(18, 46);
    }
    if (t > this.nc) {
      const p = L.near.filter(a => a.k === 'cow' || a.k === 'buffalo');
      if (p.length) this.moo(0.8);
      this.nc = t + rnd(7, 16);
    }
    const q = places.goga;
    if (q && t > this.nt) {
      const e = Math.hypot(q.x - R.x, q.y - R.y);
      if (e < 120) this.rung ? this.rung(Math.pow(1 - e / 120, 1.5)) : this.bell(Math.pow(1 - e / 120, 1.5));
      this.nt = t + rnd(3.5, 10);
    }
  }
}
