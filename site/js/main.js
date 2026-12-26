// Starts everything, runs the frame loop and wires up the buttons.
import { THREE, U, EXT, H, img, json, layers, withAlpha, picture, noiseTexture, setRelief, progress, Sky, patch, FX } from './core.js';
import { buildVillage, archMaterial, Mesher, L } from './build.js';
import { buildSides } from './farm.js';
import { Khet, buildDrains } from './khet.js';
import { Ghar } from './ghar.js';
import { Sand } from './sand.js';
import { HG, Roads, buildLand, buildRoads, buildWater, buildCrops, buildPlants, buildPoles, buildGlow } from './world.js';
import { Life } from './life.js';
import { Rider, Solids, SPEC } from './ride.js';
import { Talk } from './talk.js';
import { BY, DO, ROW } from './keys.js';
import { Foot } from './foot.js';
import { Sound } from './sound.js';
import { Game, month, rs, unpack } from './game.js';
import { Book } from './book.js';
import { ORDER, LEVELS, probe, choose, Wide, Mirror, Post, room, stones } from './look.js';

const $ = i => document.getElementById(i),
  Q = new URLSearchParams(location.search),
  touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1,
  breathe = () => new Promise(r => setTimeout(r, 0));
const store = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem('khanpur.' + k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('khanpur.' + k, JSON.stringify(v));
    } catch {}
  },
};
// picture quality: chosen in settings, or by itself from what this device can do
const LV = { pick: 'auto', now: 'low' },
  q = {};
function level() {
  const w = Q.get('q') || store.get('level', 'auto');
  if (ORDER.includes(w)) {
    LV.pick = LV.now = w;
  } else {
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
let W = {};

async function boot() {
  level();
  progress.total = 22;
  progress.cb = p => {
    $('bar').style.width = 6 + p * 80 + '%';
  };
  const T = n => img('./tex/' + n),
    B = n => T((q.small ? 's/' : '') + n), // big pictures: weak phones load them at half size
    D = n => json('./data/' + n + '.json');
  const [surf, surfN, crop, cropA, leaf, leafA, far, farA, ground, mask, relief, sky, signs, village, plants, models, skyD, rects] = await Promise.all([
    B('surf.webp'),
    B('surf_n.webp'),
    B('crop.webp'),
    B('crop_a.webp'),
    B('leaf.webp'),
    B('leaf_a.webp'),
    T('far.webp'),
    T('far_a.webp'),
    B('ground.webp'),
    T('mask.png'),
    T('relief.png'),
    T('sky.webp'),
    T('signs.webp'),
    D('village'),
    D('plants'),
    D('models'),
    D('sky'),
    D('signs'),
  ]);
  const stage = async (t, p) => {
    $('say').textContent = t;
    $('bar').style.width = p + '%';
    await breathe();
  };
  await stage('Laying out the roads', 88);
  const R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !q.post, powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.CustomToneMapping; // see core.js
  R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = q.shadow > 0;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.info.autoReset = true;
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(60, 1, 0.12, 9000),
    an = Math.min(q.aniso, R.capabilities.getMaxAnisotropy()),
    F = q.small ? 256 : 512;
  U.uNoise.value = noiseTexture();
  U.tGround.value = picture(ground, { wrap: THREE.MirroredRepeatWrapping, aniso: an });
  const mk = picture(mask);
  mk.colorSpace = THREE.NoColorSpace;
  mk.minFilter = mk.magFilter = THREE.NearestFilter;
  mk.generateMipmaps = false;
  U.tMask.value = mk;
  setRelief(relief);
  U.tSurf.value = layers(surf, 24, F);
  U.tSurfN.value = layers(surfN, 24, q.normals, null, false, F);
  U.tCrop.value = layers(crop, 12, F, cropA);
  U.tSurf.value.anisotropy = an;
  U.tSurfN.value.anisotropy = U.tCrop.value.anisotropy = q.post ? an : 1;
  await breathe();
  const skyT = picture(sky),
    S = new Sky(scene, skyD, skyT, q.shadow),
    roads = new Roads(village.roads),
    land = buildLand(scene, !q.post, village.waters),
    rb = buildRoads(scene, roads, village.canals, !q.post);
  const ponds = buildWater(scene, village, rb.water);
  await stage('Building the houses', 91);
  const V = buildVillage(village, rects);
  await breathe();
  extras(V, village, roads, rects);
  const fineParts = [],
    lamps = buildPoles(scene, village, V, roads),
    arch = archMaterial();
  buildSides(scene, V, village, roads);
  buildDrains(V, village);
  for (const m of [...V.chunks.values(), rb.lining]) {
    const g = m.geometry();
    if (!g) continue;
    const o = new THREE.Mesh(g, arch);
    o.castShadow = o.receiveShadow = true;
    o.matrixAutoUpdate = false;
    if (m === rb.lining) {
      o.castShadow = false;
      o.frustumCulled = false;
    }
    o.name = 'arch';
    o.renderOrder = -4;
    scene.add(o);
    if (g.userData.fine) {
      const f = new THREE.Mesh(g.userData.fine, arch);
      f.receiveShadow = true;
      f.matrixAutoUpdate = false;
      f.name = 'fine';
      f.renderOrder = -4;
      f.userData.c = g.boundingSphere;
      scene.add(f);
      fineParts.push(f);
    }
  }
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(V.signs.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(V.signs.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(V.signs.T, 2));
    g.setIndex(V.signs.I);
    const t = picture(signs, { aniso: an }),
      m = new THREE.Mesh(
        g,
        patch(new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }), {
          key: 'sign',
          femit: 'totalEmissiveRadiance+=diffuseColor.rgb*uDusk*.22;',
        }),
      );
    m.receiveShadow = true;
    scene.add(m);
  }
  await stage('Planting fields and trees', 94);
  const cr = buildCrops(scene, village, roads, q);
  village.orchard = cr.orchard;
  const leafT = withAlpha(leaf, leafA),
    farT = withAlpha(far, farA);
  leafT.anisotropy = farT.anisotropy = an;
  await breathe();
  stones(scene, q, HG);
  const pl = buildPlants(scene, village, plants, leafT, farT, q, roads);
  await stage('Waking everyone up', 97);
  const env = environment(R, S),
    life = new Life(scene, village, models, roads, V, env.texture, q),
    khet = new Khet(scene, village, life, arch, q),
    ghar = new Ghar(scene, village, life, arch), // the home of the game
    solids = new Solids(V.solids, pl.trunks),
    ride = new Rider(scene, models, roads, solids, life, life.vmat, village.canals, V.feet.floors),
    sound = new Sound();
  life.settle(solids);
  fineParts.push(ghar.small);
  W = {
    R,
    scene,
    cam,
    S,
    roads,
    land,
    V,
    pl,
    life,
    ride,
    solids,
    khet,
    ghar,
    sound,
    village,
    lamps,
    env,
    fineParts,
    places: Object.fromEntries(village.places.map(p => [p.id, p])),
    hour: 9.1,
    play: false,
    q,
    scale: 1,
    LV,
  };
  W.talk = new Talk(sound, ride, say);
  W.foot = new Foot(scene, { talk: W.talk, homes: village.b, ride, life, roads, solids, sound, places: W.places, feet: V.feet, crowd: models.crowd, stopFor, say });
  W.foot.changed = shown;
  W.sand = new Sand(scene, { ride, foot: W.foot, sound, say });
  W.game = new Game({
    ride,
    life,
    roads,
    solids,
    sound,
    scene,
    village,
    touch,
    store,
    say,
    stopFor,
    setHour,
    mode,
    foot: W.foot,
    home: ghar,
    talk: W.talk,
    places: W.places,
    changed: shown,
    here: () => W.here(),
    show: (page, d) => W.play && W.book.show(page, d),
  });
  W.sand.fell = () => W.game.fell();
  W.book = new Book({ game: W.game, art, photo, sheet });
  ride.tread = (w, v) => (W.play || W.still) && sound.tread(w, v);
  // the bell that rings by itself at Goga Maharaj's temple swings too
  const gb = W.foot.bells.find(b => Math.hypot(b.x - W.places.goga?.x, -b.z - W.places.goga?.y) < 12);
  if (gb) sound.rung = d => W.foot.ring(gb, d, { x: gb.x - 1, y: -gb.z });
  window.KH = W;
  W.beam = buildGlow(scene, lamps, roads);
  {
    const walls = [];
    W.farParts = [];
    scene.traverse(o => {
      if (['crop', 'road', 'arch'].includes(o.name) && o.frustumCulled) {
        o.geometry.boundingSphere || o.geometry.computeBoundingSphere();
        W.farParts.push(o);
      }
      if (o.name === 'arch') walls.push(o.geometry);
      if (['arch', 'land', 'far', 'leaf', 'trunk'].includes(o.name) || o === S.dome || o.isLight) o.layers.enable(1); // seen in the water
    });
    W.wide = new Wide(R, walls, q.far, q.top);
    // the house was rebuilt: its shade too
    ghar.swapped = (a, b) => {
      for (const m of W.wide.scene.children) if (m.geometry === a) m.geometry = b;
      W.wide.x = 1e9;
    };
    if (q.post) W.post = new Post(R, q);
    if (q.mirror) W.mirror = new Mirror(R, scene, ponds, q.mirror);
  }
  W.draw = draw;
  ui();
  resize();
  addEventListener('resize', resize);
  W.now = !Q.get('h') && store.get('time', '') === 'now';
  setHour(W.now ? hourThere() : +(Q.get('h') || 9.1));
  ride.toRoad('nh', roads.near(roads.by.nh, 452, 1478).s, -1); // on the canal bridge, facing the turn to Khanpur
  ride.view = 0;
  if (Q.has('x')) {
    ride.place(+Q.get('x'), +Q.get('y'), +(Q.get('r') || 0));
    if (Q.has('m')) ride.setMode(Q.get('m'));
    if (Q.has('v')) ride.view = +Q.get('v');
  }
  const back = o => {
      if (!o || o.x === undefined) return;
      if (o.live && W.game.kept()) {
        view(o.v | 0);
        addEventListener('pointerdown', () => W.sound.start(), { once: true });
        return live(W.game.kept());
      }
      mode(o.m);
      ride.place(o.x, o.y, o.r);
      if (o.p) {
        ride.park = { ...o.p, road: null };
      }
      setHour(o.h);
      view(o.v | 0);
      if (o.play) {
        W.play = true;
        document.body.classList.add('play');
        $('intro').classList.add('gone');
        addEventListener('pointerdown', () => W.sound.start(), { once: true });
      }
    },
    now = (W.here = () => {
      // from the top of the tank you come back at its foot
      const { park: p, up } = ride,
        T = V.feet.tank,
        at = up ? { x: T.x, y: -T.z - 2 } : ride;
      return { x: at.x, y: at.y, r: ride.ry, m: ride.mode, h: W.hour, v: ride.view, play: W.play, p: p && { ...p, road: 0 } };
    });
  // reload and come back to the same spot
  W.again = () => {
    W.game.save();
    store.set('back', { ...now(), live: W.game.on, t: Date.now() });
    location.reload();
  };
  {
    const b = store.get('back', null);
    if (b && Date.now() - b.t < 20000) {
      store.set('back', null);
      back(b);
    }
  }
  $('view').addEventListener('webglcontextlost', e => {
    e.preventDefault();
    R.setAnimationLoop(null);
    const l = store.get('lost', 0);
    store.set('lost', Date.now());
    if (Date.now() - l > 60000) W.again();
    else if (LV.now !== 'low') {
      less(true);
      W.again();
    } else say('ફરી ખોલો', 'This phone ran short of memory. Close other apps and open the page again.', 60);
  });
  await stage('Ready', 100);
  if (!Q.has('still')) {
    R.setAnimationLoop(loop);
    setTimeout(() => $('load').classList.add('gone'), 250);
  } else {
    $('load').remove();
    $('intro').remove();
    document.body.classList.add('play');
    W.still = true;
  }
  W.ready = true;
  const sent = new URLSearchParams(location.hash.slice(1)).get('game');
  if (location.hash.startsWith('#try')) history.replaceState(null, '', location.pathname + location.search + (sent ? '#game=' + sent : '')); // see lost() in index.html
  if (sent && !W.play && !W.still) await got(sent);
  addEventListener('hashchange', () => location.hash.includes('game=') && location.reload());
}

