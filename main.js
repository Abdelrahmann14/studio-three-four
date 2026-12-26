/* Studio Three Four. Content lives in PROJECTS and EPISODES; edit those first. */

const SERIES = [
  ['Creative direction', 'Omar Kamali'], ['DOP', 'Amer Mohamed'], ['Styling', 'Daniel Negron Stapel'],
  ['Hair', 'Ivan Kuz'], ['Make-up', 'Sonia Abed'],
];

const PROJECTS = [
  { id: 'cartier', n: 5, r: .8, title: 'Cartier', line: 'ELLE Arabia, November 2026', film: 'video/cartier',
    alt: 'Cartier bag editorial for ELLE Arabia',
    credits: [['Creative direction', 'Omar Kamali'], ['Photography', 'Ben Cope'], ['Videography', 'Bassem El Dabour'], ['Featuring', 'Baran Ghiasvand'], ['Styling', 'Polina Shabelnikova'], ['Hair and make-up', 'Safiyah Cassim'], ['Group editor', 'Valia Taha'], ['Production, ELLE', 'Ahd Sakr'], ['Location', 'Heaf, Marsa Al Arab']] },
  { id: 'timaran', n: 3, r: .773, title: 'Timaran', line: 'Fashion, August 2026', alt: 'Tailored looks for Timaran', credits: [] },
  { id: 'theatrical', n: 3, r: .806, title: 'Theatrical', line: 'Blunt, structured, unapologetic', alt: 'Polka dot blazer, red tights and a black bob on white',
    credits: [...SERIES, ['Set design', 'Omar Kamali, Omar Hatem'], ['Model', 'Sveta'], ['Blazer', 'Fay Ezzat via L’atelier']] },
  { id: 'nana', n: 5, r: .758, title: 'Remember Nana?', line: 'Editorial, October 2026', alt: 'A red-haired scientist in cream tailoring in a white laboratory', credits: [] },
  { id: 'rooted', n: 3, r: .766, title: 'Deeply rooted', line: 'Editorial, June 2026', alt: 'Black croc-effect leather against a dark wood wall',
    credits: [...SERIES, ['Set design', 'Omar Kamali, Omar Hatem'], ['Model', 'Mos, Jeel Mgmt'], ['Outfit', 'Fay Ezzat via L’atelier']] },
  { id: 'precision', n: 2, r: .768, title: 'Precision and contradiction', line: 'Editorial, May 2026', alt: 'Red dress, wet hair and a chrome sphere under cold light',
    credits: [['Wearing', 'Magda Butrym via That Concept Store']] },
  { id: 'familiar', n: 3, r: .5625, title: 'Unexpectedly familiar', line: 'Editorial, May 2026', alt: 'Sculptural black tailoring and a banana crown on yellow', credits: [] },
];

const EPISODES = [
  { t: 'The teaser', s: 'Everyone remembers it differently.', d: '0:24' },
  { t: 'Who did it?', s: 'Three suspects. Three stories. One truth.', d: '1:03' },
  { t: 'The interrogation', s: 'Everyone has a different story. But one doesn’t add up.', d: '0:48' },
  { t: 'The night of the camera', s: 'The camera was last seen on the rooftop.', d: '0:52' },
  { t: 'The clue', s: 'A new clue has surfaced.', d: '0:55' },
];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 820px)');

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* Opening: --k is the key light (0 silhouette, 1 fully lit), --out is the walk away from her */
const lights = $('.lights'), stage = $('.set'), bar = $('.bar');
const paused = calm; // still used by the film previews below
function keyLight() {
  if (calm) { stage.style.setProperty('--k', 1); return; }
  const p = clamp(scrollY / Math.max(1, lights.offsetHeight - innerHeight));
  if (scrollY > lights.offsetHeight) return;
  stage.style.setProperty('--k', ramp(p, .02, .52).toFixed(4));
  stage.style.setProperty('--out', ramp(p, .5, 1).toFixed(4));
}
if (matchMedia('(hover: hover)').matches && !calm) stage.addEventListener('pointermove', e => stage.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)));

