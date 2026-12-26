// Auto-rickshaw, chhakdo (the three-wheeler with a motorcycle's front), small van and pickup, drawn from simple shapes: +z forward,
// +x left, metres.
import { THREE } from './core.js';
import { Part } from './bullet.js';
const { Vector3: V3, Matrix4 } = THREE;
const v = (x, y, z) => new V3(x, y, z);
// colour, roughness, metal, light (1 = head lamp, 2 = tail lamp), whose paint
const BODY = [[255, 255, 255], 86, 40, 0, 1],
  HOOD = [[255, 255, 255], 205, 0, 0, 2],
  BLACK = [[26, 26, 28], 190, 0, 0],
  RUBBER = [[27, 27, 28], 228, 0, 0],
  STEEL = [[196, 198, 202], 90, 170, 0],
  IRON = [[70, 70, 74], 170, 60, 0],
  GLASS = [[84, 104, 112], 24, 60, 0],
  SEAT = [[112, 34, 30], 170, 0, 0],
  LENS = [[250, 247, 236], 30, 20, 1],
  TAIL = [[176, 20, 16], 60, 0, 2],
  AMBER = [[224, 122, 26], 70, 0, 0],
  PLATE = [[244, 214, 70], 150, 0, 0],
  WOOD = [[150, 112, 74], 220, 0, 0],
  GOLDEN = [[236, 184, 60], 110, 40, 0],
  WHITE = [[238, 236, 228], 150, 0, 0];

export const RICK = { front: [0, 0.21, 1.02, 0.21], rl: [0.55, 0.21, -0.86, 0.21], rr: [-0.55, 0.21, -0.86, 0.21] },
  CHHAKDO = { front: [0, 0.31, 1.42, 0.31], rl: [0.62, 0.27, -0.8, 0.27], rr: [-0.62, 0.27, -0.8, 0.27] };
const four = (x, r, front, rear) => ({ fl: [x, r, front, r], fr: [-x, r, front, r], rl: [x, r, rear, r], rr: [-x, r, rear, r] });
export const VAN = four(0.665, 0.29, 1.2, -1.13),
  PICKUP = four(0.725, 0.345, 1.66, -1.42);

function wheel([x, y, z, r], w, hub) {
  const p = new Part(),
    k = r * 0.27;
  p.add(
    new THREE.TorusGeometry(r - k, k, 8, 22),
    RUBBER,
    new Matrix4()
      .makeRotationY(Math.PI / 2)
      .premultiply(new Matrix4().makeScale(w, 1, 1))
      .setPosition(x, y, z),
  );
  p.turn(
    [
      [0, -k * w],
      [hub, -k * w * 0.9],
      [r - k * 1.7, -k * w * 0.35],
      [r - k * 1.7, k * w * 0.35],
      [hub, k * w * 0.9],
      [0, k * w],
    ],
    y,
    z,
    STEEL,
    16,
    x,
  );
  return p.done();
}

