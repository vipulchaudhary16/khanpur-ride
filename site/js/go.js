// Getting there: where a ride begins, on which spot of the road to stop for a place, the tour, and riding to a place by itself.
import { W, $, say } from './app.js';
import { art, tip } from './icons.js';

// the nearest road to a point
function roadBy(x, y) {
  const r = W.roads;
  for (let m = 1; m < 12; m++) {
    let b = null;
    const c = 24;
    for (let i = -m; i <= m; i++)
      for (let j = -m; j <= m; j++)
        for (const [q, k] of r.cell.get((Math.floor(x / c) + i) * 4096 + Math.floor(y / c) + j) || []) {
          const h = r.seg(q, k, x, y);
          if (!b || h.d < b.d) b = h;
        }
    if (b && b.d < m * c) return b;
  }
  return r.near(r.list[0], x, y);
}
export function stopFor(p) {
  const s = W.place.STOP[p.id] || {},
    b = W.village.b.find(b => Math.hypot(b.x - p.x, b.y - p.y) < 1.5),
    [x, y] = s.at || (b ? [p.x + Math.sin(b.r) * (b.d / 2 + 5), p.y - Math.cos(b.r) * (b.d / 2 + 5)] : [p.x, p.y]),
    h = roadBy(x, y),
    o = W.roads.pos(h.r, h.s);
  return { x: o.x, y: o.y, id: p.id, r: h.r.id, s: h.s };
}
export const lookAt = i => W.place.STOP[i]?.look || [W.places[i].x, W.places[i].y];

// rides to these places one after the other; 'tour' = all that are worth seeing, the nearest first
export function autoTo(ids, text) {
  if (W.ride.up) return say('પહેલા નીચે ઊતરો', 'Climb down from the tank first');
  const L = W.foot.lift || W.foot.board;
  const tour = ids === 'tour';
  if (!L && tour && W.game.on) {
    // living here: to the next stop of the job
    const t = W.game.target();
    if (W.game.doh) return say('વારાફરતી', 'Milk her yourself: left hand, right hand, left hand');
    if (!t) return W.book.show('work');
    if (t.foot) {
      // in the yard, round the walls and posts
      if (!W.ride.goBy(t, () => setAuto(false))) return say(t.gu, t.en);
    } else W.ride.goTo([{ x: t.x, y: t.y }], () => setAuto(false));
    setAuto(true);
    return say(t.gu, t.en);
  }
  if (tour) ids = W.place.tourFrom(W.ride.x);
  if (L && tour) {
    // with somebody on the back seat, or just getting on, take them where they want to go
    ids = [L.to.id];
    text = [L.to.gu + ' તરફ', 'Taking them to ' + L.to.en];
  }
  const A = ids.filter(i => W.places[i]).map(i => ({ ...stopFor(W.places[i]), wait: 5.5, look: lookAt(i), tilt: W.place.STOP[i]?.tilt || 0 }));
  W.ride.goTo(A, () => {
    setAuto(false);
    if (tour) W.talk.tell(['end']);
    if (tour || performance.now() - (W.foot.dropped || -1e9) > 9000) say(tour ? 'Tour finished' : 'We are here', 'Take over, or pick a place on the map');
  });
  W.ride.auto.at = t => {
    const p = W.places[t.id];
    p && say(p.gu, p.en, 4);
  };
  setAuto(true);
  text && say(...text);
}
export function setAuto(on) {
  document.body.classList.toggle('auto', on);
  $('auto').setAttribute('aria-pressed', on);
  const w = W.ride.mode === 'walk';
  const t = on ? (w ? 'I will walk' : 'I will ride') : w ? 'Walk for me' : 'Ride for me';
  if ($('auto').getAttribute('aria-label') !== t || !$('auto').querySelector('.tip')) {
    $('auto').setAttribute('aria-label', t);
    $('auto').innerHTML = art('auto') + tip(t);
  }
  if (!on) W.ride.auto = null;
}

// puts you at one of the starting points
export function begin(id) {
  const s = W.place.STARTS[(W.from = id)],
    walk = W.ride.mode === 'walk',
    [x, y] = walk ? s.walk : s.at,
    to = walk ? s.walkTo : s.to,
    h = roadBy(x, y);
  W.ride.toRoad(h.r.id, h.s, h.dx * (to[0] - x) + h.dy * (to[1] - y) >= 0 ? 1 : -1);
}
