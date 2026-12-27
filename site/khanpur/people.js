// Who stands around the landmarks of Khanpur, and what is parked there. Everybody at ordinary doors, in the lanes and on the roads
// comes from js/life.js. life.wait(building, [[who, right, forward, turned], ...]); loc(building, right, forward) = a point at a building.
import { rnd, pick } from '../js/core.js';

export function people(life, data) {
  const { loc } = life,
    R = life.roads.by,
    bl = t => data.b.filter(b => b.t === t);
  // the square: elders on the ground round the banyan
  for (const { x, y } of bl('banyan'))
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + 0.2;
      if (i % 4 !== 3) life.put(i % 3 ? 'dada' : 'man', x + Math.sin(a) * 2.95, y - Math.cos(a) * 2.95, a, 'sit');
    }
  for (const b of bl('parlour'))
    life.wait(b, [
      [pick(['man', 'dada', 'woman']), rnd(-1.2, 1.2), b.d / 2 - 0.5, rnd(2.6, 3.6)],
      ['man', rnd(-1.8, 1.8), b.d / 2 + 2.1, rnd(-0.8, 0.8)],
    ]);
  for (const b of bl('goga'))
    life.wait(b, [
      ['dada', -2.1, b.d / 2 + 2.2, 3],
      ['woman', 2.3, b.d / 2 + 2.7, 3.2],
    ]);
  for (const b of bl('school')) {
    for (let i = 0; i < 12; i++) life.runner('kid', ...loc(b, 10, 2), 3 + (i % 4) * 1.3, i);
    life.wait(
      b,
      [0, 1, 2, 3, 4].map(i => ['kid', -13 + i * 1.2, 8.4 + (i % 2) * 0.6, rnd(-2, 2)]),
    );
  }
  for (const b of bl('dairy')) {
    life.wait(
      b,
      [0, 1, 2, 3].map(i => [i % 2 ? 'man' : 'woman', -3.6 + (i % 2) * 0.6, b.d / 2 + 1.3 + i * 0.8, Math.PI]),
    );
  }
  // the shopkeeper, two customers and one more by the wall
  for (const b of bl('vijay')) {
    const d = b.d / 2;
    life.wait(b, [
      ['man', -3.4, d - 1.7, 0.2, 'stand', 0, 1],
      ['man', -2.9, d + 0.4, 3.3],
      ['kid', -3.9, d + 0.7, 2.9],
      ['dada', 2.2, d + 1.1, 0.5],
    ]);
  }
  // men on the benches under the tree in the Chamunda temple's yard, one standing, and a woman at the shrine
  bl('bench').forEach((b, i) => {
    for (const x of [[-0.42, 0.4], [0.3], [-0.35]][i] || []) life.wait(b, [[x > 0.35 ? 'dada' : 'man', x, 0.02, rnd(-0.12, 0.12), 'sit']]);
  });
  for (const b of bl('chamunda'))
    life.wait(b, [
      ['man', 5.2, 10.4, 0.5],
      ['woman', 3.4, 2.5, Math.PI],
    ]);
  for (const b of bl('varando')) {
    // on the edge of the verandah, and a few inside in its shade
    const n = Math.max(3, Math.round(b.w / 2.75)),
      at = i => -b.w / 2 + 0.2 + ((b.w - 0.4) * (i + 0.5)) / n;
    for (const i of [1, 2, n - 2]) life.wait(b, [[pick(['dada', 'man', 'dada']), at(i) + rnd(-0.3, 0.3), b.d / 2 + 0.04, rnd(-0.25, 0.25), 'sit', 0.02]]);
    life.wait(b, [
      ['woman', at(0) + 0.3, 0.2, 1.4, 'stand', 0.42],
      ['woman', at(0) + 1.25, 0.3, -1.5, 'stand', 0.42],
    ]);
  }
  // motorbikes and a jeep where the Street View pictures show them; those at the two temples, the well and the dairy are guesses.
  // [building, right, before its front, turned, kind, colour]
  for (const [t, x, z, a, k, p] of [
    ['vijay', 1.4, 1.5, 1.2, 'bike', 0],
    ['vijay', 7.1, -1.2, 0.5, 'bike', 3],
    ['vijay', -14, 1.5, 1.45, 'jeep', 0],
    ['dwar', 3.9, -2.2, 0.5, 'bike', 1], // inside: the lane beside the gate stays free
    ['dwar', 5.0, -2.5, 1.0, 'bike', 4],
    ['dwar', 6.2, -2.1, 0.2, 'bike', 2],
    ['angan', 5.4, 2.6, 0.4, 'scooter', 1],
    ['angan', 6.7, 2.2, 0.7, 'bike', 3],
    ['kaman', 5.6, -5.6, 2.7, 'bike', 0],
    ['kaman', 7.0, -5.2, 2.9, 'bike', 2],
    ['bor', -3.4, 2.4, 0.9, 'bike', 4],
    ['dairy', 3.4, 2.4, 2.9, 'bike', 2],
    ['dairy', 4.6, 2.1, 2.7, 'bike', 4],
  ])
    for (const b of bl(t).slice(0, 1)) life.park(k, ...loc(b, x, b.d / 2 + z), b.r + a, p);
  // Vipul's house, x to the east and z towards the road
  for (const b of bl('home'))
    life.wait(b, [
      ['dada', -13.5, -5.55, 0.1, 'sit', 0.34], // on the cot in the verandah
      ['woman', -9.6, -2.9, Math.PI, 'stand', 0.05], // by the pots
      ['woman', 3.15, 1.2, 0.5, 'sit', -0.04],
      ['man', 6.7, 9.6, -2.3], // gives fodder at the round trough
      ['kid', -5.4, 3.0, 1.1],
    ]);
  // the yard by the road, in the axes of vado.js
  for (const b of bl('vado')) {
    life.park('scooter', ...loc(b, -14.3, -9.3), b.r + 3.25, 0);
    life.park('bike', ...loc(b, -13.0, -9.1), b.r + 3.3, 2);
    life.park('tractor', ...loc(b, -17.9, -5.4), b.r + 0.06, 0); // under the neems, its cloth roof is in vado.js
    life.park('jeep', ...loc(b, -43.4, -9.6), b.r + 1.9, 0);
    life.park('trolley', ...loc(b, -44.0, -13.6), b.r + 1.75, 0);
    life.runner('kid', ...loc(b, -19.4, -13.4), 1.7, 0);
    life.wait(b, [
      ['dog', -19.4, -2.7, 0.6],
      ['dada', -6.2, -8.15, 0, 'sit', 0.3], // on the cot in the verandah of the tiled house
    ]);
  }
  for (const b of bl('vahan')) life.park('tractor', ...loc(b, -1.6, 0.2), b.r + 0.05, 0);
  for (const b of bl('padoshi'))
    life.wait(b, [
      ['dada', -5.2, 3.95, 0, 'sit', 0.36],
      ['woman', 2.6, 6.4, 0.4],
    ]);
  // goats where the farm track runs between open fields, cows and buffaloes on their own way
  life.shepherd(R.farm, Math.min(rnd(690, 760), R.farm.len - 80), 20);
  for (const [road, s, k] of [
    ['app', 380, 'cow'],
    ['west', 130, 'cow'],
    ['main', 1330, 'cow'],
    ['south', 60, 'cow'],
    ['west', 240, 'buffalo'],
    ['west', 246, 'buffalo'],
    ['west', 252, 'buffalo'],
  ])
    life.walker(k, R[road], s, { speed: 0.55, lat: R[road].w / 2 + 0.4 });
  for (const [x, y] of [
    [-316, 322],
    [-1765, 262],
    [-1080, 200],
    [250, 300],
    [-1540, 262],
    [330, -120],
    [-345, 276],
  ])
    life.peacock(x, y);
}