export function rickGeo() {
  const p = new Part(),
    [, fy, fz] = RICK.front;
  // floor, nose and the low front half
  p.box(0, 0.3, -0.05, 1.14, 0.06, 2.0, IRON);
  p.loft(
    [
      [0.52, 0.62, 0.56, 0.34, 0.3, 5],
      [0.74, 0.63, 0.545, 0.35, 0.29, 4.4],
      [0.94, 0.645, 0.49, 0.345, 0.25, 3.6],
      [1.12, 0.65, 0.37, 0.31, 0.2, 3],
      [1.23, 0.65, 0.2, 0.2, 0.13, 2.5],
      [1.26, 0.65, 0.05, 0.06, 0.05, 2],
    ],
    BODY,
    14,
    24,
  );
  p.guard(fy, fz, 0.27, 0.105, 2, 178, BODY, false);
  p.bar(v(0, fy, fz), v(0, 0.7, 0.86), 0.035, IRON);
  // windscreen, leaning back, in a black frame
  const a = [0.99, 0.86],
    b = [1.56, 0.6],
    tilt = -Math.atan2(a[1] - b[1], b[0] - a[0]);
  p.box(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.96, Math.hypot(b[0] - a[0], a[1] - b[1]), 0.012, GLASS, tilt);
  for (const s of [-1, 1]) {
    p.bar(v(s * 0.5, a[0] - 0.03, a[1] + 0.01), v(s * 0.5, b[0] + 0.02, b[1]), 0.022, BLACK);
    // sill below the driver's opening, and the posts of the hood
    p.box(s * 0.57, 0.46, 0.2, 0.05, 0.3, 0.7, BODY);
    p.bar(v(s * 0.575, 0.6, 0.55), v(s * 0.53, 1.58, 0.56), 0.018, BLACK);
    p.bar(v(s * 0.6, 0.6, -0.2), v(s * 0.575, 1.6, -0.24), 0.02, BLACK);
    p.bar(v(s * 0.6, 0.98, -0.2), v(s * 0.6, 0.98, -0.52), 0.015, STEEL);
    p.box(s * 0.6, 0.5, -0.45, 0.04, 0.36, 0.5, BODY);
    p.ball(s * 0.36, 0.9, 1.06, 0.036, AMBER, 1, 1, 0.6, 8);
    p.box(s * 0.5, 0.74, -1.335, 0.1, 0.13, 0.03, TAIL);
    p.bar(v(s * 0.5, 1.18, 0.78), v(s * 0.68, 1.24, 0.82), 0.008, BLACK);
    p.box(s * 0.7, 1.26, 0.82, 0.1, 0.13, 0.02, BLACK);
  }
  p.bar(v(-0.5, a[0] - 0.03, a[1] + 0.01), v(0.5, a[0] - 0.03, a[1] + 0.01), 0.022, BLACK);
  p.bar(v(0.05, 1.03, 0.862), v(0.3, 1.3, 0.735), 0.006, BLACK);
  // rear: a closed box with the engine under the seat
  p.loft(
    [
      [-0.62, 0.66, 0.61, 0.33, 0.32, 7],
      [-0.9, 0.66, 0.625, 0.34, 0.3, 7],
      [-1.2, 0.68, 0.61, 0.33, 0.24, 6],
      [-1.33, 0.7, 0.55, 0.28, 0.18, 5],
    ],
    BODY,
    8,
    24,
  );
  p.box(0, 0.42, -1.33, 0.7, 0.16, 0.03, BLACK);
  p.box(0, 0.6, -1.35, 0.3, 0.12, 0.012, PLATE);
  p.box(0, 0.36, -1.38, 1.0, 0.05, 0.05, STEEL);
  // hood: canvas over hoops, closed at the back with a small window
  p.loft(
    [
      [0.7, 1.585, 0.5, 0.045, 0.03, 3],
      [0.55, 1.6, 0.56, 0.075, 0.05, 4],
      [0.1, 1.61, 0.595, 0.1, 0.05, 4.5],
      [-0.5, 1.61, 0.61, 0.11, 0.05, 4.5],
      [-1.05, 1.59, 0.61, 0.1, 0.06, 4.5],
      [-1.24, 1.54, 0.59, 0.07, 0.06, 4],
    ],
    HOOD,
    16,
    24,
  );
  p.loft(
    [
      [-0.98, 1.27, 0.612, 0.3, 0.29, 9],
      [-1.13, 1.27, 0.61, 0.3, 0.29, 8],
      [-1.25, 1.26, 0.585, 0.28, 0.27, 6],
    ],
    HOOD,
    4,
    24,
  );
  p.box(0, 1.3, -1.255, 0.46, 0.2, 0.012, GLASS);
  for (const s of [-1, 1]) p.box(s * 0.592, 1.27, -0.84, 0.014, 0.58, 0.32, HOOD);
  // seats, handlebar and lamp
  p.box(0, 0.68, -0.66, 1.08, 0.13, 0.46, SEAT);
  p.box(0, 1.0, -0.95, 1.08, 0.52, 0.1, SEAT, -0.14);
  p.box(0, 0.66, 0.1, 0.56, 0.1, 0.3, SEAT);
  p.box(0, 0.46, 0.1, 0.5, 0.32, 0.26, IRON);
  p.bar(v(0, 0.6, 0.62), v(0, 1.0, 0.5), 0.03, BLACK);
  p.bar(v(-0.3, 1.02, 0.46), v(0.3, 1.02, 0.46), 0.017, STEEL);
  p.ball(0, 0.9, 1.16, 0.088, STEEL, 1, 1, 0.9, 14);
  p.ball(0, 0.9, 1.19, 0.078, LENS, 1, 1, 0.8, 14);
  p.box(0, 1.665, 0.5, 0.34, 0.09, 0.05, GOLDEN);
  return { body: p.done(), front: wheel(RICK.front, 1.15, 0.05), rl: wheel(RICK.rl, 1.25, 0.07), rr: wheel(RICK.rr, 1.25, 0.07) };
}

