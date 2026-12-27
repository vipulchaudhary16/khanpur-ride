// Buttons, keys, the pad, looking around, and what is written on the screen while riding.
import { U } from './core.js';
import { W, $, say, sheet, store, touch } from './app.js';
import { LV } from './quality.js';
import { autoTo, setAuto, begin } from './go.js';
import { me, mini, map, openMap, placeList } from './maps.js';
import { art, photo, tip } from './icons.js';
import { BY, DO, ROW } from './keys.js';

// who sits on the seat and walks
const WHO = { boy: 'Boy', girl: 'Girl', uncle: 'Uncle' };
function who(w) {
  if (!WHO[w]) w = 'boy';
  W.ride.setWho(w);
  store.set('who', w);
  for (const b of document.querySelectorAll('[data-w]')) b.setAttribute('aria-pressed', b.dataset.w === w);
  for (const b of document.querySelectorAll('[data-m="walk"]')) b.innerHTML = photo('walk-' + w);
}
export function mode(m) {
  if (m === 'walk' && W.foot.lift) W.foot.drop();
  W.ride.setMode(m);
  if (!W.game.on) store.set('mode', m);
  shown();
}
// the buttons that belong to how you travel now
export function shown() {
  const m = W.ride.mode;
  if (W.foot.lift) W.foot.seat();
  document.body.dataset.mode = m;
  trip();
  for (const b of document.querySelectorAll('[data-m]')) {
    b.setAttribute('aria-pressed', b.dataset.m === m);
    b.disabled = !W.game.can(b.dataset.m); // living here, you ride what you own
  }
  const w = m === 'walk';
  if ($('ride')) {
    // gone in ?still
    $('ride').setAttribute('aria-label', w ? 'Start walking' : 'Start riding');
    $('tour').setAttribute('aria-label', w ? 'Walk for me' : 'Ride for me');
  }
  if (!w) dial(m);
  setAuto(!!W.ride.auto);
}