/* Statement: the line lights up letter by letter. Screen readers get the plain sentence. */
const say = $('.say-big'), letters = [];
if (!calm) {
  const plain = el('span', { className: 'sr', textContent: say.textContent });
  const shown = el('span', { ariaHidden: 'true' });
  [...say.childNodes].forEach(n => {
    const box = n.nodeType === 1 ? el(n.tagName) : shown;
    n.textContent.split(/( )/).forEach(w => {
      if (w === ' ') { box.append(' '); return; }
      if (!w) return;
      const word = el('span', { className: 'word' });
      [...w].forEach(c => { const l = el('span', { textContent: c }); letters.push(l); word.append(l); });
      box.append(word);
    });
    if (box !== shown) shown.append(box);
  });
  say.replaceChildren(plain, shown);
}
let read = -1;
function readLine() {
  if (!letters.length) return;
  const r = say.getBoundingClientRect(), p = clamp((innerHeight * .86 - r.top) / (innerHeight * .5 + r.height * .6));
  const at = p * (letters.length + 9);
  if (Math.abs(at - read) < .05) return;
  read = at;
  letters.forEach((l, i) => { l.style.opacity = (.13 + .87 * clamp((at - i) / 9)).toFixed(2); });
}

const toned = $$('[data-tone]').filter(n => n !== bar);
let queued = false;
function onScroll() {
  queued = false;
  keyLight(); readLine(); moveWork(); walk();
  bar.classList.toggle('is-past', scrollY > innerHeight * .5);
  growBean();
  const under = toned.findLast(n => { const r = n.getBoundingClientRect(); return r.top <= 34 && r.bottom > 34; });
  if (under) {
    const early = (under === invent && !invent.classList.contains('is-full')) || (under === room && !room.classList.contains('is-open'));
    bar.dataset.tone = early ? 'light' : under.dataset.tone;
    bar.style.background = under === lights || under === room ? 'none' : getComputedStyle(under).backgroundColor;
  }
  rollCredits();
}

/* Black Bean: the photo pins to the screen and its own big dot grows out of it.
   DOT is where that dot sits in the photo, as fractions of its size; its traced outline is the path in .bean. */
const bean = $('.bean'), invent = $('.invent'), pin = $('.do-pin'), scene = $('.do'), dots = $('.do-img'), shape = $('.bean path');
const DOT = { x: 0.24437, y: 0.93209, w: 3301, h: 4096, min: 0.12443, up: 0.12966 };
const GROW = 1.3; // screens of scrolling the growth takes; keep in step with .do-pin::after
function growBean() {
  const text = $('.invent-stage');
  if (calm) { invent.classList.add('is-full'); text.style.setProperty('--t', 1); return; }
  const W = innerWidth, H = innerHeight, tall = scene.offsetHeight;
  scene.style.top = Math.min(0, H - tall) + 'px';
  const p = Math.min(1, Math.max(0, (H - tall - pin.getBoundingClientRect().top) / (H * GROW)));
  const full = p >= 1;
  const growing = p > 0 && !full;
  bean.style.display = growing ? 'block' : 'none';
  invent.classList.toggle('is-full', full);
  text.style.setProperty('--t', Math.min(1, Math.max(0, (p - .86) / .14)).toFixed(3));
  if (!growing) { bar.classList.remove('is-away'); return; }
  // where the dot sits on screen (object-fit: cover, object-position: 60% 100%)
  const r = dots.getBoundingClientRect(), k = Math.max(r.width / DOT.w, r.height / DOT.h), iw = DOT.w * k, ih = DOT.h * k;
  const cx = r.left + (r.width - iw) * .6 + DOT.x * iw, cy = r.top + (r.height - ih) + DOT.y * ih;
  const far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.02;
  const s = iw * (far / (DOT.min * iw)) ** (p ** 1.15);
  shape.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${s.toFixed(1)})`);
  shape.style.fill = `color-mix(in srgb, #111011, #36080a ${Math.round(Math.min(1, p * 1.2) * 100)}%)`;
  bar.classList.toggle('is-away', cy - DOT.up * s < 70); // step aside while the edge of the bean passes
}

