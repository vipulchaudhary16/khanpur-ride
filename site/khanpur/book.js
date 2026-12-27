// The account book (ચોપડો): every page of the village game that is not the village itself.
import { JOBS, BUY, GOODS, WHO, BHENS, NAMES, month, rs, pack, inMilk, dryFor, litres, calfPrice } from './game.js';

const $ = i => document.getElementById(i);
// el('b.big', 'text', child, ...) — text only ever goes in as text
const el = (k, ...c) => {
  const [t, ...cl] = k.split('.'),
    e = document.createElement(t || 'div');
  if (cl.length) e.className = cl.join(' ');
  e.append(...c.filter(x => x !== null && x !== undefined && x !== false));
  return e;
};
const btn = (k, run, ...c) => {
  const b = el('button.' + k, ...c);
  b.type = 'button';
  b.onclick = run;
  return b;
};
const two = (gu, en) => [el('b', gu), el('span', en)];

export class Book {
  // art(id) = an icon and photo(id) = a small picture, both as HTML from main.js
  constructor({ game, art, photo, sheet }) {
    Object.assign(this, { game, sheet });
    this.pic = (k, html) => {
      const e = el('i.pic');
      e.innerHTML = html || art(k);
      return e;
    };
    this.photo = k => this.pic(k, photo(k));
    $('bookX').onclick = () => this.shut();
  }
  shut() {
    this.sheet(null);
    if (this.page === 'sent') this.done && this.done(null);
  }
  show(page, d) {
    const s = this.game.s,
      P = $('bookP');
    this.page = page;
    P.replaceChildren(...this[page](d, s).filter(Boolean));
    P.dataset.page = page;
    if (s) {
      const m = month(s.day);
      $('bookM').textContent = m[0];
      $('bookD').textContent = `${m[1]}, day ${s.day}`;
      $('bookC').textContent = rs(s.cash);
    }
    $('bookC').hidden = page === 'sent';
    if (page === 'sent') {
      $('bookM').textContent = 'કઈ રમત?';
      $('bookD').textContent = 'Which game?';
    }
    this.sheet('bookS');
    $('bookP').parentNode.scrollTop = 0;
  }
  row(gu, en, n, k = '') {
    return el('div.row' + k, el('div', ...two(gu, en)), el('em', typeof n === 'number' ? (n > 0 ? '+' : '') + rs(n) : n));
  }