// what can be done right here: up to two buttons above the pedals
let actK = '';
// which key in keys.js belongs to a button; all others are the yellow button
const KEYED = { lift: 'lift', drop: 'drop', off: 'off', on: 'off', raise: 'raise', bell: 'bell', climb: 'tank', down: 'tank', top: 'top' };
const goods = L => !W.ride.up && L.filter(a => !a.alt).length > 1 && L; // several to choose from: goods, or the fodder
function acts() {
  const L = W.game.acts(W.foot.acts()),
    k = L.map(a => a.id + a.t).join();
  if (k === actK) return;
  actK = k;
  const box = $('acts');
  box.innerHTML = '';
  const pick = goods(L);
  document.body.classList.toggle('pick', !!pick);
  document.body.classList.toggle('two', !!pick && L.length === 2);
  L.forEach((a, i) => {
    const b = document.createElement('button'),
      key = pick ? L.length - i : (ROW[KEYED[a.id] || 'yes'].key || '')[0]; // the first of the goods is on the right
    b.innerHTML = (a.id === 'on' ? art(W.ride.park.m) : art(a.id)) + tip(a.t) + `<kbd aria-hidden="true">${key}</kbd>`;
    b.setAttribute('aria-label', a.t);
    b.dataset.a = a.id;
    b.className = a.alt ? 'ic alt' : 'ic';
    b.onclick = () => {
      if (W.ride.auto) setAuto(false);
      a.run();
      acts();
    };
    box.append(b);
  });
}
// does the first of these things that is possible right now; false when none is
const act = ok => {
  const a = W.game.acts(W.foot.acts()).find(ok);
  if (!a) return false;
  if (W.ride.auto) setAuto(false);
  a.run();
  acts();
};
// where the passenger wants to go, or the next stop of the job: how far and which way
function trip() {
  const L = W.foot.lift,
    r = W.ride,
    g = !L && W.game.target(),
    way = W.game.path();
  document.body.classList.toggle('lift', !!(L || g));
  if (!L && !g) return;
  const o = L ? { ...L.stop, gu: L.to.gu } : g,
    d = o.foot ? Math.round(Math.hypot(o.x - r.x, o.y - r.y)) : Math.max(0, Math.round((way && !L ? way.left : L ? W.foot.left() : 0) / 10) * 10),
    t = `${d} m · ${o.gu}`;
  if ($('tripT').textContent !== t) $('tripT').textContent = t;
  $('tripA').style.transform = `rotate(${(r.ry - Math.atan2(o.x - r.x, r.y - o.y)).toFixed(2)}rad)`;
}
// the purse, the milk on board, and how fast it may travel
let pursed = '';
function purse() {
  const G = W.game;
  if (!G.on) return;
  const s = G.s,
    milk = W.ride.mode !== 'walk' && G.milk,
    k = milk ? `${milk.now.toFixed(1)} L` : W.live.rs(s.cash);
  if (pursed !== k) $('cash').textContent = pursed = k;
  document.body.classList.toggle('milk', !!milk);
  $('purse').classList.toggle('low', G.sp > 0.3);
  if (!milk) return;
  $('pail').style.setProperty('--f', (milk.now / milk.all).toFixed(3));
  const a = Math.min((G.calm() * 3.6) / dialMax, 1) * 260,
    p = d => `${(60 + Math.sin((d * Math.PI) / 180) * 46).toFixed(1)} ${(60 - Math.cos((d * Math.PI) / 180) * 46).toFixed(1)}`,
    arc = `M${p(-130)}A46 46 0 ${a > 180 ? 1 : 0} 1 ${p(a - 130)}`;
  if ($('safe').getAttribute('d') !== arc) $('safe').setAttribute('d', arc);
}
// milking: two hands, the pail between them, and how long she will still stand quiet
function hands() {
  const d = W.game.doh,
    e = $('doh');
  document.body.classList.toggle('doh', !!d);
  if (!d) return;
  e.dataset.n = d.over ? '' : d.side === null ? 0 : 1 - d.side;
  e.style.setProperty('--f', d.fill.toFixed(3));
  e.style.setProperty('--t', Math.max(0, d.left / d.time).toFixed(3));
}
function pull(s) {
  const d = W.game.doh,
    k = d && d.press(s);
  if (k === undefined || k === null) return;
  const b = $(s ? 'dohR' : 'dohL');
  $('doh').style.setProperty('--b', d.beat.toFixed(2) + 's');
  b.classList.remove('good', 'bad');
  void b.offsetWidth; // so that the flash begins again
  b.classList.add(k < 0.5 ? 'bad' : 'good');
  hands();
}
export function view(v) {
  W.ride.view = v;
  W.ride.cine = null;
  W.ride.camInit = false;
  for (const b of document.querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', +b.dataset.v === v);
}

// the numbers round the speedometer: each vehicle has its own top speed
let dialMax = 80;
function dial(m) {
  const [max, by] = m === 'tractor' ? [40, 10] : m === 'bullet' ? [100, 20] : [80, 20],
    n = (max / by) * 4;
  dialMax = max;
  let s = '';
  for (let v = 0; v <= n; v++) {
    const a = ((v / n) * 260 - 130) * (Math.PI / 180),
      big = v % 4 === 0,
      at = r => [60 + Math.sin(a) * r, 60 - Math.cos(a) * r].map(k => +k.toFixed(1)),
      [x, y] = at(31);
    s += `<path d="M${at(48)}L${at(big ? 40 : 44)}" stroke="${v / n > 0.79 ? '#ff5a36' : '#fff3dc'}" stroke-width="${big ? 2.4 : 1.2}"/>`;
    if (big) s += `<text x="${x}" y="${y + 3.6}" text-anchor="middle" fill="#fff3dc" font-size="10.5" font-weight="700">${(v / 4) * by}</text>`;
  }
  $('ticks').innerHTML = s;
}

// living here: a new game, or one that was kept
export function live(s) {
  W.play = true;
  W.now = W.clock = $('run').checked = false;
  W.sound.start();
  document.body.classList.add('play', 'game');
  $('intro').classList.add('gone');
  setAuto(false);
  if (!W.places.ghar) {
    // your home in the game is on the map only while you live here
    const { x, y } = W.game.home.b;
    W.village.places.push((W.places.ghar = { id: 'ghar', gu: 'તમારું ઘર', en: 'Your home', x, y }));
    placeList();
  }
  s ? W.game.enter(s) : W.game.begin();
  W.ride.camInit = false;
}
// the button on the first screen
function door(s = W.game.kept()) {
  $('liveB').textContent = s ? 'આગળ વધો' : 'ગામમાં રહો';
  $('liveS').textContent = s ? `Continue: ${W.live.month(s.day)[1]}, day ${s.day}, ${W.live.rs(s.cash)}` : 'Live here: work and earn';
}
// somebody opened the link that holds a game
export async function got(t) {
  const a = await W.live.unpack(t),
    b = W.game.kept(),
    tidy = () => history.replaceState(null, '', location.pathname + location.search);
  if (!a) {
    tidy();
    $('liveS').textContent = 'The game in that link is broken. Send it again';
    return;
  }
  const take = s => {
    tidy();
    if (!s) return;
    if (s === a) store.set('game', a);
    door(s);
  };
  if (!b || JSON.stringify(a) === JSON.stringify(b)) take(a);
  else W.book.show('sent', { a, b, done: take });
}
function start(auto) {
  W.play = true;
  begin(W.from);
  W.sound.start();
  W.ride.camInit = false;
  document.body.classList.add('play');
  $('intro').classList.add('gone');
  const s = W.place.STARTS[W.from],
    guided = W.talk.start(auto, touch, !store.get('told', false));
  if (guided && !auto) store.set('told', true);
  if (auto) autoTo('tour', [s.gu, s.en]);
  else if (!guided)
    say(
      s.gu,
      touch
        ? 'Right pedal to go, left pedal to brake. Slide the handlebar between them to steer'
        : 'Arrow keys to ride. Drag, or swipe on the touchpad, to look around. K shows all keys',
      6,
    );
}
let hudT = 0,
  seen = '';
export function hud(dt) {
  if (!W.play) return;
  hudT -= dt;
  if (hudT > 0) return;
  hudT = 0.12;
  const r = W.ride;
  const kmh = Math.abs(r.v) * 3.6;
  $('kmh').textContent = Math.round(kmh);
  $('needle').style.transform = `rotate(${(Math.min(kmh / dialMax, 1.03) * 260 - 130).toFixed(1)}deg)`;
  $('pad').style.setProperty('--t', (r.auto ? Math.max(-1, Math.min(1, (r.st || 0) * 2.2)) : r.in.turn).toFixed(2));
  let p = null,
    d = 34;
  for (const k in W.places) {
    const o = W.places[k],
      e = Math.hypot(o.x - r.x, o.y - r.y);
    if (e < d) {
      d = e;
      p = o;
    }
  }
  const name = p
    ? [p.gu, p.en]
    : r.road && r.road.gu
      ? [r.road.gu, r.road.en]
      : W.place.zoneName(r.x, r.y, W.village.zones, r.road) || (r.road ? ['ખેતરનો રસ્તો', 'Farm road'] : ['ખેતર', 'In the fields']);
  if (name[0] !== seen) {
    seen = name[0];
    if (p || r.road) W.talk.near(p ? p.id : 'r_' + r.road.id);
    $('gu').textContent = name[0];
    $('en').textContent = name[1];
  }
  if (r.edge) {
    r.edge = 0;
    say('Turn back', 'The made part of the map ends here');
  }
  mini();
  me();
  acts();
  trip();
  purse();
  hands();
}

export function setHour(h) {
  W.hour = ((h % 24) + 24) % 24;
  W.S.set(W.hour);
  W.R.toneMappingExposure = 1 + U.uNight.value.w * 0.5; // eyes get used to the dark
  if (Math.abs((W.eh || 0) - W.hour) > 0.25) {
    W.eh = W.hour;
    W.env.make();
  }
  const H12 = Math.floor(W.hour),
    m = Math.floor((W.hour - H12) * 60);
  $('clock').textContent = `${W.now ? 'In Gujarat now: ' : ''}${((H12 + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${H12 < 12 ? 'am' : 'pm'}`;
  if (+$('time').value !== W.hour) $('time').value = W.hour;
  $('now').setAttribute('aria-pressed', !!W.now);
  for (const b of document.querySelectorAll('[data-h]')) b.setAttribute('aria-pressed', !W.now && Math.abs(b.dataset.h - W.hour) < 0.02);
}
// the time in Gujarat, wherever the phone is
export const hourThere = () => {
  const d = new Date();
  return (d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600 + 5.5) % 24;
};
function now(on) {
  W.now = on;
  store.set('time', on ? 'now' : '');
  if (!on) return $('now').setAttribute('aria-pressed', false);
  W.clock = $('run').checked = false;
  setHour(hourThere());
}
export function tickClock(dt) {
  setHour(W.hour + (dt / 60) * (U.uNight.value.w > 0.9 ? 3 : 1)); // an hour a minute, and the night goes faster
}

function buttons({ again, visit }) {
  for (const e of document.querySelectorAll('svg[data-i]')) e.outerHTML = art(e.dataset.i);
  for (const b of document.querySelectorAll('[data-m]')) if (b.dataset.m !== 'walk') b.innerHTML = photo(b.dataset.m);
  for (const b of document.querySelectorAll('[data-w]')) b.innerHTML = photo(b.dataset.w);
  for (const b of document.querySelectorAll('button[aria-label]')) b.title = b.getAttribute('aria-label');
  for (const [b, k] of Object.entries({
    horn: 'horn',
    cam: 'cam',
    mute: 'mute',
    set: 'set',
    help: 'keys',
    mini: 'map',
    goRide: 'there',
    goJump: 'jump',
    purse: 'book',
  }))
    $(b).title = `${$(b).getAttribute('aria-label') || ''} (${ROW[k].key})`;
  const tab = t => {
    for (const e of document.querySelectorAll('.tabs [data-t]')) e.setAttribute('aria-selected', e.dataset.t === t);
    for (const e of document.querySelectorAll('.c[data-t]')) e.classList.toggle('on', e.dataset.t === t);
  };
  for (const b of document.querySelectorAll('.tabs [data-t]')) b.onclick = () => tab(b.dataset.t);
  tab('ride');
  for (const b of document.querySelectorAll('[data-m]')) b.onclick = () => mode(b.dataset.m);
  for (const b of document.querySelectorAll('[data-v]')) b.onclick = () => view(+b.dataset.v);
  for (const b of document.querySelectorAll('[data-w]')) b.onclick = () => who(b.dataset.w);
  who(store.get('who', 'boy'));
  mode(store.get('mode', 'scooter'));
  view(0);
  $('ride').onclick = () => start(false);
  $('tour').onclick = () => start(true);
  $('live').hidden = !W.live;
  $('live').onclick = () => live(W.game.kept());
  $('purse').onclick = () => W.book.show('work');
  if (W.live) door();
  $('auto').onclick = () => (W.ride.auto ? (setAuto(false), say('You are riding')) : autoTo('tour', ['સવારી', 'Sit back. Touch the pad to take over']));
  $('cam').onclick = () => {
    view((W.ride.view + 1) % 3);
    say(['Behind the rider', 'Rider’s eyes', 'Roadside camera'][W.ride.view], '', 1.4);
  };
  $('mini').onclick = openMap;
  $('set').onclick = $('set0').onclick = () => sheet('setS');
  for (const b of document.querySelectorAll('.sheet .x')) b.onclick = () => (b.id === 'bookX' ? W.book.shut() : sheet(null));
  for (const b of document.querySelectorAll('[data-at]')) b.onclick = () => visit(b.dataset.at);
  $('other').onclick = () => visit();
  $('horn').onclick = horn;
  const at = h => {
    W.clock = $('run').checked = false;
    now(false);
    setHour(h);
  };
  $('time').oninput = e => at(+e.target.value);
  for (const b of document.querySelectorAll('[data-h]')) b.onclick = () => at(+b.dataset.h);
  $('now').onclick = () => now(true);
  setInterval(() => W.now && !document.hidden && setHour(hourThere()), 15000);
  $('run').onchange = e => {
    W.clock = e.target.checked;
    if (W.clock) now(false);
  };
  // the guide: on or off, and once more from the start. Hidden until there are recordings
  W.talk.on = $('guide').checked = store.get('guide', true);
  $('guide').onchange = e => {
    W.talk.on = e.target.checked;
    store.set('guide', W.talk.on);
    if (!W.talk.on) W.talk.stop();
  };
  // the voices of people: what they say still shows as words
  W.talk.folk = $('folk').checked = store.get('folk', true);
  $('folk').onchange = e => {
    W.talk.folk = e.target.checked;
    store.set('folk', W.talk.folk);
    if (!W.talk.folk && W.talk.now && W.talk.now.at) W.talk.hush();
  };
  $('tell').onclick = () => {
    sheet(null);
    if (!W.talk.on) $('guide').click();
    if (!W.sound.on) $('mute').click();
    if (W.play) W.talk.start(false, touch, 1);
    else store.set('told', false);
  };
  W.talk.ready.then(() => ($('talkS').hidden = !W.talk.list.guide));
  $('vol').value = W.sound.vol = store.get('vol', 1);
  $('vol').oninput = e => {
    W.sound.vol = +e.target.value;
    store.set('vol', W.sound.vol);
    quiet(false);
  };
  const quiet = off => {
    W.sound.mute(!off);
    store.set('snd', !off);
    $('snd').checked = off;
    for (const b of document.querySelectorAll('.snd')) {
      b.setAttribute('aria-pressed', off);
      b.title = off ? 'Turn sound on' : 'Mute all sound';
    }
  };
  for (const b of document.querySelectorAll('.snd'))
    b.onclick = () => {
      quiet(W.sound.on);
      if (W.play) say(W.sound.on ? 'Sound on' : 'All sound off', '', 1.4);
    };
  $('snd').onchange = e => quiet(e.target.checked);
  quiet(!store.get('snd', true));
  const name = k => k[0].toUpperCase() + k.slice(1);
  for (const b of document.querySelectorAll('[data-q]')) {
    b.setAttribute('aria-pressed', b.dataset.q === LV.pick);
    b.onclick = () => {
      if (b.dataset.q === LV.pick) return;
      store.set('level', b.dataset.q);
      again();
    };
  }
  $('qNow').textContent = LV.pick === 'auto' ? `Auto picked ${name(LV.now)} for this device` : LV.now === 'ultra' ? 'Ultra needs a strong computer' : '';
  const full = document.documentElement.requestFullscreen;
  if (full && document.fullscreenEnabled)
    $('full').onclick = () => {
      document.fullscreenElement ? document.exitFullscreen() : full.call(document.documentElement).catch(() => {});
    };
  else $('full').remove();
}
const horn = () => {
  W.sound.horn(W.ride.mode);
  for (const a of W.life.near) if (a.road) a.lat = Math.sign(a.lat || 1) * (a.road.w / 2 + 1.8);
};
// steering pad: slide left or right (on foot: up to walk), and the two pedals
function pads() {
  const I = W.ride.in,
    pad = $('pad'),
    knob = $('knob');
  let id = null,
    ox = 0,
    oy = 0;
  const mv = e => {
    const w = pad.clientWidth * 0.38,
      dx = Math.min(Math.max((e.clientX - ox) / w, -1), 1),
      dy = Math.min(Math.max((e.clientY - oy) / w, -1), 1),
      foot = W.ride.mode === 'walk';
    knob.style.transform = `translate(${dx * w * 0.8}px,${foot ? dy * w * 0.8 : 0}px)`;
    I.turn = Math.sign(dx) * Math.pow(Math.abs(dx), 1.35);
    if (foot) {
      I.go = Math.max(0, -dy);
      I.run = dy < -0.85;
      I.stop = dy > 0.4 ? 0.5 : 0;
    }
  };
  const up = e => {
    if (e.pointerId !== id) return;
    id = null;
    knob.style.transform = '';
    I.turn = 0;
    if (W.ride.mode === 'walk') I.go = I.stop = I.run = 0;
  };
  pad.onpointerdown = e => {
    if (W.ride.auto) {
      setAuto(false);
      say('You are riding', '', 1.6);
    }
    id = e.pointerId;
    pad.setPointerCapture(id);
    const b = pad.getBoundingClientRect();
    ox = b.left + b.width / 2;
    oy = b.top + b.height / 2;
    mv(e);
  };
  pad.onpointermove = e => {
    if (e.pointerId === id) mv(e);
  };
  pad.onpointerup = pad.onpointercancel = up;
  for (const [b, k] of [
    ['gas', 'go'],
    ['brk', 'stop'],
  ]) {
    const e = $(b);
    e.onpointerdown = v => {
      if (W.ride.auto) {
        setAuto(false);
        say('You are riding', '', 1.6);
      }
      e.setPointerCapture(v.pointerId);
      I[k] = 1;
      e.classList.add('dn');
    };
    e.onpointerup = e.onpointercancel = () => {
      I[k] = 0;
      e.classList.remove('dn');
    };
  }
  for (const [s, b] of [$('dohL'), $('dohR')].entries()) {
    b.onpointerdown = e => {
      e.preventDefault();
      pull(s);
    };
    b.onclick = e => e.detail === 0 && pull(s); // from a keyboard or a screen reader
  }
}
// look around at any time: drag anywhere on the picture, or swipe with two fingers on a touchpad. In the view from above the tank two
// fingers on the picture, or the wheel, bring the village closer
let peek; // turns the view by so many pixels
function looking() {
  const vw = $('view'),
    high = () => W.ride.up?.top,
    on = new Map(), // the fingers on the picture
    gap = () => {
      const [a, b] = [...on.values()];
      return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    },
    Lk = W.ride.look;
  peek = (dx, dy) => {
    const k = 3.2 / Math.min(innerWidth, 700),
      r = W.ride;
    if (r.mode === 'walk' && r.view === 1 && !r.auto && !high()) r.ry -= dx * k;
    else Lk.x += dx * k;
    Lk.y = Math.min(Math.max(Lk.y + dy * k * 0.7, r.view === 1 ? -1.4 : -0.95), 0.9);
    Lk.t = r.view === 2 ? 4 : 2.5;
  };
  let lid = null,
    lx,
    ly;
  vw.onpointerdown = e => {
    on.set(e.pointerId, [e.clientX, e.clientY]);
    lid = e.pointerId;
    lx = e.clientX;
    ly = e.clientY;
    vw.setPointerCapture(lid);
    Lk.hold = 1;
  };
  vw.onpointermove = e => {
    if (on.has(e.pointerId)) {
      const was = on.size === 2 && high() ? gap() : 0;
      on.set(e.pointerId, [e.clientX, e.clientY]);
      if (was) {
        W.foot.zoomTop(was / gap());
        lx = e.clientX;
        ly = e.clientY;
        lid = e.pointerId;
        return;
      }
    }
    if (e.pointerId !== lid) return;
    peek(e.clientX - lx, e.clientY - ly);
    lx = e.clientX;
    ly = e.clientY;
  };
  vw.onpointerup = vw.onpointercancel = e => {
    on.delete(e.pointerId);
    if (e.pointerId !== lid) return;
    lid = null;
    Lk.hold = 0;
  };
  addEventListener(
    'wheel',
    e => {
      if (!W.play || document.querySelector('.sheet.on')) return;
      e.preventDefault(); // a sideways swipe would leave the page
      if (e.ctrlKey) return;
      if (high()) return W.foot.zoomTop(Math.exp(e.deltaY * (e.deltaMode ? 16 : 1) * 0.0015));
      // fingers right = look right, whichever way the computer scrolls
      const k = (e.webkitDirectionInvertedFromDevice === false ? 0.7 : -0.7) * (e.deltaMode ? 16 : 1);
      peek(e.deltaX * k, e.deltaY * k);
    },
    { passive: false },
  );
}
/* ---------- the keyboard, and the page with all actions ---------- */
function keyboard() {
  const open = () => document.querySelector('.sheet.on'),
    flip = (s, f) => () => (open() === $(s) ? sheet(null) : f ? f() : sheet(s)),
    does = (...ids) => act(a => ids.includes(a.id)),
    rides = m => () => {
      if (W.ride.up) return say('પહેલા નીચે ઊતરો', 'Climb down from the tank first');
      if (!W.game.can(m)) return say('હજી તમારું નથી', 'You do not have this one yet. Work and save for it');
      if (W.ride.mode === m) return;
      mode(m);
      say(ROW[{ scooter: 'v1', bullet: 'v2', tractor: 'v3', walk: 'v4' }[m]].name, '', 1.6);
    },
    tick = (id, a, b) => () => {
      $(id).click();
      say($(id).checked ? a : b, '', 1.8);
    },
    lights = [...document.querySelectorAll('[data-h]'), $('now')];
  let light = -1;
  // what the keys in keys.js do; false = not possible here, then it tells how
  const RUN = {
    horn,
    auto: () => $('auto').click(),
    v1: rides('scooter'),
    v2: rides('bullet'),
    v3: rides('tractor'),
    v4: rides('walk'),
    lift: () => does('lift'),
    drop: () => does('drop'),
    off: () => does('off', 'on'),
    raise: () => does('raise'),
    bell: () => does('bell'),
    tank: () => does('climb', 'down'),
    top: () => does('top'),
    book: () => W.game.on && flip('bookS', () => W.book.show('work'))(),
    yes: () => {
      if (document.body.classList.contains('pick')) say('કયું?', 'Press the number on the right one');
      else if (act(a => !a.alt) === false) say('અહીં કંઈ નથી', 'Nothing to do right here. Press K to see all you can do');
    },
    map: flip('mapS', openMap),
    jump: () => open() === $('mapS') && !$('goJump').disabled && $('goJump').click(),
    cam: () => $('cam').click(),
    mute: () => $('mute').click(),
    folk: tick('folk', 'People talk', 'People are silent'),
    guide: tick('guide', 'The guide talks', 'The guide is silent'),
    loud: e => {
      const v = $('vol');
      v.value = +v.value + (/Minus|Subtract/.test(e.code) ? -0.1 : 0.1);
      v.dispatchEvent(new Event('input'));
      say('Volume ' + Math.round(v.value * 100) + '%', '', 1.4);
    },
    light: () => {
      const b = lights[(light = (light + 1) % lights.length)];
      b.click();
      say(b.textContent.trim(), '', 1.6);
    },
    who: () => {
      const L = Object.keys(WHO);
      who(L[(L.indexOf(W.ride.who) + 1) % L.length]);
      say(WHO[W.ride.who], '', 1.6);
    },
    full: () => $('full') && $('full').click(),
    set: flip('setS'),
    keys: flip('keysS'),
    shut: () => (open() === $('bookS') ? W.book.shut() : sheet(null)),
  };
  const ANY = ['mute', 'folk', 'guide', 'loud', 'light', 'who', 'full', 'set', 'keys', 'shut'], // also before the ride
    OVER = [...ANY, 'map', 'book', 'jump']; // also while a page is open
  // the page: touch a line, and it shows you the button
  const AT = { go: 'gas', stop: 'brk', turn: 'pad', run: 'pad', horn: 'horn', auto: 'auto', map: 'mini', cam: 'cam', mute: 'mute', set: 'set', book: 'purse' };
  let glow;
  for (const [title, L] of DO) {
    const s = document.createElement('section');
    s.innerHTML = `<h3>${title}</h3>`;
    for (const [id, icon, name, how, key] of L) {
      const b = document.createElement('button');
      b.innerHTML = `${art(icon)}<div><b>${name}</b><span>${how}</span></div><span class="k">${key.replace(/[^\s,]+/g, w => (/^(or|to|then|Drag|two|fingers|on|the|touchpad|arrows|\+)$/.test(w) && key !== '− +' ? w : `<kbd>${w}</kbd>`))}</span>`;
      b.onclick = () => {
        if (!W.play) return;
        sheet(null);
        say(name, how, 6);
        clearTimeout(glow);
        W.talk.point(AT[id]);
        glow = setTimeout(() => W.talk.point(), 4500);
      };
      s.append(b);
    }
    $('keysL').append(s);
  }
  $('help').onclick = $('allK').onclick = () => sheet('keysS');
  const I = W.ride.in,
    K = {}, // the keys that are down
    keys = () => {
      const l = K.ArrowLeft || K.KeyA,
        r = K.ArrowRight || K.KeyD,
        u = K.ArrowUp || K.KeyW,
        d = K.ArrowDown || K.KeyS || K.Space;
      if ((l || r || u || d) && W.ride.auto) setAuto(false);
      I.turn = (r ? 1 : 0) - (l ? 1 : 0);
      I.go = u ? 1 : 0;
      I.stop = d ? 1 : 0;
      I.run = K.ShiftLeft ? 1 : 0;
      $('gas').classList.toggle('dn', !!u);
      $('brk').classList.toggle('dn', !!d);
    };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // these belong to the browser
    document.body.classList.add('keyed');
    const s = open(),
      up = W.ride.up,
      way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
    if (!s && W.play) {
      if (way || e.code === 'Space') e.preventDefault();
      const hand = { ArrowLeft: 0, KeyA: 0, ArrowRight: 1, KeyD: 1 }[e.code];
      if (W.game.doh && hand !== undefined) return e.repeat || pull(hand);
      if (way && up) return up.top && way[1] ? W.foot.zoomTop(1 + way[1] * 0.07) : peek(way[0] * 22, way[1] * 22);
      if (!e.repeat) {
        K[e.code] = 1;
        keys();
      }
      const n = +e.code.replace(/^(Digit|Numpad)/, ''),
        G = document.body.classList.contains('pick') && goods(W.game.acts(W.foot.acts()));
      if (G && n > 0) return !e.repeat && G[G.length - n] && act(a => a.id === G[G.length - n].id);
    }
    if (s === $('mapS') && /Enter$/.test(e.code) && !$('goRide').disabled) {
      e.preventDefault();
      return $('goRide').click();
    }
    const id = BY[e.code];
    if (!id || (e.repeat && id !== 'loud') || !(W.play ? !s || OVER.includes(id) : ANY.includes(id))) return;
    if (RUN[id](e) === false) say(ROW[id].name, ROW[id].how, 6);
  });
  addEventListener('keyup', e => {
    K[e.code] = 0;
    keys();
  });
  addEventListener('blur', () => {
    for (const k in K) K[k] = 0;
    I.go = I.stop = I.turn = 0;
  });
}

// again() opens the page anew at the same spot, visit(village) goes to another village
export function ui(to) {
  buttons(to);
  placeList();
  pads();
  looking();
  keyboard();
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => {
    const c = W.sound.c;
    if (c) document.hidden ? c.suspend() : W.sound.on && c.resume();
  });
  addEventListener('resize', () => {
    if ($('mapS').classList.contains('on')) map();
  });
}
