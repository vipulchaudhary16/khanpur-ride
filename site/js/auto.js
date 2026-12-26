// Auto-rickshaw and chhakdo (the three-wheeler with a motorcycle's front), drawn from simple shapes: +z forward, +x left, metres.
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
