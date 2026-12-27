// Live here: work, earn and spend in the village. One game day is one month, so every price can be a real one.
// This file holds the rules, the jobs, saving, and what they put into the village. The account book on the screen is book.js,
// your house with its buffaloes is ghar.js.
import { THREE, depth } from '../js/core.js';
import { Doh } from './ghar.js';

export const FOOD = 4500, // food and home for a month
  PETROL = 102, // a litre, Banaskantha, September 2026
  LOAN = 1000, // what the lender of the scooter takes from the milk round
  RUN = { scooter: 45, bullet: 35 }; // kilometres on a litre
export const JOBS = {
  bhens: {
    gu: 'તમારી ભેંસ',
    en: 'Your buffalo',
    what: 'Feed, give water, milk her, take the milk to the dairy',
    h: 2.2,
    done: 'દૂધ ડેરીએ પહોંચ્યું',
    voice: 'g_bhens',
  },
  milk: {
    gu: 'દૂધનો ફેરો',
    en: 'Milk round',
    what: 'Collect milk from the houses, ride gently to the dairy',
    pay: 5000,
    h: 2.6,
    tip: 250,
    done: 'દૂધ પહોંચી ગયું',
    voice: 'g_milk',
  },
  shop: {
    gu: 'સામાન પહોંચાડો',
    en: 'Store delivery',
    what: 'Take goods from Vijay store, give each to the right person',
    pay: 2600,
    h: 2.7,
    tip: 150,
    done: 'સામાન પહોંચી ગયો',
    voice: 'g_shop',
  },
  taxi: { gu: 'સવારી', en: 'Passengers', what: 'Take two people where they want to go', pay: 2600, h: 2.7, tip: 200, done: 'સવારી પૂરી', voice: 'g_taxi' },
};
export const BUY = {
  scooter: { gu: 'પોતાનું સ્કૂટર', en: 'Your own scooter', note: 'Second-hand. Nobody takes ₹1,000 a month for it any more', p: 25000 },
  bhens: { gu: 'સારી ભેંસ', en: 'A good buffalo', note: 'Twice the milk of the old one. Comes with a calf', p: 80000, many: 1 },
  shed: { gu: 'ભેંસ માટે શેડ', en: 'A cattle shed', note: 'Place for three buffaloes, and less fodder is wasted', p: 45000 },
  bullet: { gu: 'બુલેટ', en: 'Your own Bullet', note: 'Second-hand', p: 110000 },
  ghar: { gu: 'પાકું ઘર', en: 'A new house', note: 'Flat roof and strong walls. No repairs after the rain: ₹500 less a month', p: 150000 },
  mal: { gu: 'બીજો માળ', en: 'A second floor', note: 'Room for the whole family, and for guests', p: 250000, after: 'ghar' },
};
// buffaloes: litres a day at best, fat in the milk, fodder a month while in milk and while dry, and what a trader pays
export const BHENS = {
  old: { gu: 'ઘરની ભેંસ', en: 'Old buffalo', l: 4.5, fat: 6.2, eat: [2800, 2000], sell: 20000 },
  good: { gu: 'સારી ભેંસ', en: 'Good buffalo', l: 10, fat: 6.8, eat: [5500, 3500], sell: 50000 },
};
export const NAMES = [
  ['ગોમતી', 'Gomti'],
  ['કાળી', 'Kali'],
  ['મોતી', 'Moti'],
  ['ભૂરી', 'Bhuri'],
  ['લક્ષ્મી', 'Lakshmi'],
];
export const KHOL = 1500, // cotton-seed cake for a month
  FAT = 860; // what the dairy pays for a kilogram of fat
const YIELD = [1, 1.05, 1.05, 1, 0.95, 0.9, 0.85, 0.8, 0.7, 0.6], // of her best, month by month after a calf; then she is dry
  ROUND = 13; // months from one calf to the next
export const inMilk = q => q.m < YIELD.length,
  dryFor = q => ROUND - q.m, // months until the calf
  litres = (q, khol) => (inMilk(q) ? BHENS[q.k].l * YIELD[q.m] * (0.5 + 0.5 * q.c) * (khol ? 1.12 : 1) : 0),
  perLitre = (k, khol) => ((BHENS[k].fat + (khol ? 0.6 : 0)) / 100) * FAT,
  calfPrice = b => Math.min(18000, 5000 + 1000 * b);
const FIRST = () => ({ k: 'old', n: 0, m: 3, c: 0.7, b: 3 });
export const GOODS = {
  tea: ['ચા', 'Tea'],
  oil: ['તેલ', 'Oil'],
  flour: ['લોટ', 'Flour'],
  soap: ['સાબુ', 'Soap'],
  note: ['નોટબુક', 'Notebook'],
  bulb: ['બલ્બ', 'Bulb'],
};
export const WHO = { man: ['ભાઈ', 'Man'], dada: ['દાદા', 'Old man'], woman: ['બહેન', 'Woman'] };
const MONTHS = [
  ['જૂન', 'June'],
  ['જુલાઈ', 'July'],
  ['ઑગસ્ટ', 'August'],
  ['સપ્ટેમ્બર', 'September'],
  ['ઑક્ટોબર', 'October'],
  ['નવેમ્બર', 'November'],
  ['ડિસેમ્બર', 'December'],
  ['જાન્યુઆરી', 'January'],
  ['ફેબ્રુઆરી', 'February'],
  ['માર્ચ', 'March'],
  ['એપ્રિલ', 'April'],
  ['મે', 'May'],
];
export const month = day => MONTHS[(day - 1) % 12];
export const rs = n => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');
const DAWN = 8,
  REACH = 150, // metres: houses farther from the dairy or the store make a job too long
  RIDES = 2, // passengers in one job
  CAN = 10, // litres in one can
  clamp = (v, a, b) => Math.min(Math.max(v, a), b),
  far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  one = v => Math.round(v * 10) / 10,
  // the same numbers every time for the same day
  dice = n => () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

const VEH = ['scooter', 'bullet'];
// what there is to do for the buffaloes, one thing after the other; m0, m1, m2 = milk the one in that stall
const steps = herd => {
  const M = herd.flatMap((q, i) => (inMilk(q) ? ['m' + i] : []));
  return ['hay', 'feed', 'fill', 'water', ...M, ...(M.length ? ['go'] : [])];
};

