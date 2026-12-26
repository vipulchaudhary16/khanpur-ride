// The round map in the corner and the big map with its places. How the land is drawn on them is in chart.js.
import { W, $, say, sheet } from './app.js';
import { stopFor, lookAt, autoTo, setAuto } from './go.js';

// how you travel, as 24 x 24 line icons
const ICON = {
    scooter:
      'M8.2 17.5a2.7 2.7 0 1 1-5.4 0a2.7 2.7 0 1 1 5.4 0M21.2 17.5a2.7 2.7 0 1 1-5.4 0a2.7 2.7 0 1 1 5.4 0M8.2 17.5h5.3l4.2-4.2L15.6 5.5h-3M3.4 13.4c.6-2 2-3.2 4.3-3.2h4',
    bullet:
      'M8.8 16.6a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0M22.2 16.6a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0M5.3 16.6h7.4l3-5.2M18.7 16.6L16 6.4h-3M3.2 10.6h5.6c.8-1.6 2.2-2.2 4-2.2h3.6M8.8 10.6l1.6 6',
    tractor:
      'M11.6 15.5a4.8 4.8 0 1 1-9.6 0a4.8 4.8 0 1 1 9.6 0M21.6 17.8a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 1 1 4.8 0M11.6 17.5h5.2M5 10.5v-6h6.5l1.6 6h6.4a1.5 1.5 0 0 1 1.5 1.5v3.4M16.5 10.5V6',
    walk: 'M14.6 3.6a1.7 1.7 0 1 1-3.4 0a1.7 1.7 0 1 1 3.4 0M12.4 8l-1.2 6 3.6 2.6 1.2 5M11.2 14l-1 3.6-3.4 4M7.4 12.4L8.8 9l3.6-1 2.2 3.2 3.2 1.2',
  },
  ON = { scooter: 'on the scooter', bullet: 'on the Bullet', tractor: 'on the tractor', walk: 'on foot' };
