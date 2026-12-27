// Settings of Bhabhar and Sanva: where a ride can begin, the tour, where to stop, who asks for a lift, names.
// Points are metres from the middle of Bhabhar: x = east, y = north.
import { inside } from '../js/core.js';

// view = what the title screen looks at (without it: the start point), turn = from which side (radians, 0 = from the south)
export const STARTS = {
  bhabhar: { gu: 'ભાભર તરફ', en: 'Riding into Bhabhar', at: [-1062, 366], to: [-811, 314], walk: [-70, 190], walkTo: [-75, 120], turn: 6.0 },
  sanva: {
    gu: 'સનવા તરફ',
    en: 'Riding into Sanva',
    at: [-6170, -1483],
    to: [-6331, -1490],
    walk: [-6334, -1470],
    walkTo: [-6345, -1430],
    view: [-6462, -1078],
    turn: 0.55,
  },
};
// places in the order they are met
const TOWN = ['cow', 'jalaram', 'lati', 'tirupati', 'ramji', 'soni', 'derasar', 'nagar', 'azad', 'tank', 'post', 'bus', 'station'],
  VILLAGE = ['turn', 'dudh', 'panch', 'vmandir', 'talav'];
// the nearer half first, then over to the other one
export const tourFrom = x => (x < -3000 ? [...VILLAGE, ...TOWN] : [...TOWN, ...VILLAGE]);

// where to stop when it is not simply the road in front of the building: a point on the road, and what to look at from there.
// tilt below 0 looks up
export const STOP = {
  cow: { at: [-830, 318] },
  derasar: { at: [288, -216] },
  tank: { at: [245, 142], tilt: -0.34 },
  post: { at: [467, -65], look: [465, -86] },
  soni: { at: [42, -225], look: [80, -238] },
  lati: { look: [-91, 120] },
  tirupati: { look: [-133, 20] },
  azad: { at: [93, -83], look: [128, -63] },
  ramji: { at: [11, -208] },
  jalaram: { look: [-181, 462] },
  panch: { at: [-6470, -865], look: [-6460, -865] },
  turn: { at: [-6331, -1500], look: [-6331, -1512] },
  vmandir: { at: [-6470, -837], look: [-6466, -804], tilt: -0.1 },
  talav: { at: [-6499, -815], look: [-6458, -725] },
  library: { at: [-48, 571] },
  sarvodayb: { at: [-249, -23] },
};
export const LIMITS = [-7955, -1895, 2195, 1535]; // the made part of the map: west, south, east, north
// the most important first: these get their names on the map when there is little room
export const RANK = [
  'cow',
  'panch',
  'station',
  'bus',
  'jalaram',
  'derasar',
  'nagar',
  'talav',
  'vmandir',
  'dudh',
  'tirupati',
  'ramji',
  'turn',
  'apmc',
  'soni',
  'lati',
  'azad',
  'gayatri',
  'tank',
  'chc',
  'post',
  'adarsh',
  'sarvodayb',
  'school1',
  'eye',
  'library',
  'model',
  'vidya',
  'pump',
  'sub',
  'harigau',
  'jalgau',
];
export const ALWAYS_NAMED = ['cow', 'panch', 'station', 'harigau', 'turn'];
// what the map can show, from the smallest: [west, south, east, north], and its name on the button
export const WINDOWS = {
  town: { t: 'ભાભર', box: [-930, -640, 960, 800] },
  village: { t: 'સનવા', box: [-6760, -1560, -6120, -600] },
  all: { t: 'બધું', box: [-7000, -1800, 2100, 1500] },
};

// people with a raised hand: a point near the road, and the side they stand on (1 = left when going along it)
export const WAIT = [
  [-790, 285, 1],
  [-300, 196, -1],
  [-76, 205, 1],
  [-72, 60, 1],
  [100, 232, -1],
  [255, -40, 1],
  [420, 60, -1],
  [735, 392, 1],
  [880, 455, -1],
  [-60, 420, 1],
  [150, -250, 1],
  [560, -90, -1],
  [1580, -560, 1],
  [-700, -200, 1],
  [-6331, -1478, 1],
  [-6420, -1180, -1],
  [-6487, -1000, 1],
  [-6470, -830, -1],
  [-6230, -782, 1],
  [-5080, 1130, 1],
  [-3890, 905, 1],
  [-4600, -1440, 1],
];
const FROM_TOWN = [
    'cow',
    'jalaram',
    'tirupati',
    'ramji',
    'derasar',
    'nagar',
    'tank',
    'bus',
    'station',
    'chc',
    'apmc',
    'post',
    'gayatri',
    'panch',
    'vmandir',
    'turn',
  ],
  FROM_SANVA = ['panch', 'talav', 'turn', 'vmandir', 'dudh', 'vidya', 'cow', 'bus', 'station', 'chc'];
export const goals = x => (x < -3000 ? FROM_SANVA : FROM_TOWN);
// where you are when no place is close
export const zoneName = (x, y, zones) => {
  if (x < -6200 && y > -1360 && y < -760) return ['સનવા', 'Sanva'];
  if (x > -900 && inside(zones.town, x, y)) return ['ભાભર', 'Bhabhar'];
  if (x > -5250 && x < -4550 && y < -1040) return ['વાઘપુરા', 'Vaghpura'];
  return null;
};
// how people live around a point: in a bazaar, at the cow shelters or among fields
export const zone = (x, y) => (x > -1000 ? 'town' : x > -4700 && x < -3300 && y > 300 ? 'gaushala' : 'farm');
// what you look at first from the top of the water tank, and what is said there
export const TANK = { look: [32, -104], gu: 'ટાંકી ઉપરથી આખું ભાભર', en: 'All of Bhabhar from the top. Drag to look around' };
export const SHARP_SIGNS = true; // there is a larger picture of the signboards for computers, signs_hd.webp
// the icon of each place in the list under the map; the others are temples
export const KIND = {
  cow: 'gay',
  harigau: 'gay',
  jalgau: 'gay',
  nagar: 'office',
  panch: 'office',
  adarsh: 'school',
  school1: 'school',
  sarvodayb: 'school',
  model: 'school',
  vidya: 'school',
  chc: 'care',
  eye: 'care',
  library: 'library',
  post: 'post',
  tank: 'tank',
  station: 'train',
  sub: 'power',
  pump: 'fuel',
  apmc: 'shop',
  bus: 'bus',
  tirupati: 'shop',
  soni: 'shop',
  lati: 'shop',
  azad: 'tree',
  turn: 'road',
  dudh: 'milk',
  talav: 'water',
};
// no recordings of voices yet, so the guide says nothing here. Its lines (TELL) have to come from people of Bhabhar and Sanva
export const BELLS = [];