/* ---------- saving ---------- */
// a save can come from a link somebody sent, so nothing in it is trusted
export function clean(o) {
  if (!o || typeof o !== 'object' || (o.v !== 1 && o.v !== 2)) return null; // 1 = before there was a home
  const n = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d),
    X = v => n(v, -1220, 1980, null),
    day = Math.round(n(o.day, 1, 9999, 0));
  if (!day) return null;
  const s = {
    v: 2,
    id: Math.round(n(o.id, 1, 2 ** 31, 1)),
    day,
    h: n(o.h, DAWN, 20, DAWN),
    cash: Math.round(n(o.cash, 0, 1e9, 0)),
    own: {},
    goal: null,
    ride: 'scooter',
    km: n(o.km, 0, 1e7, 0),
    khol: o.khol ? 1 : 0,
    herd: [],
    made: [],
    job: null,
    at: null,
  };
  for (const k in BUY) if (!BUY[k].many && o.own && o.own[k]) s.own[k] = 1;
  if (!s.own.ghar) delete s.own.mal;
  if (VEH.includes(o.ride) && s.own[o.ride]) s.ride = o.ride;
  if (typeof o.goal === 'string' && Object.hasOwn(BUY, o.goal) && !s.own[o.goal]) s.goal = o.goal;
  for (const q of Array.isArray(o.herd) ? o.herd : [])
    if (q && Object.hasOwn(BHENS, q.k) && s.herd.length < (s.own.shed ? 3 : 2))
      s.herd.push({
        k: q.k,
        n: Math.round(n(q.n, 0, NAMES.length - 1, 0)),
        m: Math.round(n(q.m, 0, ROUND - 1, 0)),
        c: n(q.c, 0, 1, 0.7),
        b: Math.round(n(q.b, -1, 40, -1)),
      });
  if (!s.herd.length) s.herd.push(FIRST());
  for (const m of Array.isArray(o.made) ? o.made : [])
    if (Array.isArray(m) && Object.hasOwn(JOBS, m[0]) && !s.made.some(q => q[0] === m[0])) s.made.push([m[0], Math.round(n(m[1], -1e5, 1e6, 0))]);
  const a = o.at,
    P = p => p && X(p.x) !== null && X(p.y) !== null && { x: X(p.x), y: X(p.y), r: n(p.r, -1e4, 1e4, 0) };
  if (P(a)) {
    s.at = { ...P(a), m: a.m === 'walk' ? 'walk' : s.ride };
    if (P(a.p) && s.at.m === 'walk') s.at.p = P(a.p);
  }
  const j = o.job;
  if (j && Object.hasOwn(JOBS, j.k) && !s.made.some(q => q[0] === j.k)) {
    const all = n(j.all, 0, 200, 0),
      L = (Array.isArray(j.L) ? j.L : [])
        .filter(P)
        .slice(0, 6)
        .map(q => ({ ...P(q), k: Object.hasOwn(WHO, q.k) ? q.k : 'man', g: Object.hasOwn(GOODS, q.g) ? q.g : undefined }));
    if (j.k === 'bhens')
      s.job = {
        k: j.k,
        L: [],
        i: Math.round(n(j.i, 0, steps(s.herd).length - 1, 0)),
        t: 0,
        par: 0,
        milk: n(j.milk, 0, all, 0),
        all,
        khol: j.khol ? 1 : 0,
        miss: 0,
        got: s.herd.map((_, i) => n(Array.isArray(j.got) ? j.got[i] : 0, 0, 1, 0)),
      };
    else if (j.k === 'taxi' || (L.length > 1 && (j.k === 'milk' || L.every(q => q.g))))
      s.job = {
        k: j.k,
        L,
        i: Math.round(n(j.i, 0, j.k === 'taxi' ? RIDES - 1 : L.length, 0)),
        t: n(j.t, 0, 1e5, 0),
        par: n(j.par, 0, 1e5, 200),
        milk: n(j.milk, 0, L.length * CAN, 0),
        miss: Math.round(n(j.miss, 0, 99, 0)),
      };
  }
  return s;
}
const b64 = u =>
    btoa(String.fromCharCode(...u))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, ''),
  un64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
  through = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());
// the whole game in a few hundred letters, for the end of a link
export async function pack(s) {
  const u = new TextEncoder().encode(JSON.stringify(s));
  return typeof CompressionStream === 'function' ? 'z' + b64(await through(u, CompressionStream)) : 'j' + b64(u);
}
export async function unpack(t) {
  try {
    if (!t || t.length > 6000) return null;
    let u = un64(t.slice(1));
    if (t[0] === 'z') u = await through(u, DecompressionStream);
    return clean(JSON.parse(new TextDecoder().decode(u)));
  } catch {
    return null;
  }
}

/* ---------- the game ---------- */
export class Game {
  // o: ride, foot, life, roads, solids, sound, talk, village, places, scene, store, home (ghar.js), and what main.js does for it: say, stopFor, setHour, mode, setAuto, here, show(page, data)
  constructor(o) {
    Object.assign(this, o);
    this.on = false;
    this.s = null;
    this.cast = []; // people who belong to a job
    this.way = { t: -1, p: [], left: 0 };
    this.sp = 0;
    this.foot.paid = () => this.on && this.s.job && this.s.job.k === 'taxi' && this.next();
    addEventListener('pagehide', () => this.save());
    document.addEventListener('visibilitychange', () => document.hidden && this.save());
  }
  // the game kept on this phone; the one before it if the last is broken
  kept() {
    return clean(this.store.get('game', null)) || clean(this.store.get('game0', null));
  }
  save() {
    if (!this.on) return;
    const s = this.s,
      r = this.here();
    s.at = { x: one(r.x), y: one(r.y), r: Math.round(r.r * 100) / 100, m: r.m };
    if (r.p) s.at.p = { x: one(r.p.x), y: one(r.p.y), r: Math.round(r.p.ry * 100) / 100 };
    s.km = Math.round(s.km);
    s.h = Math.round(s.h * 100) / 100;
    if (s.job) Object.assign(s.job, { t: Math.round(s.job.t), milk: Math.round(s.job.milk * 100) / 100 });
    const old = this.store.get('game', null);
    if (clean(old)) this.store.set('game0', old);
    this.store.set('game', s);
    const k = this.store.get('game', null);
    if ((!k || k.day !== s.day || k.cash !== s.cash) && !this.warned) {
      this.warned = 1;
      this.say('સાચવી શકાતું નથી', 'This browser does not keep your game. Use “Send my game” in the account book', 7);
    }
  }
  begin() {
    this.enter(
      {
        v: 2,
        id: 1 + Math.floor(Math.random() * 2e9),
        day: 1,
        h: DAWN,
        cash: 3000,
        own: {},
        goal: null,
        ride: 'scooter',
        km: 0,
        khol: 0,
        herd: [FIRST()],
        made: [],
        job: null,
        at: null,
      },
      1,
    );
  }
  enter(s, fresh) {
    this.s = s;
    this.on = true;
    this.tidy(1);
    this.home.show(s);
    if (this.foot.lift) this.foot.drop();
    this.mode(s.ride);
    const a = s.at;
    if (a) {
      this.ride.place(a.x, a.y, a.r);
      if (a.m === 'walk') {
        this.mode('walk');
        this.ride.place(a.x, a.y, a.r);
        const p = a.p || a;
        this.ride.park = { m: s.ride, x: p.x, y: p.y, h: this.roads.ground(p.x, p.y).y, ry: p.r, pit: 0, rol: 0, st: 0.22, road: null, s: 0, lat: 0 };
        this.changed();
      }
    } else this.wake();
    this.setHour(s.h);
    if (s.job) {
      this.stage();
      this.hint();
    } else this.show('work');
    if (fresh) this.tell('g_hello', 'g_house', 'g_work');
    this.save();
  }
  // mornings begin at home: you in the yard, your vehicle outside the gate
  wake() {
    const h = this.home,
      r = this.ride,
      p = h.spot('in'),
      e = h.at(4.7, 10.0),
      q = this.roads.near(this.roads.by[h.lane], e.x, e.y),
      a = Math.atan2(-q.dx, q.dy); // towards the dairy
    this.mode('walk');
    r.place(p.x, p.y, h.b.r + Math.PI);
    r.h = r.land(p.x, p.y).y;
    r.park = { m: this.s.ride, x: e.x, y: e.y, h: this.roads.ground(e.x, e.y).y, ry: a, pit: 0, rol: 0, st: 0.22, road: null, s: 0, lat: 0 };
    this.changed();
  }
  can(m) {
    return !this.on || m === this.s.ride || !!this.s.own[m];
  }
  tell(...ids) {
    this.talk.stop(); // what was said before no longer matters
    return this.talk.tell(ids, 1);
  }

