// Builds the squares of the town beside the page, so that riding stays smooth.
import { useRelief, setExt } from './core.js';
import { load } from './villages.js';
import { Roads } from './world.js';
import { Maker } from './chunk.js';
let maker = null;
onmessage = async ({ data: q }) => {
  if (q.data) {
    setExt(q.data.ext);
    useRelief(q.relief);
    maker = new Maker(q.data, q.rects, new Roads(q.data.roads), q.walls, await load(q.world));
    postMessage({ ready: 1 });
    return;
  }
  const g = maker.make(q.k);
  let o = g.next();
  while (!o.done) o = g.next();
  const a = o.value;
  postMessage(
    { k: q.k, a },
    Object.values(a)
      .filter(v => v.buffer)
      .map(v => v.buffer),
  );
};