  /* ---------- the pages ---------- */
  work(_, s) {
    const g = this.game;
    if (s.job) return this.now(s);
    const all = s.made.length === Object.keys(JOBS).length,
      out = [...this.news(), el('h3', 'આજનું કામ', el('span', 'Work this month'))];
    for (const k in JOBS) {
      const J = JOBS[k],
        m = s.made.find(m => m[0] === k),
        pay = k === 'bhens' ? Math.round(g.worth() / 50) * 50 : g.pay(k),
        what = k === 'bhens' && !pay ? 'No milk now. Feed them well, then the calf and the milk come' : J.what,
        b = btn(
          m ? 'job.ok' : 'job',
          () => (this.sheet(null), g.start(k)),
          this.pic(m ? 'tick' : { bhens: 'cow', milk: 'milk', shop: 'bag', taxi: 'lift' }[k]),
          el('div', ...two(J.gu, m ? J.en + ': done' : what)),
          el('em', m ? '+' + rs(m[1]) : pay ? rs(pay) : '–'),
        );
      b.disabled = !!m;
      b.dataset.k = k;
      b.setAttribute('aria-label', `${J.en}, ${m ? 'done' : 'pay ' + rs(pay)}`);
      out.push(b);
    }
    out.push(btn(all ? 'big.eve' : 'big.eve.alt', () => g.evening(), this.pic('moon'), el('span', 'End the day')));
    out.push(...this.goal(s));
    out.push(
      el(
        'div.duo',
        btn('small', () => this.show('herd'), this.pic('cow'), el('span', 'Your buffaloes')),
        btn('small', () => this.show('buy'), this.pic('bag'), el('span', 'What you can buy')),
      ),
    );
    out.push(this.foot());
    return out;
  }
  // what happened in the night, told once
  news() {
    const N = this.game.news || [];
    this.game.news = null;
    return N.map(({ q, calf, sold, dry }) => {
      const [gu, en] = NAMES[q.n];
      return el(
        'div.news',
        this.pic('cow'),
        el(
          'div',
          ...two(
            calf ? 'ખુશખબર!' : gu,
            calf
              ? `${en} has a calf, and gives milk again`
              : sold
                ? `${en}’s calf from last year was sold for ${rs(sold)}`
                : `${en} gives no milk now. Her calf comes in ${dryFor(q)} months`,
          ),
        ),
      );
    });
  }
  // in the middle of a job
  now(s) {
    const j = s.job,
      J = JOBS[j.k],
      out = [el('h3', J.gu, el('span', J.en))];
    if (j.k === 'shop') out.push(...this.list(j));
    else if (j.k === 'bhens') {
      const S = this.game.step,
        n = ['hay', 'feed', 'fill', 'water'].indexOf(S),
        i = n < 0 ? (S === 'go' ? 4 : 3) : n >> 1;
      for (const [k, [gu, en]] of [
        ['ઘાસ', 'Fodder in the trough'],
        ['પાણી', 'Water'],
        ...(this.game.worth()
          ? [
              ['દૂધ દોહો', 'Milk them'],
              ['ડેરી', 'Take the milk to the dairy'],
            ]
          : []),
      ].entries()) {
        const ok = k < (n < 0 ? (S === 'go' ? 3 : 2) : i);
        out.push(el('div.row.order' + (ok ? '.ok' : ''), this.pic(ok ? 'tick' : ['hay', 'pani', 'doh', 'milk'][k]), el('div', ...two(gu, en))));
      }
    } else if (j.k === 'milk') out.push(this.row('દૂધ', `${j.i} of ${j.L.length} houses done`, `${j.milk.toFixed(1)} L`));
    else out.push(this.row('સવારી', 'Passengers taken', `${j.i} of ${this.game.stops}`));
    out.push(btn('big.on', () => this.sheet(null), el('span', 'Keep going')));
    out.push(
      this.sure('small', 'Give up this job', 'Tap again: no money for it', () => (this.game.drop(), this.show('work'))),
      this.foot(),
    );
    return out;
  }
  list(j) {
    return j.L.map((p, i) => {
      const r = el(
        'div.row.order' + (i < j.i - 1 ? '.ok' : ''),
        this.pic(p.g),
        el('div', ...two(GOODS[p.g][0], GOODS[p.g][1])),
        this.pic(i < j.i - 1 ? 'tick' : 'to'),
        el('div', ...two(WHO[p.k][0], WHO[p.k][1])),
      );
      return r;
    });
  }
  slip(_, s) {
    return [
      el('h3', 'કોને શું?', el('span', 'Remember who wants what')),
      ...this.list(s.job),
      btn('big.on', () => (this.sheet(null), this.game.hint()), el('span', 'Got it')),
    ];
  }
  done({ k, rows, sum }, s) {
    const J = JOBS[k];
    return [
      el('h3', k === 'bhens' && !sum ? 'ભેંસ ખુશ છે' : J.done, el('span', J.en + ' done')),
      ...rows.map(([gu, en, n, ok]) => this.row(gu, en, ok ? n : '–', ok ? '' : '.no')),
      el('div.row.sum', el('div', ...two('મળ્યા', 'You got')), el('em', rs(sum))),
      btn('big.on', () => this.show('work'), el('span', s.made.length < Object.keys(JOBS).length ? 'Next work' : 'Go on')),
    ];
  }
  eve(_, s) {
    const a = this.game.account(),
      out = [el('h3', 'મહિનાનો હિસાબ', el('span', 'The month in the book'))];
    for (const [k, n] of s.made) out.push(this.row(JOBS[k].gu, JOBS[k].en, n));
    if (!s.made.length) out.push(this.row('કામ', 'No work done', '–', '.no'));
    if (a.kin) out.push(this.row('ઘરનાએ દોહ્યું', 'Your family milked, and kept some for the house', a.kin));
    out.push(
      this.row('ઘરખર્ચ', 'Food and home', -a.food),
      this.row('ઘાસચારો', s.herd.length > 1 ? `Fodder for ${s.herd.length} buffaloes` : 'Fodder for the buffalo', -a.eat),
    );
    if (a.khol) out.push(this.row('ખોળ', 'Cotton-seed cake', -a.khol));
    out.push(this.row('પેટ્રોલ', `Petrol, ${a.petrol.l.toFixed(1)} litres`, -a.petrol.p));
    if (a.help) out.push(this.row('ઘરની મદદ', 'Your family helps out', a.help));
    out.push(
      el(
        'div.row.sum' + (a.saved < 0 ? '.no' : ''),
        el('div', ...two(a.saved < 0 ? 'ઘટ' : 'બચત', a.saved < 0 ? 'Short this month' : 'Saved this month')),
        el('em', rs(a.saved)),
      ),
    );
    out.push(...this.goal({ ...s, cash: a.cash }, 1));
    const b = btn('big.eve', () => this.night(), this.pic('moon'), el('span', 'Sleep'));
    out.push(
      b,
      btn('small', () => this.show('work'), 'Not yet'),
    );
    return out;
  }
  // what to save for next
  goal(s, look) {
    const k = this.game.goal;
    if (!k) return [];
    const B = BUY[k],
      ok = s.cash >= B.p,
      bar = el('u');
    bar.style.width = Math.min(100, (s.cash / B.p) * 100).toFixed(1) + '%';
    const box = el(
      'div.goal',
      this.photo(k),
      el('div', ...two(B.gu, B.en + ', ' + rs(B.p)), el('i.bar', bar), el('span', ok ? B.note : `${rs(B.p - s.cash)} more to save`)),
    );
    if (ok && !look) box.append(btn('buy', () => this.game.buy(k), 'Buy'));
    return [box];
  }
  new(k) {
    const B = BUY[k],
      see = ['bhens', 'shed', 'ghar', 'mal'].includes(k);
    return [
      el('div.new', this.photo(k), el('b', 'અભિનંદન!'), el('span', B.en)),
      see && btn('big.on', () => (this.sheet(null), this.game.visit()), el('span', 'Go and see it')),
      btn(see ? 'small' : 'big.on', () => this.show('work'), el('span', see ? 'Later' : 'Good')),
    ];
  }
  back() {
    return btn('small', () => this.show('work'), 'Back');
  }
  // everything there is to buy; touch one to save for it
  buy(_, s) {
    const g = this.game,
      now = g.goal,
      out = [el('h3', 'ખરીદી', el('span', 'What you can buy'))];
    for (const k in BUY) {
      const B = BUY[k],
        no = g.bar(k),
        ok = !no && s.cash >= B.p,
        r = el('div.goal' + (no ? '.off' : k === now ? '.now' : ''), this.photo(k), el('div', ...two(B.gu, `${B.en}, ${rs(B.p)}`), el('span', no || B.note)));
      if (ok && !s.job) r.append(btn('buy', () => g.buy(k), 'Buy'));
      else if (!no && k !== now) r.append(btn('buy.want', () => ((s.goal = k), g.save(), this.show('buy')), 'Save for it'));
      else if (!no) r.append(el('em', `${Math.floor((s.cash / B.p) * 100)}%`));
      out.push(r);
    }
    return [...out, this.back()];
  }
  // your animals
  herd(_, s) {
    const g = this.game,
      out = [el('h3', 'તમારી ભેંસો', el('span', `Your buffaloes: ${s.herd.length} of ${g.stalls} places`))];
    s.herd.forEach((q, i) => {
      const [gu, en] = NAMES[q.n],
        B = BHENS[q.k],
        bar = el('u'),
        n = 10 - q.m,
        d = dryFor(q);
      bar.style.width = Math.max(4, q.c * 100) + '%';
      out.push(
        el(
          'div.goal',
          this.photo('bhens'),
          el(
            'div',
            ...two(gu, `${en}, ${B.en.toLowerCase()}`),
            el('i.bar', bar),
            el(
              'span',
              inMilk(q)
                ? `${litres(q).toFixed(1)} litres a day, milk for ${n} more month${n > 1 ? 's' : ''}`
                : `No milk now. Calf in ${d} month${d > 1 ? 's' : ''}`,
            ),
            q.b >= 0 && el('span', q.b ? `Her calf is ${q.b} month${q.b > 1 ? 's' : ''} old` : 'Her calf was just born'),
          ),
        ),
      );
      if (s.job) return;
      const L = [];
      if (q.b > 0) L.push(this.sure('small', `Sell the calf, ${rs(calfPrice(q.b))}`, 'Tap again to sell the calf', () => (g.sell(i, 1), this.show('herd'))));
      if (s.herd.length > 1) L.push(this.sure('small', `Sell ${en}, ${rs(B.sell)}`, `Tap again to sell ${en}`, () => (g.sell(i), this.show('herd'))));
      if (L.length) out.push(el('div.duo', ...L));
    });
    out.push(el('p', 'The bar shows how well they are looked after. Feed and milk them yourself each month, and they give more.'), this.back());
    return out;
  }
  // a game came with the link, and there is one on this phone too
  sent({ a, b, done }) {
    this.done = done;
    const one = (s, gu, en) =>
      btn(
        'job',
        () => ((this.done = null), this.sheet(null), done(s)),
        this.pic('book'),
        el('div', ...two(gu, `${en}: ${month(s.day)[1]}, day ${s.day}`)),
        el('em', rs(s.cash)),
      );
    return [el('p', 'You can keep only one on this phone.'), one(a, 'મોકલેલી રમત', 'From the link'), one(b, 'આ ફોનની રમત', 'On this phone')];
  }
  sure(k, text, again, run) {
    const b = btn(k, () => {
      if (b.dataset.sure) return run();
      b.dataset.sure = 1;
      b.textContent = again;
      setTimeout(() => (delete b.dataset.sure, (b.textContent = text)), 3500);
    });
    b.textContent = text;
    return b;
  }
  foot() {
    const g = this.game;
    g.save();
    let link = '';
    pack(g.s).then(t => (link = location.origin + location.pathname + '#game=' + t));
    const send = btn(
      'small',
      async () => {
        const m = month(g.s.day),
          text = `My Khanpur game: ${m[1]}, day ${g.s.day}, ${rs(g.s.cash)}. Open this link to go on`,
          say = t => (send.lastChild.textContent = t);
        if (g.touch && navigator.share)
          try {
            return await navigator.share({ title: 'ખાનપુર', text, url: link });
          } catch (e) {
            if (e.name === 'AbortError') return;
          }
        try {
          await navigator.clipboard.writeText(link);
          say('Copied. Paste it to yourself');
        } catch {
          prompt('Copy this link and send it to yourself', link);
        }
      },
      this.pic('send'),
      el('span', 'Send my game to myself'),
    );
    send.id = 'send';
    return el(
      'div.feet',
      send,
      this.sure('small', 'Start again', 'Tap again: this game is lost', () => (this.sheet(null), g.begin())),
    );
  }
  // the lamp goes out, and the next month begins
  night() {
    const N = $('night'),
      g = this.game,
      m = month(g.s.day + 1);
    if (N.classList.contains('on')) return;
    $('nightM').textContent = m[0];
    $('nightE').textContent = `${m[1]}, day ${g.s.day + 1}`;
    N.classList.add('on');
    setTimeout(() => {
      this.sheet(null);
      g.sleep();
    }, 900);
    setTimeout(() => {
      N.classList.remove('on');
      this.show('work');
    }, 2900);
  }
}
