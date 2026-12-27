// Starts everything: the first screen with the villages, loading one of them, and the frame loop.
import { THREE, U, H, img, json, text, layers, withAlpha, picture, numbers, noiseTexture, setExt, setRelief, progress, Sky } from './core.js';
import { VILLAGES, load } from './villages.js';
import { W, $, Q, say, sheet, store, touch } from './app.js';
import { LV, q, tune, resize, gauge, less } from './quality.js';
import { Wide, Mirror, Post, stones } from './look.js';
import { HG, Roads, buildLand, buildRoads, buildWater, buildCrops, buildPlants, buildGlow } from './world.js';
import { Town } from './town.js';
import { Rail } from './train.js';
import { Chart } from './chart.js';
import { Life } from './life.js';
import { Rider, Solids } from './ride.js';
import { Talk } from './talk.js';
import { Foot } from './foot.js';
import { Sand } from './sand.js';
import { Sound } from './sound.js';
import { Dash } from './dash.js';
import { begin, setAuto, stopFor } from './go.js';
import { art, photo } from './icons.js';
import { ui, hud, mode, shown, view, setHour, tickClock, hourThere, live, got } from './ui.js';

/* ---------- loading ---------- */
// what all villages use; it starts to load while people are still choosing one
const shared = Promise.all([
  ...['surf', 'surf_n', 'crop', 'crop_a', 'leaf', 'leaf_a'].map(n => img(`./tex/${q.small ? 's/' : ''}${n}.webp`)), // weak phones: half size
  ...['far', 'far_a', 'sky'].map(n => img(`./tex/${n}.webp`)),
  ...['plants', 'models', 'sky'].map(n => json(`./data/${n}.json`)),
]);
shared.catch(() => {}); // told when a village is opened
progress.total = 19;
progress.cb = p => ($('bar').style.width = 6 + p * 80 + '%');

// where nobody can live yet, this stands in for the game (khanpur/game.js)
const NO_GAME = {
  on: false,
  doh: null,
  milk: null,
  acts: L => L,
  target: () => null,
  path: () => null,
  can: () => true,
  kept: () => null,
  update() {},
  save() {},
  fell() {},
};
const breathe = () => new Promise(r => setTimeout(r, 0)),
  stage = async (t, p) => {
    $('say').textContent = t;
    $('bar').style.width = p + '%';
    await breathe();
  };