/* Credits: the name nearest the reading line (or under the pointer) picks the frame */
const names = $$('.roll [data-pic]'), rollPic = $('.roll-pic');
let held = null, lit = null;
function rollCredits() {
  const box = $('.credits').getBoundingClientRect();
  if (box.top > innerHeight * 3 || box.bottom < 0) return;
  if (!rollPic.children.length ) rollPic.append(...names.map(n => el('img', { alt: '', src: `img/${n.dataset.pic}-720.webp` })));
  const mid = n => { const r = n.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - innerHeight * (small.matches ? .7 : .5)); };
  const now = held || names.reduce((a, b) => mid(b) < mid(a) ? b : a);
  if (now === lit && $('.roll-pic .on')) return;
  lit = now;
  names.forEach((n, i) => { n.classList.toggle('on', n === now); rollPic.children[i]?.classList.toggle('on', n === now); });
}
names.forEach(n => {
  n.onpointerenter = e => { if (e.pointerType === 'mouse') { held = n; rollCredits(); } };
  n.onpointerleave = () => { held = null; };
});

let moveWork = () => {}; // set by the look of the work section, see below

/* The screening room: it shows through a 3:4 frame, the studio's own proportions, until you walk in */
const room = $('.room'), ui = $('.room-ui');
let set3d = null, inside = null;
function walk() {
  if (!set3d) return;
  const at = clamp(-room.getBoundingClientRect().top / (room.offsetHeight - innerHeight));
  room.style.setProperty('--o', ramp(at, 0, .42).toFixed(4));
  room.classList.toggle('is-open', at > .37);
  set3d.walk(ramp(at, .1, .95));
  const now = at < .3 ? 0 : at > .72 ? 1 : -1;
  if (now === inside) return;
  inside = now;
  $$('.stop', ui).forEach((n, i) => n.classList.toggle('on', i === now));
}

const ask = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
onScroll();

/* Work. Three looks to choose from while the studio decides: ?work=1 (default), 2 or 3 in the address.
   Once one is picked, delete the other two here and in style.css. */
const src = (p, i, w) => `img/${p.id}-${i}-${w}.webp`;
const work = $('.work'), LOOK = new URLSearchParams(location.search).get('work') || '1';
const shot = (k, i, sizes, more = {}) => el('img', { className: PROJECTS[k].id !== 'cartier' ? '' : i === 1 ? 'keep-r' : 'keep-l', alt: `${PROJECTS[k].alt}, image ${i}`, loading: 'lazy', decoding: 'async', sizes, srcset: `${src(PROJECTS[k], i, 720)} 720w, ${src(PROJECTS[k], i, 1500)} 1500w`, src: src(PROJECTS[k], i, 720), ...more });
const openAt = (pic, k, i) => morph(pic, () => show(PROJECTS[k], pic, i - 1), () => strip.children[i - 1]);

