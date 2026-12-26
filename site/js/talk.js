// Talking: the guide, and whoever wants a lift. The voices are recordings in site/voice, loaded only when needed.
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
// what the guide tells at the start: line, button it points at, words on the screen
const TELL = {
  hello: ['', 'રામ રામ!', 'Welcome to Khanpur. Come, I will show you the village'],
  go_touch: ['gas', 'પેડલ દબાવો', 'Right pedal to go, left pedal to brake. Slide the handlebar between them to turn'],
  go_keys: ['gas', 'ચાલો જઈએ', 'Arrow keys to ride. Drag, or swipe on the touchpad, to look around. K shows all keys'],
  walk_touch: ['pad', 'ચાલતા ફરો', 'Push the round knob up to walk'],
  walk_keys: ['pad', 'ચાલતા ફરો', 'Arrow keys to walk. Drag, or swipe on the touchpad, to look around. K shows all keys'],
  can_lift: ['', 'લિફ્ટ આપો', 'If someone raises a hand, stop and give them a lift'],
  can_temple: ['', 'દર્શન કરો', 'At a temple, get down, go in and ring the bell'],
  can_tank: ['', 'ટાંકી ઉપર ચડો', 'Climb the water tank to see the whole village'],
  can_map: ['mini', 'નકશો', 'Touch the round map to pick a place'],
  can_auto: ['auto', 'જાતે ન ચલાવવું હોય તો', 'Touch the wheel, and I will take you round the village'],
  enjoy: ['', 'શાંતિથી ફરો', 'Enjoy your ride'],
  auto: ['', 'આરામથી બેસો', 'Sit back. I will take you round the village'],
  end: ['', 'ફરી આવજો', 'That was the whole village. Come again'],
  // the sandy road (sand.js)
  sand: ['', 'ઊંડી રેતી', 'Deep sand ahead. Go slow, turn gently and stay in the wheel tracks'],
  fell: ['', 'વાગ્યું તો નથી ને?', 'Not hurt? Come, pick up the bike'],
  // living here (game.js)
  g_hello: ['', 'રામ રામ!', 'You live in Khanpur now. Work, earn, and build a good life'],
  g_work: ['', 'આજે શું કામ?', 'Which work today? Choose one'],
  g_milk: ['', 'ધીમે ચલાવજો', 'Follow the yellow arrows, collect milk from the houses and take it to the dairy. Ride gently, or it spills'],
  g_shop: ['', 'વિજય સ્ટોર', 'Follow the yellow arrows to the store, and take the goods to the houses'],
  g_taxi: ['', 'સવારી લો', 'Follow the yellow arrows to a raised hand, and take them where they ask'],
  g_house: ['', 'તમારું ઘર', 'This is your house, and this is your buffalo. Every morning begins here'],
  g_bhens: ['', 'ભેંસની સંભાળ', 'Look after your buffalo: give fodder and water, then milk her'],
  g_doh: ['', 'વારાફરતી દબાવો', 'Press with both hands in turn, slowly'],
  g_dudh: ['', 'વાહ!', 'The milk is there. Now take it to the dairy with care'],
  g_calf: ['', 'ખુશખબર!', 'Your buffalo has a calf'],
  g_ghar: ['', 'જુઓ તમારું ઘર', 'See how fine your house has become'],
  g_eve: ['', 'સાંજ પડી', 'Evening. Let us look at the account'],
  g_new: ['', 'અભિનંદન!', 'This is yours now'],
  g_next: ['', 'નવો મહિનો', 'A new month begins. Let us get to work'],
};
const BELLS = ['shenal', 'goga', 'sikotar', 'hanuman', 'shiv', 'sachiyar', 'chamunda', 'naklang', 'bapu'];