function environment(R, S) {
  // small blurred copy of the sky for shiny paint
  const g = new THREE.PMREMGenerator(R),
    sc = new THREE.Scene(),
    d = S.dome.clone();
  sc.add(d);
  const f = new THREE.Mesh(new THREE.CircleGeometry(400, 24), new THREE.MeshBasicMaterial({ color: 0x8a7050 }));
  f.rotation.x = -Math.PI / 2;
  f.position.y = -2;
  sc.add(f);
  const o = {
    texture: null,
    make() {
      f.material.color.setRGB(0.3, 0.23, 0.16).multiplyScalar(Math.max(0.12, S.sun.intensity * S.dir.y * 0.25 + 0.3));
      const t = R.toneMapping;
      R.toneMapping = THREE.NoToneMapping;
      const n = g.fromScene(sc, 0.03, 0.1, 900);
      R.toneMapping = t;
      if (this.rt) this.rt.dispose();
      this.rt = n;
      this.texture = n.texture;
      if (W.life) W.life.vmat.envMap = n.texture;
    },
  };
  o.make();
  return o;
}

function extras(V, D, roads, rects) {
  // boards, milestones, bridge walls, platforms, well and trough
  const board = (id, x, y, ry, w, h, y0 = 1.5) => {
    const m = V.get(x, y),
      g = roads.ground(x, y).y;
    m.at(x, g, -y, ry);
    for (const s of [-1, 1]) m.pole([s * w * 0.38, -0.2, -0.062], [s * w * 0.38, y0 + h, -0.062], 0.035, L.flat, [120, 122, 126], 6);
    m.box(-w / 2 - 0.03, w / 2 + 0.03, y0 - 0.03, y0 + h + 0.03, -0.03, 0.0, L.flat, [110, 112, 116]);
    m.sub(0, 0, 0, 0, () => sign(V, rects[id], m, 0, y0 + h / 2, 0.012, w, h));
  };
  const P = {},
    by = roads.by,
    near = (r, s, side, d) => {
      roads.pos(by[r], s, P);
      return [P.x - P.dy * side * d, P.y + P.dx * side * d, Math.atan2(P.dx, -P.dy)];
    };
  const j = roads.near(by.main, 291, 367).s;
  let a = near('main', j - 70, 1, 4.6);
  board('road1', a[0], a[1], a[2] + Math.PI, 2.6, 1.07);
  a = near('main', j + 75, -1, 4.6);
  board('road0', a[0], a[1], a[2], 2.6, 1.07);
  a = near('main', j + 13, -1, 3.8); // at the corner, between the main road and the pan parlour
  board('name', a[0], a[1], a[2] + Math.PI, 1.7, 0.65);
  a = near('main', 27, 1, 5.2);
  board('name', a[0], a[1], a[2] + Math.PI, 1.9, 0.73);
  a = near('main', j + 40, -1, 4.8);
  board('kh08', a[0], a[1], a[2], 2.2, 0.56);
  a = near('app', 330, -1, 4.0);
  board('slogan0', a[0], a[1], a[2] + Math.PI, 2.6, 0.49, 1.2);
  for (const [r, s, id, side, f] of [
    ['main', 420, 'mile2', 1, 1],
    ['main', 1290, 'mile0', 1, 0],
    ['main', 2100, 'mile1', 1, 1],
    ['app', 120, 'mile2', 1, 1],
  ]) {
    const [x, y, ry] = near(r, s, side, by[r].w / 2 + 1.3),
      m = V.get(x, y),
      g = roads.ground(x, y).y;
    m.at(x, g, -y, ry + (f ? Math.PI : 0));
    m.box(-0.24, 0.24, -0.1, 0.62, -0.11, 0.11, L.plaster, [250, 246, 236]);
    m.lathe(
      [
        [0.24, 0.6],
        [0.22, 0.72],
        [0.15, 0.8],
        [0, 0.84],
      ],
      0,
      0,
      10,
      L.plaster,
      id === 'mile0' ? [240, 196, 25] : [224, 123, 40],
    );
    sign(V, rects[id], m, 0, 0.42, 0.115, 0.42, 0.36);
    m.sub(0, 0, 0, Math.PI, () => sign(V, rects[id], m, 0, 0.42, 0.115, 0.42, 0.36));
  }
  // the middle of the divided highway: striped kerbs near the turn to Khanpur, plain ones further off, dry earth between
  for (const r of roads.list)
    for (const [a, b] of r.med || []) {
      const mid = r.med.length > 1 ? (r.med[0][1] + r.med[1][0]) / 2 : 0;
      for (let s = a; s < b - 0.5; ) {
        const e = Math.min(s + 8, b),
          l = (e - s) / 2,
          h0 = (near(r.id, s, 1, 0), P.h),
          h1 = (near(r.id, e, 1, 0), P.h),
          [x, y] = near(r.id, s + l, 1, 0),
          h = (h0 + h1) / 2 + 0.03,
          up = (t, z) => z + ((h1 - h0) * t) / (2 * l), // follows the slope of the road
          m = V.get(x, y),
          far = Math.abs(s - mid) > 300,
          pair = s < mid ? [[236, 190, 40], [44, 42, 42]] : [[238, 234, 226], [44, 42, 42]],
          N = far ? 1 : Math.round((e - s) / 1.3);
        m.at(x, h, -y, Math.atan2(P.dy, P.dx));
        m.dust = false;
        for (let i = 0; i < N; i++) {
          const a = -l + (i * 2 * l) / N,
            b = a + (2 * l) / N,
            c = far ? [214, 206, 192] : pair[(i + Math.round(s / 8)) % 2],
            k = far ? L.concrete : L.plaster,
            [a0, b0, a1, b1] = [up(a, -0.12), up(b, -0.12), up(a, 0.27), up(b, 0.27)];
          m.quad([a, a0, 1.2], [b, b0, 1.2], [b, b1, 1.2], [a, a1, 1.2], k, c);
          m.quad([b, b0, -1.2], [a, a0, -1.2], [a, a1, -1.2], [b, b1, -1.2], k, c);
          m.quad([a, a1, 1.2], [b, b1, 1.2], [b, b1, 1], [a, a1, 1], k, c);
          m.quad([a, a1, -1], [b, b1, -1], [b, b1, -1.2], [a, a1, -1.2], k, c);
        }
        m.quad([-l, up(-l, 0.25), 1], [l, up(l, 0.25), 1], [l, up(l, 0.25), -1], [-l, up(-l, 0.25), -1], L.drygrass, [236, 220, 176]);
        m.dust = true;
        s = e;
      }
    }
  // bridges: a deck on piers with a low wall on both sides
  for (const r of roads.list)
    for (const [lo, hi] of r.br || []) {
      const e = r.w / 2 + 0.55,
        big = r.k === 'hwy',
        n = Math.max(1, Math.round((hi - lo) / 6)),
        l = (hi - lo) / n;
      for (let i = 0; i < n; i++) {
        const [x, y] = near(r.id, lo + (i + 0.5) * l, 1, 0),
          h = P.h,
          m = V.get(x, y);
        m.at(x, h, -y, Math.atan2(P.dy, P.dx));
        m.dust = false;
        m.box(-l / 2, l / 2, -0.95, -0.07, -e, e, L.concrete, [232, 228, 218], { skip: 't' });
        for (const s of [1, -1]) {
          const z = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
          m.box(-l / 2, l / 2, -0.5, 0.2, ...z(e - 0.12, e + 0.22), L.concrete, [240, 236, 226]);
          for (const q of [-l / 2, -l / 6, l / 6]) m.box(q - 0.12, q + 0.12, 0.2, 1.0, ...z(e - 0.05, e + 0.17), L.concrete, [240, 236, 226]);
          for (const g of [0.45, 0.86]) m.box(-l / 2, l / 2, g, g + 0.11, ...z(e, e + 0.12), L.concrete, r.med ? [240, 236, 226] : [248, 214, 90]);
        }
        if (i && i % 2 === 0) for (const q of r.med ? [-0.4, 0, 0.4] : big ? [-0.6, 0, 0.6] : [0]) m.box(-l / 2 - 0.45, -l / 2 + 0.45, -8, -0.95, q * r.w - 0.8, q * r.w + 0.8, L.concrete, [222, 218, 208]);
        m.dust = true;
      }
    }
  {
    const [x, y] = D.banyan,
      m = V.get(x, y),
      g = roads.ground(x, y).y;
    m.at(x, g, -y, 0);
    // no platform here: roots and trodden earth, a little higher than the square
    m.lathe(
      [
        [5.6, -0.25],
        [4.6, 0.12],
        [3.7, 0.36],
        [2.9, 0.5],
        [0, 0.62],
      ],
      0,
      0,
      26,
      L.mud,
      [206, 172, 136],
      { ao: h => 0.82 + 0.18 * Math.min(Math.max(h, 0) / 0.4, 1) },
    );
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 0.2,
        q = 2.2 + (i % 3) * 0.7;
      m.pole([Math.cos(a) * 0.5, 1.0, Math.sin(a) * 0.5], [Math.cos(a) * q, 0.42, Math.sin(a) * q], 0.13, L.bark, [214, 198, 178], 6);
    }
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = 1.6 + (i % 5) * 0.75,
        X = Math.cos(a) * r,
        Z = Math.sin(a) * r,
        h = 5.2 + (i % 4) * 0.7;
      m.pole([X * 1.05, h, Z * 1.05], [X, 0.3 + (i % 3) * 1.2, Z], 0.03 + (i % 4) * 0.012, L.bark, [255, 244, 230], 5);
    }
    V.solids.push({ x, z: -y, c: 1, s: 0, w: 2.55, d: 2.55 }, { x, z: -y, c: 0.7071, s: 0.7071, w: 2.55, d: 2.55 });
  }
  const spot = (r, s, side, d, f) => {
    const [x, y, ry] = near(r, s, side, d),
      m = V.get(x, y);
    m.at(x, roads.ground(x, y).y, -y, ry + (side > 0 ? -Math.PI / 2 : Math.PI / 2));
    f(m, x, y);
  }; // front looks at the road
  spot('bazaar', 17, 1, 5.6, m => {
    m.box(-2.6, 2.6, 0, 0.72, -0.7, 0.7, L.concrete, [240, 234, 222], { ao0: 0.6 });
    m.box(-2.4, 2.4, 0.5, 0.725, -0.5, 0.5, L.flat, [52, 70, 66]);
    m.pole([2.9, 0, -0.4], [2.9, 1.3, -0.4], 0.04, L.flat, [70, 110, 150]);
    m.pole([2.9, 1.25, -0.4], [2.45, 1.2, -0.2], 0.03, L.flat, [70, 110, 150]);
  }); // cattle trough
  spot('app', 34, -1, 6.2, m => {
    m.pole([-1.9, 0.5, 0], [1.9, 0.5, 0.3], 0.52, L.concrete, [226, 214, 196], 14);
    for (const s of [-1, 1])
      m.sub(s * 1.9, 0.5, 0.15 + s * 0.15, (s * Math.PI) / 2, () => {
        for (let i = 0; i < 14; i++) {
          const p = (k, q, z) => [Math.sin((k / 14) * 6.2832) * q, Math.cos((k / 14) * 6.2832) * q, z];
          m.tri([0, 0, -0.02], p(i + 1, 0.43, 0), p(i, 0.43, 0), L.flat, [34, 28, 24]);
          m.quad(p(i, 0.43, 0.01), p(i + 1, 0.43, 0.01), p(i + 1, 0.52, 0.01), p(i, 0.52, 0.01), L.flat, [196, 184, 166]);
        }
      });
  }); // the old concrete pipe by the turn
  spot('app', 604, 1, 4.6, m => {
    m.box(-0.9, 0.9, 0, 0.16, -0.9, 0.9, L.concrete, [236, 230, 218]);
    m.pole([0, 0.1, 0], [0, 1.05, 0], 0.09, L.flat, [62, 104, 128], 8);
    m.pole([0, 0.85, 0], [0, 0.78, 0.42], 0.045, L.flat, [62, 104, 128]);
    m.box(-0.12, 0.12, 1.0, 1.25, -0.16, 0.16, L.flat, [62, 104, 128]);
    m.pole([0, 1.2, -0.1], [0, 0.75, -0.95], 0.03, L.flat, [62, 104, 128]);
  }); // hand pump
}
const sign = (V, q, m, x, y, z, w, h) => {
  const S = V.signs,
    i = S.P.length / 3;
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    S.P.push(...m.w(x + (a * w) / 2, y + (b * h) / 2, z));
    S.N.push(m.s, 0, m.c);
    S.T.push(q[0] + (q[2] * (a + 1)) / 2, q[1] + (q[3] * (1 - b)) / 2);
  }
  S.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
};

