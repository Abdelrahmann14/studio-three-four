/* Studio Three Four. Content lives in PROJECTS and EPISODES; edit those first. */

const SERIES = [
  ['Creative direction', 'Omar Kamali'], ['DOP', 'Amer Mohamed'], ['Styling', 'Daniel Negron Stapel'],
  ['Hair', 'Ivan Kuz'], ['Make-up', 'Sonia Abed'],
];

const PROJECTS = [
  { id: 'cartier', n: 5, ratio: '4/5', title: 'Cartier', line: 'ELLE Arabia, November 2026', film: 'video/cartier',
    alt: 'Cartier bag editorial for ELLE Arabia',
    credits: [['Creative direction', 'Omar Kamali'], ['Photography', 'Ben Cope'], ['Videography', 'Bassem El Dabour'], ['Featuring', 'Baran Ghiasvand'], ['Styling', 'Polina Shabelnikova'], ['Hair and make-up', 'Safiyah Cassim'], ['Group editor', 'Valia Taha'], ['Production, ELLE', 'Ahd Sakr'], ['Location', 'Heaf, Marsa Al Arab']] },
  { id: 'timaran', n: 3, title: 'Timaran', line: 'Fashion, August 2026', alt: 'Tailored looks for Timaran', credits: [] },
  { id: 'theatrical', n: 3, title: 'Theatrical', line: 'Blunt, structured, unapologetic', alt: 'Polka dot blazer, red tights and a black bob on white',
    credits: [...SERIES, ['Set design', 'Omar Kamali, Omar Hatem'], ['Model', 'Sveta'], ['Blazer', 'Fay Ezzat via L’atelier']] },
  { id: 'nana', n: 5, title: 'Remember Nana?', line: 'Editorial, October 2026', alt: 'A red-haired scientist in cream tailoring in a white laboratory', credits: [] },
  { id: 'rooted', n: 3, title: 'Deeply rooted', line: 'Editorial, June 2026', alt: 'Black croc-effect leather against a dark wood wall',
    credits: [...SERIES, ['Set design', 'Omar Kamali, Omar Hatem'], ['Model', 'Mos, Jeel Mgmt'], ['Outfit', 'Fay Ezzat via L’atelier']] },
  { id: 'precision', n: 2, title: 'Precision and contradiction', line: 'Editorial, May 2026', alt: 'Red dress, wet hair and a chrome sphere under cold light',
    credits: [['Wearing', 'Magda Butrym via That Concept Store']] },
  { id: 'familiar', n: 3, title: 'Unexpectedly familiar', line: 'Editorial, May 2026', alt: 'Sculptural black tailoring and a banana crown on yellow', credits: [] },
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

/* Opening: scroll drives --p from 0 (one 3:4 frame) to 1 (three screens) */
const open = $('.open'), stage = $('.stage'), bar = $('.bar'), reels = $$('.stage video'), pause = $('.pause');
let paused = calm, inView = true;
const syncReels = () => reels.forEach(v => {
  const want = !paused && inView && !document.hidden && !(small.matches && v.closest('.side'));
  if (want) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
});
const label = () => { pause.textContent = paused ? 'Play film' : 'Pause film'; pause.setAttribute('aria-pressed', paused); };
pause.onclick = () => { paused = !paused; label(); syncReels(); };
new IntersectionObserver(([e]) => { inView = e.isIntersecting; syncReels(); }).observe(stage);
document.addEventListener('visibilitychange', syncReels);
small.addEventListener('change', syncReels);
label();

const toned = $$('[data-tone]').filter(n => n !== bar);
let queued = false;
function onScroll() {
  queued = false;
  const room = open.offsetHeight - innerHeight;
  const raw = room > 0 ? Math.min(1, Math.max(0, scrollY / (room * .8))) : 0;
  const p = raw * raw * (3 - 2 * raw);
  stage.style.setProperty('--p', p.toFixed(4));
  stage.classList.toggle('is-open', p > .2);
  bar.classList.toggle('is-past', scrollY > innerHeight * .5);
  growBean();
  const under = toned.findLast(n => { const r = n.getBoundingClientRect(); return r.top <= 34 && r.bottom > 34; });
  if (under) {
    bar.dataset.tone = under === invent && !invent.classList.contains('is-full') ? 'light' : under.dataset.tone;
    bar.style.background = under === open ? 'none' : getComputedStyle(under).backgroundColor;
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

const ask = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
onScroll();

/* Work grid: hovering a frame cuts through the project */
const src = (p, i, w) => `img/${p.id}-${i}-${w}.webp`;
PROJECTS.forEach((p, k) => {
  const pic = el('div', { className: 'card-pic' });
  const main = el('img', { className: 'on', alt: p.alt, loading: 'lazy', sizes: '(max-width:820px) 100vw, 50vw', srcset: `${src(p, 1, 720)} 720w, ${src(p, 1, 1500)} 1500w`, src: src(p, 1, 720) });
  pic.append(main);
  const card = el('button', { className: `card c${k + 1}`, type: 'button' }, pic, el('h3', {}, el('span', { textContent: p.title })), el('p', { textContent: p.line }));
  let timer;
  const stop = () => { clearInterval(timer); timer = 0; $$('img', pic).forEach((x, i) => x.classList.toggle('on', !i)); };
  card.onpointerenter = e => {
    if (calm || e.pointerType !== 'mouse' || timer) return;
    if (pic.children.length === 1) for (let i = 2; i <= p.n; i++) pic.append(el('img', { alt: '', src: src(p, i, 720) }));
    const all = $$('img', pic); let i = 0;
    timer = setInterval(() => {
      const next = (i + 1) % all.length;
      if (!all[next].complete) return;
      all[i].classList.remove('on'); i = next; all[i].classList.add('on');
    }, 650);
  };
  card.onpointerleave = stop;
  card.onclick = () => { stop(); morph(pic, () => show(p, card), () => strip.firstChild); };
  $('.grid').append(card);
});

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
  await t.finished.catch(() => {});
  if (target) target.style.viewTransitionName = '';
  morphing = false;
}

/* Project viewer */
const view = $('.view'), strip = $('.strip'), count = $('.view-count');
let at = 0, from;
function show(p, card) {
  from = card; at = 0;
  $('#view-title').textContent = p.title;
  $('.view-line').textContent = p.line;
  $('.view-credits').replaceChildren(...p.credits.map(([r, n]) => el('div', {}, el('dt', { textContent: r }), el('dd', { textContent: n }))));
  const items = Array.from({ length: p.n }, (_, i) => el('img', { alt: `${p.alt}, image ${i + 1}`, src: src(p, i + 1, 1500) }));
  if (p.film) items.push(el('video', { src: p.film + '.mp4', poster: p.film + '.webp', controls: true, playsInline: true, preload: 'none' }));
  strip.replaceChildren(...items);
  view.showModal();
  document.documentElement.style.overflow = 'hidden';
  strip.scrollLeft = 0; mark();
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
const hide = () => morph(strip.children[at], () => view.close(), () => $('.card-pic', from));
$('.view-x').onclick = hide;
view.addEventListener('cancel', e => { e.preventDefault(); hide(); });
view.addEventListener('close', () => { strip.replaceChildren(); document.documentElement.style.overflow = ''; from?.focus({ preventScroll: true }); });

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

/* Local time in both cities */
const tick = () => $$('time').forEach(t => { t.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: t.dataset.tz }).format(); });
tick(); setInterval(tick, 20000);