export function chhakdoGeo() {
  const p = new Part(),
    [, fy, fz] = CHHAKDO.front;
  // motorcycle half: fork, lamp, tank, engine
  for (const s of [-1, 1]) {
    p.bar(v(s * 0.09, fy, fz), v(s * 0.09, 0.98, 1.08), 0.024, STEEL);
    p.bar(v(s * 0.09, 1.0, 1.08), v(s * 0.4, 1.08, 0.86), 0.014, STEEL);
    p.bar(v(s * 0.36, 1.07, 0.88), v(s * 0.46, 1.06, 0.78), 0.02, BLACK);
    p.ball(s * 0.2, 0.92, 1.18, 0.034, AMBER, 1, 1, 1, 8);
    p.bar(v(s * 0.06, 0.36, 0.95), v(s * 0.5, 0.42, -0.1), 0.028, IRON);
    p.box(s * 0.24, 0.4, 0.62, 0.22, 0.03, 0.1, IRON);
  }
  p.guard(fy, fz, 0.365, 0.075, 15, 175, BODY, false);
  p.ball(0, 0.94, 1.2, 0.1, STEEL, 1, 1, 0.9, 16);
  p.ball(0, 0.94, 1.235, 0.088, LENS, 1, 1, 0.8, 16);
  p.loft(
    [
      [1.0, 0.82, 0.04, 0.04, 0.04, 2.2],
      [0.94, 0.83, 0.12, 0.09, 0.08, 2.4],
      [0.78, 0.835, 0.15, 0.12, 0.1, 2.5],
      [0.6, 0.82, 0.12, 0.08, 0.08, 2.5],
      [0.5, 0.8, 0.05, 0.03, 0.03, 2],
    ],
    BODY,
    12,
    18,
  );
  p.box(0, 0.5, 0.74, 0.2, 0.34, 0.34, IRON);
  p.box(0, 0.78, 0.34, 0.36, 0.09, 0.44, BLACK);
  // painted board behind the driver and the tray with rails
  p.box(0, 0.56, -0.62, 1.42, 0.07, 1.72, WOOD);
  for (const s of [-1, 1]) {
    p.box(s * 0.71, 0.68, -0.62, 0.035, 0.24, 1.74, BODY);
    p.box(s * 0.732, 0.68, -0.62, 0.006, 0.05, 1.7, GOLDEN);
    for (const z of [0.22, -0.62, -1.46]) p.bar(v(s * 0.71, 0.6, z), v(s * 0.71, 1.12, z), 0.018, STEEL);
    p.bar(v(s * 0.71, 1.12, 0.22), v(s * 0.71, 1.12, -1.46), 0.018, STEEL);
    p.box(s * 0.5, 0.62, -1.51, 0.12, 0.09, 0.03, TAIL);
    p.guard(CHHAKDO.rl[1], CHHAKDO.rl[2], 0.33, 0.001, 0, 1, BODY, false);
    p.box(s * 0.62, 0.52, -0.8, 0.2, 0.03, 0.72, BODY);
  }
  p.box(0, 0.68, 0.24, 1.42, 0.24, 0.035, BODY);
  p.box(0, 0.7, 0.262, 1.1, 0.09, 0.006, GOLDEN);
  p.box(0, 0.68, -1.48, 1.42, 0.24, 0.035, BODY);
  p.box(0, 0.7, -1.502, 1.0, 0.1, 0.006, WHITE);
  p.bar(v(-0.71, 1.12, 0.22), v(0.71, 1.12, 0.22), 0.018, STEEL);
  p.box(0, 0.46, -1.5, 0.3, 0.11, 0.012, PLATE);
  p.bar(v(-0.6, 0.27, -0.8), v(0.6, 0.27, -0.8), 0.03, IRON);
  return { body: p.done(), front: wheel(CHHAKDO.front, 0.85, 0.05), rl: wheel(CHHAKDO.rl, 1.15, 0.08), rr: wheel(CHHAKDO.rr, 1.15, 0.08) };
}