/* 1. Three frames, edge to edge. Scrolling changes the project: each frame is wiped by the next photo, one after the other. */
function lookFrames() {
  // which photo goes in which frame; a photo marked "a" or "b" is one picture running across two frames
  const PICK = { cartier: small.matches ? [1, 4, 5] : [4, 5, 1], timaran: [2, 1, 3], theatrical: [1, 2, 3], nana: [2, 1, 4], rooted: [1, 2, 3], precision: small.matches ? [2, '1a', '1b'] : ['2a', '2b', 1], familiar: [1, 2, 3] };
  const frames = [0, 1, 2].map(c => el('div', { className: 'frame' }, ...PROJECTS.map((p, k) => {
    const pick = String(PICK[p.id][c]), n = parseInt(pick), half = pick.slice(1);
    const pic = shot(k, n, small.matches ? '100vw' : half ? '67vw' : '34vw', { loading: k ? 'lazy' : 'eager' });
    if (half) pic.classList.add('half-' + half);
    return el('button', { type: 'button', className: 'leaf', ariaLabel: `Open ${p.title}`, onclick: () => openAt(pic, k, n) }, pic);
  })));
  const names = el('ul', { className: 'frames-names' }, ...PROJECTS.map(p => el('li', {}, el('h3', { textContent: p.title }), el('p', { textContent: p.line }))));
  const open = el('button', { type: 'button', className: 'btn', textContent: 'See the project', onclick: () => $$('.leaf', frames[0])[now].click() });
  const ticks = el('div', { className: 'ticks' }, ...PROJECTS.map((p, k) => el('button', { type: 'button', ariaLabel: p.title, onclick: () => scrollTo({ top: work.offsetTop + pace() * k, behavior: 'smooth' }) })));
  work.replaceChildren(el('div', { className: 'frames-stage' }, el('h2', { className: 'sr', textContent: 'Selected work' }), el('div', { className: 'frames' }, ...frames), el('div', { className: 'frames-foot' }, el('div', { className: 'frames-roll' }, names), ticks, open)));
  const pace = () => (work.offsetHeight - innerHeight) / (PROJECTS.length - 1);
  const leaves = frames.map(f => $$('.leaf', f));
  let now = -1;
  return () => {
    const at = clamp(-work.getBoundingClientRect().top / pace(), 0, PROJECTS.length - 1), base = Math.min(PROJECTS.length - 2, Math.floor(at)), f = at - base;
    leaves.forEach((col, c) => {
      const t = calm ? Math.round(f) : ramp(f, .16 + c * .13, .58 + c * .13), way = c === 1 ? -1 : 1;
      col.forEach((leaf, k) => {
        const next = k === base + 1, seen = k === base ? t < 1 : next && t > 0;
        leaf.style.visibility = seen ? 'visible' : 'hidden'; leaf.style.zIndex = next ? 2 : 1;
        if (!seen) return;
        leaf.style.transform = next ? `translateY(${way * (1 - t) * 100}%)` : '';
        leaf.firstChild.style.transform = next ? `translateY(${-way * (1 - t) * 62}%)` : `translateY(${-way * t * 24}%)`;
      });
    });
    const roll = base + (calm ? Math.round(f) : ramp(f, .29, .71));
    names.style.transform = `translateY(${-roll * 100 / PROJECTS.length}%)`;
    const k = Math.round(roll);
    if (k !== now) { now = k; $$('button', ticks).forEach((b, i) => b.setAttribute('aria-current', i === k)); $$('li', names).forEach((n, i) => { n.ariaHidden = i !== k; }); }
  };
}

/* 2. The wall: every photo, edge to edge, the columns sliding past each other. Pointing at one lights its whole project. */
function lookWall() {
  const photos = PROJECTS.flatMap((p, k) => Array.from({ length: p.n }, (_, i) => [k, i + 1]));
  const mixed = photos.map((_, i) => photos[i * 7 % photos.length]); // 7 and 24 share no factor, so each photo appears once
  const build = () => {
    const n = small.matches ? 2 : 4, cols = Array.from({ length: n }, () => el('div', { className: 'wall-col' }));
    mixed.forEach(([k, i], j) => {
      const pic = shot(k, i, small.matches ? '50vw' : '25vw');
      const tile = el('button', { type: 'button', className: 'tile', ariaLabel: `Open ${PROJECTS[k].title}`, onclick: () => openAt(pic, k, i), onpointerenter: e => e.pointerType === 'mouse' && light(k), onfocus: e => e.target.matches(':focus-visible') && light(k), onblur: () => light(-1) }, pic, el('span', { textContent: PROJECTS[k].title }));
      tile.dataset.k = k; cols[j % n].append(tile);
    });
    grid.replaceChildren(...cols);
  };
  const grid = el('div', { className: 'wall', onpointerleave: () => light(-1) }), tag = el('p', { className: 'wall-tag', ariaHidden: 'true' });
  const light = k => { grid.classList.toggle('is-lit', k >= 0); $$('.tile', grid).forEach(t => t.classList.toggle('on', +t.dataset.k === k)); if (k >= 0) tag.textContent = PROJECTS[k].title; tag.classList.toggle('on', k >= 0); };
  work.replaceChildren(el('h2', { textContent: 'Selected work' }), grid, tag);
  build(); small.addEventListener('change', build);
  return () => {
    if (calm) return;
    const r = work.getBoundingClientRect(), p = clamp((innerHeight - r.top) / (r.height + innerHeight)) - .5;
    $$('.wall-col', grid).forEach((c, i) => { c.style.transform = `translateY(${(i % 2 ? -1 : 1) * p * (small.matches ? 110 : 260)}px)`; });
  };
}