  /* ---------- a day ---------- */
  pay(k) {
    // a little more or less every month
    const r = dice(this.s.id + this.s.day * 977 + k.charCodeAt(0) * 31)();
    return Math.round((JOBS[k].pay * (0.92 + r * 0.16)) / 50) * 50;
  }
  petrol() {
    const l = ((this.s.km / 1000) * 30) / RUN[this.s.ride]; // the same round every day of the month
    return { l, p: Math.round((l * PETROL) / 10) * 10 };
  }
  // what the buffaloes bring this month if they are milked with care
  worth(khol) {
    return this.s.herd.reduce((a, q) => a + litres(q, khol) * 30 * perLitre(q.k, khol), 0);
  }
  account() {
    const s = this.s,
      earn = s.made.reduce((a, m) => a + m[1], 0),
      f = this.petrol(),
      food = FOOD - (s.own.ghar ? 500 : 0),
      eat = Math.round((s.herd.reduce((a, q) => a + BHENS[q.k].eat[inMilk(q) ? 0 : 1], 0) * (s.own.shed ? 0.85 : 1)) / 50) * 50,
      khol = s.khol ? KHOL : 0,
      // when you did not milk, somebody at home did, and part of the milk stayed there
      kin = s.made.some(m => m[0] === 'bhens') ? 0 : Math.round((this.worth() * 0.6) / 50) * 50,
      more = kin - food - f.p - eat - khol,
      left = s.cash + more;
    return { earn, petrol: f, food, eat, khol, kin, help: Math.max(0, -left), saved: earn + more, cash: Math.max(0, left) };
  }
  evening() {
    this.s.h = Math.max(this.s.h, 18.6);
    this.setHour(this.s.h);
    this.save();
    this.show('eve');
    this.tell('g_eve');
  }
  sleep() {
    const s = this.s;
    s.cash = this.account().cash;
    const news = this.grow();
    s.day++;
    s.khol = 0;
    s.h = DAWN;
    s.km = 0;
    s.made = [];
    this.tidy(1);
    if (this.foot.lift) this.foot.drop();
    this.mode(s.ride);
    this.wake();
    this.setHour(DAWN);
    this.home.show(s);
    this.save();
    this.tell('g_next', ...(news.some(q => q.calf) ? ['g_calf'] : []));
    this.news = news;
  }
  // a month passes for the buffaloes
  grow() {
    const s = this.s,
      done = s.made.some(m => m[0] === 'bhens'),
      news = [];
    for (const q of s.herd) {
      q.c = clamp(q.c + (done ? 0.1 : -0.12), 0, 1); // looked after by you, or only just
      if (q.b >= 0) q.b++;
      q.m++;
      if (q.m >= ROUND) {
        // a new calf; the one from last year goes to a trader
        if (q.b > 0) {
          const p = calfPrice(q.b);
          s.cash += p;
          news.push({ q, sold: p });
        }
        q.m = q.b = 0;
        news.push({ q, calf: 1 });
      } else if (q.m === YIELD.length) news.push({ q, dry: 1 });
    }
    return news;
  }
  // a calf, or a buffalo you do not want to keep
  sell(i, calf) {
    const s = this.s,
      q = s.herd[i];
    if (!q || s.job || (calf ? q.b < 1 : s.herd.length < 2)) return;
    s.cash += calf ? calfPrice(q.b) : BHENS[q.k].sell + (q.b > 0 ? calfPrice(q.b) : 0);
    if (calf) q.b = -1;
    else s.herd.splice(i, 1);
    this.sound.coin && this.sound.coin();
    this.home.show(s);
    this.save();
  }
  get stalls() {
    return this.s.own.shed ? 3 : 2;
  }
  // why something can not be bought yet: null = it can, once there is the money
  bar(k) {
    const s = this.s,
      B = BUY[k];
    if (s.own[k]) return 'Yours';
    if (B.after && !s.own[B.after]) return 'First build the new house';
    if (B.many && s.herd.length >= this.stalls) return s.own.shed ? 'All three stalls are full' : 'No place: build the shed first';
    return null;
  }
  // what you save for: chosen in the book, else the first thing that is possible
  get goal() {
    const s = this.s;
    return s.goal && !this.bar(s.goal)
      ? s.goal
      : Object.keys(BUY).find(k => !this.bar(k) && !(BUY[k].many && s.herd.some(q => q.k === 'good'))) || Object.keys(BUY).find(k => !this.bar(k));
  }
  buy(k) {
    const s = this.s;
    if (this.bar(k) || s.cash < BUY[k].p || s.job) return;
    s.cash -= BUY[k].p;
    if (k === s.goal) s.goal = null;
    if (k === 'bhens') {
      const used = s.herd.map(q => q.n),
        m = s.herd.some(q => q.m < 4) ? 5 : 1; // so that they do not all go dry in the same months
      s.herd.push({ k: 'good', n: NAMES.findIndex((_, i) => !used.includes(i)), m, c: 0.8, b: m });
    } else s.own[k] = 1;
    if (VEH.includes(k)) this.use(k);
    else this.home.show(s);
    this.save();
    this.sound.bell(0.8);
    this.show('new', k);
    this.tell(k === 'ghar' || k === 'mal' ? 'g_ghar' : 'g_new');
  }
  // go and look at what you bought
  visit() {
    if (this.s.job) return;
    this.wake();
    this.ride.camInit = false;
  }
  // rides another vehicle of your own from now on
  use(m) {
    const { x, y, ry, park } = this.ride;
    this.s.ride = m;
    if (park) return ((park.m = m), void this.changed());
    this.mode(m);
    this.ride.place(x, y, ry);
    if (this.cargo) this.load();
  }

