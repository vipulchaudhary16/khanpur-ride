// Draws the map from the same data as the world: the painted ground, water, roads, houses and the railway.
import { EXT } from './core.js';
import { outline } from './street.js';

const ROAD = {
    hwy: ['#f2b13c', '#7d4a12'],
    rural: ['#fff6df', '#6d5334'],
    village: ['#fff1d4', '#6d5334'],
    cc: ['#f3e6cc', '#7a6243'],
    lane: ['#e6cfa4', '#7a6243'],
    dirt: ['#dcbf92', ''],
  },
  ORDER = ['dirt', 'lane', 'cc', 'village', 'rural', 'hwy'];

export class Chart {
  // open = types of landmarks that are no buildings
  constructor(data, roads, houses, ground, open) {
    Object.assign(this, { data, roads, ground });
    this.rail = data.rail || [];
    this.list = [...roads.list].sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k));
    for (const r of this.list) {
      r.box = [1e9, 1e9, -1e9, -1e9];
      for (const p of r.p) {
        r.box[0] = Math.min(r.box[0], p[0]);
        r.box[1] = Math.min(r.box[1], p[1]);
        r.box[2] = Math.max(r.box[2], p[0]);
        r.box[3] = Math.max(r.box[3], p[1]);
      }
    }
    // roof colour in a few steps, so that houses of one colour are drawn together
    this.H = new Map();
    const put = (b, c) => {
      this.H.has(c) || this.H.set(c, []);
      this.H.get(c).push(b);
    };
    for (let i = 0; i < houses.n; i++) {
      const b = houses.get(i),
        o = outline(b).roof,
        c = o[0] > o[1] * 1.35 ? '#b86a45' : o[2] > o[0] * 1.02 ? '#8fa0ac' : b.t === 'shed' ? '#a8937b' : '#d8cdbb';
      put([b.x, b.y, b.r, b.w / 2, b.d / 2], c);
    }
    // the landmarks that have a name are red
    for (const b of data.b)
      if (!open.includes(b.t)) put([b.x, b.y, b.r, b.w / 2, b.d / 2], data.places.some(p => Math.hypot(p.x - b.x, p.y - b.y) < 1.5) ? '#c8472a' : '#d8cdbb');
  }
  // g = canvas context; cx, cy = middle in metres; sc = pixels per metre; w, h = size in pixels
  draw(g, cx, cy, sc, w, h) {
    const px = x => w / 2 + (x - cx) * sc,
      py = y => h / 2 - (y - cy) * sc,
      x0 = cx - w / 2 / sc,
      x1 = cx + w / 2 / sc,
      y0 = cy - h / 2 / sc,
      y1 = cy + h / 2 / sc,
      out = (b, m) => b[0] > x1 + m || b[2] < x0 - m || b[1] > y1 + m || b[3] < y0 - m;
    g.fillStyle = '#6d7443';
    g.fillRect(0, 0, w, h);
    g.imageSmoothingQuality = 'high';
    const G = this.ground,
      k = G.width / EXT.w,
      a = Math.max(x0, EXT.x0),
      b = Math.min(x1, EXT.x1),
      c = Math.max(y0, EXT.y0),
      d = Math.min(y1, EXT.y1);
    if (b > a && d > c) g.drawImage(G, (a - EXT.x0) * k, (EXT.y1 - d) * k, (b - a) * k, (d - c) * k, px(a), py(d), (b - a) * sc, (d - c) * sc);
    g.fillStyle = 'rgba(255,238,205,.16)';
    g.fillRect(0, 0, w, h);
    g.lineJoin = g.lineCap = 'round';
    const line = p => {
      g.beginPath();
      p.forEach((q, i) => (i ? g.lineTo(px(q[0]), py(q[1])) : g.moveTo(px(q[0]), py(q[1]))));
    };
    g.fillStyle = g.strokeStyle = '#2f6f86';
    for (const { p } of this.data.waters) {
      line(p);
      g.fill();
    }
    for (const { p, hw } of this.data.canals) {
      line(p);
      g.lineWidth = Math.max(2 * hw * sc, 1.6);
      g.stroke();
    }
    const path = r => {
      const step = sc < 0.12 ? 4 : sc < 0.3 ? 2 : 1,
        n = r.p.length;
      for (let i = 0; i < n + step - 1; i += step) {
        const q = r.p[Math.min(i, n - 1)];
        i ? g.lineTo(px(q[0]), py(q[1])) : g.moveTo(px(q[0]), py(q[1]));
      }
    };
    const show = this.list.filter(r => !out(r.box, 12) && !(sc < 0.12 && (r.k === 'cc' || r.k === 'lane')));
    const lanes = (pass, kinds) => {
      for (const K of kinds) {
        const [col, edge] = ROAD[K];
        if (!pass && (!edge || sc < 0.35)) continue;
        g.beginPath();
        let wd = 0;
        for (const r of show) {
          if (r.k !== K) continue;
          path(r);
          wd = Math.max(wd, r.w);
        }
        if (!wd) continue;
        const l = Math.max(wd * sc * (K === 'hwy' ? 1 : 0.9), K === 'hwy' ? 2.6 : K === 'rural' ? 1.7 : K === 'dirt' ? 0.8 : 1);
        g.lineWidth = pass ? l : l + 1.6;
        g.strokeStyle = pass ? col : edge;
        g.globalAlpha = K === 'dirt' ? 0.75 : 1;
        g.stroke();
        g.globalAlpha = 1;
      }
    };
    lanes(0, ORDER);
    lanes(1, ORDER);
    if (this.rail.length) {
      line(this.rail);
      g.lineWidth = Math.max(4 * sc, 2.6);
      g.strokeStyle = '#2b2320';
      g.stroke();
      g.setLineDash([Math.max(8 * sc, 4), Math.max(8 * sc, 4)]);
      g.lineWidth *= 0.55;
      g.strokeStyle = '#fff3dc';
      g.stroke();
      g.setLineDash([]);
    }
    if (sc > 0.09)
      for (const [col, L] of this.H) {
        g.beginPath();
        for (const [x, y, r, W, D] of L) {
          if (x < x0 - 30 || x > x1 + 30 || y < y0 - 30 || y > y1 + 30) continue;
          const c = Math.cos(r) * sc,
            s = Math.sin(r) * sc,
            X = px(x),
            Y = py(y);
          g.moveTo(X + W * c + D * s, Y - W * s + D * c);
          g.lineTo(X + W * c - D * s, Y - W * s - D * c);
          g.lineTo(X - W * c - D * s, Y + W * s - D * c);
          g.lineTo(X - W * c + D * s, Y + W * s + D * c);
        }
        g.fillStyle = col;
        g.fill();
        if (sc > 0.7) {
          g.lineWidth = 0.6;
          g.strokeStyle = 'rgba(40,22,12,.55)';
          g.stroke();
        }
      }
    return { px, py, w, h, sc };
  }
}