// a flat pane on the side of a vehicle; pts: [z, y] round its edge
const pane = (p, x, pts, t) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      pts.flatMap(([z, y]) => [x, y, z]),
      3,
    ),
  );
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      pts.flatMap(() => [Math.sign(x), 0, 0]),
      3,
    ),
  );
  g.setIndex(pts.slice(2).flatMap((_, i) => [0, i + 1, i + 2]));
  p.add(g, t);
};
// what a van and a pickup have in common: dark arches, wheels, plates and mirrors
const running = (p, W, side) => {
  for (const [x, y, z, r] of Object.values(W))
    p.add(
      new THREE.CircleGeometry(r + 0.055, 14, -0.12, Math.PI + 0.24),
      BLACK,
      new Matrix4().makeRotationY((Math.sign(x) * Math.PI) / 2).setPosition(Math.sign(x) * side, y, z),
    );
  return Object.fromEntries(Object.entries(W).map(([k, w]) => [k, wheel(w, w[3] > 0.3 ? 1.2 : 1.05, 0.06)]));
};
// leaning windscreen between a low and a high edge, each [height, how far forward]
const screen = (p, a, b, w) =>
  p.box(0, (a[0] + b[0]) / 2 + 0.012, (a[1] + b[1]) / 2 + 0.014, w, Math.hypot(b[0] - a[0], a[1] - b[1]), 0.012, GLASS, -Math.atan2(a[1] - b[1], b[0] - a[0]));

export function vanGeo() {
  const p = new Part(),
    TRIM = [[52, 53, 56], 200, 0, 0];
  p.loft(
    [
      [1.84, 0.58, 0.56, 0.18, 0.18, 4],
      [1.79, 0.59, 0.67, 0.28, 0.27, 5],
      [1.55, 0.62, 0.715, 0.35, 0.33, 6],
      [1.18, 0.63, 0.735, 0.37, 0.34, 9],
      [-1.6, 0.63, 0.735, 0.37, 0.34, 9],
      [-1.77, 0.63, 0.715, 0.35, 0.32, 8],
      [-1.82, 0.63, 0.66, 0.3, 0.26, 6],
    ],
    BODY,
    18,
    28,
  );
  p.loft(
    [
      [1.17, 0.96, 0.64, 0.03, 0.06, 4],
      [0.98, 1.06, 0.665, 0.125, 0.16, 6],
      [0.72, 1.22, 0.67, 0.275, 0.3, 8],
      [0.56, 1.32, 0.67, 0.355, 0.38, 8],
      [0.38, 1.37, 0.67, 0.425, 0.4, 8],
      [-1.45, 1.37, 0.67, 0.43, 0.4, 8],
      [-1.71, 1.36, 0.655, 0.4, 0.38, 7],
      [-1.79, 1.34, 0.62, 0.33, 0.34, 6],
    ],
    BODY,
    20,
    28,
  );
  screen(p, [1.01, 1.15], [1.66, 0.6], 1.2);
  p.box(0, 1.36, -1.795, 1.06, 0.4, 0.012, GLASS, 0.06);
  for (const s of [-1, 1]) {
    const x = s * 0.682;
    pane(
      p,
      x,
      [
        [0.04, 1.03],
        [1.0, 1.03],
        [0.6, 1.53],
        [0.04, 1.53],
      ],
      GLASS,
    );
    pane(
      p,
      x,
      [
        [-0.84, 1.03],
        [-0.05, 1.03],
        [-0.05, 1.53],
        [-0.84, 1.53],
      ],
      GLASS,
    );
    pane(
      p,
      x,
      [
        [-1.6, 1.03],
        [-0.93, 1.03],
        [-0.93, 1.53],
        [-1.55, 1.53],
      ],
      GLASS,
    );
    // joints of the doors, the rail of the sliding one, sill and handles
    for (const z of [1.02, 0.0, -0.88]) p.box(s * 0.7355, 0.68, z, 0.004, 0.6, 0.014, TRIM);
    p.box(s * 0.7365, 0.93, -1.25, 0.006, 0.02, 0.72, TRIM);
    p.box(s * 0.735, 0.31, 0.02, 0.03, 0.07, 1.6, TRIM);
    for (const z of [0.12, -0.14]) p.box(s * 0.742, 0.86, z, 0.02, 0.03, 0.13, TRIM);
    p.ball(s * 0.49, 0.735, 1.825, 0.115, LENS, 1.15, 0.8, 0.42, 12);
    p.ball(s * 0.635, 0.72, 1.785, 0.055, AMBER, 0.7, 1, 0.7, 8);
    p.box(s * 0.62, 0.84, -1.8, 0.11, 0.3, 0.05, TAIL);
    p.box(s * 0.8, 1.08, 0.86, 0.13, 0.12, 0.06, TRIM);
  }
  p.box(0, 0.71, 1.832, 0.62, 0.05, 0.02, TRIM);
  p.box(0, 0.4, 1.8, 1.4, 0.19, 0.14, TRIM);
  p.box(0, 0.4, -1.8, 1.4, 0.17, 0.12, TRIM);
  p.box(0, 0.42, 1.875, 0.42, 0.1, 0.01, WHITE);
  p.box(0, 0.62, -1.862, 0.42, 0.1, 0.02, WHITE);
  p.box(0, 0.3, 0, 1.3, 0.1, 3.3, BLACK);
  const W = running(p, VAN, 0.7375);
  return { body: p.done(), ...W };
}