/* ---------- frame loop ---------- */
let last = 0,
  ft = 16,
  fc = 0,
  slow = 0;
const F3 = new THREE.Vector3();
export function step(dt) {
  const { ride, life, S, cam, R, pl, land } = W;
  U.uTime.value += dt;
  if (W.play || W.still) ride.update(dt);
  else {
    ride.in.go = 0;
    ride.v = 0;
    ride.pose(dt);
  }
  W.foot.update(dt);
  W.sand.dust.update(dt);
  W.game.update(dt, !W.play || !!document.querySelector('.sheet.on'));
  {
    const b = W.beam,
      s = Math.sin(ride.ry),
      c = Math.cos(ride.ry);
    b.userData.pools.visible = U.uDusk.value > 0.02;
    b.visible = U.uDusk.value > 0.02 && ride.mode !== 'walk';
    b.position.set(ride.x + s * 9.2, ride.h + 0.07, -ride.y + c * 9.2);
    b.rotation.set(ride.pit, ride.ry, 0, 'YXZ');
  }
  const portrait = cam.aspect < 1;
  if (W.play || W.still) ride.camera(cam, dt, portrait);
  else orbit(dt, portrait);
  const e = { x: cam.position.x, y: -cam.position.z };
  const g = Math.max(H(e.x, e.y), ride.land(e.x, e.y).y) + 0.35;
  if (cam.position.y < g) cam.position.y = g;
  life.update(dt, W.play || W.still ? ride : e, {
    x: ride.x,
    y: ride.y,
    s: ride.s,
    v: Math.abs(ride.v),
    road: ride.road,
    lat: ride.latr,
    park: ride.park,
    own: ride.mode === 'walk' ? ride.park && [ride.park.m, ride.park.x, ride.park.h, ride.park.y, ride.park.ry] : [ride.mode, ride.x, ride.h, ride.y, ride.ry],
    avatar: W.play || W.still ? ride.avatar : null,
  });
  W.khet.update(dt, e, W.play || W.still ? ride : null, U.uNight.value.w < 0.95);
  if (cam.position.y > 80) pl.update(1e6, 1e6); // from high above the simple trees do
  else pl.update(e.x, e.y);
  land.update(cam.position);
  for (const f of W.fineParts) {
    const c = f.userData.c;
    f.visible = Math.hypot(c.center.x - cam.position.x, c.center.z - cam.position.z) - c.radius < q.fine;
  }
  // crops, roads and houses so far off that they are a line in the haze are left out, looked at again every 15 metres
  const all = cam.position.y > 80,
    F = W.farParts;
  if (F.all !== all || Math.hypot(F.x - cam.position.x, F.z - cam.position.z) > 15) {
    Object.assign(F, { all, x: cam.position.x, z: cam.position.z });
    for (const o of F) {
      const c = o.geometry.boundingSphere;
      o.visible = all || Math.hypot(c.center.x - F.x, c.center.z - F.z) - c.radius < q.treeFar;
    }
  }
  const d = cam.getWorldDirection(F3);
  U.uFocus.value.set(cam.position.x + d.x * q.tuftSpan * 0.34, 0, cam.position.z + d.z * q.tuftSpan * 0.34);
  if (ride.up && ride.up.top) S.follow(F3.set(W.foot.mid[0], W.foot.tank.y, -W.foot.mid[1]), 230);
  else S.follow(new THREE.Vector3(cam.position.x + d.x * q.span * 0.55, ride.h, cam.position.z + d.z * q.span * 0.55), q.span);
  pl.shade.material.uniforms.uK.value = Math.min(1, S.sun.intensity / 2) * (1 - U.uDusk.value * 0.8);
}
// everything that goes into one picture
function draw() {
  const { R, scene, cam, S, wide, mirror, post } = W;
  cam.updateMatrixWorld();
  wide.update(cam.position, S.dir);
  if (mirror && !LV.plain) mirror.update(cam);
  else U.uMirOn.value = 0;
  if (post) post.draw(scene, cam, S, LV.plain);
  else R.render(scene, cam);
}
function loop(t) {
  const raw = Math.min((t - last) / 1000, 0.25),
    dt = Math.min(raw, 0.05);
  last = t;
  if (document.hidden || W.R.getContext().isContextLost()) return;
  W.clock && tickClock(dt);
  step(dt);
  W.R.shadowMap.autoUpdate = q.skip < 2;
  if (q.skip > 1) W.R.shadowMap.needsUpdate = fc % 2 === 0;
  draw();
  hud(dt);
  W.sound.update(W.ride, W.life, U.uDusk.value, W.places, W.play);
  W.talk.update();
  ft += (raw * 1000 - ft) * 0.06;
  if (++fc % 50 === 0 && fc > 140) tune();
  if (!LV.seen) {
    LV.seen = t;
  } else if (LV.seen > 0 && (fc > 80 || (fc > 5 && t - LV.seen > 2500))) {
    LV.seen = -1;
    if (!W.play) gauge();
  }
}
// once, behind the first screen: how long does a real picture take here? Then lower the load at once if it is too much,
// or remember that this device could do the next level up
function gauge() {
  const g = W.R.getContext(),
    px = new Uint8Array(4),
    run = n => {
      const t = performance.now();
      for (let i = 0; i < n; i++) draw();
      g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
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
  } else if (room(LV.now, ms, W.scale, touch)) store.set('auto', { ...store.get('auto', {}), k: ORDER[ORDER.indexOf(LV.now) + 1], t: Date.now() });
}
const least = () => (q.post ? 0.66 : 0.56);
// draws fewer pixels when the phone cannot keep up, and goes back if that did not help
let was = 0,
  tired = 0;
function tune() {
  if (was) {
    if (ft > was * 0.94) {
      if (++slow > 1) {
        W.scale = Math.min(1, W.scale / 0.72);
        was = 0;
        fc = -1e9;
        resize();
        less();
        return;
      }
    } else slow = 0;
  }
  if (ft > 24 && W.scale > least()) {
    if (q.post && !LV.plain && W.scale < 0.9 && LV.pick === 'auto') {
      LV.plain = true; // the glow, soft corners and reflections go first
      less();
      return;
    }
    was = ft;
    W.scale *= 0.85;
    resize();
  } else {
    was = 0;
    if (ft > 25 && ++tired === 3) less(); // still slow: one level lower next time
    if (ft < 17.4 && W.scale < 1 && W.ups !== 3) {
      W.ups = (W.ups || 0) + 1;
      W.scale = Math.min(1, W.scale * 1.08);
      resize();
    }
  }
}
// one level lower from the next visit on; `any` = also when the level was chosen by hand
function less(any) {
  const k = ORDER[ORDER.indexOf(LV.now) - 1];
  if (!k) return;
  if (LV.pick === 'auto') store.set('auto', { ...store.get('auto', {}), k, t: Date.now() });
  else if (any) store.set('level', k);
}
function orbit(dt, portrait) {
  // slow look around the square behind the title
  const t = (W.ot = (W.ot || 0) + dt),
    c = W.places.chowk,
    a = 2.5 + t * 0.035,
    r = portrait ? 46 : 40,
    x = c.x + 4 + Math.sin(a) * r,
    y = c.y - 6 - Math.cos(a) * r;
  W.cam.fov = portrait ? 62 : 48;
  W.cam.up.set(0, 1, 0);
  W.cam.position.set(x, 13.5 + Math.sin(t * 0.11) * 2, -y);
  W.cam.lookAt(c.x - 8, portrait ? 4.5 : 5.2, -c.y + 8);
  W.cam.updateProjectionMatrix();
}
function resize() {
  const w = innerWidth,
    h = innerHeight,
    c = W.cam;
  W.R.setPixelRatio(Math.min(devicePixelRatio || 1, q.dpr) * W.scale);
  W.R.setSize(w, h, false);
  const b = W.R.getDrawingBufferSize(new THREE.Vector2());
  if (W.post) W.post.size(b.x, b.y);
  if (W.mirror) W.mirror.size(b.x, b.y);
  c.aspect = w / h;
  c.updateProjectionMatrix();
}
function setHour(h) {
  W.hour = ((h % 24) + 24) % 24;
  W.S.set(W.hour);
  W.R.toneMappingExposure = 1 + U.uNight.value.w * 0.5; // eyes get used to the dark
  if (Math.abs((W.eh || 0) - W.hour) > 0.25) {
    W.eh = W.hour;
    W.env.make();
  }
  const H12 = Math.floor(W.hour),
    m = Math.floor((W.hour - H12) * 60);
  $('clock').textContent = `${W.now ? 'In Khanpur now: ' : ''}${((H12 + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${H12 < 12 ? 'am' : 'pm'}`;
  if (+$('time').value !== W.hour) $('time').value = W.hour;
  $('now').setAttribute('aria-pressed', !!W.now);
  for (const b of document.querySelectorAll('[data-h]')) b.setAttribute('aria-pressed', !W.now && Math.abs(b.dataset.h - W.hour) < 0.02);
}
function tickClock(dt) {
  setHour(W.hour + (dt / 60) * (U.uNight.value.w > 0.9 ? 3 : 1)); // an hour a minute, and the night goes faster
}