export class Talk {
  constructor(sound, ride, say) {
    Object.assign(this, { sound, ride, say, on: true, folk: true, list: {}, buf: {}, q: [], now: null, said: {}, bells: 0, rest: 0 });
    this.ready = fetch('./voice/list.json')
      .then(r => r.json())
      .then(l => (this.list = l))
      .catch(() => {});
  }
  has(who, id) {
    return !!this.list[who] && this.list[who].includes(id);
  }
  get able() {
    const c = this.sound.c;
    return this.sound.on && !!c;
  }
  load(who, id) {
    const k = who + '/' + id;
    return (this.buf[k] ||= fetch(`./voice/${k}.m4a`)
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then(b => new Promise((ok, no) => this.sound.c.decodeAudioData(b, ok, no)))
      .catch(() => void delete this.buf[k]));
  }
  // one voice at a time: at = the person who speaks, or nothing for the guide
  play(who, id, at, it) {
    const n = (this.now = { who, id, at, it, late: performance.now() + 6000 });
    this.load(who, id).then(b => {
      if (this.now !== n) return;
      if (!b || !this.able) return void (this.now = null);
      const c = this.sound.c;
      n.s = c.createBufferSource();
      n.s.buffer = b;
      n.g = c.createGain();
      n.p = c.createStereoPanner ? c.createStereoPanner() : null;
      n.s.connect(n.g);
      n.p ? n.g.connect(n.p).connect(this.sound.mouth) : n.g.connect(this.sound.mouth);
      this.place3(n, 1);
      n.s.start();
      n.end = c.currentTime + b.duration + 0.15; // stands still while the page is in the background
      this.sound.duck(at ? 0.5 : 0.35);
      const t = it && TELL[id];
      if (t) {
        this.say(t[1], t[2], b.duration + 0.7);
        this.point(t[0]);
      }
    });
  }
  // how loud and from which side
  place3(n, at) {
    if (!n.at || !n.g) return;
    const r = this.ride,
      dx = n.at.x - r.x,
      dy = n.at.y - r.y,
      d = n.at.board === 1 && !n.at.road && n.id === 'stop' ? 0 : Math.hypot(dx, dy),
      side = d < 1.2 ? 0 : -(dx * Math.cos(r.ry - r.look.x) + dy * Math.sin(r.ry - r.look.x)) / d,
      t = this.sound.c.currentTime;
    n.g.gain.setTargetAtTime(clamp(1.25 - d / 30, 0.12, 1), t, at ? 0.001 : 0.1);
    n.p && n.p.pan.setTargetAtTime(side * 0.7, t, at ? 0.001 : 0.1);
  }
  point(id) {
    for (const e of document.querySelectorAll('.hint')) e.classList.remove('hint');
    id && document.getElementById(id).classList.add('hint');
  }
  hush() {
    const n = this.now;
    this.now = null;
    this.point();
    if (n && n.s) {
      n.g.gain.setTargetAtTime(0, this.sound.c.currentTime, 0.03);
      n.s.stop(this.sound.c.currentTime + 0.15);
    }
    this.sound.duck(1);
  }
  stop() {
    this.q = [];
    this.hush();
  }
  // someone in the village speaks; calling for a lift waits until nobody else talks
  person(a, id, wait) {
    const who = a.k;
    if (!this.folk || !this.able || !this.has(who, id)) return false;
    if (wait && (this.now || this.q.length)) return false;
    const n = this.now;
    if (n) {
      this.hush();
      if (n.it && n.it.keep) this.q.unshift(n.it);
    }
    this.play(who, id, a);
    return true;
  }
  tell(ids, keep) {
    if (!this.on || !this.able) return false;
    const L = ids.filter(id => this.has('guide', id));
    this.q.push(...L.map(id => ({ id, keep, t: performance.now() })));
    L.length && this.load('guide', L[0]);
    return L.length > 0;
  }
  // the first ride: what you can do here. Later rides only say hello.
  start(auto, touch, all) {
    if (!this.on || !this.able) return false;
    const w = this.ride.mode === 'walk' ? 'walk' : 'go';
    this.stop();
    return this.tell(auto ? ['hello', 'auto'] : all ? ['hello', w + (touch ? '_touch' : '_keys'), 'can_lift', 'can_temple', 'can_tank', 'can_map', 'can_auto', 'enjoy'] : ['hello'], 1);
  }
  // a place or a road comes near
  near(id) {
    const now = performance.now(),
      road = id.startsWith('r_');
    if (now - (this.said[id] || -1e9) < (road ? 1e9 : 3e5) || this.q.some(i => i.keep) || (this.now && this.now.it && this.now.it.keep)) return;
    if (road && (this.now || this.q.length)) return;
    this.q = this.q.filter(i => i.keep);
    if (!this.tell([id])) return;
    this.said[id] = now;
    if (BELLS.includes(id) && this.bells < 2 && !this.ride.auto) {
      this.bells++;
      this.tell([this.ride.mode === 'walk' ? 'bell_walk' : 'bell']);
    }
  }
  update() {
    const n = this.now,
      t = performance.now();
    if (n) {
      if (!this.able) return this.stop();
      this.place3(n);
      if (n.end ? this.sound.c.currentTime < n.end : t < n.late) return;
      this.now = null;
      this.point();
      this.sound.duck(1);
      this.rest = t + (n.at ? 700 : 260);
    }
    if (!this.q.length || t < this.rest || !this.able) return;
    const i = this.q.shift();
    if (!i.keep && t - i.t > 7000) return; // we are past it already
    this.play('guide', i.id, null, i);
    this.q[0] && this.load('guide', this.q[0].id);
  }
}