/* 3. The index: seven names across the full width. The one you point at opens onto its photos. */
function lookIndex() {
  const rows = PROJECTS.map((p, k) => {
    const pics = Array.from({ length: p.n }, (_, i) => { const pic = shot(k, i + 1, small.matches ? '62vw' : '24vw'); return el('button', { type: 'button', ariaLabel: `Open ${p.title}, image ${i + 1}`, onclick: () => openAt(pic, k, i + 1) }, pic); });
    const row = el('li', { onpointerenter: e => e.pointerType === 'mouse' && open(k) },
      el('button', { type: 'button', className: 'index-name', onclick: () => open(k), onfocus: () => open(k) }, el('span', { textContent: p.title }), el('small', { textContent: p.line })),
      el('div', { className: 'index-more' }, el('div', { className: 'index-pics' }, ...pics)));
    return row;
  });
  const open = k => rows.forEach((r, i) => r.classList.toggle('on', i === k));
  work.replaceChildren(el('h2', { className: 'sr', textContent: 'Selected work' }), el('ul', { className: 'index' }, ...rows));
  open(0);
  return () => {};
}

work.dataset.look = LOOK;
moveWork = ({ 2: lookWall, 3: lookIndex }[LOOK] || lookFrames)();
moveWork(); // set the first project up now, not on the first scroll

/* Morph one picture into another with the View Transitions API; older browsers get a plain cut */
let morphing = false;
async function morph(before, change, after) {
  if (calm || !document.startViewTransition) { if (!calm) view.classList.add('is-cut'); change(); return; }
  if (morphing) return;
  morphing = true; view.classList.remove('is-cut');
  before.style.viewTransitionName = 'shot';
  let target;
  const t = document.startViewTransition(async () => {
    before.style.viewTransitionName = '';
    change();
    target = after();
    if (target?.decode) await Promise.race([target.decode().catch(() => {}), new Promise(r => setTimeout(r, 700))]);
    if (target) target.style.viewTransitionName = 'shot';
  });
  t.ready.catch(() => {}); // a resized window cancels the animation, not the change
  await t.finished.catch(() => {});
  if (target) target.style.viewTransitionName = '';
  morphing = false;
}