function badge(c, x, y, s) {
  // you on the small round map: it turns with you, so the pointer is always up
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.moveTo(0, -s * 1.7);
  c.lineTo(s * 0.62, -s * 0.8);
  c.arc(0, 0, s, -0.9, Math.PI + 0.9);
  c.closePath();
  c.lineJoin = c.lineCap = 'round';
  c.lineWidth = s * 0.26;
  c.strokeStyle = '#2a1408';
  c.stroke();
  c.fillStyle = '#ffb31a';
  c.fill();
  c.scale(s / 16, s / 16);
  c.translate(-12, -12.5);
  c.lineWidth = 2.3;
  c.stroke(new Path2D(ICON[W.ride.mode]));
  c.restore();
}
// you on the big map: moves while the map is open; at the edge it points to where you are
export function me() {
  const v = W.view,
    r = W.ride,
    e = $('me'),
    s = $('meT');
  if (!v || !$('mapS').classList.contains('on')) return;
  const x0 = v.px(r.x),
    y0 = v.py(r.y),
    x = Math.min(Math.max(x0, 24), v.w - 24),
    y = Math.min(Math.max(y0, 24), v.h - 24),
    off = Math.hypot(x0 - x, y0 - y) > 14;
  e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  $('meA').style.transform = `rotate(${(off ? Math.atan2(x0 - x, y - y0) : Math.PI - r.ry).toFixed(3)}rad)`;
  const k = r.mode + off;
  if (e.dataset.k !== k) {
    e.dataset.k = k;
    $('meI').setAttribute('d', ICON[r.mode]);
    s.textContent = off ? 'તમે આ તરફ' : 'તમે અહીં છો';
    e.setAttribute('aria-label', (off ? 'You are outside this view, ' : 'You are here, ') + ON[r.mode]);
  }
  const l = s.offsetWidth,
    h = s.offsetHeight,
    fits = ([a, b]) => x + a > 2 && x + a + l < v.w - 2 && y + b > 2 && y + b + h < v.h - 2,
    // beside, above or below: the side that covers the fewest places
    at = [
      [24, -h / 2],
      [-24 - l, -h / 2],
      [-l / 2, -31 - h],
      [-l / 2, 31],
    ];
  if (v.side === undefined || !fits(at[v.side])) {
    const n = at.map((o, i) =>
      fits(o) ? v.dots.filter(d => d.x > x + o[0] - 10 && d.x < x + o[0] + l + 10 && d.y > y + o[1] - 9 && d.y < y + o[1] + h + 9).length + i * 0.1 : 99,
    );
    v.side = n.indexOf(Math.min(...n));
  }
  const [a, b] = at[v.side];
  s.style.transform = `translate(${a}px,${b}px)`;
  return { off, box: [x + a - 3, y + b - 2, x + a + l + 3, y + b + h + 2], dot: [x - 20, y - 20, x + 20, y + 20] };
}
export function mini() {
  const c = $('mini').getContext('2d'),
    S = $('mini').width,
    r = W.ride,
    z = 230;
  // a piece of the map around you, drawn again after a while
  const T = (W.tile = W.tile || { c: document.createElement('canvas'), x: 1e9, y: 0, m: 1000, n: 800 });
  if (Math.hypot(r.x - T.x, r.y - T.y) > 160) {
    T.c.width = T.c.height = T.n;
    T.x = r.x;
    T.y = r.y;
    W.chart.draw(T.c.getContext('2d'), T.x, T.y, T.n / T.m, T.n, T.n);
  }
  c.save();
  c.clearRect(0, 0, S, S);
  c.beginPath();
  c.arc(S / 2, S / 2, S / 2 - 2, 0, 7);
  c.clip();
  c.translate(S / 2, S / 2);
  c.rotate(Math.PI + r.ry);
  {
    const k = (S * 0.75) / z;
    c.drawImage(T.c, (T.x - r.x - T.m / 2) * k, (r.y - T.y - T.m / 2) * k, T.m * k, T.m * k);
  }
  // the vehicle you left, people waiting for a lift, and where the passenger gets down
  const f = (S * 0.75) / z,
    mark = (x, y, col, R, icon) => {
      const X = (x - r.x) * f,
        Y = (r.y - y) * f,
        d = Math.hypot(X, Y),
        e = S * 0.42;
      if (d > e && !icon) return;
      const k = Math.min(1, e / (d || 1));
      c.save();
      c.translate(X * k, Y * k);
      c.rotate(-Math.PI - r.ry);
      c.beginPath();
      c.arc(0, 0, R, 0, 7);
      c.fillStyle = col;
      c.fill();
      c.lineWidth = S * 0.012;
      c.strokeStyle = '#2a1408';
      c.stroke();
      if (icon !== 1 && icon) {
        c.scale(R / 17, R / 17);
        c.translate(-12, -12.5);
        c.lineWidth = 2.6;
        c.lineCap = c.lineJoin = 'round';
        c.stroke(new Path2D(icon));
      }
      c.restore();
    };
  if (r.mode !== 'walk' && !W.foot.lift) for (const s of W.foot.spots) s.a && mark(s.x, s.y, '#fff3dc', S * 0.03);
  if (W.foot.lift) mark(W.foot.lift.stop.x, W.foot.lift.stop.y, '#ff5a36', S * 0.045, 1);
  if (r.park) mark(r.park.x, r.park.y, '#fff3dc', S * 0.075, ICON[r.park.m]);
  c.restore();
  badge(c, S / 2, S / 2, S * 0.115);
}
export function map() {
  // the full map with places to tap
  const b = $('mapbox'),
    w = b.clientWidth,
    h = b.clientHeight,
    c = $('mapc'),
    D = Math.min(devicePixelRatio || 1, 2),
    { RANK, ALWAYS_NAMED, WINDOWS } = W.place,
    wide = W.zoom === widest(),
    X = WINDOWS[W.zoom].box;
  c.width = w * D;
  c.height = h * D;
  const g = c.getContext('2d');
  g.scale(D, D);
  const sc = Math.min(w / (X[2] - X[0]), h / (X[3] - X[1])),
    { px, py } = W.chart.draw(g, (X[0] + X[2]) / 2, (X[1] + X[3]) / 2, sc, w, h);
  if (W.ride.park) {
    // the vehicle you got down from
    const p = W.ride.park;
    g.save();
    g.translate(px(p.x), py(p.y));
    g.beginPath();
    g.arc(0, 0, 14, 0, 7);
    g.fillStyle = '#fff3dc';
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#2a1408';
    g.stroke();
    g.scale(0.85, 0.85);
    g.translate(-12, -12.5);
    g.lineWidth = 2.2;
    g.lineCap = g.lineJoin = 'round';
    g.stroke(new Path2D(ICON[p.m]));
    g.restore();
  }
  // markers, each with its name where there is room for it
  const box = $('pins');
  box.innerHTML = '';
  const used = [],
    hits = r => used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]),
    rank = o => (o.p === W.pick ? -1 : RANK.indexOf(o.p.id));
  const L = W.village.places
    .filter(p => !wide || ALWAYS_NAMED.includes(p.id) || p === W.pick)
    .map(p => ({ p, x: px(p.x), y: py(p.y) }))
    .filter(o => o.x > 6 && o.y > 6 && o.x < w - 6 && o.y < h - 6)
    .sort((a, b) => rank(a) - rank(b));
  L.forEach(o => used.push([o.x - 7, o.y - 7, o.x + 7, o.y + 7]));
  W.view = { px, py, w, h, dots: L };
  const you = me();
  used.push(you.box, you.dot);
  for (const { p, x, y } of L) {
    const e = document.createElement('button'),
      s = document.createElement('span');
    e.className = 'pin';
    e.tabIndex = -1;
    e.setAttribute('aria-label', 'Choose ' + p.en);
    if (p === W.pick) e.classList.add('sel');
    s.textContent = p.gu;
    e.append(s);
    e.style.left = x + 'px';
    e.style.top = y + 'px';
    e.onclick = () => pickPlace(p);
    box.append(e);
    const sw = s.offsetWidth,
      sh = s.offsetHeight;
    let ok = null;
    for (const [a, b] of [
      [11, -sh / 2],
      [-11 - sw, -sh / 2],
      [-sw / 2, -10 - sh],
      [-sw / 2, 10],
      [6, -9 - sh],
      [-6 - sw, 9],
    ]) {
      const r = [x + a - 3, y + b - 2, x + a + sw + 3, y + b + sh + 2];
      if (r[0] < 2 || r[1] < 2 || r[2] > w - 2 || r[3] > h - 2 || (p !== W.pick && hits(r))) continue;
      ok = [a, b];
      used.push(r);
      break;
    }
    if (ok) {
      s.style.left = ok[0] + 14 + 'px';
      s.style.top = ok[1] + 14 + 'px';
    } else s.remove();
  }
  return you;
}
export function zoom(z) {
  W.zoom = z;
  for (const b of document.querySelectorAll('[data-zoom]')) b.setAttribute('aria-pressed', b.dataset.zoom === z);
  return map();
}
export function placeList() {
  const box = $('list'),
    { RANK, WINDOWS } = W.place;
  for (const [k, { t }] of Object.entries(WINDOWS)) {
    const b = document.createElement('button');
    b.textContent = t;
    b.dataset.zoom = k;
    b.onclick = () => zoom(k);
    $('zoom').append(b);
  }
  for (const p of [...W.village.places].sort((a, b) => RANK.indexOf(a.id) - RANK.indexOf(b.id))) {
    const e = document.createElement('button'),
      g = document.createElement('b'),
      n = document.createElement('span');
    g.textContent = p.gu;
    n.textContent = p.en;
    e.append(g, n);
    e.dataset.p = p.id;
    e.onclick = () => pickPlace(p);
    box.append(e);
  }
}
const widest = () => Object.keys(W.place.WINDOWS).pop();
export function openMap() {
  sheet('mapS');
  W.pick = null;
  $('goRide').disabled = $('goJump').disabled = true;
  for (const e of document.querySelectorAll('[data-p]')) e.setAttribute('aria-pressed', false);
  const { x, y } = W.ride,
    sees = ([, { box: b }]) => x > b[0] && y > b[1] && x < b[2] && y < b[3],
    [k] = Object.entries(W.place.WINDOWS).find(sees) || [widest()];
  requestAnimationFrame(() => zoom(k)); // the smallest view that has you in it
}
function pickPlace(p) {
  W.pick = p;
  const w = W.ride.mode === 'walk';
  for (const e of document.querySelectorAll('[data-p]')) e.setAttribute('aria-pressed', e.dataset.p === p.id);
  $('goRide').disabled = $('goJump').disabled = false;
  $('goRide').textContent = w ? 'Walk there' : 'Ride there';
  $('goRide').onclick = () => {
    sheet(null);
    autoTo([p.id], [p.gu, 'On the way to ' + p.en]);
  };
  $('goJump').onclick = () => {
    const s = stopFor(p),
      h = W.roads.near(W.roads.by[s.r], s.x, s.y),
      l = lookAt(p.id),
      r = W.ride;
    sheet(null);
    setAuto(false);
    r.toRoad(h.r.id, h.s, !l || h.dx * (l[0] - s.x) + h.dy * (l[1] - s.y) >= 0 ? 1 : -1);
    if (l && r.view < 2) {
      const d = r.ry - Math.atan2(l[0] - r.x, r.y - l[1]);
      r.look.x = Math.atan2(Math.sin(d), Math.cos(d));
      r.look.t = 3;
    }
    say(p.gu, p.en);
  };
  map();
}
