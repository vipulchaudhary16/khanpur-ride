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
      [pick(['man', 'dada', 'woman']), rnd(-1.6, 1.6), b.d / 2 + 1.1, rnd(2.6, 3.6)],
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
    life.park('bike', ...loc(b, 3.4, b.d / 2 + 2.4), b.r + 2.9, 2);
    life.park('bike', ...loc(b, 4.6, b.d / 2 + 2.1), b.r + 2.7, 4);
  }
  // the shopkeeper, two customers and one more by the wall; motorbikes and a jeep stand where they really did
  for (const b of bl('vijay')) {
    const d = b.d / 2;
    life.wait(b, [
      ['man', -3.4, d - 1.7, 0.2],
      ['man', -2.9, d + 0.4, 3.3],
      ['kid', -3.9, d + 0.7, 2.9],
      ['dada', 2.2, d + 1.1, 0.5],
    ]);
    life.park('bike', ...loc(b, 1.4, d + 1.5), b.r + 1.2, 0);
    life.park('bike', ...loc(b, 7.1, d - 1.2), b.r + 0.5, 3);
    life.park('jeep', ...loc(b, -14, d + 1.7), b.r + 1.45, 0);
  }
  for (const b of bl('home')) {
    life.park('tractor', ...loc(b, 10.6, 5.2), b.r + 0.4, 0);
    life.park('scooter', ...loc(b, -8.4, 2.6), b.r + 1.9, 0);
  }
  // goats on the farm track, cows and buffaloes on their own way
  life.shepherd(R.farm, rnd(120, 200), 20);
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
    [-318, 330],
    [-560, 50],
    [-520, 78],
    [250, 300],
    [-640, 30],
    [330, -120],
    [-345, 276],
  ])
    life.peacock(x, y);
}