/* ---------- buttons, map and messages ---------- */
const TOUR = ['shenal', 'parlour', 'goga', 'shiv', 'hanuman', 'school', 'dairy', 'naklang', 'vijay', 'chamunda', 'chowk', 'bapu', 'home'];
const STOP = {
  canal: ['nh', 440, 1476],
  shenal: ['main', 290, 426],
  parlour: ['main', 292, 374], // before the turn, the shop is straight ahead
  goga: ['app', 104, 266],
  sikotar: ['app', 57, 241],
  chowk: ['bazaar', -97, 116],
  hanuman: ['bazaar', -97.5, 121],
  shiv: ['shiv', -143, 197],
  dairy: ['bazaar', -91, 80],
  tank: ['naklang', -192, 134],
  school: ['bazaar', -96, 105],
  panch: ['gali', -101, 82],
  anganwadi: ['gali', -178, 72],
  vijay: ['bazaar', -77, 18],
  chamunda: ['east', -40.6, -4],
  sachiyar: ['bazaar', -80, -22],
  naklang: ['naklang', -283, 305.5],
  pond: ['west', -272, 3],
  bapu: ['bapu', -462, -120],
  home: ['farm', -1846, 322],
};
function stopFor(p) {
  const s = STOP[p.id],
    r = W.roads,
    [x, y] = s ? [s[1], s[2]] : [p.x, p.y];
  let best = null;
  for (const q of s ? [r.by[s[0]]] : r.list) {
    const h = r.near(q, x, y);
    if (!best || h.d < best.d) best = h;
  }
  const o = r.pos(best.r, best.s);
  return { x: o.x, y: o.y, id: p.id, r: best.r.id, s: best.s };
}
const lookAt = i => (i === 'school' ? [-126, 104] : i === 'canal' ? [405, 1330] : i === 'chowk' ? W.village.banyan : i === 'home' ? [-1812, 326] : i === 'pond' ? [-320, 110] : [W.places[i].x, W.places[i].y]);
let msgT = 0;
function say(big, small = '', t = 3.4) {
  $('msg').innerHTML = '';
  const a = document.createElement('b');
  a.textContent = big;
  $('msg').append(a);
  if (small) {
    const b = document.createElement('span');
    b.textContent = small;
    $('msg').append(b);
  }
  $('msg').classList.add('on');
  msgT = t;
}
function autoTo(ids, text) {
  if (W.ride.up) return say('પહેલા નીચે ઊતરો', 'Climb down from the tank first');
  const L = W.foot.lift || W.foot.board;
  if (!L && W.game.on && ids === TOUR) {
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
  if (L && ids === TOUR) {
    // with somebody on the back seat, or just getting on, take them where they want to go
    ids = [L.to.id];
    text = [L.to.gu + ' તરફ', 'Taking them to ' + L.to.en];
  }
  const A = ids.filter(i => W.places[i]).map(i => ({ ...stopFor(W.places[i]), wait: 5.5, look: lookAt(i) }));
  W.ride.goTo(A, () => {
    setAuto(false);
    if (ids === TOUR) W.talk.tell(['end']);
    if (ids === TOUR || performance.now() - (W.foot.dropped || -1e9) > 9000) say(ids === TOUR ? 'Tour finished' : 'We are here', 'Take over, or pick a place on the map');
  });
  W.ride.auto.at = t => {
    const p = W.places[t.id];
    p && say(p.gu, p.en, 4);
  };
  setAuto(true);
  text && say(...text);
}
function setAuto(on) {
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
// who sits on the seat and walks
const WHO = { boy: 'Boy', girl: 'Girl', uncle: 'Uncle' };
function who(w) {
  if (!WHO[w]) w = 'boy';
  W.ride.setWho(w);
  store.set('who', w);
  for (const b of document.querySelectorAll('[data-w]')) b.setAttribute('aria-pressed', b.dataset.w === w);
  for (const b of document.querySelectorAll('[data-m="walk"]')) b.innerHTML = photo('walk-' + w);
}
function mode(m) {
  if (m === 'walk' && W.foot.lift) W.foot.drop();
  W.ride.setMode(m);
  if (!W.game.on) store.set('mode', m);
  shown();
}
// the buttons that belong to how you travel now
function shown() {
  const m = W.ride.mode;
  if (W.foot.lift) W.foot.seat();
  document.body.dataset.mode = m;
  trip();
  for (const b of document.querySelectorAll('[data-m]')) {
    b.setAttribute('aria-pressed', b.dataset.m === m);
    b.disabled = !W.game.can(b.dataset.m); // living here, you ride what you own
  }
  const w = m === 'walk';
  if ($('ride')) {
    // gone in ?still
    $('ride').setAttribute('aria-label', w ? 'Start walking' : 'Start riding');
    $('tour').setAttribute('aria-label', w ? 'Walk for me' : 'Ride for me');
  }
  if (!w) dial(m);
  setAuto(!!W.ride.auto);
}
// what can be done right here: up to two buttons above the pedals
let actK = '';
// which key in keys.js belongs to a button; all others are the yellow button
const KEYED = { lift: 'lift', drop: 'drop', off: 'off', on: 'off', raise: 'raise', bell: 'bell', climb: 'tank', down: 'tank', top: 'top' };
const goods = L => !W.ride.up && L.filter(a => !a.alt).length > 1 && L; // several to choose from: goods, or the fodder
function acts() {
  const L = W.game.acts(W.foot.acts()),
    k = L.map(a => a.id + a.t).join();
  if (k === actK) return;
  actK = k;
  const box = $('acts');
  box.innerHTML = '';
  const pick = goods(L);
  document.body.classList.toggle('pick', !!pick);
  document.body.classList.toggle('two', !!pick && L.length === 2);
  L.forEach((a, i) => {
    const b = document.createElement('button'),
      key = pick ? L.length - i : (ROW[KEYED[a.id] || 'yes'].key || '')[0]; // the first of the goods is on the right
    b.innerHTML = (a.id === 'on' ? art(W.ride.park.m) : art(a.id)) + tip(a.t) + `<kbd aria-hidden="true">${key}</kbd>`;
    b.setAttribute('aria-label', a.t);
    b.dataset.a = a.id;
    b.className = a.alt ? 'ic alt' : 'ic';
    b.onclick = () => {
      if (W.ride.auto) setAuto(false);
      a.run();
      acts();
    };
    box.append(b);
  });
}
// does the first of these things that is possible right now; false when none is
const act = ok => {
  const a = W.game.acts(W.foot.acts()).find(ok);
  if (!a) return false;
  if (W.ride.auto) setAuto(false);
  a.run();
  acts();
};
// where the passenger wants to go, or the next stop of the job: how far and which way
function trip() {
  const L = W.foot.lift,
    r = W.ride,
    g = !L && W.game.target(),
    way = W.game.path();
  document.body.classList.toggle('lift', !!(L || g));
  if (!L && !g) return;
  const o = L ? { ...L.stop, gu: L.to.gu } : g,
    d = o.foot ? Math.round(Math.hypot(o.x - r.x, o.y - r.y)) : Math.max(0, Math.round((way && !L ? way.left : L ? W.foot.left() : 0) / 10) * 10),
    t = `${d} m · ${o.gu}`;
  if ($('tripT').textContent !== t) $('tripT').textContent = t;
  $('tripA').style.transform = `rotate(${(r.ry - Math.atan2(o.x - r.x, r.y - o.y)).toFixed(2)}rad)`;
}
// the purse, the milk on board, and how fast it may travel
let pursed = '';
function purse() {
  const G = W.game;
  if (!G.on) return;
  const s = G.s,
    milk = W.ride.mode !== 'walk' && G.milk,
    k = milk ? `${milk.now.toFixed(1)} L` : rs(s.cash);
  if (pursed !== k) $('cash').textContent = pursed = k;
  document.body.classList.toggle('milk', !!milk);
  $('purse').classList.toggle('low', G.sp > 0.3);
  if (!milk) return;
  $('pail').style.setProperty('--f', (milk.now / milk.all).toFixed(3));
  const a = Math.min((G.calm() * 3.6) / dialMax, 1) * 260,
    p = d => `${(60 + Math.sin((d * Math.PI) / 180) * 46).toFixed(1)} ${(60 - Math.cos((d * Math.PI) / 180) * 46).toFixed(1)}`,
    arc = `M${p(-130)}A46 46 0 ${a > 180 ? 1 : 0} 1 ${p(a - 130)}`;
  if ($('safe').getAttribute('d') !== arc) $('safe').setAttribute('d', arc);
}
// milking: two hands, the pail between them, and how long she will still stand quiet
function hands() {
  const d = W.game.doh,
    e = $('doh');
  document.body.classList.toggle('doh', !!d);
  if (!d) return;
  e.dataset.n = d.over ? '' : d.side === null ? 0 : 1 - d.side;
  e.style.setProperty('--f', d.fill.toFixed(3));
  e.style.setProperty('--t', Math.max(0, d.left / d.time).toFixed(3));
}
function pull(s) {
  const d = W.game.doh,
    k = d && d.press(s);
  if (k === undefined || k === null) return;
  const b = $(s ? 'dohR' : 'dohL');
  $('doh').style.setProperty('--b', d.beat.toFixed(2) + 's');
  b.classList.remove('good', 'bad');
  void b.offsetWidth; // so that the flash begins again
  b.classList.add(k < 0.5 ? 'bad' : 'good');
  hands();
}
function view(v) {
  W.ride.view = v;
  W.ride.cine = null;
  W.ride.camInit = false;
  for (const b of document.querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', +b.dataset.v === v);
}
// living here: a new game, or one that was kept
function live(s) {
  W.play = true;
  W.now = W.clock = $('run').checked = false;
  W.sound.start();
  document.body.classList.add('play', 'game');
  $('intro').classList.add('gone');
  setAuto(false);
  if (!W.places.ghar) {
    // your home in the game is on the map only while you live here
    const { x, y } = W.game.home.b;
    W.village.places.push((W.places.ghar = { id: 'ghar', gu: 'તમારું ઘર', en: 'Your home', x, y }));
    placeList();
  }
  s ? W.game.enter(s) : W.game.begin();
  W.ride.camInit = false;
}
// the button on the first screen
function door(s = W.game.kept()) {
  $('liveB').textContent = s ? 'આગળ વધો' : 'ગામમાં રહો';
  $('liveS').textContent = s ? `Continue: ${month(s.day)[1]}, day ${s.day}, ${rs(s.cash)}` : 'Live here: work and earn';
}
// somebody opened the link that holds a game
async function got(t) {
  const a = await unpack(t),
    b = W.game.kept(),
    tidy = () => history.replaceState(null, '', location.pathname + location.search);
  if (!a) {
    tidy();
    $('liveS').textContent = 'The game in that link is broken. Send it again';
    return;
  }
  const take = s => {
    tidy();
    if (!s) return;
    if (s === a) store.set('game', a);
    door(s);
  };
  if (!b || JSON.stringify(a) === JSON.stringify(b)) take(a);
  else W.book.show('sent', { a, b, done: take });
}
function start(auto) {
  W.play = true;
  // the highway is a long way off on foot: walkers begin a little before Shenal Mataji's temple
  if (W.ride.mode === 'walk' && W.ride.y > 1000) W.ride.toRoad('main', W.roads.near(W.roads.by.main, 322, 490).s, 1);
  W.sound.start();
  W.ride.camInit = false;
  document.body.classList.add('play');
  $('intro').classList.add('gone');
  const guided = W.talk.start(auto, touch, !store.get('told', false));
  if (guided && !auto) store.set('told', true);
  auto
    ? autoTo(TOUR, ['ખાનપુર તરફ', 'Riding towards Khanpur'])
    : guided
    ? 0
    : say('ખાનપુર તરફ', touch ? 'Right pedal to go, left pedal to brake. Slide the handlebar between them to steer' : 'Arrow keys to ride. Drag, or swipe on the touchpad, to look around. K shows all keys', 6);
}
let hudT = 0,
  seen = '';
function hud(dt) {
  if (!W.play) return;
  msgT -= dt;
  if (msgT < 0) $('msg').classList.remove('on');
  hudT -= dt;
  if (hudT > 0) return;
  hudT = 0.12;
  const r = W.ride;
  const kmh = Math.abs(r.v) * 3.6;
  $('kmh').textContent = Math.round(kmh);
  $('needle').style.transform = `rotate(${(Math.min(kmh / dialMax, 1.03) * 260 - 130).toFixed(1)}deg)`;
  $('pad').style.setProperty('--t', r.auto ? (Math.max(-1, Math.min(1, (r.st || 0) * 2.2))).toFixed(2) : r.in.turn.toFixed(2));
  let p = null,
    d = 34;
  for (const k in W.places) {
    const o = W.places[k],
      e = Math.hypot(o.x - r.x, o.y - r.y);
    if (e < d) {
      d = e;
      p = o;
    }
  }
  const name = p ? [p.gu, p.en] : r.road && r.road.gu ? [r.road.gu, r.road.en] : r.road ? ['ખાનપુર ગામ', 'Village lane'] : ['ખેતર', 'In the fields'];
  if (name[0] !== seen) {
    seen = name[0];
    if (p || r.road) W.talk.near(p ? p.id : 'r_' + r.road.id);
    $('gu').textContent = name[0];
    $('en').textContent = name[1];
  }
  if (r.edge) {
    r.edge = 0;
    say('Turn back', 'The made part of the map ends here');
  }
  mini();
  me();
  acts();
  trip();
  purse();
  hands();
}
const mapI = new Image();
mapI.src = './tex/map.webp';
mapI.onerror = () => setTimeout(() => (mapI.src = './tex/map.webp?' + Date.now()), 3000);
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
/* ---------- icons and little pictures ---------- */
const ART = {
    auto: 'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M14.4 12a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 0 1 4.8 0M9.6 11.4 3.4 9.8M14.4 11.4l6.200-1.600M12 14.400V21',
    map: 'M12 21s-6.500-6-6.500-11.200a6.500 6.500 0 0 1 13 0C18.500 15 12 21 12 21zM14.300 9.800a2.300 2.300 0 1 1-4.600 0a2.300 2.300 0 0 1 4.600 0',
    cam: 'M3 8h4l2-3h6l2 3h4v11H3zM15.600 13a3.600 3.600 0 1 1-7.200 0a3.600 3.600 0 0 1 7.200 0',
    gear: 'M15.200 12a3.200 3.200 0 1 1-6.400 0a3.200 3.200 0 0 1 6.400 0M19 12a7 7 0 0 0-.1-1.200l2-1.600-2-3.400-2.400 1a7 7 0 0 0-2-1.200L14.100 3H9.900l-.4 2.600a7 7 0 0 0-2 1.200l-2.400-1-2 3.400 2 1.600a7 7 0 0 0 0 2.400l-2 1.600 2 3.400 2.400-1a7 7 0 0 0 2 1.200l.4 2.600h4.200l.4-2.600a7 7 0 0 0 2-1.200l2.400 1 2-3.400-2-1.600a7 7 0 0 0 .1-1.200',
    horn: 'M10.500 10.200 20.500 5v14l-10-5.200zM10.500 10.200H6.800M6.800 13.800h3.700M7.500 12a2.600 2.600 0 1 1-5.200 0a2.600 2.600 0 0 1 5.200 0',
    pic: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M16.500 9.500v.1',
    sound: 'M3.500 9.300v5.400H7l5 4.100V5.200L7 9.300zM15.400 9a4.400 4.400 0 0 1 0 6M18.100 6.400a8 8 0 0 1 0 11.200',
    full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    clock: 'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M12 6.500V12l3.600 2.200',
    sun: 'M16 12a4 4 0 1 1-8 0a4 4 0 0 1 8 0M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400',
    dawn: 'M7 17a5 5 0 0 1 10 0M2.500 17h2M19.500 17h2M5.300 10.300l1.400 1.400M18.700 10.300l-1.400 1.400M3 21h18M12 9V3M9.500 5.500 12 3l2.500 2.500',
    dusk: 'M7 17a5 5 0 0 1 10 0M2.500 17h2M19.500 17h2M5.300 10.300l1.400 1.400M18.700 10.300l-1.400 1.400M3 21h18M12 3v6M9.500 6.500 12 9l2.500-2.500',
    moon: 'M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500zM17 4v4M15 6h4',
    eye: 'M2 12s3.800-6.500 10-6.500S22 12 22 12s-3.800 6.500-10 6.500S2 12 2 12zM15 12a3 3 0 1 1-6 0a3 3 0 0 1 6 0',
    behind: 'M15 6a3 3 0 1 1-6 0a3 3 0 0 1 6 0M5.500 20c0-5 2.500-8 6.500-8s6.500 3 6.500 8',
    out: 'M16.500 10.500a6 6 0 1 1-12 0a6 6 0 0 1 12 0M15 15l5.500 5.500M8 10.500h5',
    in: 'M16.500 10.500a6 6 0 1 1-12 0a6 6 0 0 1 12 0M15 15l5.500 5.500M8 10.500h5M10.500 8v5',
    gas: 'M6 12.500 12 6.500l6 6M6 18.500l6-6 6 6',
    brake: 'M18 12a6 6 0 1 1-12 0a6 6 0 0 1 12 0M12 9v3.300M12 14.800v.1M4.500 6a9.500 9.500 0 0 0 0 12M19.500 6a9.500 9.500 0 0 1 0 12',
    turn: 'M8 7l-5 5 5 5M16 7l5 5-5 5M3 12h18',
    talk: 'M4 5h16v11h-8.500L7 20v-4H4zM8 9h8M8 12h5',
    help: 'M8.600 9a3.400 3.400 0 1 1 5.200 2.900c-1.200.8-1.800 1.500-1.800 2.900M12 18.800v.1',
    jump: 'M13 2 5 13.500h6L10 22l9-12h-6.500z',
    route: 'M7.500 18a2.500 2.500 0 1 1-5 0a2.500 2.500 0 0 1 5 0M7.500 18H16a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h9M15.500 1.500 18 4l-2.500 2.500',
    // what you can do here
    lift: 'M7 11v9H3.500v-9zM7 11l4-8c1.700 0 2.600 1.200 2.200 2.800L12.500 9H18a2 2 0 0 1 2 2.400l-1.300 7a2 2 0 0 1-2 1.600H7',
    off: 'M11.700 4.200a1.800 1.800 0 1 1-3.600 0a1.800 1.800 0 0 1 3.600 0M9.700 8.500l-.9 5.500 3.200 2.800 1 4.700M8.800 14l-1 3.600-3 3.400M5 12.600l1.300-3.300 3.400-.8 2 3 2.600 1M19 7v9M16.500 13.500 19 16l2.500-2.500',
    raise: 'M4 20.500h16M5.500 16.500a10 10 0 0 1 9-10M10.500 3.500l4.500 3-2.500 4.800',
    drop: 'M15 4.500a2.200 2.200 0 1 1-4.400 0a2.200 2.200 0 0 1 4.400 0M12.800 9v6M8.500 10.500l4.300-1.500 4.300 1.500M10.200 21l2.600-6 2.600 6M2.500 12h4M4.500 10l-2 2 2 2',
    bell: 'M12 3v2M6 17c1.400-1.500 1.500-3.500 1.500-6a4.500 4.500 0 0 1 9 0c0 2.500.1 4.500 1.500 6zM12 17v2.500M10.500 20.500h3M3 8.500c.3-1.700 1-3 2-4M21 8.500c-.3-1.700-1-3-2-4',
    climb: 'M5 3v18M13 3v18M5 7h8M5 12h8M5 17h8M19 17V8M16.500 10.500 19 8l2.500 2.500',
    down: 'M5 3v18M13 3v18M5 7h8M5 12h8M5 17h8M19 7v9M16.500 13.500 19 16l2.500-2.500',
    top: 'M3 17.500 12 21l9-3.500M12 3l-9 5 9 5 9-5zM3 13l9 4 9-4',
    // living here
    bag: 'M5 8h14l1 13H4zM8.500 11V7a3.500 3.500 0 0 1 7 0v4',
    tea: 'M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10.500h1.500a2.500 2.500 0 0 1 0 5H16M8 6c0-1.500 1-1.500 1-3M12 6c0-1.500 1-1.500 1-3',
    oil: 'M10 2.500h4V6l2.500 4v10a1.500 1.500 0 0 1-1.500 1.500H9A1.500 1.500 0 0 1 7.500 20V10L10 6zM7.500 13h9M7.500 18h9',
    flour: 'M7 4c1.500 1.500 8.500 1.500 10 0l-1.500 3.500C19 11 20 15 19 19c-.3 1.500-1.500 2-3 2H8c-1.500 0-2.700-.5-3-2-1-4 0-8 3.500-11.500zM8.500 7.500h7M9.500 15c2-2 3-2 5 0',
    soap: 'M4 12h16v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM8 16h8M10 7.500a1.700 1.700 0 1 1-3.400 0a1.700 1.700 0 0 1 3.400 0M16.500 5.500a2.300 2.300 0 1 1-4.600 0a2.300 2.300 0 0 1 4.600 0',
    note: 'M6 3h12v18H6zM9 3v18M12 8h3.500M12 11.500h3.500',
    // your buffaloes
    cow: 'M4 4c-1.500 3 0 5.500 3.500 6M20 4c1.500 3 0 5.500-3.500 6M7.500 10c0-2 2-3 4.500-3s4.500 1 4.500 3l-1 6.500c-.3 2-1.600 3.500-3.500 3.500s-3.200-1.500-3.500-3.500zM7.500 10.500l-3 1.500M16.500 10.500l3 1.500M10.500 17v.1M13.500 17v.1M10 11.500v.1M14 11.500v.1',
    hay: 'M12 3v18M7 3.500c1 4 2.500 6.500 5 8 2.500-1.500 4-4 5-8M4.500 6c1.500 3.500 4 5.500 7.500 6.500 3.500-1 6-3 7.500-6.500M8.500 14.500h7M9 14.500 6 21h12l-3-6.500',
    khol: 'M8 3.500h8L14.500 7c3 2.500 4.500 6.500 4 11-.2 1.700-1 2.500-2.500 2.500H8c-1.500 0-2.300-.8-2.500-2.500-.5-4.500 1-8.500 4-11zM9.500 7h5M12 11v5.500M9.200 13.700h5.600',
    pani: 'M5 9h14l-1.800 12H6.800zM5 9a7 5.500 0 0 1 14 0M6 14.500c2-1.300 4-1.300 6 0s4 1.300 6 0',
    doh: 'M5.500 13V6.500A2 2 0 0 1 7.500 4.500h8a3 3 0 0 1 3 3V11a4.500 4.500 0 0 1-4.500 4.500H9A3.500 3.500 0 0 1 5.500 12M9 4.500v5.500M12.200 4.500v5.500M15.400 4.500v5.500M12 18c-1 1.300-1.300 1.800-1.300 2.500a1.300 1.300 0 0 0 2.600 0c0-.7-.3-1.200-1.300-2.500z',
    bulb: 'M9 17.500c0-2.500-3-3.500-3-7.500a6 6 0 0 1 12 0c0 4-3 5-3 7.500zM9.500 20.500h5M12 17v-5M10 10l2 2 2-2',
    book: 'M5 3.500h13a1 1 0 0 1 1 1v16H6.500A1.500 1.500 0 0 1 5 19zM5 19a1.500 1.500 0 0 1 1.500-1.500H19M9 8h6M9 11.500h6',
    send: 'M21 3 10.500 13.500M21 3l-6.500 18-4-7.500L3 9.500z',
    tick: 'M4.500 12.500 10 18 20 6.500',
    to: 'M4 12h15M13 6l6 6-6 6',
    // places
    temple: 'M12 2.500V5M12 2.500l3 1-3 1M12 5C9 7.500 8 10 7.800 13h8.400C16 10 15 7.500 12 5zM6 13h12v8H6zM10 21v-4.500h4V21',
    shop: 'M4.500 12v8.500h15V12M3 9.500 5 4h14l2 5.500a3 3 0 0 1-6 0a3 3 0 0 1-6 0a3 3 0 0 1-6 0M10 20.500v-5h4v5',
    tree: 'M12 21v-8M12 14.500C7 14.500 4 12 4 8.700S7.500 3 12 3s8 2.400 8 5.700-3 5.800-8 5.800zM8 21h8',
    tank: 'M5 4h14v5.500c0 1.700-3 3-7 3s-7-1.300-7-3zM7.500 12v9M16.500 12v9M12 12.500V21M7.500 17h9',
    milk: 'M9 3h6v3l2.500 3.500V20a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V9.500L9 6zM6.500 12.500h11M9 6h6',
    school: 'M12 4 2 9l10 5 10-5zM6 11.300V17c2 2 10 2 12 0v-5.700M21 9.500V15',
    office: 'M3 9l9-5.500L21 9zM5.500 9v9M10 9v9M14 9v9M18.500 9v9M3 21h18',
    child: 'M14.500 5.500a2.500 2.500 0 1 1-5 0a2.500 2.500 0 0 1 5 0M12 8.500V15M7 12.500l5-3 5 3M9 21l3-6 3 6',
    water: 'M2 8c2.500-2 4.500-2 6.700 0s4.400 2 6.600 0 4.400-2 6.700 0M2 13c2.500-2 4.500-2 6.700 0s4.400 2 6.600 0 4.400-2 6.700 0M2 18c2.500-2 4.500-2 6.700 0s4.400 2 6.600 0 4.400-2 6.700 0',
    home: 'M3 11l9-7 9 7M5.500 9.500V20h13V9.500M10 20v-6h4v6',
  },
  KIND = { parlour: 'shop', vijay: 'shop', chowk: 'tree', tank: 'tank', dairy: 'milk', school: 'school', panch: 'office', anganwadi: 'child', canal: 'water', pond: 'water', home: 'home', ghar: 'home' };
const art = k => `<svg viewBox="0 0 24 24" data-i="${k}"><path d="${ART[k] || ICON[k] || ''}"/></svg>`,
  photo = k => `<img src="./ui/${k}.webp" alt="" draggable="false">`,
  tip = t => `<span class="tip">${t}</span>`;
// the numbers round the speedometer: each vehicle has its own top speed
let dialMax = 80;
function dial(m) {
  const [max, by] = m === 'tractor' ? [40, 10] : m === 'bullet' ? [100, 20] : [80, 20];
  dialMax = max;
  let s = '';
  for (let v = 0, n = max / by; v <= n * 4; v++) {
    const a = ((v / (n * 4)) * 260 - 130) * (Math.PI / 180),
      big = v % 4 === 0,
      p = r => `${(60 + Math.sin(a) * r).toFixed(1)} ${(60 - Math.cos(a) * r).toFixed(1)}`;
    s += `<path d="M${p(48)}L${p(big ? 40 : 44)}" stroke="${v / (n * 4) > 0.79 ? '#ff5a36' : '#fff3dc'}" stroke-width="${big ? 2.4 : 1.2}"/>`;
    if (big) s += `<text x="${p(31).split(' ')[0]}" y="${+p(31).split(' ')[1] + 3.6}" text-anchor="middle" fill="#fff3dc" font-size="10.5" font-weight="700">${(v / 4) * by}</text>`;
  }
  $('ticks').innerHTML = s;
}
// the time in Khanpur, wherever the phone is
const hourThere = () => {
  const d = new Date();
  return (d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600 + 5.5) % 24;
};
function now(on) {
  W.now = on;
  store.set('time', on ? 'now' : '');
  if (!on) return $('now').setAttribute('aria-pressed', false);
  W.clock = $('run').checked = false;
  setHour(hourThere());
}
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
function me() {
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
function mini() {
  const c = $('mini').getContext('2d'),
    S = $('mini').width,
    r = W.ride,
    z = 230,
    k = mapI.width / EXT.w;
  c.save();
  c.clearRect(0, 0, S, S);
  c.beginPath();
  c.arc(S / 2, S / 2, S / 2 - 2, 0, 7);
  c.clip();
  c.translate(S / 2, S / 2);
  c.rotate(Math.PI + r.ry);
  if (mapI.complete && mapI.width)
    c.drawImage(mapI, (r.x - EXT.x0 - z) * k, (EXT.y1 - r.y - z) * k, 2 * z * k, 2 * z * k, -S * 0.75, -S * 0.75, S * 1.5, S * 1.5);
  // the vehicle you left, people waiting for a lift, and where the passenger gets down
  const f = S * 0.75 / z,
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
  const way = W.game.path(),
    goal = !W.foot.lift && W.game.target();
  if (way) {
    c.beginPath();
    way.p.forEach((p, i) => c[i ? 'lineTo' : 'moveTo']((p.x - r.x) * f, (r.y - p.y) * f));
    c.lineJoin = c.lineCap = 'round';
    for (const [w, col] of [
      [0.05, '#2a1408'],
      [0.03, '#ffb31a'],
    ]) {
      c.lineWidth = S * w;
      c.strokeStyle = col;
      c.stroke();
    }
  }
  if (r.mode !== 'walk' && !W.foot.lift && !(W.game.on && W.game.s.job && W.game.s.job.k !== 'taxi')) for (const s of W.foot.spots) s.a && mark(s.x, s.y, '#fff3dc', S * 0.03);
  if (W.foot.lift) mark(W.foot.lift.stop.x, W.foot.lift.stop.y, '#ff5a36', S * 0.045, 1);
  if (goal) mark(goal.x, goal.y, '#ff5a36', S * 0.045, 1);
  if (r.park) mark(r.park.x, r.park.y, '#fff3dc', S * 0.075, ICON[r.park.m]);
  c.restore();
  badge(c, S / 2, S / 2, S * 0.115);
}
function map() {
  // the full map with places to tap
  const b = $('mapbox'),
    w = b.clientWidth,
    h = b.clientHeight,
    c = $('mapc'),
    D = Math.min(devicePixelRatio || 1, 2),
    wide = W.zoom === 1;
  c.width = w * D;
  c.height = h * D;
  const g = c.getContext('2d');
  g.scale(D, D);
  const X = wide ? [-2080, 1650] : [-640, 350],
    sc = Math.max(Math.min(w / (X[1] - X[0]), h / (wide ? 2900 : 780)), w / EXT.w, h / EXT.h),
    keep = (v, a, b, half) => Math.min(Math.max(v, a + half), b - half),
    cx = keep((X[0] + X[1]) / 2, EXT.x0, EXT.x1, w / 2 / sc),
    cy = keep(wide ? 480 : 95, EXT.y0, EXT.y1, h / 2 / sc),
    px = x => w / 2 + (x - cx) * sc,
    py = y => h / 2 - (y - cy) * sc;
  g.fillStyle = '#6d7443';
  g.fillRect(0, 0, w, h);
  g.imageSmoothingQuality = 'high';
  g.drawImage(mapI, px(EXT.x0), py(EXT.y1), EXT.w * sc, EXT.h * sc);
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
  {
    // the way to the next stop of the job
    const w = W.game.path(),
      t = w && (W.foot.lift ? W.foot.lift.stop : W.game.target());
    if (t) {
      g.lineJoin = g.lineCap = 'round';
      g.beginPath();
      w.p.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](px(p.x), py(p.y)));
      for (const [l, col] of [
        [8, '#2a1408'],
        [4.5, '#ffb31a'],
      ]) {
        g.lineWidth = l;
        g.strokeStyle = col;
        g.stroke();
      }
      g.beginPath();
      g.arc(px(t.x), py(t.y), 8, 0, 7);
      g.fillStyle = '#ff5a36';
      g.fill();
      g.lineWidth = 2.5;
      g.strokeStyle = '#2a1408';
      g.stroke();
    }
  }
  // markers, each with its name where there is room for it
  const box = $('pins');
  box.innerHTML = '';
  const used = [],
    hits = r => used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]),
    rank = o => (o.p === W.pick ? -1 : RANK.indexOf(o.p.id));
  const L = W.village.places
    .filter(p => !wide || ['chowk', 'shenal', 'naklang', 'canal', 'home', 'ghar'].includes(p.id) || p === W.pick)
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
function zoom(z) {
  W.zoom = z;
  $('zoom').innerHTML = art(z ? 'in' : 'out');
  $('zoom').setAttribute('aria-label', z ? 'Show the village' : 'Show the roads around');
  return map();
}
const RANK = ['ghar', 'home', 'hanuman', 'naklang', 'shiv', 'goga', 'shenal', 'chamunda', 'bapu', 'parlour', 'vijay', 'school', 'chowk', 'dairy', 'sikotar', 'sachiyar', 'panch', 'tank', 'pond', 'anganwadi', 'canal'];
function placeList() {
  const box = $('list');
  box.innerHTML = '';
  for (const p of [...W.village.places].sort((a, b) => RANK.indexOf(a.id) - RANK.indexOf(b.id))) {
    const e = document.createElement('button'),
      g = document.createElement('b'),
      n = document.createElement('span');
    g.textContent = p.gu;
    n.textContent = p.en;
    e.innerHTML = art(KIND[p.id] || 'temple');
    e.append(g, n);
    e.dataset.p = p.id;
    e.onclick = () => pickPlace(p);
    box.append(e);
  }
}
// the big button under the map shows what will take you there
function going() {
  const m = W.ride.mode;
  $('goRide').innerHTML = photo(m === 'walk' ? 'walk-' + W.ride.who : m) + art('route');
  $('goRide').setAttribute('aria-label', m === 'walk' ? 'Walk there' : 'Ride there');
}
function pickPlace(p) {
  W.pick = p;
  for (const e of document.querySelectorAll('[data-p]')) e.setAttribute('aria-pressed', e.dataset.p === p.id);
  $('goRide').disabled = $('goJump').disabled = false;
  going();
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
function sheet(id) {
  for (const s of ['mapS', 'setS', 'bookS', 'keysS']) $(s).classList.toggle('on', s === id);
  W.ride.in.go = W.ride.in.stop = W.ride.in.turn = 0;
  if (id === 'mapS') {
    W.pick = null;
    going();
    $('goRide').disabled = $('goJump').disabled = true;
    for (const e of document.querySelectorAll('[data-p]')) e.setAttribute('aria-pressed', false);
    requestAnimationFrame(() => zoom(0).off && zoom(1)); // open on the view that has you in it
  }
}

function ui() {
  const I = W.ride.in;
  for (const e of document.querySelectorAll('svg[data-i]')) e.innerHTML = `<path d="${ART[e.dataset.i] || ICON[e.dataset.i]}"/>`;
  for (const b of document.querySelectorAll('[data-m]')) if (b.dataset.m !== 'walk') b.innerHTML = photo(b.dataset.m);
  for (const b of document.querySelectorAll('[data-w]')) b.innerHTML = photo(b.dataset.w);
  for (const b of document.querySelectorAll('button[aria-label]')) b.title = b.getAttribute('aria-label');
  for (const [b, k] of Object.entries({ horn: 'horn', cam: 'cam', mute: 'mute', set: 'set', help: 'keys', mini: 'map', goRide: 'there', goJump: 'jump', purse: 'book' })) $(b).title = `${$(b).getAttribute('aria-label') || ''} (${ROW[k].key})`;
  const tab = t => {
    for (const e of document.querySelectorAll('.tabs [data-t]')) e.setAttribute('aria-selected', e.dataset.t === t);
    for (const e of document.querySelectorAll('.c[data-t]')) e.classList.toggle('on', e.dataset.t === t);
  };
  for (const b of document.querySelectorAll('.tabs [data-t]')) b.onclick = () => tab(b.dataset.t);
  tab('ride');
  for (const b of document.querySelectorAll('[data-m]')) b.onclick = () => mode(b.dataset.m);
  for (const b of document.querySelectorAll('[data-v]')) b.onclick = () => view(+b.dataset.v);
  for (const b of document.querySelectorAll('[data-w]')) b.onclick = () => who(b.dataset.w);
  who(store.get('who', 'boy'));
  mode(store.get('mode', 'scooter'));
  view(0);
  $('ride').onclick = () => start(false);
  $('tour').onclick = () => start(true);
  $('live').onclick = () => live(W.game.kept());
  $('purse').onclick = () => W.book.show('work');
  door();
  $('auto').onclick = () => (W.ride.auto ? (setAuto(false), say('You are riding')) : autoTo(TOUR, ['સવારી', 'Sit back. Touch the pad to take over']));
  $('cam').onclick = () => {
    view((W.ride.view + 1) % 3);
    say(['Behind the rider', 'Rider’s eyes', 'Roadside camera'][W.ride.view], '', 1.4);
  };
  $('mini').onclick = () => sheet('mapS');
  $('set').onclick = $('set0').onclick = () => sheet('setS');
  for (const b of document.querySelectorAll('.sheet .x')) b.onclick = () => (b.id === 'bookX' ? W.book.shut() : sheet(null));
  $('zoom').onclick = () => zoom(W.zoom ? 0 : 1);
  placeList();
  const horn = () => {
    W.sound.horn(W.ride.mode);
    for (const a of W.life.near) if (a.road) a.lat = Math.sign(a.lat || 1) * (a.road.w / 2 + 1.8);
  };
  $('horn').onclick = horn;
  const at = h => {
    W.clock = $('run').checked = false;
    now(false);
    setHour(h);
  };
  $('time').oninput = e => at(+e.target.value);
  for (const b of document.querySelectorAll('[data-h]')) b.onclick = () => at(+b.dataset.h);
  $('now').onclick = () => now(true);
  setInterval(() => W.now && !document.hidden && setHour(hourThere()), 15000);
  $('run').onchange = e => {
    W.clock = e.target.checked;
    if (W.clock) now(false);
  };
  // the guide: on or off, and once more from the start. Hidden until there are recordings
  W.talk.on = $('guide').checked = store.get('guide', true);
  $('guide').onchange = e => {
    W.talk.on = e.target.checked;
    store.set('guide', W.talk.on);
    if (!W.talk.on) W.talk.stop();
  };
  // the voices of people: what they say still shows as words
  W.talk.folk = $('folk').checked = store.get('folk', true);
  $('folk').onchange = e => {
    W.talk.folk = e.target.checked;
    store.set('folk', W.talk.folk);
    if (!W.talk.folk && W.talk.now && W.talk.now.at) W.talk.hush();
  };
  $('tell').onclick = () => {
    sheet(null);
    if (!W.talk.on) $('guide').click();
    if (!W.sound.on) $('mute').click();
    if (W.play) W.talk.start(false, touch, 1);
    else store.set('told', false);
  };
  W.talk.ready.then(() => ($('talkS').hidden = !W.talk.list.guide));
  $('vol').value = W.sound.vol = store.get('vol', 1);
  $('vol').oninput = e => {
    W.sound.vol = +e.target.value;
    store.set('vol', W.sound.vol);
    quiet(false);
  };
  const quiet = off => {
    W.sound.mute(!off);
    store.set('snd', !off);
    $('snd').checked = off;
    for (const b of document.querySelectorAll('.snd')) {
      b.setAttribute('aria-pressed', off);
      b.title = off ? 'Turn sound on' : 'Mute all sound';
    }
  };
  for (const b of document.querySelectorAll('.snd'))
    b.onclick = () => {
      quiet(W.sound.on);
      if (W.play) say(W.sound.on ? 'Sound on' : 'All sound off', '', 1.4);
    };
  $('snd').onchange = e => quiet(e.target.checked);
  quiet(!store.get('snd', true));
  const name = k => k[0].toUpperCase() + k.slice(1);
  for (const b of document.querySelectorAll('[data-q]')) {
    b.setAttribute('aria-pressed', b.dataset.q === LV.pick);
    b.onclick = () => {
      if (b.dataset.q === LV.pick) return;
      store.set('level', b.dataset.q);
      W.again();
    };
  }
  $('qNow').textContent = LV.pick === 'auto' ? `Auto picked ${name(LV.now)} for this device` : LV.now === 'ultra' ? 'Ultra needs a strong computer' : '';
  const full = document.documentElement.requestFullscreen;
  if (full && document.fullscreenEnabled)
    $('full').onclick = () => {
      document.fullscreenElement ? document.exitFullscreen() : full.call(document.documentElement).catch(() => {});
    };
  else $('full').remove();
  // steering pad: slide left or right (on foot: up to walk)
  const pad = $('pad'),
    knob = $('knob');
  let id = null,
    ox = 0,
    oy = 0;
  const mv = e => {
    const w = pad.clientWidth * 0.38,
      dx = Math.min(Math.max((e.clientX - ox) / w, -1), 1),
      dy = Math.min(Math.max((e.clientY - oy) / w, -1), 1),
      foot = W.ride.mode === 'walk';
    knob.style.transform = `translate(${dx * w * 0.8}px,${foot ? dy * w * 0.8 : 0}px)`;
    I.turn = Math.sign(dx) * Math.pow(Math.abs(dx), 1.35);
    if (foot) {
      I.go = Math.max(0, -dy);
      I.run = dy < -0.85;
      I.stop = dy > 0.4 ? 0.5 : 0;
    }
  };
  const up = e => {
    if (e.pointerId !== id) return;
    id = null;
    knob.style.transform = '';
    I.turn = 0;
    if (W.ride.mode === 'walk') I.go = I.stop = I.run = 0;
  };
  pad.onpointerdown = e => {
    if (W.ride.auto) {
      setAuto(false);
      say('You are riding', '', 1.6);
    }
    id = e.pointerId;
    pad.setPointerCapture(id);
    const b = pad.getBoundingClientRect();
    ox = b.left + b.width / 2;
    oy = b.top + b.height / 2;
    mv(e);
  };
  pad.onpointermove = e => {
    if (e.pointerId === id) mv(e);
  };
  pad.onpointerup = pad.onpointercancel = up;
  for (const [b, k] of [
    ['gas', 'go'],
    ['brk', 'stop'],
  ]) {
    const e = $(b);
    e.onpointerdown = v => {
      if (W.ride.auto) {
        setAuto(false);
        say('You are riding', '', 1.6);
      }
      e.setPointerCapture(v.pointerId);
      I[k] = 1;
      e.classList.add('dn');
    };
    e.onpointerup = e.onpointercancel = () => {
      I[k] = 0;
      e.classList.remove('dn');
    };
  }
  for (const [s, b] of [$('dohL'), $('dohR')].entries()) {
    b.onpointerdown = e => {
      e.preventDefault();
      pull(s);
    };
    b.onclick = e => e.detail === 0 && pull(s); // from a keyboard or a screen reader
  }
  // look around at any time: drag anywhere on the picture, or swipe with two fingers on a touchpad
  const vw = $('view'),
    Lk = W.ride.look,
    peek = (dx, dy) => {
      const k = 3.2 / Math.min(innerWidth, 700),
        r = W.ride;
      if (r.mode === 'walk' && r.view === 1 && !r.auto && !(r.up && r.up.top)) r.ry -= dx * k;
      else Lk.x += dx * k;
      Lk.y = Math.min(Math.max(Lk.y + dy * k * 0.7, r.view === 1 ? -1.4 : -0.95), 0.9);
      Lk.t = r.view === 2 ? 4 : 2.5;
    };
  let lid = null,
    lx,
    ly;
  // two fingers bring the view from above closer
  const on = new Map(),
    high = () => W.ride.up && W.ride.up.top,
    gap = () => {
      const [a, b] = [...on.values()];
      return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    };
  vw.onpointerdown = e => {
    on.set(e.pointerId, [e.clientX, e.clientY]);
    lid = e.pointerId;
    lx = e.clientX;
    ly = e.clientY;
    vw.setPointerCapture(lid);
    Lk.hold = 1;
  };
  vw.onpointermove = e => {
    if (on.has(e.pointerId)) {
      const g = on.size === 2 && high() ? gap() : 0;
      on.set(e.pointerId, [e.clientX, e.clientY]);
      if (g) {
        W.foot.zoomTop(g / gap());
        lx = e.clientX;
        ly = e.clientY;
        lid = e.pointerId;
        return;
      }
    }
    if (e.pointerId !== lid) return;
    peek(e.clientX - lx, e.clientY - ly);
    lx = e.clientX;
    ly = e.clientY;
  };
  vw.onpointerup = vw.onpointercancel = e => {
    on.delete(e.pointerId);
    if (e.pointerId !== lid) return;
    lid = null;
    Lk.hold = 0;
  };
  addEventListener(
    'wheel',
    e => {
      if (!W.play || document.querySelector('.sheet.on')) return;
      e.preventDefault(); // a sideways swipe would leave the page
      if (e.ctrlKey) return;
      // fingers right = look right, whichever way the computer scrolls
      const k = (e.webkitDirectionInvertedFromDevice === false ? 0.7 : -0.7) * (e.deltaMode ? 16 : 1);
      if (high()) return W.foot.zoomTop(Math.exp(e.deltaY * (e.deltaMode ? 16 : 1) * 0.0015));
      peek(e.deltaX * k, e.deltaY * k);
    },
    { passive: false },
  );
  /* ---------- the keyboard, and the page with all actions ---------- */
  const open = () => document.querySelector('.sheet.on'),
    flip = (s, f) => () => (open() === $(s) ? sheet(null) : f ? f() : sheet(s)),
    does = (...ids) => act(a => ids.includes(a.id)),
    rides = m => () => {
      if (W.ride.up) return say('પહેલા નીચે ઊતરો', 'Climb down from the tank first');
      if (!W.game.can(m)) return say('હજી તમારું નથી', 'You do not have this one yet. Work and save for it');
      if (W.ride.mode === m) return;
      mode(m);
      say(ROW[{ scooter: 'v1', bullet: 'v2', tractor: 'v3', walk: 'v4' }[m]].name, '', 1.6);
    },
    tick = (id, a, b) => () => {
      $(id).click();
      say($(id).checked ? a : b, '', 1.8);
    },
    lights = [...document.querySelectorAll('[data-h]'), $('now')];
  let light = -1;
  // what the keys in keys.js do; false = not possible here, then it tells how
  const RUN = {
    horn,
    auto: () => $('auto').click(),
    v1: rides('scooter'),
    v2: rides('bullet'),
    v3: rides('tractor'),
    v4: rides('walk'),
    lift: () => does('lift'),
    drop: () => does('drop'),
    off: () => does('off', 'on'),
    raise: () => does('raise'),
    bell: () => does('bell'),
    tank: () => does('climb', 'down'),
    top: () => does('top'),
    book: () => W.game.on && flip('bookS', () => W.book.show('work'))(),
    yes: () => {
      if (document.body.classList.contains('pick')) say('કયું?', 'Press the number on the right one');
      else if (act(a => !a.alt) === false) say('અહીં કંઈ નથી', 'Nothing to do right here. Press K to see all you can do');
    },
    map: flip('mapS'),
    jump: () => open() === $('mapS') && !$('goJump').disabled && $('goJump').click(),
    cam: () => $('cam').click(),
    mute: () => $('mute').click(),
    folk: tick('folk', 'People talk', 'People are silent'),
    guide: tick('guide', 'The guide talks', 'The guide is silent'),
    loud: e => {
      const v = $('vol');
      v.value = +v.value + (/Minus|Subtract/.test(e.code) ? -0.1 : 0.1);
      v.dispatchEvent(new Event('input'));
      say('Volume ' + Math.round(v.value * 100) + '%', '', 1.4);
    },
    light: () => {
      const b = lights[(light = (light + 1) % lights.length)];
      b.click();
      say(b.textContent.trim(), '', 1.6);
    },
    who: () => {
      const L = Object.keys(WHO);
      who(L[(L.indexOf(W.ride.who) + 1) % L.length]);
      say(WHO[W.ride.who], '', 1.6);
    },
    full: () => $('full') && $('full').click(),
    set: flip('setS'),
    keys: flip('keysS'),
    shut: () => (open() === $('bookS') ? W.book.shut() : sheet(null)),
  };
  const ANY = ['mute', 'folk', 'guide', 'loud', 'light', 'who', 'full', 'set', 'keys', 'shut'], // also before the ride
    OVER = [...ANY, 'map', 'book', 'jump']; // also while a page is open
  // the page: touch a line, and it shows you the button
  const AT = { go: 'gas', stop: 'brk', turn: 'pad', run: 'pad', horn: 'horn', auto: 'auto', map: 'mini', cam: 'cam', mute: 'mute', set: 'set', book: 'purse' };
  let glow;
  for (const [title, L] of DO) {
    const s = document.createElement('section');
    s.innerHTML = `<h3>${title}</h3>`;
    for (const [id, icon, name, how, key] of L) {
      const b = document.createElement('button');
      b.innerHTML = `${art(icon)}<div><b>${name}</b><span>${how}</span></div><span class="k">${key.replace(/[^\s,]+/g, w => (/^(or|to|then|Drag|two|fingers|on|the|touchpad|arrows|\+)$/.test(w) && key !== '− +' ? w : `<kbd>${w}</kbd>`))}</span>`;
      b.onclick = () => {
        if (!W.play) return;
        sheet(null);
        say(name, how, 6);
        clearTimeout(glow);
        W.talk.point(AT[id]);
        glow = setTimeout(() => W.talk.point(), 4500);
      };
      s.append(b);
    }
    $('keysL').append(s);
  }
  $('help').onclick = $('allK').onclick = () => sheet('keysS');
  const K = {};
  const keys = () => {
    const l = K.ArrowLeft || K.KeyA,
      r = K.ArrowRight || K.KeyD,
      u = K.ArrowUp || K.KeyW,
      d = K.ArrowDown || K.KeyS || K.Space;
    if ((l || r || u || d) && W.ride.auto) setAuto(false);
    I.turn = (r ? 1 : 0) - (l ? 1 : 0);
    I.go = u ? 1 : 0;
    I.stop = d ? 1 : 0;
    I.run = K.ShiftLeft ? 1 : 0;
    $('gas').classList.toggle('dn', !!u);
    $('brk').classList.toggle('dn', !!d);
  };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // these belong to the browser
    document.body.classList.add('keyed');
    const s = open(),
      up = W.ride.up,
      way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
    if (!s && W.play) {
      if (way || e.code === 'Space') e.preventDefault();
      const hand = { ArrowLeft: 0, KeyA: 0, ArrowRight: 1, KeyD: 1 }[e.code];
      if (W.game.doh && hand !== undefined) return e.repeat || pull(hand);
      if (way && up) return up.top && way[1] ? W.foot.zoomTop(1 + way[1] * 0.07) : peek(way[0] * 22, way[1] * 22);
      if (!e.repeat) {
        K[e.code] = 1;
        keys();
      }
      const n = +e.code.replace(/^(Digit|Numpad)/, ''),
        G = document.body.classList.contains('pick') && goods(W.game.acts(W.foot.acts()));
      if (G && n > 0) return !e.repeat && G[G.length - n] && act(a => a.id === G[G.length - n].id);
    }
    if (s === $('mapS') && /Enter$/.test(e.code) && !$('goRide').disabled) {
      e.preventDefault();
      return $('goRide').click();
    }
    const id = BY[e.code];
    if (!id || (e.repeat && id !== 'loud') || !(W.play ? !s || OVER.includes(id) : ANY.includes(id))) return;
    if (RUN[id](e) === false) say(ROW[id].name, ROW[id].how, 6);
  });
  addEventListener('keyup', e => {
    K[e.code] = 0;
    keys();
  });
  addEventListener('blur', () => {
    for (const k in K) K[k] = 0;
    I.go = I.stop = I.turn = 0;
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => {
    const c = W.sound.c;
    if (c) document.hidden ? c.suspend() : W.sound.on && c.resume();
  });
  addEventListener('resize', () => {
    if ($('mapS').classList.contains('on')) map();
  });
}
boot().catch(e => {
  console.error(e);
  $('say').textContent = e.net
    ? 'Some files did not arrive. Check your signal, then open the page again.'
    : 'This phone or browser could not open the 3D village (' + e.message + '). Try Chrome or Safari, up to date.';
});
