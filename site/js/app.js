// What all parts of the page share: the ride that is running, what this device remembers, messages and sheets.
export const W = {}, // the running ride: renderer, camera, roads, town, life, ride, sound, place ... (filled by main.js)
  $ = id => document.getElementById(id),
  Q = new URLSearchParams(location.search), // ?at= picks the village; the others are for checking (CONTRIBUTING.md lists them)
  touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1;

// kept on this device; does nothing where the browser does not allow it
export const store = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem('ride.' + k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('ride.' + k, JSON.stringify(v));
    } catch {}
  },
};

// a message at the top for t seconds: large in the first line, small in the second
let hide = 0;
export function say(big, small = '', t = 3.4) {
  const box = $('msg'),
    line = (tag, text) => {
      const e = document.createElement(tag);
      e.textContent = text;
      box.append(e);
    };
  box.innerHTML = '';
  line('b', big);
  if (small) line('span', small);
  box.classList.add('on');
  clearTimeout(hide);
  hide = setTimeout(() => box.classList.remove('on'), t * 1000);
}

// opens one of the pages: map, settings, account book, all actions; null closes it
export function sheet(id) {
  for (const s of ['mapS', 'setS', 'bookS', 'keysS']) $(s).classList.toggle('on', s === id);
  W.ride.in.go = W.ride.in.stop = W.ride.in.turn = 0;
}