/* Project viewer */
const view = $('.view'), strip = $('.strip'), count = $('.view-count');
let at = 0, from;
function show(p, card, start = 0) {
  from = card; at = start;
  $('#view-title').textContent = p.title;
  $('.view-line').textContent = p.line;
  $('.view-credits').replaceChildren(...p.credits.map(([r, n]) => el('div', {}, el('dt', { textContent: r }), el('dd', { textContent: n }))));
  const items = Array.from({ length: p.n }, (_, i) => el('img', { alt: `${p.alt}, image ${i + 1}`, src: src(p, i + 1, 1500) }));
  items.forEach(n => { n.style.aspectRatio = p.r; }); // keeps its width before it loads
  if (p.film) items.push(el('video', { src: p.film + '.mp4', poster: p.film + '.webp', controls: true, playsInline: true, preload: 'none' }));
  strip.replaceChildren(...items);
  view.showModal();
  document.documentElement.style.overflow = 'hidden';
  strip.scrollTo({ left: start ? strip.children[start].offsetLeft - strip.offsetLeft : 0, behavior: 'instant' }); mark();
}
const mark = () => {
  count.textContent = `${at + 1} of ${strip.children.length}`;
  $('[data-go="-1"]').disabled = at === 0;
  $('[data-go="1"]').disabled = at === strip.children.length - 1;
};
const go = d => {
  at = Math.min(strip.children.length - 1, Math.max(0, at + d));
  strip.scrollTo({ left: strip.children[at].offsetLeft - strip.offsetLeft, behavior: calm ? 'auto' : 'smooth' });
  mark();
};
$$('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));
let settle;
strip.addEventListener('scroll', () => {
  clearTimeout(settle);
  settle = setTimeout(() => {
    if (!strip.children.length) return;
    const end = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4;
    const x = strip.scrollLeft + strip.offsetLeft;
    const near = [...strip.children].reduce((b, n, i, a) => Math.abs(n.offsetLeft - x) < Math.abs(a[b].offsetLeft - x) ? i : b, 0);
    if (!end || near > at) at = near;
    mark();
  }, 140);
}, { passive: true });
view.addEventListener('keydown', e => {
  if (e.target.tagName === 'VIDEO') return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
});
const hide = () => morph(strip.children[at], () => view.close(), () => from);
$('.view-x', view).onclick = hide;
view.addEventListener('cancel', e => { e.preventDefault(); hide(); });
view.addEventListener('close', () => { strip.replaceChildren(); document.documentElement.style.overflow = ''; from?.closest('button')?.focus({ preventScroll: true }); });

/* Films */
const player = $('.player'), film = $('.player video'), peek = $('.peek');
let chosen = 0;
function peekAt(i) { // silent preview while the pointer rests on an episode
  if (calm || player.classList.contains('is-on')) return;
  peek.poster = `video/ep${i}.webp`; peek.src = `video/peek${i}.mp4`;
  player.classList.add('is-peek'); $('.sub span').textContent = EPISODES[i].s;
  peek.play().catch(() => {});
}
function unpeek() {
  if (!player.classList.contains('is-peek')) return;
  peek.pause(); player.classList.remove('is-peek'); $('.sub span').textContent = EPISODES[chosen].s;
}
function pick(i, play) {
  chosen = i; unpeek();
  film.pause();
  film.controls = false; player.classList.remove('is-on');
  film.poster = `video/ep${i}.webp`; film.src = `video/ep${i}.mp4`;
  film.setAttribute('aria-label', `Mazeej Hotel: ${EPISODES[i].t}`);
  $('.sub span').textContent = EPISODES[i].s;
  $$('.eps button').forEach((b, k) => b.setAttribute('aria-current', k === i));
  if (play) start();
}
const start = () => { player.classList.add('is-on'); film.controls = true; film.play().catch(() => {}); };
EPISODES.forEach((e, i) => $('.eps').append(el('li', {}, el('button', { type: 'button', onclick: () => pick(i, true), onpointerenter: ev => ev.pointerType === 'mouse' && peekAt(i), onpointerleave: unpeek }, e.t, el('small', { textContent: e.d })))));
$('.play').onclick = start;
film.addEventListener('ended', () => { pick(Math.min(chosen + 1, EPISODES.length - 1), false); });
pick(0, false);

/* Phones have no pointer to hover with, so the previews play by themselves, one after another,
   while the player is on screen. "Play with sound" opens the episode being previewed. */
const touch = matchMedia('(hover: none)');
let seen = false, left = EPISODES.length;
function tour() {
  const go = (touch.matches || small.matches) && seen && !paused && !calm && left > 0 && !player.classList.contains('is-on');
  if (!go) { if (touch.matches || small.matches) unpeek(); return; }
  if (!player.classList.contains('is-peek')) { peek.loop = false; peekAt(chosen); }
}
peek.addEventListener('ended', () => {
  if (peek.loop || --left <= 0) { pick(chosen, false); return; }
  pick((chosen + 1) % EPISODES.length, false); tour();
});
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) left = EPISODES.length; tour(); }, { threshold: .6 }).observe(player);

