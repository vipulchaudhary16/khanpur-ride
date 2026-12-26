// How much is drawn: which of the four levels in look.js, how sharp the picture is, and what is taken away when a device cannot keep up.
import { THREE, FX } from './core.js';
import { ORDER, LEVELS, probe, choose, room } from './look.js';
import { W, Q, store, touch } from './app.js';

// pick = chosen in the settings, now = the level that is on, ms = how long one picture took, plain = without glow, soft corners and reflections
export const LV = { pick: 'auto', now: 'low' },
  q = {};
{
  const w = Q.get('q') || store.get('level', 'auto');
  if (ORDER.includes(w)) LV.pick = LV.now = w;
  else {
    const old = store.get('auto', null),
      me = [navigator.userAgent.length, Math.max(screen.width, screen.height), devicePixelRatio].join();
    if (old && old.me === me && ORDER.includes(old.k) && Date.now() - old.t < 30 * 864e5) LV.now = old.k;
    else {
      LV.probe = probe();
      LV.now = choose(LV.probe, touch);
      store.set('auto', { k: LV.now, me, t: Date.now() });
    }
  }
  Object.assign(q, LEVELS[LV.now]);
  FX.far = q.far > 0;
}

export function resize() {
  const w = innerWidth,
    h = innerHeight,
    c = W.cam;
  W.R.setPixelRatio(Math.min(devicePixelRatio || 1, q.dpr) * W.scale);
  W.R.setSize(w, h, false);
  const b = W.R.getDrawingBufferSize(new THREE.Vector2());
  W.post?.size(b.x, b.y);
  W.mirror?.size(b.x, b.y);
  c.aspect = w / h;
  c.updateProjectionMatrix();
}

// one level lower from the next visit on; `any` = also when the level was chosen by hand
export function less(any) {
  const k = ORDER[ORDER.indexOf(LV.now) - 1];
  if (!k) return;
  // top: a town needs more than a village, so a level that was too much in one of them is not tried again in the other
  if (LV.pick === 'auto') store.set('auto', { ...store.get('auto', {}), k, top: k, t: Date.now() });
  else if (any) store.set('level', k);
}
const least = () => (q.post ? 0.66 : 0.56);
// once, behind the first screen: how long does a real picture take here? Then lower the load at once if it is too much,
// or remember that this device could do the next level up
export function gauge(draw) {
  const g = W.R.getContext(),
    px = new Uint8Array(4),
    run = n => {
      const t = performance.now();
      for (let i = 0; i < n; i++) draw();
      g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); // waits until the chip is done
      return (performance.now() - t) / n;
    };
  let ms = run(1);
  if (ms < 45) ms = Math.min(run(4), run(4));
  LV.ms = ms;
  if (LV.pick !== 'auto') return;
  if (ms > 18) {
    if (q.post) LV.plain = true;
    W.scale = Math.min(1, Math.max(least(), Math.sqrt(14 / ms)));
    resize();
    less();
  } else if (room(LV.now, ms, W.scale, touch)) {
    const old = store.get('auto', {}),
      k = ORDER[ORDER.indexOf(LV.now) + 1];
    if (!old.top || ORDER.indexOf(k) <= ORDER.indexOf(old.top)) store.set('auto', { ...old, k, t: Date.now() });
  }
}

// draws fewer pixels when the phone cannot keep up. If that does not help, it is the shapes: then fewer of them
let was = 0,
  slow = 0,
  tired = 0,
  frame = 16, // how long a picture takes, in milliseconds
  count = 0;
// called for every picture that was drawn, s seconds after the one before
export function tune(s) {
  frame += (s * 1000 - frame) * 0.06;
  if (++count % 50 || count < 141) return;
  if (was) {
    if (frame > was * 0.94) {
      if (++slow > 1) {
        W.scale = Math.min(1, W.scale / 0.72);
        was = slow = 0;
        count = -1e9;
        if (!W.light) lighten();
        resize();
        less();
        return;
      }
    } else slow = 0;
  }
  if (frame > 24 && W.scale > least()) {
    if (q.post && !LV.plain && W.scale < 0.9 && LV.pick === 'auto') {
      LV.plain = true; // the glow, soft corners and reflections go first
      less();
      return;
    }
    was = frame;
    W.scale *= 0.85;
    resize();
  } else if (frame > 28 && !W.light) lighten();
  else {
    was = 0;
    if (frame > 25 && ++tired === 3) less(); // still slow: one level lower next time
    if (frame < 17.4 && W.scale < 1 && W.ups !== 3) {
      W.ups = (W.ups || 0) + 1;
      W.scale = Math.min(1, W.scale * 1.08);
      resize();
    }
  }
}
function lighten() {
  W.light = 1;
  W.dash.plainly();
  q.fine *= 0.62;
  q.houseNear *= 0.8;
  q.crowdNear *= 0.6;
  q.parkRange *= 0.75;
  q.people = Math.round(q.people * 0.7);
  q.cars = Math.round(q.cars * 0.8);
  was = slow = 0;
  count = 40; // looks again in a moment
}