async function boot(id, back) {
  const { world } = VILLAGES[id],
    at = f => `./${world}/${f}`,
    settings = load(world);
  window.opening(id); // the loading screen, see index.html
  const [[surf, surfN, crop, cropA, leaf, leafA, far, farA, sky, plants, models, skyD], place, ground, mask, relief, signs, village, rects, about] =
    await Promise.all([
      shared,
      settings,
      img(at(q.small ? 'ground_s.webp' : 'ground.webp')),
      img(at('mask.png')),
      img(at('relief.png')),
      settings.then(p => img(at(q.post && p.SHARP_SIGNS ? 'signs_hd.webp' : 'signs.webp'))),
      json(at('village.json')),
      json(at('signs.json')),
      text(at('about.html')),
    ]);
  await stage('Laying out the roads', 88);
  setExt(village.ext);
  W.live = place.LIVE ? await place.LIVE() : null; // the village game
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
    F = q.small ? 256 : 512; // size of one picture in the big ones
  cam.layers.enable(1); // small things, left out of the mirrors
  U.uNoise.value = noiseTexture();
  U.tGround.value = picture(ground, { wrap: THREE.MirroredRepeatWrapping, aniso: an });
  U.tMask.value = numbers(mask, R.capabilities.maxTextureSize);
  setRelief(relief);
  U.tSurf.value = layers(surf, 24, F);
  U.tSurfN.value = layers(surfN, 24, q.normals, null, false, F);
  U.tCrop.value = layers(crop, 12, F, cropA);
  U.tSurf.value.anisotropy = an;
  U.tSurfN.value.anisotropy = U.tCrop.value.anisotropy = q.post ? an : 1;
  await breathe();
  const S = new Sky(scene, skyD, picture(sky), q.shadow),
    roads = new Roads(village.roads, village.bumps),
    land = buildLand(scene, !q.post, village.waters),
    rb = buildRoads(scene, roads, village.canals, !q.post);
  const ponds = buildWater(scene, village, rb.water);
  await stage('Building the houses', 91);
  q.aniso = an;
  q.houseNear *= place.NEAR || 1;
  const town = new Town(scene, village, rects, signs, roads, q, place),
    lining = rb.lining.geometry();
  if (lining) scene.add(new THREE.Mesh(lining, town.arch));
  await stage('Planting fields and trees', 94);
  const crops = buildCrops(scene, village, q),
    leafT = withAlpha(leaf, leafA),
    farT = withAlpha(far, farA);
  leafT.anisotropy = farT.anisotropy = an;
  await breathe();
  stones(scene, q, HG);
  const pl = buildPlants(scene, village, plants, leafT, farT, q, roads);
  await stage('Waking everyone up', 97);
  const env = environment(R, S),
    life = new Life(scene, village, models, roads, town, env.texture, q, place),
    rail = village.rail ? new Rail(scene, village, town.line, town.station, town) : null,
    solids = new Solids(town.solids, pl.trunks),
    ride = new Rider(scene, models, roads, solids, life, life.vmat, village.canals, town.feet.floors, place.LIMITS),
    sound = new Sound(),
    places = Object.fromEntries(village.places.map(p => [p.id, p]));
  solids.life = life;
  let khet = null,
    ghar = null;
  if (W.live) {
    khet = new W.live.Khet(scene, village, life, town.arch, q);
    ghar = new W.live.Ghar(scene, village, life, town.arch); // the home of the game
    ghar.small.layers.set(1);
    ghar.mesh.layers.enable(2);
    town.fines.push(ghar.small);
    town.casts.push(ghar.mesh);
    // the house was rebuilt: its shade too
    (ghar.swapped = () => {
      ghar.mesh.geometry.computeBoundingBox();
      town.stamp++;
    })();
  }
  if (place.SETTLE) life.settle(solids);
  Object.assign(W, {
    R,
    scene,
    cam,
    S,
    roads,
    land,
    rb,
    town,
    crops,
    pl,
    life,
    ride,
    rail,
    solids,
    khet,
    ghar,
    sound,
    village,
    env,
    place,
    places,
    q,
    LV,
    draw,
    hour: 9.1,
    play: false,
    scale: 1,
  });
  W.chart = new Chart(village, roads, town.houses, ground, place.OPEN);
  W.talk = new Talk(sound, ride, say, place);
  W.foot = new Foot(scene, {
    talk: W.talk,
    ride,
    life,
    roads,
    solids,
    sound,
    place,
    places,
    homes: town.houses,
    feet: town.feet,
    crowd: models.crowd,
    stopFor,
    say,
  });
  W.foot.changed = shown;
  W.sand = new Sand(scene, { ride, foot: W.foot, sound, say });
  W.game = NO_GAME;
  W.here = here;
  if (W.live) {
    W.game = new W.live.Game({
      ride,
      life,
      roads,
      solids,
      sound,
      scene,
      village,
      houses: town.houses,
      touch,
      store,
      say,
      stopFor,
      setHour,
      mode,
      setAuto,
      foot: W.foot,
      home: ghar,
      talk: W.talk,
      places,
      changed: shown,
      here,
      show: (page, d) => W.play && W.book.show(page, d),
    });
    W.sand.fell = () => W.game.fell();
    W.book = new W.live.Book({ game: W.game, art, photo, sheet });
  }
  ride.tread = v => (W.play || W.still) && sound.tread(ride, v);
  W.dash = new Dash(ride, q.post > 0);
  life.gates = ride.gates = rail ? rail.gates : [];
  // the bell of the temple you are close to rings by itself now and then, and swings
  sound.bells = W.foot.bells;
  sound.rung = (b, d) => W.foot.ring(b, d, { x: b.x - 1, y: -b.z });
  sound.ponds = village.waters.map(w => w.p);
  sound.max = q.post ? 5 : 3;
  window.KH = W; // for a look inside from the console
  W.beam = buildGlow(scene, town.lamps, roads);
  // layer 2: what the ponds show upside down. Houses put themselves there, see town.js
  scene.traverse(o => (['land', 'far', 'leaf', 'trunk'].includes(o.name) || o === S.dome || o.isLight) && o.layers.enable(2));
  W.wide = new Wide(R, town, q.far, q.top);
  if (q.post) W.post = new Post(R, q);
  if (q.mirror && ponds.length) W.mirror = new Mirror(R, scene, ponds, q.mirror);
  $('about').innerHTML = about; // a file of this site
  ui({ again, visit });
  resize();
  addEventListener('resize', resize);
  W.now = !Q.get('h') && store.get('time', '') === 'now';
  setHour(W.now ? hourThere() : +(Q.get('h') || 9.1));
  title(id);
  if (Q.has('x')) {
    ride.place(+Q.get('x'), +Q.get('y'), +(Q.get('r') || 0));
    if (Q.has('m')) ride.setMode(Q.get('m'));
    if (Q.has('v')) ride.view = +Q.get('v');
  }
  if (back?.x !== undefined) restore(back);
  $('view').addEventListener('webglcontextlost', e => {
    e.preventDefault();
    R.setAnimationLoop(null);
    const l = store.get('lost', 0);
    store.set('lost', Date.now());
    if (Date.now() - l > 60000) again();
    else if (LV.now !== 'low') {
      less(true);
      again();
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
    setTimeout(() => {
      step(0.02);
      draw(0.02); // one picture; from the console, step(0.05) and draw() go on
    }, 60);
  }
  W.ready = true;
  const sent = W.live && new URLSearchParams(location.hash.slice(1)).get('game');
  if (location.hash.startsWith('#try')) history.replaceState(null, '', location.pathname + location.search + (sent ? '#game=' + sent : '')); // see lost() in index.html
  if (sent && !W.play && !W.still) await got(sent);
}

/* ---------- which village ---------- */
const address = id => {
  const p = new URLSearchParams(location.search);
  id ? p.set('at', id) : p.delete('at');
  return location.pathname + (`${p}` && '?' + p);
};
// the first screen: one card for each village
function choose() {
  for (const card of document.querySelectorAll('#pick a'))
    card.onclick = e => {
      const id = new URL(card.href).searchParams.get('at');
      e.preventDefault();
      try {
        history.pushState(null, '', address(id)); // so that "back" leads to this screen again
      } catch {}
      show(id);
    };
}
// shows the name of a village behind the start buttons
function title(id) {
  const { gu, line } = VILLAGES[id];
  document.body.dataset.village = id;
  $('title').textContent = gu;
  $('line').textContent = line;
  for (const b of document.querySelectorAll('.seg [data-at]')) b.setAttribute('aria-pressed', b.dataset.at === id);
  begin(id);
}
// opens the page anew: with { at } only at the start of a village, with the rest on the same spot as before
function reopen(o) {
  store.set('back', { ...o, t: Date.now() });
  try {
    history.replaceState(null, '', address(o.at));
  } catch {}
  location.reload();
}
// where you are, to come back to the same spot
function here() {
  const { ride } = W,
    { park: p, up } = ride,
    T = W.town.feet.tank,
    at = up ? { x: T.x, y: -T.z - 2 } : ride; // from the top of the tank you come back at its foot
  return { x: at.x, y: at.y, r: ride.ry, m: ride.mode, h: W.hour, now: W.now, v: ride.view, play: W.play, p: p && { ...p, road: 0 } };
}
function again() {
  W.game.save();
  reopen({ at: W.from, ...here(), live: W.game.on });
}
function restore(o) {
  const { ride } = W;
  if (o.live && W.game.kept()) {
    view(o.v | 0);
    addEventListener('pointerdown', () => W.sound.start(), { once: true });
    return live(W.game.kept());
  }
  mode(o.m);
  ride.place(o.x, o.y, o.r);
  if (o.p) ride.park = { ...o.p, road: null };
  W.now = !!o.now;
  setHour(W.now ? hourThere() : o.h);
  view(o.v | 0);
  if (o.play) {
    W.play = true;
    document.body.classList.add('play');
    $('intro').classList.add('gone');
    addEventListener('pointerdown', () => W.sound.start(), { once: true });
  }
}
// from one village to another: a short jump on the same map, or loading the other map. Without a name: back to the first screen
function visit(id) {
  W.game.save();
  if (VILLAGES[id]?.world !== W.place.world || W.game.on) return reopen({ at: id });
  if (W.ride.up) return say('પહેલા નીચે ઊતરો', 'Climb down from the tank first');
  sheet(null);
  setAuto(false);
  try {
    history.replaceState(null, '', address(id));
  } catch {}
  title(id);
  W.ride.camInit = false;
  if (W.play) say(VILLAGES[id].gu, VILLAGES[id].en);
}

// a small blurred copy of the sky for shiny paint
function environment(R, S) {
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

/* ---------- frame loop ---------- */
const F3 = new THREE.Vector3();
export function step(dt) {
  const { ride, life, S, cam, pl, land } = W;
  U.uTime.value += dt;
  if (W.play || W.still) ride.update(dt);
  else {
    ride.in.go = 0;
    ride.v = 0;
    ride.pose(dt);
  }
  W.dash.update(dt);
  W.foot.update(dt);
  W.sand.dust.update(dt);
  W.game.update(dt, !W.play || !!document.querySelector('.sheet.on'));
  W.rail?.update(dt, ride, W.play);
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
  const top = ride.up?.top, // the view from high above the tank: everything gets ready around the middle of what it shows
    e = top ? { x: W.foot.mid[0], y: W.foot.mid[1] } : { x: cam.position.x, y: -cam.position.z };
  const g = Math.max(H(e.x, e.y), ride.land(e.x, e.y).y) + 0.35;
  if (cam.position.y < g) cam.position.y = g;
  life.update(dt, W.play || W.still ? ride : e, {
    x: ride.x,
    y: ride.y,
    s: ride.s,
    v: Math.abs(ride.v),
    road: ride.road,
    lat: ride.latr,
    ry: ride.ry,
    park: ride.park,
    own: ride.mode === 'walk' ? ride.park && [ride.park.m, ride.park.x, ride.park.h, ride.park.y, ride.park.ry] : [ride.mode, ride.x, ride.h, ride.y, ride.ry],
    avatar: W.play || W.still ? ride.avatar : null,
  });
  W.khet?.update(dt, e, W.play || W.still ? ride : null, U.uNight.value.w < 0.95);
  pl.update(e.x, e.y, false, cam.position.y > 80);
  land.update(cam.position, W.still);
  W.rb.update(e.x, e.y);
  const ahead = Math.min(Math.abs(ride.v) / 9, 1.4);
  W.crops.update(e.x, e.y, W.still);
  W.town.update(e.x, e.y, Math.sin(ride.ry) * ahead, -Math.cos(ride.ry) * ahead, W.still, S, !!top);
  W.beam.userData.update(e.x, e.y);
  const d = cam.getWorldDirection(F3);
  U.uFocus.value.set(cam.position.x + d.x * q.tuftSpan * 0.34, 0, cam.position.z + d.z * q.tuftSpan * 0.34);
  if (top) S.follow(F3.set(e.x, W.foot.tank.y, -e.y), Math.min(Math.max(cam.position.y * 0.9, 150), q.shadow * 0.32));
  else S.follow(F3.set(cam.position.x + d.x * q.span * 0.55, ride.h, cam.position.z + d.z * q.span * 0.55), q.span);
  pl.shade.material.uniforms.uK.value = Math.min(1, S.sun.intensity / 2) * (1 - U.uDusk.value * 0.8);
}
// everything that goes into one picture
export function draw(dt = 0) {
  const { R, scene, cam, S, mirror, post } = W;
  W.dash.look(R, scene);
  cam.updateMatrixWorld();
  W.wide.update(cam.position, S.dir);
  if (mirror && !LV.plain) mirror.update(cam);
  else U.uMirOn.value = 0;
  if (post) post.draw(scene, cam, S, LV.plain);
  else R.render(scene, cam);
  hud(dt);
}
let last = 0,
  odd = 0,
  seen = 0; // pictures since the start
function loop(t) {
  const raw = Math.min((t - last) / 1000, 0.25),
    dt = Math.min(raw, 0.05);
  last = t;
  if (document.hidden || W.R.getContext().isContextLost()) return;
  W.clock && tickClock(dt);
  step(dt);
  W.R.shadowMap.autoUpdate = q.skip < 2;
  if (q.skip > 1) W.R.shadowMap.needsUpdate = !(odd ^= 1); // shadows only in every second picture
  draw(dt);
  W.sound.update(W, U.uDusk.value);
  W.talk.update();
  tune(raw);
  // measures once, when the houses round the first view are there
  if (seen >= 0 && ++seen > 80 && !W.town.waiting) {
    seen = -1;
    if (!W.play) gauge(draw);
  }
}
function orbit(dt, portrait) {
  // a slow look around the place you will start from, behind the title
  const t = (W.ot = (W.ot || 0) + dt),
    { view, to, turn } = W.place.STARTS[W.from],
    [X, Y] = view || to,
    a = turn + Math.sin(t * 0.045) * 0.75, // swings to and fro on the side with the best view
    r = portrait ? 46 : 40,
    x = X + Math.sin(a) * r,
    y = Y - Math.cos(a) * r;
  W.cam.fov = portrait ? 62 : 48;
  W.cam.up.set(0, 1, 0);
  W.cam.position.set(x, H(x, y) + 13.5 + Math.sin(t * 0.11) * 2, -y);
  W.cam.lookAt(X, H(X, Y) + (portrait ? -0.5 : 4.6), -Y); // on a phone held upright the place sits above the title
  W.cam.updateProjectionMatrix();
}

/* ---------- start ---------- */
const show = (id, back) =>
  boot(id, back).catch(e => {
    console.error(e);
    $('say').textContent = e.net
      ? 'Some files did not arrive. Check your signal, then open the page again.'
      : 'This phone or browser could not open the 3D ride (' + e.message + '). Try Chrome or Safari, up to date.';
  });
{
  const b = store.get('back', null),
    back = b && Date.now() - b.t < 20000 ? b : { at: Q.get('at') || (location.hash.includes('game=') && 'khanpur') };
  store.set('back', null);
  choose();
  addEventListener('popstate', () => location.hash.includes('game=') || location.reload()); // the browser's back and forward buttons
  addEventListener('hashchange', () => location.hash.includes('game=') && location.reload()); // a game sent as a link
  if (VILLAGES[back.at]) show(back.at, back);
}