/* Full-screen film, opened from a screen on the set */
const cinema = $('.cinema'), reel = $('.cinema video');
let showing = 0;
function roll(i) {
  showing = i;
  $('#cinema-title').textContent = EPISODES[i].t; $('.cap span').textContent = EPISODES[i].s;
  reel.poster = `video/ep${i}.webp`; reel.src = `video/ep${i}.mp4`;
  if (!cinema.open) { cinema.showModal(); document.documentElement.style.overflow = 'hidden'; }
  reel.play().catch(() => {});
}
reel.addEventListener('ended', () => { if (showing < EPISODES.length - 1) roll(showing + 1); });
$('.view-x', cinema).onclick = () => cinema.close();
cinema.addEventListener('close', () => { reel.pause(); reel.removeAttribute('src'); reel.load(); document.documentElement.style.overflow = ''; pull(); });

/* Build the screens only where they can run well; otherwise the plain player stays */
const three = !calm && !!document.createElement('canvas').getContext('webgl2');
const swap = (plain, rich, id) => { plain.hidden = true; plain.removeAttribute('id'); rich.hidden = false; rich.id = id; if (location.hash === '#' + id) rich.scrollIntoView(); };
const push = (n, then) => { room.classList.add('is-diving'); set3d.dive(n, then); };
const pull = () => { room.classList.remove('is-diving'); set3d?.back(); };
const openFilm = i => push(i, () => roll(i));
async function buildScreens() {
  try {
    const { createScreens } = await import('./screens.js?v=6');
    set3d = await createScreens({ canvas: $('canvas', room), small: small.matches, onFilm: openFilm });
  } catch (err) { console.warn('The screens could not start, showing the plain player.', err); set3d = null; return; }
  const text = $('.films-text'), list = el('ul', { className: 'eps' });
  EPISODES.forEach((e, i) => list.append(el('li', {}, el('button', { type: 'button', onclick: () => openFilm(i), onpointerenter: () => set3d.point(i), onpointerleave: () => set3d.point(-1), onfocus: () => set3d.point(i), onblur: () => set3d.point(-1) }, e.t, el('small', { textContent: e.d })))));
  ui.append(el('div', { className: 'stop stop-door' }, el('h2', { textContent: 'Films' })), el('div', { className: 'stop stop-films' }, $('h2', text).cloneNode(true), $('p', text).cloneNode(true), list));
  swap($('.films'), room, 'films'); ask();
}
if (three) buildScreens();

/* Brief: there is no inbox yet, so it goes to the clipboard, ready to paste on Instagram */
const brief = $('.brief'), what = $('#b-what');
what.addEventListener('input', () => { what.style.height = 'auto'; what.style.height = what.scrollHeight + 'px'; });
brief.addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(brief), rows = [['Name', 'name'], ['City', 'city'], ['Shoot date', 'date']].filter(([, k]) => f.get(k).trim()).map(([l, k]) => `${l}: ${f.get(k).trim()}`);
  const said = $('[role=status]', brief);
  try { await navigator.clipboard.writeText([f.get('what').trim(), ...rows].join('\n')); said.textContent = 'Copied. Open Instagram and paste it in a message.'; }
  catch { said.textContent = 'Your browser blocked copying. Select the text above and copy it.'; }
});

/* Lights off: the glow follows the pointer, or the scroll on a phone */
const off = $('.off');
off.addEventListener('pointermove', e => { const r = off.getBoundingClientRect(); off.style.setProperty('--lx', e.clientX - r.left + 'px'); off.style.setProperty('--ly', e.clientY - r.top + 'px'); });
if (!matchMedia('(hover: hover)').matches) addEventListener('scroll', () => { const r = off.getBoundingClientRect(); if (r.top < innerHeight) off.style.setProperty('--lx', clamp((innerHeight - r.top) / r.height) * 50 + '%'); }, { passive: true });

/* Local time in both cities */
const tick = () => $$('time').forEach(t => { t.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: t.dataset.tz }).format(); });
tick(); setInterval(tick, 20000);