  /* ---------- jobs ---------- */
  // places at the roadside in front of houses, where somebody can stand
  doors() {
    if (this.D) return this.D;
    const no = ['nh', 'exp', 'main', 'farm', 'pondtrk', 'bund', 'southtrk', 'naklang', 'van', 'vagado', 'vadi', 'kedi'],
      R = this.roads.list.filter(r => !no.includes(r.id)),
      D = [];
    for (let i = 0; i < this.houses.n; i++) {
      const b = this.houses.get(i);
      if (!['pucca', 'tiled', 'tall'].includes(b.t)) continue;
      let h = null;
      for (const r of R) {
        const e = this.roads.near(r, b.x, b.y);
        if (!h || e.d < h.d) h = e;
      }
      if (h.d > b.d / 2 + 9 || h.s < 8 || h.s > h.r.len - 8) continue;
      const q = this.roads.pos(h.r, h.s),
        l = -Math.sign(h.lat) * (h.r.w / 2 + 0.7),
        p = { x: q.x - q.dy * l, y: q.y + q.dx * l };
      for (let i = 0; i < 4; i++) this.solids.push(p, 0.5, 1);
      const e = this.roads.near(h.r, p.x, p.y);
      if (e.d > h.r.w / 2 + 1.6 || depth(p.x, p.y) > 0.05 || this.ride.canalAt(p.x, p.y) < 2) continue;
      // room for the vehicle on the road beside it
      const v = { x: q.x, y: q.y };
      if (this.solids.push(v, 0.6) > 0.05) continue;
      D.push({ x: one(p.x), y: one(p.y), r: Math.round(Math.atan2(q.x - p.x, p.y - q.y) * 100) / 100 });
    }
    return (this.D = D);
  }
  // some of them for today, in the order that makes the shortest way from here (and to `last`, if there is one)
  round(n, near, rnd, from, last) {
    const pool = this.doors()
        .filter(d => far(d, near) < REACH && far(d, near) > 25)
        .map(d => [rnd(), d])
        .sort((a, b) => a[0] - b[0])
        .map(a => a[1]),
      L = [];
    for (let gap = 45; L.length < n && gap > 5; gap -= 12) for (const d of pool) if (L.length < n && !L.includes(d) && L.every(q => far(q, d) > gap)) L.push(d);
    let best = null,
      least = 1e9;
    const go = (at, way, d) => {
      if (d >= least) return;
      if (way.length === L.length) {
        d += last ? far(at, last) : 0;
        if (d < least) [best, least] = [way, d];
        return;
      }
      for (const q of L) if (!way.includes(q)) go(q, [...way, q], d + far(at, q));
    };
    go(from, [], 0);
    return best;
  }
  length(a, b) {
    const p = this.ride.ways.route(a.x, a.y, b.x, b.y);
    let d = 0;
    for (let i = 1; i < p.length; i++) d += far(p[i], p[i - 1]);
    return d;
  }
  start(k) {
    const s = this.s;
    if (s.job || s.made.some(m => m[0] === k)) return;
    this.tidy();
    const near = far(this.ride, this.home.b) < 30;
    if (this.ride.mode === 'walk' && !(k === 'bhens' && near)) this.back();
    const rnd = dice(s.id + s.day * 131 + k.charCodeAt(0)),
      j = (s.job = { k, L: [], i: 0, t: 0, par: 0, milk: 0, miss: 0 });
    if (k === 'bhens') Object.assign(j, { all: 0, khol: 0, got: s.herd.map(() => 0) });
    else if (k !== 'taxi') {
      const end = this.stopFor(this.places[k === 'milk' ? 'dairy' : 'vijay']);
      j.L = k === 'milk' ? this.round(s.day % 3 ? 3 : 4, end, rnd, this.ride, end) : this.round(3, end, rnd, end);
      const who = ['woman', 'dada', 'man'].map(w => [rnd(), w]).sort((a, b) => a[0] - b[0]),
        g = Object.keys(GOODS)
          .map(w => [rnd(), w])
          .sort((a, b) => a[0] - b[0]);
      j.L = j.L.map((p, i) => ({ ...p, k: k === 'milk' ? (rnd() < 0.6 ? 'woman' : who[i % 3][1]) : who[i][1], g: k === 'shop' ? g[i][1] : undefined }));
      const way = k === 'milk' ? [this.ride, ...j.L, end] : [this.ride, end, ...j.L];
      let d = 0;
      for (let i = 1; i < way.length; i++) d += this.length(way[i - 1], way[i]);
      j.par = Math.round(d / 7 + way.length * 7); // about 25 km/h without stopping to look; the self-rider is slower
    }
    this.stage();
    this.save();
    this.hint();
    if (k !== 'taxi') this.foot.told = 1; // no advice about lifts in the middle of other work
    if (k === 'bhens' || !this.teach(JOBS[k].voice)) this.tell(JOBS[k].voice);
  }
  // how to ride, before the very first time; false when that is known
  teach(...more) {
    if (this.store.get('told', false)) return false;
    this.store.set('told', true);
    if (!this.tell(this.touch ? 'go_touch' : 'go_keys', ...more))
      setTimeout(
        () =>
          this.say(
            'ચાલો જઈએ',
            this.touch
              ? 'Right pedal to go, left pedal to brake. Slide the handlebar between them to turn'
              : 'Arrow keys to ride. Drag to look around. K shows all keys',
            6,
          ),
        4700,
      );
    return true;
  }
  // back on the vehicle, wherever it stands
  back() {
    if (this.ride.up) this.ride.up = null;
    if (this.ride.park) this.foot.getOn();
    else this.mode(this.s.ride);
  }
  drop() {
    // gives the job up: no money, and it can be done again
    this.s.job = null;
    this.tidy();
    this.home.feed(0);
    this.save();
  }
  // what stands and lies in the village for this job
  stage() {
    const j = this.s.job;
    if (j.k === 'taxi') this.foot.max = 330; // no passenger wants to go to the far end of the map
    j.L.forEach((p, i) => {
      this.sweep(a => far(a, p) < 3);
      const a = this.life.put(p.k, p.x, p.y, p.r, 'stand', { tag: 1 });
      a.at = p;
      a.n = i;
      this.cast.push(a);
      if (j.k === 'milk' && i >= j.i) {
        const c = can();
        c.position.set(p.x + Math.cos(p.r) * 0.55, this.roads.ground(p.x, p.y).y, -(p.y + Math.sin(p.r) * 0.55));
        this.scene.add(c);
        a.can = c;
      }
    });
    if (j.k === 'bhens') this.home.feed(j.i > 1);
    this.load();
    this.tgt = undefined;
  }
  // the job is over: its people go home, those you can see only once you are away
  tidy(all) {
    for (const a of this.cast) a.done = 1;
    if (this.doh) this.doh.off();
    this.doh = null;
    this.sweep(a => all || far(a, this.ride) > 70);
    if (this.cargo) this.cargo.removeFromParent();
    this.cargo = null;
    this.tgt = undefined;
    this.foot.max = 1e9;
  }
  sweep(go) {
    this.cast = this.cast.filter(a => {
      if (!a.done || !go(a)) return true;
      const i = this.life.A.indexOf(a);
      if (i >= 0) this.life.A.splice(i, 1);
      if (a.can) a.can.removeFromParent();
      return false;
    });
  }
  // what the vehicle carries
  load() {
    const j = this.s.job;
    if (this.cargo) this.cargo.removeFromParent();
    this.cargo = null;
    if (!j || j.k === 'taxi') return;
    const G = (this.cargo = new THREE.Group()),
      own = j.k === 'bhens';
    if (own || j.k === 'milk')
      for (
        let i = 0;
        i < (own ? (this.step === 'go' && this.ride.mode !== 'walk' ? Math.min(4, Math.ceil(j.all / CAN)) : 0) : Math.min(j.i, j.L.length));
        i++
      ) {
        const c = can();
        c.position.set(i % 2 ? -0.37 : 0.37, 0.36, i < 2 ? -0.52 : -0.86);
        G.add(c);
      }
    else if (j.i > 0) j.L.slice(j.i - 1).forEach((p, i) => G.add(parcel(p.g, i)));
    (this.s.ride === 'bullet' ? this.ride.bu : this.ride.sc).lean.add(G);
  }
  get stops() {
    const j = this.s.job;
    return !j ? 0 : j.k === 'taxi' ? RIDES : j.k === 'bhens' ? steps(this.s.herd).length : j.L.length + 1;
  }
  // with the buffaloes: what comes now
  get step() {
    const { job: j, herd } = this.s;
    return j && j.k === 'bhens' ? steps(herd)[j.i] : null;
  }
  // the milk on the vehicle: how much there is, how much there was
  get milk() {
    const j = this.on && this.s.job;
    return !j
      ? null
      : j.k === 'milk' && j.i > 0
        ? { now: j.milk, all: Math.min(j.i, j.L.length) * CAN }
        : this.step === 'go' && j.all > 0
          ? { now: j.milk, all: j.all }
          : null;
  }
  atHome(r) {
    const h = this.home,
      k = this.step,
      foot = r.mode === 'walk';
    if (this.doh) return null;
    if (k === 'go') {
      if (foot && r.park) return { x: r.park.x, y: r.park.y, gu: 'દૂધ લઈ જાઓ', en: 'Take the milk to your scooter', near: 2.4, foot: 1 };
      const p = this.stopFor(this.places.dairy);
      return { x: p.x, y: p.y, gu: this.places.dairy.gu, en: this.places.dairy.en, near: 8 };
    }
    if (!foot || far(r, h.b) > 60) {
      const p = this.roads.near(this.roads.by[h.lane], h.gate.x, h.gate.y),
        q = this.roads.pos(p.r, p.s);
      return { x: q.x, y: q.y, gu: 'તમારું ઘર', en: 'Your home', near: 9 };
    }
    const n = +k[1],
      [gu, en] = {
        hay: ['ઘાસ લો', 'Fodder: walk to the stack'],
        feed: ['ઘાસ નાખો', 'Take it to the trough'],
        fill: ['પાણી ભરો', 'Water: walk to the tank'],
        water: ['પાણી આપો', 'Take it to the trough'],
      }[k] || ['દૂધ દોહો', 'Milk ' + NAMES[this.s.herd[n].n][1]];
    return {
      ...h.spot(k[0] === 'm' ? 'milk' : { hay: 'hay', feed: 'feed', fill: 'tank', water: 'feed' }[k], n),
      gu,
      en,
      near: k[0] === 'm' ? 1.9 : 1.6,
      foot: 1,
    };
  }
  // where to go now: { x, y, gu, en, near }; foot = on foot, in the yard
  target() {
    if (!this.on || !this.s.job) return null;
    const j = this.s.job,
      r = this.ride;
    if (j.k === 'taxi') {
      if (this.foot.lift || this.foot.board) return null;
      let o = null;
      for (const q of this.foot.spots) if (q.a && q.a.hail && !q.a.board && (!o || far(q, r) < far(o, r) - (o === this.wait ? 25 : 0))) o = q;
      this.wait = o;
      return o && { x: o.x, y: o.y, gu: `સવારી ${j.i + 1}/${RIDES}`, en: 'Somebody waits for a ride', near: 5 };
    }
    if (j.k === 'bhens') return this.atHome(r);
    if (this.tgt === undefined || this.tgtI !== j.i) {
      this.tgtI = j.i;
      const home = j.k === 'milk' ? j.i < j.L.length : j.i > 0,
        n = j.k === 'milk' ? j.i : j.i - 1,
        p = home ? j.L[n] : this.stopFor(this.places[j.k === 'milk' ? 'dairy' : 'vijay']),
        q = this.places[j.k === 'milk' ? 'dairy' : 'vijay'];
      this.tgt = home
        ? { x: p.x, y: p.y, gu: `ઘર ${n + 1}/${j.L.length}`, en: `House ${n + 1} of ${j.L.length}`, near: 5.5 }
        : { x: p.x, y: p.y, gu: q.gu, en: q.en, near: 8 };
    }
    return this.tgt;
  }
  hint() {
    const j = this.s.job,
      t = this.target();
    if (!t) return;
    const s =
      j.k === 'bhens'
        ? this.step === 'go' && !t.foot
          ? ['હવે ડેરીએ', 'Ride gently to the dairy, or it spills']
          : [
              t.gu,
              t.foot
                ? t.en + (this.step === 'hay' ? (this.touch ? '. Push the round knob up to walk' : '. Arrow keys to walk') : '')
                : 'Ride home and get down at the gate',
            ]
        : j.k === 'milk'
          ? j.i < j.L.length
            ? ['દૂધ લેવા જાઓ', 'Follow the yellow arrows to the house']
            : ['હવે ડેરીએ', 'All cans on board. Ride gently to the dairy']
          : j.k === 'shop'
            ? j.i
              ? [t.gu, 'Take the goods to the next person']
              : ['વિજય સ્ટોર', 'Go to the store and take the goods']
            : ['સવારી લો', 'Follow the yellow arrows to somebody with a raised hand'];
    this.say(s[0], s[1], 4.5);
  }
  // the yellow buttons
  acts(L) {
    const j = this.on && this.s.job,
      r = this.ride;
    if (!j || j.k === 'taxi') return L;
    if (this.doh) return [{ id: 'off', t: 'Stand up', run: () => this.doh.rise(), alt: 1 }];
    const rest = L.filter(a => a.alt),
      t = this.target();
    if (j.k === 'bhens' && !r.up && t) {
      const here = far(t, r) < t.near && Math.abs(r.v) < 1.4,
        k = this.step,
        b = (id, text, run) => ({ id, t: text, run });
      if (r.mode !== 'walk')
        return !here ? rest : k === 'go' ? [b('milk', 'Give the milk', () => this.next()), ...rest] : [b('off', 'Get down', () => (r.halt = 1))];
      if (k === 'go') return here ? [b('on', 'Get on with the milk', () => this.foot.getOn())] : L;
      if (!here || !t.foot) return L;
      if (k === 'hay')
        return this.worth() && this.s.cash >= KHOL
          ? [b('hay', 'Dry fodder', () => this.take(0)), b('khol', `With seed cake, ${rs(KHOL)}`, () => this.take(1))]
          : [b('hay', 'Take fodder', () => this.take(0))];
      if (k === 'feed') return [b('hay', 'Put it in the trough', () => this.next())];
      if (k === 'fill') return [b('pani', 'Fill the bucket', () => this.next())];
      if (k === 'water') return [b('pani', 'Give water', () => this.next())];
      return [b('doh', 'Milk ' + NAMES[this.s.herd[+k[1]].n][1], () => this.milking(+k[1]))];
    }
    if (r.mode === 'walk' || r.up) return L;
    if (!t || Math.abs(r.v) > 1.4 || far(t, r) > t.near) return rest;
    const b = (id, text, run) => ({ id, t: text, run });
    if (j.k === 'milk') return [b('milk', j.i < j.L.length ? 'Take the milk' : 'Give the milk', () => this.next()), ...rest];
    if (!j.i) return [b('bag', 'Take the goods', () => this.next()), ...rest];
    const G = j.L.slice(j.i - 1)
      .map(p => p.g)
      .sort()
      .map(g => b(g, GOODS[g][1], () => this.give(g)));
    return G.length > 1 ? G : [...G, ...rest];
  }
  give(g) {
    const j = this.s.job,
      p = j.L[j.i - 1],
      a = this.cast.find(a => a.n === j.i - 1 && !a.done);
    if (g === p.g) return this.next();
    j.miss++;
    this.sound.on &&
      this.sound.c &&
      this.sound.tone(
        this.sound.c.currentTime,
        0.25,
        [
          [0, 220],
          [1, 150],
        ],
        0.12,
        0,
        'triangle',
        0,
      );
    this.say('આ મારું નથી', `${GOODS[g][1]} is for somebody else. Look in the account book for the list`, 4);
    if (a) a.clip = 'stand';
    this.save();
  }
  // fodder on the head, with cotton-seed cake or without
  take(khol) {
    this.s.job.khol = khol;
    this.next();
  }
  milking(n) {
    const c = this.store.get('doh', 0);
    this.ride.auto && this.setAuto(false);
    const was = this.half && this.half.job === this.s.job && this.half.n === n ? this.half : null;
    this.half = null;
    this.doh = new Doh(this.home, this.ride, this.sound, n, (...a) => this.say(...a), was);
    this.store.set('doh', c + 1);
    if (c > 1 || !this.tell('g_doh'))
      this.say('વારાફરતી', this.touch ? 'Press left, right, left, right, in an even beat' : 'Press ← and → in turn, in an even beat', 4);
  }
  milked(d) {
    const { job: j, herd } = this.s,
      q = herd[d.n];
    j.got[d.n] = Math.max(0.3, d.fill);
    j.all = herd.reduce((a, q, i) => a + litres(q, j.khol) * j.got[i], 0);
    j.milk = j.all;
    this.doh = null;
    this.say(`${(litres(q, j.khol) * j.got[d.n]).toFixed(1)} લિટર`, `${NAMES[q.n][1]} gave ${Math.round(j.got[d.n] * 100)}% of her milk`, 3.4);
    this.next(1);
  }
  // one step of the job is done
  next(quiet) {
    const s = this.s,
      j = s.job,
      J = JOBS[j.k],
      a = this.cast.find(a => a.n === (j.k === 'shop' ? j.i - 1 : j.i) && !a.done);
    this.ride.in.go = 0;
    if (j.k === 'milk' && j.i < j.L.length) {
      j.milk += CAN;
      if (a.can) a.can.removeFromParent();
      this.talk.person(a, 'milk');
    }
    if (j.k === 'shop' && j.i > 0) this.talk.person(a, 'parcel');
    const was = this.step;
    j.i++;
    if (was && was !== 'go') this.sound.rustle && this.sound.rustle(was === 'fill' || was === 'water');
    else this.sound.coin && this.sound.coin();
    if (was === 'feed') this.home.feed(1);
    if (j.k === 'bhens' && this.step === 'go') this.tell('g_dudh');
    s.h = Math.min(s.h + J.h / this.stops, 18.4);
    this.setHour(s.h);
    this.load();
    if (j.i >= this.stops) return this.finish();
    this.save();
    if (j.k === 'shop' && j.i === 1) return this.show('slip');
    if (!quiet) this.hint();
  }
  finish() {
    const s = this.s,
      j = s.job,
      J = JOBS[j.k],
      base = j.k === 'bhens' ? 0 : this.pay(j.k),
      all = j.L.length * CAN,
      rows = [],
      min = t => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
    if (j.k === 'bhens') {
      const part = j.all ? j.milk / j.all : 0,
        L = s.herd.map((q, i) => [litres(q, j.khol) * j.got[i] * part, perLitre(q.k, j.khol)]),
        l = L.reduce((a, q) => a + q[0], 0),
        sum = L.reduce((a, q) => a + q[0] * q[1], 0);
      if (l) {
        rows.push(['દૂધ', `${l.toFixed(1)} litres a day, for 30 days`, Math.round((sum * 30) / 10) * 10, 1]);
        rows.push(['ફેટ', `The dairy pays for the fat: ₹${Math.round(sum / l)} a litre`, `${((sum / l / FAT) * 100).toFixed(1)}%`, 1]);
        if (part < 0.95) rows.push(['ઢોળાયું', 'Spilled on the way. Ride more gently', `${(j.all - j.milk).toFixed(1)} L`, 1]);
      }
      s.khol = j.khol;
      for (const q of s.herd)
        rows.push([
          NAMES[q.n][0],
          inMilk(q)
            ? q.c < 0.95
              ? 'Well fed. She will give more next month'
              : 'Healthy and happy'
            : `Fed and watered. Her calf comes in ${dryFor(q)} month${dryFor(q) > 1 ? 's' : ''}`,
          '♥',
          1,
        ]);
    } else if (j.k === 'milk') {
      rows.push(['દૂધ', `${one(j.milk)} of ${all} litres reached the dairy`, Math.round((base * j.milk) / all / 10) * 10, 1]);
      if (!s.own[s.ride]) rows.push(['સ્કૂટર', 'For the borrowed scooter', -LOAN, 1]);
      const full = j.milk >= all * 0.95;
      rows.push(['ભરેલાં કેન', full ? 'Full cans' : 'Bonus for full cans: spill less than half a litre a can', full ? J.tip : 0, full]);
    } else rows.push([J.gu, j.k === 'shop' ? 'Three deliveries' : 'Two passengers', base, 1]);
    if (j.k === 'shop')
      rows.push([
        'બરાબર માણસ',
        j.miss ? 'Bonus for giving everything to the right person at once' : 'The right person every time',
        j.miss ? 0 : J.tip,
        !j.miss,
      ]);
    if (j.k === 'bhens') this.home.feed(1);
    else if (j.k === 'taxi') rows.push(['સાચવીને', j.miss ? 'Bonus for not bumping into anything' : 'A smooth ride', j.miss ? 0 : J.tip, !j.miss]);
    else {
      const quick = j.t <= j.par;
      rows.push(['ઝડપી', quick ? `Quick: ${min(j.t)}` : `Bonus for ${min(j.par)} or less. You took ${min(j.t)}`, quick ? J.tip : 0, quick]);
    }
    const sum = rows.reduce((a, r) => a + (typeof r[2] === 'number' ? r[2] : 0), 0);
    s.cash += sum;
    s.made.push([j.k, sum]);
    s.job = null;
    this.tidy();
    this.save();
    const day = s.day;
    setTimeout(() => this.on && s.day === day && !s.job && this.show('done', { k: j.k, rows, sum }), 1300);
  }

