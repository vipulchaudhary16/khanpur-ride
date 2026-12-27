// Settings of Khanpur: where a ride can begin, the tour, where to stop, who asks for a lift, names.
// Points are metres from the middle of the village: x = east, y = north.

// the highway is a long way off on foot, so walkers begin a little before Shenal Mataji's temple.
// view = what the title screen looks at, turn = from which side (radians, 0 = from the south)
export const STARTS = {
  khanpur: {
    gu: 'ખાનપુર તરફ',
    en: 'Riding towards Khanpur',
    at: [452, 1478],
    to: [300, 1435],
    walk: [322, 490],
    walkTo: [310, 450],
    view: [-112, 122],
    turn: 1.4,
  },
};
const TOUR = ['shenal', 'parlour', 'goga', 'shiv', 'hanuman', 'school', 'dairy', 'naklang', 'vijay', 'chamunda', 'chowk', 'bapu', 'home'];
export const tourFrom = () => TOUR;

// where to stop: a point on the road, and what to look at from there when it is not simply the building
export const STOP = {
  canal: { at: [440, 1476], look: [405, 1330] },
  shenal: { at: [290, 426] },
  parlour: { at: [292, 374] }, // before the turn, the shop is straight ahead
  goga: { at: [104, 266] },
  sikotar: { at: [57, 241] },
  chowk: { at: [-97, 116], look: [-127, 131] },
  hanuman: { at: [-97.5, 121] },
  shiv: { at: [-143, 197] },
  dairy: { at: [-91, 80] },
  tank: { at: [-192, 134] },
  school: { at: [-96, 105], look: [-126, 104] },
  panch: { at: [-101, 82] },
  anganwadi: { at: [-178, 72] },
  vijay: { at: [-77, 18] },
  chamunda: { at: [-40.6, -4] },
  sachiyar: { at: [-80, -22] },
  naklang: { at: [-283, 305.5] },
  pond: { at: [-272, 3], look: [-320, 110] },
  bapu: { at: [-462, -120] },
  home: { at: [-1846, 322], look: [-1812, 326] },
};
export const LIMITS = [-2020, -1150, 1600, 1980]; // the made part of the map: west, south, east, north
// the most important first: these get their names on the map when there is little room
export const RANK = [
  'ghar',
  'home',
  'hanuman',
  'naklang',
  'shiv',
  'goga',
  'shenal',
  'chamunda',
  'bapu',
  'parlour',
  'vijay',
  'school',
  'chowk',
  'dairy',
  'sikotar',
  'sachiyar',
  'panch',
  'tank',
  'pond',
  'anganwadi',
  'canal',
];
export const ALWAYS_NAMED = ['chowk', 'shenal', 'naklang', 'canal', 'home', 'ghar'];
// what the map can show, from the smallest: [west, south, east, north], and its name on the button
export const WINDOWS = {
  village: { t: 'ગામ', box: [-640, -295, 350, 485] },
  all: { t: 'રસ્તા', box: [-2080, -970, 1650, 1930] },
};

// people with a raised hand: a point near the road, and the side they stand on (1 = left when going along it)
export const WAIT = [
  [318, 1130, 1],
  [291, 358, -1],
  [118, 262, 1],
  [-92, 96, 1],
  [-78, 4, -1],
  [-176, 72, 1],
  [-192, 150, 1],
  [-420, -128, 1],
  [330, -160, 1],
];
// each has a recording "to_..." in voice/
const GOALS = [
  'canal',
  'shenal',
  'parlour',
  'goga',
  'sikotar',
  'chowk',
  'hanuman',
  'shiv',
  'tank',
  'dairy',
  'school',
  'panch',
  'anganwadi',
  'vijay',
  'chamunda',
  'sachiyar',
  'naklang',
  'bapu',
  'pond',
];
export const goals = () => GOALS;
// where you are when no place is close and the road has no name
export const zoneName = (x, y, zones, road) => (road ? ['ખાનપુર ગામ', 'Village lane'] : null);
export const zone = () => 'farm'; // how people live around a point: cattle at every second house
export const NEAR = 2; // few houses, so they can be drawn in full from this many times further away than in a town
// what you look at first from the top of the water tank, and what is said there
export const TANK = { look: [-95, 60], gu: 'ટાંકી ઉપરથી આખું ગામ', en: 'The whole village from the top. Drag to look around' };
// what the guide says here, see talk.js: line, button it points at, words on the screen
export const TELL = {
  hello: ['', 'રામ રામ!', 'Welcome to Khanpur. Come, I will show you the village'],
  can_tank: ['', 'ટાંકી ઉપર ચડો', 'Climb the water tank to see the whole village'],
  can_auto: ['auto', 'જાતે ન ચલાવવું હોય તો', 'Touch the wheel, and I will take you round the village'],
  auto: ['', 'આરામથી બેસો', 'Sit back. I will take you round the village'],
  end: ['', 'ફરી આવજો', 'That was the whole village. Come again'],
  // living here, see game.js
  g_hello: ['', 'રામ રામ!', 'You live in Khanpur now. Work, earn, and build a good life'],
  g_work: ['', 'આજે શું કામ?', 'Which work today? Choose one'],
  g_milk: ['', 'ધીમે ચલાવજો', 'Follow the yellow arrows, collect milk from the houses and take it to the dairy. Ride gently, or it spills'],
  g_shop: ['', 'વિજય સ્ટોર', 'Follow the yellow arrows to the store, and take the goods to the houses'],
  g_taxi: ['', 'સવારી લો', 'Follow the yellow arrows to a raised hand, and take them where they ask'],
  g_house: ['', 'તમારું ઘર', 'This is your house, and this is your buffalo. Every morning begins here'],
  g_bhens: ['', 'ભેંસની સંભાળ', 'Look after your buffalo: give fodder and water, then milk her'],
  g_doh: ['', 'વારાફરતી દબાવો', 'Press with both hands in turn, slowly'],
  g_dudh: ['', 'વાહ!', 'The milk is there. Now take it to the dairy with care'],
  g_calf: ['', 'ખુશખબર!', 'Your buffalo has a calf'],
  g_ghar: ['', 'જુઓ તમારું ઘર', 'See how fine your house has become'],
  g_eve: ['', 'સાંજ પડી', 'Evening. Let us look at the account'],
  g_new: ['', 'અભિનંદન!', 'This is yours now'],
  g_next: ['', 'નવો મહિનો', 'A new month begins. Let us get to work'],
};
export const BELLS = ['shenal', 'goga', 'sikotar', 'hanuman', 'shiv', 'sachiyar', 'chamunda', 'naklang', 'bapu']; // temples where you can ring
// the icon of each place in the list under the map; the others are temples
export const KIND = {
  parlour: 'shop',
  vijay: 'shop',
  chowk: 'tree',
  tank: 'tank',
  dairy: 'milk',
  school: 'school',
  panch: 'office',
  anganwadi: 'child',
  canal: 'water',
  pond: 'water',
  home: 'home',
  ghar: 'home',
};

export const SETTLE = true; // people and parked vehicles step aside from walls, posts and each other when the village opens
// living here: work, money and a home of your own. Loaded only for this village
export const LIVE = () => import('./live.js');
