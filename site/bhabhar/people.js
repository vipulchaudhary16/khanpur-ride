// Who stands around the landmarks of Bhabhar and Sanva, and what is parked there. Everybody at ordinary doors, in the streets and on
// the roads comes from js/life.js. life.put(who, x, y, turned, how), life.park(what, x, y, turned, colour); loc(b, right, forward) = a point at a building.
import { rnd, pick } from '../js/core.js';

export function people(life, data) {
  const { loc } = life,
    bl = t => data.b.filter(b => b.t === t);
  for (const te of bl('derasar'))
    life.wait(te, [
      ['woman', -4, te.d / 2 + 2, 3],
      ['woman', -3.1, te.d / 2 + 2.5, 3.3],
      ['man', 3.6, te.d / 2 + 1.9, 2.9],
      ['dada', 5, te.d / 2 + 2.6, 0.4],
    ]);
  for (const s of bl('sch').slice(0, 7)) {
    const [ox, oy] = loc(s, 0, s.d / 2 + 11);
    if (!life.roads.at(ox, oy)) for (let i = 0; i < 6; i++) life.runner('kid', ox, oy, 2.6 + (i % 3) * 1.3, i);
    for (let i = 0; i < 4; i++) {
      const [x, y] = loc(s, -3 + i * 1.6, s.d / 2 + 3.4 + (i % 2) * 0.6);
      life.put('kid', x, y, s.r + rnd(-2, 2), 'stand');
    }
  }
  for (const m of bl('mandali')) {
    // morning and evening milk: cans on the ledge, a line at the window
    life.wait(m, [
      ['man', -1.4, m.d / 2 + 1.5, 3.1],
      ['woman', -0.5, m.d / 2 + 2.3, 3.0],
      ['dada', 0.5, m.d / 2 + 3.0, 3.4],
      ['woman', 1.5, m.d / 2 + 3.6, 3.2],
      ['man', 3.4, m.d / 2 + 2.2, 4.4],
    ]);
    for (const [i, x] of [-4.2, -3.2].entries()) life.park(i ? 'scooter' : 'bike', ...loc(m, x, m.d / 2 + 2.4), m.r + 1.1, i + 3);
  }
  for (const g of bl('govt'))
    life.wait(g, [
      ['man', -2.2, g.d / 2 + 2.4, 2.6],
      ['dada', -1.2, g.d / 2 + 3, 5.6],
      ['woman', 3, g.d / 2 + 2.2, 3.1],
    ]);
  for (const b of bl('busst')) {
    const d = b.d / 2;
    for (let i = 0; i < 10; i++) {
      const x = -b.w / 2 + 1.8 + (i * (b.w - 3.6)) / 9;
      i % 3 === 1
        ? life.put('dada', ...loc(b, x, -d + 4.9), b.r + rnd(-0.4, 0.4), 'sit', { up: 0.37 })
        : life.put(pick(['man', 'woman', 'man', 'kid']), ...loc(b, x, d - 1 + rnd(-0.6, 0.5)), b.r + rnd(-0.8, 0.8), 'stand', { up: 0.32 });
    }
    for (const [i, x] of [-12.4, -2.6, 7.4].entries()) life.park('bus', ...loc(b, x, d + 6.3), b.r + Math.PI, i);
    for (const [i, x] of [-17.5, -15.6, -19.4, 17.6].entries()) life.park(i === 2 ? 'chhakdo' : 'rick', ...loc(b, x, d + 10 + i * 0.4), b.r + 0.15, i);
  }
  for (const b of bl('station')) {
    const d = b.d / 2;
    for (let i = 0; i < 9; i++) {
      const x = i === 4 ? 2.5 : -b.w / 2 + 2 + (i * (b.w - 4)) / 8; // not in the way through
      life.put(pick(['man', 'woman', 'dada', 'man', 'kid']), ...loc(b, x, i % 2 ? -d - 4.6 : d + 1.6), b.r + (i % 2 ? Math.PI : 0) + rnd(-0.6, 0.6), 'stand', {
        up: i % 2 ? 0.66 : 0.6,
      });
    }
    for (let i = 0; i < 4; i++) life.park(i === 2 ? 'chhakdo' : 'rick', ...loc(b, -15 + i * 2.3, d + 9), b.r + Math.PI + 0.1, i);
    for (let i = 0; i < 5; i++) life.park(i % 2 ? 'scooter' : 'bike', ...loc(b, 9 + i * 0.9, d + 6.4), b.r + 0.1, i);
  }
  for (const b of bl('pump')) {
    life.wait(b, [
      ['man', -1, 0.6, 1.6],
      ['man', 5, 2.4, 4.6],
      ['man', -5.4, -4.6, 0.4],
    ]);
    life.park('bike', ...loc(b, 0.5, 1.4), b.r + 0.05, 1);
    life.park('truck', ...loc(b, 6.4, 1), b.r + Math.PI, 0);
  }
  for (const b of bl('cowcirc')) {
    // the white cow under the roof
    life.put('cow', b.x, b.y, -2.18, 'stand', { up: 1.94, s: 0.98, rate: 0, ph: 0, statue: 1 });
    for (const [x, y, a] of [
      [-803.2, 261.4, 1.2],
      [-802.4, 260.2, 4.2],
      [-805.4, 250.6, 2.2],
      [-797.4, 257.4, 5],
    ])
      life.put(pick(['man', 'man', 'dada']), x, y, a, 'stand');
    life.put('woman', -804.6, 241.4, 1.9, 'stand');
    life.put('kid', -805.2, 240.6, 1.6, 'stand');
  }
  // the shelter: women and old men with their bags, waiting for a van
  for (const b of bl('vishram'))
    life.wait(b, [
      ['woman', -2.9, -b.d / 2 + 1.75, 0.2, 'sit', 0.9],
      ['woman', -2.2, -b.d / 2 + 1.75, -0.3, 'sit', 0.9],
      ['dada', 0.3, -b.d / 2 + 1.75, 0.1, 'sit', 0.9],
      ['woman', 2.6, -b.d / 2 + 1.75, 0.3, 'sit', 0.9],
      ['man', 1.4, b.d / 2 + 1.2, 0.4],
      ['woman', -1.6, b.d / 2 + 1.5, -0.5],
    ]);
  // goats on the field track west of Sanva
  life.shepherd(life.roads.by.r19, 90, 18);
  for (const [x, y] of [
    [-6400, -560],
    [-6720, -700],
    [-6250, -1330],
    [-5300, -980],
    [-3000, 560],
    [-560, -820],
    [1200, 200],
  ])
    life.peacock(x, y);
}