  /* ---------- every frame ---------- */
  // how fast milk may travel here without spilling, in metres a second
  calm() {
    return 4.4 + 2.8 / Math.max(this.ride.rough || 1, 0.28);
  }
  update(dt, busy) {
    const mk = (this.mark = this.mark || arrow(this.scene)),
      t = this.target(),
      r = this.ride;
    mk.visible = !!t && !(r.up && r.up.top);
    if (t) {
      const k = performance.now() / 1000;
      mk.position.set(t.x, t.foot ? this.home.y : this.roads.ground(t.x, t.y).y, -t.y);
      mk.scale.setScalar(t.foot ? 0.5 : 1);
      mk.head.position.y = 3.1 + Math.sin(k * 3.4) * 0.28;
      mk.head.rotation.y = k * 1.6;
      mk.ring.scale.setScalar(1 + 0.12 * Math.sin(k * 3.4));
    }
    this.drops && this.drops.fall(dt);
    this.trail = this.trail || new Trail(this.scene, this.roads);
    const ahead = this.trail.show(this.on && r.mode !== 'walk' && !r.up && this.path(), r);
    // riding away from it for a while
    this.lost = ahead < -0.4 && r.v > 1.5 && !r.auto ? (this.lost || 0) + dt : Math.min(0, (this.lost || 0) + dt);
    if (this.lost > 2.5) {
      this.lost = -9;
      this.say('પાછા વળો', 'Turn round, the way is behind you', 3);
    }
    if (!this.on) return;
    const s = this.s,
      j = s.job;
    if (r.mode !== 'walk') s.km += Math.abs(r.v) * dt;
    if (this.doh && !busy) {
      const e = this.doh.update(dt);
      if (e === 1) this.milked(this.doh);
      else if (e) {
        // stood up in the middle of it: the pail waits
        this.half = { job: j, n: this.doh.n, fill: this.doh.fill, left: this.doh.left };
        this.doh = null;
        if (this.half.fill) this.say('હજી દૂધ બાકી છે', 'She still has milk. Sit down again to go on', 3);
      }
    }
    this.home.carry(this.doh ? null : { feed: 'hay', water: 'water', go: 'milk' }[this.step], r);
    // people wave when you come, and look at you
    if (this.cast.length) {
      for (const a of this.cast) {
        const d = far(a, r),
          mine = !a.done && t && a.at.x === t.x && a.at.y === t.y;
        a.clip = mine && d < 45 && d > 4 ? 'hail' : 'stand';
        a.rate = a.clip === 'hail' ? 0.8 : 0.16;
        const w = d < 14 ? Math.atan2(r.x - a.x, a.y - r.y) : a.at.r,
          e = Math.atan2(Math.sin(w - a.ry), Math.cos(w - a.ry));
        a.ry += e * Math.min(1, dt * 4);
      }
      if (Math.random() < dt) this.sweep(a => far(a, r) > 70);
    }
    if (!j) return;
    if (!busy) j.t += dt;
    this.hit = Math.max(0, (this.hit || 0) - dt);
    const hard = this.hit ? 0 : Math.max(0, (r.bump || 0) - 0.4), // touching a wall gently is no knock
      knock = hard > 0;
    if (knock) this.hit = 1.5;
    r.bump = 0;
    if (knock && j.k === 'taxi' && this.foot.lift) j.miss++;
    const M = this.milk;
    if (!!this.riding !== (r.mode !== 'walk')) {
      // the cans go on the vehicle with you
      this.riding = r.mode !== 'walk';
      if (j.k === 'bhens') {
        this.load();
        if (this.riding ? this.step === 'go' && !this.teach() : this.step !== 'go') this.hint();
      }
    }
    if (!M || r.mode === 'walk' || j.milk <= 0) return void (this.sp = 0);
    const v = Math.abs(r.v),
      over = v - this.calm(),
      side = Math.abs(v * (r.yaw || 0)) - 5.2;
    let out = (over > 0 ? 0.045 * Math.pow(over, 1.5) : 0) + (side > 0 ? 0.12 * side : 0);
    this.sp += ((out > 0 ? 1 : 0) - this.sp) * Math.min(1, dt * 6);
    const full = j.k === 'milk' ? 1 : j.all / 40; // few litres in the cans, less to lose
    let lost = out * dt * (j.k === 'milk' ? 0.4 + (0.6 * j.i) / j.L.length : full) + (knock ? (0.3 + 2 * hard) * full : 0);
    if (!lost) return;
    lost = Math.min(lost, j.milk);
    j.milk -= lost;
    this.drip = (this.drip || 0) + lost;
    if (this.drip > (j.k === 'milk' ? 0.12 : j.all / 250)) {
      this.drip = 0;
      this.drops = this.drops || new Drops(this.scene);
      this.drops.add(r, knock ? 14 : 5);
      if (this.sound.on && this.sound.c)
        this.sound.tone(
          this.sound.c.currentTime,
          0.09,
          [
            [0, 620],
            [1, 260],
          ],
          0.05,
          0,
          'sine',
          0,
        );
    }
    const now = performance.now();
    if (now - (this.told || -1e9) > 7000) {
      this.told = now;
      this.say('દૂધ ઢોળાય છે!', side > 0 && over <= 0 ? 'Turn more gently' : knock ? 'That bump spilled milk' : 'Slow down, the milk is spilling', 2.6);
    }
  }
  // the bike fell over in the sand
  fell() {
    const j = this.on && this.s.job;
    if (!j) return;
    if (j.k === 'taxi' && this.foot.lift) j.miss += 2;
    if (!this.milk || j.milk <= 0) return;
    j.milk *= 0.6;
    this.drops = this.drops || new Drops(this.scene);
    this.drops.add(this.ride, 26);
    this.told = performance.now();
    this.say('દૂધ ઢોળાઈ ગયું!', 'The cans fell over. A lot of milk is gone', 3.5);
  }
  // the way there along the lanes, looked up again now and then
  path() {
    const t = this.foot.lift ? this.foot.lift.stop : this.target(),
      r = this.ride,
      w = this.way;
    if (!this.on || !this.s.job || !t || t.foot) return null;
    const now = performance.now();
    if (w.x !== t.x || w.y !== t.y || (now - w.t > 1200 && far(w.from, r) > 6)) {
      Object.assign(w, { t: now, x: t.x, y: t.y, from: { x: r.x, y: r.y }, p: r.ways.route(r.x, r.y, t.x, t.y) });
      w.left = 0;
      for (let i = 1; i < w.p.length; i++) w.left += far(w.p[i], w.p[i - 1]);
    }
    return { p: w.p, left: far(t, r) < 25 ? far(t, r) : Math.max(far(t, r), w.left - far(w.from, r)) };
  }
}