export function pickupGeo() {
  const p = new Part(),
    TRIM = [[48, 49, 52], 200, 0, 0];
  // bonnet and lower half of the cab
  p.loft(
    [
      [2.4, 0.78, 0.7, 0.2, 0.2, 6],
      [2.35, 0.79, 0.77, 0.29, 0.28, 8],
      [1.3, 0.81, 0.795, 0.31, 0.32, 10],
      [0.08, 0.81, 0.795, 0.31, 0.32, 10],
      [0.02, 0.81, 0.77, 0.29, 0.3, 8],
    ],
    BODY,
    14,
    28,
  );
  p.loft(
    [
      [1.27, 1.08, 0.68, 0.03, 0.06, 4],
      [1.1, 1.18, 0.705, 0.17, 0.16, 7],
      [0.9, 1.32, 0.71, 0.36, 0.3, 9],
      [0.74, 1.36, 0.71, 0.42, 0.34, 9],
      [0.12, 1.36, 0.71, 0.42, 0.34, 9],
      [0.03, 1.35, 0.69, 0.38, 0.32, 7],
    ],
    BODY,
    14,
    28,
  );
  screen(p, [1.12, 1.27], [1.68, 0.88], 1.28);
  p.box(0, 1.42, 0.004, 1.1, 0.34, 0.014, GLASS);
  p.box(0, 0.86, 2.41, 0.86, 0.24, 0.03, TRIM);
  for (let i = -3; i < 4; i++) p.box(i * 0.115, 0.86, 2.43, 0.03, 0.22, 0.012, STEEL);
  p.box(0, 0.52, 2.42, 1.62, 0.17, 0.13, BODY);
  p.box(0, 0.53, 2.49, 0.44, 0.11, 0.01, PLATE);
  for (const s of [-1, 1]) {
    pane(
      p,
      s * 0.724,
      [
        [0.14, 1.15],
        [1.08, 1.15],
        [0.84, 1.62],
        [0.14, 1.62],
      ],
      GLASS,
    );
    for (const z of [1.14, 0.1]) p.box(s * 0.796, 0.8, z, 0.004, 0.56, 0.014, TRIM);
    p.box(s * 0.802, 1.0, 0.24, 0.02, 0.03, 0.14, TRIM);
    p.box(s * 0.59, 0.87, 2.4, 0.22, 0.18, 0.05, LENS);
    p.box(s * 0.74, 0.87, 2.36, 0.06, 0.16, 0.08, AMBER);
    p.box(s * 0.89, 1.22, 1.06, 0.16, 0.18, 0.05, TRIM);
    p.bar(v(s * 0.72, 1.12, 1.08), v(s * 0.86, 1.2, 1.06), 0.012, TRIM);
    // tray: low sides, on them a frame of pipes for tall loads
    p.box(s * 0.815, 0.98, -1.2, 0.035, 0.42, 2.32, BODY);
    for (const z of [-0.1, -0.86, -1.6, -2.32]) p.bar(v(s * 0.815, 0.8, z), v(s * 0.815, 1.82, z), 0.02, STEEL);
    for (const y of [1.4, 1.82]) p.bar(v(s * 0.815, y, -0.1), v(s * 0.815, y, -2.32), 0.018, STEEL);
    p.box(s * 0.7, 0.68, -2.38, 0.14, 0.12, 0.03, TAIL);
    p.box(s * 0.72, 0.6, -1.42, 0.24, 0.03, 0.82, BLACK);
  }
  p.box(0, 0.76, -1.2, 1.62, 0.05, 2.34, WOOD);
  p.box(0, 0.98, -0.04, 1.63, 0.42, 0.035, BODY);
  p.box(0, 0.98, -2.36, 1.63, 0.42, 0.035, BODY);
  for (const y of [1.4, 1.82]) p.bar(v(-0.815, y, -0.1), v(0.815, y, -0.1), 0.018, STEEL);
  p.box(0, 0.56, -0.9, 0.84, 0.16, 3.0, BLACK);
  p.box(0, 0.56, -2.4, 0.42, 0.1, 0.012, PLATE);
  p.bar(v(-0.7, 0.345, -1.42), v(0.7, 0.345, -1.42), 0.05, IRON);
  const W = running(p, PICKUP, 0.7985);
  return { body: p.done(), ...W };
}
