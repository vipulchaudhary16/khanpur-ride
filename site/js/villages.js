// The villages, in the order of the first screen. To add one: make its folder (CONTRIBUTING.md says what goes in), put a line here and a
// card into index.html. world = the folder with its map and buildings; two villages can share one. Its STARTS (place.js) needs a start
// with the same name as here.
export const VILLAGES = {
  khanpur: { world: 'khanpur', gu: 'ખાનપુર', en: 'Khanpur', line: 'Ride through Khanpur, near Tharad, on its real road.' },
  bhabhar: { world: 'bhabhar', gu: 'ભાભર', en: 'Bhabhar', line: 'Ride through the town of Bhabhar on its real roads. Sanva is 6 km west.' },
  sanva: { world: 'bhabhar', gu: 'સનવા', en: 'Sanva', line: 'Ride through Sanva on its real roads. Bhabhar is 6 km east.' },
};

// all that the engine has to know about one world: settings (place.js), buildings (build.js) and who stands around there (people.js)
export const load = async world => Object.assign({ world }, ...(await Promise.all(['place', 'build', 'people'].map(f => import(`../${world}/${f}.js`)))));