/* ---------- things ---------- */
const M = {},
  mat = (k, c) => (M[k] = M[k] || new THREE.MeshLambertMaterial({ color: c })),
  geo = (k, f) => (M['g' + k] = M['g' + k] || f());
// a milk can of aluminium, 10 litres
function can() {
  const g = new THREE.Group(),
    add = (ge, m, x = 0, y = 0, z = 0) => {
      const o = new THREE.Mesh(ge, m);
      o.position.set(x, y, z);
      o.castShadow = true;
      g.add(o);
      return o;
    },
    tin = mat('tin', 0x979da4);
  add(
    geo(
      'can',
      () =>
        new THREE.LatheGeometry(
          [
            [0, 0],
            [0.125, 0],
            [0.135, 0.02],
            [0.135, 0.27],
            [0.13, 0.3],
            [0.085, 0.36],
            [0.078, 0.4],
            [0.09, 0.415],
            [0.1, 0.42],
            [0.1, 0.45],
            [0.04, 0.47],
            [0, 0.47],
          ].map(([x, y]) => new THREE.Vector2(x, y)),
          18,
        ),
    ),
    tin,
  );
  add(
    geo('rim', () => new THREE.CylinderGeometry(0.139, 0.139, 0.02, 18, 1, true)),
    mat('dark', 0x596069),
    0,
    0.2,
  );
  const h = add(
    geo('handle', () => new THREE.TorusGeometry(0.115, 0.009, 5, 14, Math.PI)),
    mat('dark', 0x596069),
    0,
    0.36,
  );
  h.rotation.y = 0.4;
  return g;
}
// what the store sends, on the back seat
function parcel(k, i) {
  const [w, h, d, c] = {
      tea: [0.24, 0.2, 0.2, 0x8a5a2b],
      oil: [0.16, 0.32, 0.16, 0xd9a520],
      flour: [0.32, 0.34, 0.24, 0xe9e2d0],
      soap: [0.26, 0.16, 0.18, 0x3f7fae],
      note: [0.22, 0.12, 0.28, 0xb5452c],
      bulb: [0.18, 0.2, 0.18, 0xe6d38a],
    }[k] || [0.2, 0.2, 0.2, 0x8a5a2b],
    o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat('p' + k, c)),
    s = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 0.018, d * 1.02), mat('rope', 0xf3ead2));
  o.position.set([0, 0.02, -0.02][i], 0.83 + h / 2 + (i === 2 ? 0.3 : 0), [-0.48, -0.78, -0.62][i]);
  o.rotation.y = [0.1, -0.12, 0.3][i];
  o.castShadow = s.castShadow = true;
  o.add(s);
  return o;
}
// a turning arrow and a ring on the ground
function arrow(scene) {
  const g = new THREE.Group(),
    m = new THREE.MeshLambertMaterial({ color: 0xffa800, emissive: 0x8a4a00 }),
    head = (g.head = new THREE.Group()),
    c = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.62, 4), m),
    b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.45, 0.2), m);
  c.rotation.x = Math.PI;
  b.position.y = 0.52;
  c.castShadow = b.castShadow = true;
  b.rotation.y = Math.PI / 4;
  head.add(c, b);
  g.ring = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.4, 40),
    new THREE.MeshBasicMaterial({ color: 0xffb31a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }),
  );
  g.ring.rotation.x = -Math.PI / 2;
  g.ring.position.y = 0.14;
  g.ring.renderOrder = 3;
  g.add(head, g.ring);
  g.name = 'goal';
  g.visible = false;
  scene.add(g);
  return g;
}
// small arrows on the road, the next stretch of the way
class Trail {
  constructor(scene, roads) {
    const s = new THREE.Shape(
      [
        [-0.5, -0.35],
        [0, 0.15],
        [0.5, -0.35],
        [0.5, 0],
        [0, 0.5],
        [-0.5, 0],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    );
    this.roads = roads;
    this.n = 9;
    this.m = new THREE.InstancedMesh(
      new THREE.ShapeGeometry(s).scale(1.35, 1.5, 1).rotateX(-1.02),
      new THREE.MeshBasicMaterial({ color: 0xffb31a, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }),
      this.n,
    ); // tilted, so that you see them from the seat
    this.m.frustumCulled = false;
    this.m.renderOrder = 3;
    this.m.visible = false;
    this.o = new THREE.Object3D();
    scene.add(this.m);
  }
  show(way, r) {
    const P = way && way.left > 14 && way.p;
    this.m.visible = !!P && P.length > 1;
    if (!this.m.visible) return 1;
    // where on the way we are
    let k = 0,
      t0 = 0,
      b = 1e9;
    for (let i = 0; i < P.length - 1; i++) {
      const dx = P[i + 1].x - P[i].x,
        dy = P[i + 1].y - P[i].y,
        l = Math.hypot(dx, dy) || 0.01,
        t = clamp(((r.x - P[i].x) * dx + (r.y - P[i].y) * dy) / l, 0, l),
        d = Math.hypot(P[i].x + (dx * t) / l - r.x, P[i].y + (dy * t) / l - r.y);
      if (d < b - 0.01) [b, k, t0] = [d, i, t];
    }
    // they lie still on the road while you pass over them
    let done = 0;
    for (let i = 0; i < k; i++) done += far(P[i], P[i + 1]);
    const gap = 5,
      end = done + t0;
    let s = Math.ceil((end + 6) / gap) * gap - done,
      i = k;
    const o = this.o;
    for (let n = 0; n < this.n; n++, s += gap) {
      while (i < P.length - 2 && s > far(P[i], P[i + 1])) ((s -= far(P[i], P[i + 1])), i++);
      const l = far(P[i], P[i + 1]) || 0.01,
        x = P[i].x + ((P[i + 1].x - P[i].x) * s) / l,
        y = P[i].y + ((P[i + 1].y - P[i].y) * s) / l,
        off = s > l + 1;
      o.position.set(x, this.roads.ground(x, y).y + 0.5, -y);
      o.rotation.y = Math.atan2(-(P[i + 1].x - P[i].x), P[i + 1].y - P[i].y);
      o.scale.setScalar(off ? 0 : 1 - (n / this.n) * 0.35);
      o.updateMatrix();
      this.m.setMatrixAt(n, o.matrix);
    }
    this.m.instanceMatrix.needsUpdate = true;
    const a = P[k],
      c = P[k + 1];
    return ((c.x - a.x) * Math.sin(r.ry) - (c.y - a.y) * Math.cos(r.ry)) / (far(a, c) || 1); // 1 = the way lies ahead, -1 = behind
  }
}
// milk that jumps out of the cans
class Drops {
  constructor(scene) {
    this.n = 48;
    this.i = 0;
    this.P = Array.from({ length: this.n }, () => ({ t: 0 }));
    this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.035, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555555 }), this.n);
    this.m.frustumCulled = false;
    scene.add(this.m);
  }
  add(r, k) {
    const s = Math.sin(r.ry),
      c = Math.cos(r.ry);
    for (let i = 0; i < k; i++) {
      const p = this.P[(this.i = (this.i + 1) % this.n)],
        l = (Math.random() < 0.5 ? -1 : 1) * 0.37,
        f = -0.6;
      Object.assign(p, {
        t: 0.7,
        x: r.x + c * l + s * f,
        y: r.h + 0.85,
        z: -(r.y + s * l - c * f),
        u: s * r.v * 0.75 + (Math.random() - 0.5) * 1.4,
        v: 1.2 + Math.random() * 1.6,
        w: c * r.v * 0.75 + (Math.random() - 0.5) * 1.4,
      });
    }
  }
  fall(dt) {
    const M4 = (this.M4 = this.M4 || new THREE.Matrix4());
    let live = 0;
    this.P.forEach((p, i) => {
      if (p.t > 0) {
        live = 1;
        p.t -= dt;
        p.v -= 9.8 * dt;
        p.x += p.u * dt;
        p.y += p.v * dt;
        p.z += p.w * dt;
      }
      const k = p.t > 0 ? 1 : 0;
      M4.makeScale(k, k * 1.3, k).setPosition(p.x || 0, p.y || -50, p.z || 0);
      this.m.setMatrixAt(i, M4);
    });
    this.m.visible = !!live;
    this.m.instanceMatrix.needsUpdate = true;
  }
}
