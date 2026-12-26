// Buttons, keys, the pad, looking around, and what is written on the screen while riding.
import { U } from './core.js';
import { W, $, say, sheet, store, touch } from './app.js';
import { LV } from './quality.js';
import { autoTo, setAuto, begin } from './go.js';
import { me, mini, map, openMap, placeList } from './maps.js';
import { art, photo, tip } from './icons.js';

// a boy or a girl on the seat and on foot
function who(w) {
  w = w === 'girl' ? w : 'boy';
  W.ride.setWho(w);
  store.set('who', w);
  for (const b of document.querySelectorAll('[data-w]')) b.setAttribute('aria-pressed', b.dataset.w === w);
  for (const b of document.querySelectorAll('[data-m="walk"]')) b.innerHTML = photo('walk-' + w);
}
export function mode(m) {
  if (m === 'walk' && W.foot.lift) W.foot.drop();
  W.ride.setMode(m);
  store.set('mode', m);
  shown();
}
// the buttons that belong to how you travel now
export function shown() {
  const m = W.ride.mode;
  if (W.foot.lift) W.foot.seat();
  document.body.dataset.mode = m;
  document.body.classList.toggle('lift', !!W.foot.lift);
  for (const b of document.querySelectorAll('[data-m]')) b.setAttribute('aria-pressed', b.dataset.m === m);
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
function acts() {
  const L = W.foot.acts(),
    k = L.map(a => a.id + a.t).join();
  if (k === actK) return;
  actK = k;
  const box = $('acts');
  box.innerHTML = '';
  L.forEach((a, i) => {
    const b = document.createElement('button');
    b.innerHTML = art(a.id === 'on' ? W.ride.park.m : a.id) + tip(a.t);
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
const act = alt => {
  const a = W.foot.acts().find(a => !!a.alt === alt);
  if (!a) return;
  if (W.ride.auto) setAuto(false);
  a.run();
  acts();
};
// where the passenger wants to go, how far and which way
function trip() {
  const L = W.foot.lift,
    r = W.ride;
  if (!L) return;
  const d = Math.max(0, Math.round(W.foot.left() / 10) * 10),
    t = `${d} m · ${L.to.gu}`;
  if ($('tripT').textContent !== t) $('tripT').textContent = t;
  $('tripA').style.transform = `rotate(${(r.ry - Math.atan2(L.stop.x - r.x, r.y - L.stop.y)).toFixed(2)}rad)`;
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
        : 'Arrow keys to ride. Swipe on the touchpad, or drag, to look around',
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
  $('auto').onclick = () => (W.ride.auto ? (setAuto(false), say('You are riding')) : autoTo('tour', ['સવારી', 'Sit back. Touch the pad to take over']));
  $('cam').onclick = () => {
    view((W.ride.view + 1) % 3);
    say(['Behind the rider', 'Rider’s eyes', 'Roadside camera'][W.ride.view], '', 1.4);
  };
  $('mini').onclick = openMap;
  $('set').onclick = $('set0').onclick = () => sheet('setS');
  for (const b of document.querySelectorAll('.sheet .x')) b.onclick = () => sheet(null);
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
}
// look around at any time: drag anywhere on the picture, or swipe with two fingers on a touchpad. In the view from above the tank two
// fingers on the picture, or the wheel, bring the village closer
function looking() {
  const vw = $('view'),
    high = () => W.ride.up?.top,
    on = new Map(), // the fingers on the picture
    gap = () => {
      const [a, b] = [...on.values()];
      return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    },
    Lk = W.ride.look,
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
function keyboard() {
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
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code) && W.play) e.preventDefault();
    if (e.code === 'KeyN' && !e.repeat) $('mute').click();
    if (e.repeat || !W.play) return;
    K[e.code] = 1;
    keys();
    if (e.code === 'KeyC') $('cam').click();
    if (e.code === 'KeyH') horn();
    if (e.code === 'KeyE') act(false);
    if (e.code === 'KeyF') act(true);
    if (e.code === 'KeyM') $('mapS').classList.contains('on') ? sheet(null) : openMap();
    if (e.code === 'Escape') sheet(null);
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
