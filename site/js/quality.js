// How much is drawn: one set of numbers for phones, one for computers, and what is taken away when a device cannot keep up.
import { W, store, touch } from './app.js';

const LOW = {
    dpr: 1.25,
    shadow: 1024,
    span: 38,
    tufts: 54,
    tuftSpan: 42,
    bits: 34,
    bitSpan: 18,
    treeNear: 46,
    treeMax: 20,
    treeFar: 1100,
    bushFar: 300,
    farPlants: 9000,
    shades: 60,
    cropFar: 420,
    houseNear: 96,
    roofs: [130, 600], // how far tanks and stair heads on roofs are drawn
    lifeRange: 110,
    crowdNear: 10,
    vehicles: [18, 60],
    people: 34,
    cars: 14,
    carFar: 420,
    fine: 32,
    parkRange: 60,
  },
  HIGH = {
    dpr: 1.75,
    shadow: 2048,
    span: 52,
    tufts: 76,
    tuftSpan: 54,
    bits: 58,
    bitSpan: 26,
    treeNear: 60,
    treeMax: 40,
    treeFar: 1700,
    bushFar: 520,
    farPlants: 20000,
    shades: 120,
    cropFar: 900,
    houseNear: 170,
    roofs: [230, 1300],
    lifeRange: 170,
    crowdNear: 26,
    vehicles: [42, 130],
    people: 70,
    cars: 24,
    carFar: 620,
    fine: 80,
    parkRange: 150,
  };
export const best = store.get('best', !touch), // people can change it in the settings
  q = best ? HIGH : LOW;

export function resize() {
  const w = innerWidth,
    h = innerHeight,
    c = W.cam;
  W.R.setPixelRatio(Math.min(devicePixelRatio || 1, q.dpr) * W.scale);
  W.R.setSize(w, h, false);
  c.aspect = w / h;
  c.updateProjectionMatrix();
}

// draws fewer pixels when the phone cannot keep up. If that does not help, it is the shapes: then fewer of them
let was = 0,
  slow = 0,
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
        return;
      }
    } else slow = 0;
  }
  if (frame > 24 && W.scale > 0.56) {
    was = frame;
    W.scale *= 0.85;
    resize();
  } else if (frame > 28 && !W.light) lighten();
  else {
    was = 0;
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
