import { OCCASIONS, STYLES, FITS, SLEEVES, PATTERNS, WEIGHTS, SLOTS, TYPES, COLOURS, BUILDS, USUAL_FITS, SIZES, emptyProfile, typeOf, colourOf, labelOf, newItem } from './catalog.js';
import { suggest, learn, unblock, emptyTaste, daysSinceWorn, matchLook } from './engine.js';
import * as store from './store.js';
import { preparePhoto, cutOutBlob } from './photo.js';
import { forecast } from './weather.js';
import { shape } from './shapes.js';
import { LOOKS } from './looks.js';
import { library, ownership, varied, nameOf, LISTED } from './library.js';
import { SAMPLES } from './samples.js';

const $ = (id) => document.getElementById(id);
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(3).filter((x) => x != null && x !== false));
  return el;
}
const localDate = (plus = 0) => { const d = new Date(); d.setDate(d.getDate() + plus); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const S = {
  tab: 'today', items: [], taste: emptyTaste(), day: 0, occasion: 'everyday', style: null, colour: null, fit: null,
  weather: null, weatherSet: null, rounds: [], shown: [], problem: null, liked: new Set(), slot: 'all', lastBackup: null, plans: {}, profile: emptyProfile(), look: { tab: null, occasion: null, style: null, colour: null, shown: 20 },
};
const ready = () => S.items.filter((i) => i.type);
const drafts = () => S.items.filter((i) => !i.type).sort((a, b) => a.added - b.added);
const find = (id) => S.items.find((i) => i.id === id);
async function save(...items) {
  await store.putItems(items);
  for (const i of items) { const at = S.items.findIndex((x) => x.id === i.id); if (at < 0) S.items.push(i); else S.items[at] = i; }
}
const saveTaste = (t) => { S.taste = t; return store.setMeta('taste', t); };

// ---- small pieces of screen ----
let toastTimer;
function toast(text, undo) {
  $('toast').replaceChildren(h('span', {}, text), undo ? h('button', { onclick: () => { $('toast').classList.remove('on'); undo(); } }, 'Undo') : '');
  // Re-showing puts it above an open dialog.
  $('toast').hidePopover?.(); $('toast').showPopover?.();
  $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), undo ? 6000 : 3000);
}
const urls = new Map();
function photoUrl(key, blob) {
  const had = urls.get(key);
  if (had?.blob === blob) return had.url;
  if (had) URL.revokeObjectURL(had.url);
  const url = URL.createObjectURL(blob); urls.set(key, { blob, url }); return url;
}
function picture(item, cls = '') {
  const cut = item.cut && item.useCut !== false;
  if (item.photo || cut) return h('img', { class: `pic ${cut ? 'cutout' : 'photo'} ${cls}`, src: photoUrl(`${item.id}${cut ? '-cut' : ''}`, cut ? item.cut : item.photo), alt: item.type ? labelOf(item) : 'New photo' });
  return h('div', { class: `pic drawn ${cls}`, role: 'img', 'aria-label': labelOf(item) }, shape(item, colourOf(item.colour)?.hex || '#9aa3ab'));
}
// Pieces laid out together, the way you'd lay them on a bed.
const flatLay = (list) => h('div', { class: `lay${list.some((x) => x.item.slot === 'layer') ? ' layered' : ''}${list.some((x) => x.item.slot === 'onepiece') ? ' single' : ''}` },
  list.map(({ item, missing, onclick }) => h(onclick ? 'button' : 'div', { class: `at-${item.slot}${missing ? ' missing' : ''}${item.type === 'kurta' ? ' long' : ''}`, type: onclick ? 'button' : null, 'aria-label': onclick ? `Open ${labelOf(item)}` : null, onclick }, picture(item))));
const chip = (text, on, onclick, extra = {}) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(!!on), onclick, ...extra }, text);
const swatch = (c, on, onclick) => h('button', { class: 'swatch', type: 'button', 'aria-pressed': String(!!on), 'aria-label': c.name, title: c.name, style: { backgroundColor: c.hex }, onclick });
// `after` stays glued to the word so a comma never starts a line.
const word = (text, onclick, set, after = '') => h('span', { class: 'glue' }, h('button', { class: `word${set ? ' set' : ''}`, type: 'button', 'aria-haspopup': 'dialog', onclick }, text), after);
const tabs = (label, list, current, pick) => h('div', { class: 'tabs scroll', role: 'group', 'aria-label': label }, list.map(([id, name, n]) => h('button', { type: 'button', 'aria-pressed': String(current === id), onclick: () => pick(id) }, name, n != null && h('small', {}, n.toLocaleString('en-IN')))));
function choose(title, options, current, pick) {
  const d = $('sheet'); d.className = 'choices'; d.setAttribute('aria-label', title);
  d.replaceChildren(h('h2', {}, title), h('div', { class: 'list' }, options.map((o) => h('button', { type: 'button', 'aria-pressed': String(o.id === current), onclick: () => { d.close(); pick(o.id); } }, o.hex && h('i', { style: { backgroundColor: o.hex } }), h('span', {}, o.name)))));
  d.showModal(); d.scrollTop = 0;
}

function render() {
  const scrolls = [...document.querySelectorAll('#view .scroll')].map((e) => e.scrollLeft);
  const y = scrollY;
  $('view').replaceChildren(({ today: viewToday, ideas: viewIdeas, wardrobe: viewWardrobe, more: viewMore })[S.tab]());
  [...document.querySelectorAll('#view .scroll')].forEach((e, i) => {
    e.scrollLeft = scrolls[i] || 0;
    const on = e.querySelector('[aria-pressed=true]'); if (!on) return; // keep the chosen tab in sight
    const box = e.getBoundingClientRect(), at = on.getBoundingClientRect();
    if (at.right > box.right) e.scrollLeft += at.right - box.right + 24; else if (at.left < box.left) e.scrollLeft -= box.left - at.left + 24;
  });
  scrollTo(0, y);
  const tab = (id, name) => h('button', { type: 'button', 'aria-current': S.tab === id ? 'page' : null, onclick: () => go(id) }, name);
  $('nav').replaceChildren(tab('today', 'Outfits'), tab('ideas', 'Lookbook'), h('button', { class: 'add', type: 'button', 'aria-label': 'Add photos', onclick: () => $('files').click() }, 'Add'), tab('wardrobe', 'Wardrobe'), tab('more', 'You'));
}
function go(tab) { S.tab = tab; if (tab === 'today') refresh(true); render(); scrollTo(0, 0); }

// ---- outfits ----
const weatherNow = () => S.weatherSet || S.weather || { feels: 'pleasant', rainy: false, guess: true };
const askNow = () => ({ occasion: S.occasion, style: S.style, colour: S.colour, fit: S.fit, weather: weatherNow(), today: localDate(S.day), profile: S.profile, looks: LOOKS });
function refresh(fresh) {
  if (fresh) S.rounds = [];
  const r = suggest(ready(), askNow(), S.taste, { skip: S.rounds });
  S.shown = r.outfits; S.problem = r.problem;
}
const change = (o) => { Object.assign(S, o); refresh(true); render(); };
async function loadWeather() { const day = S.day; const w = await forecast(localDate(day)); if (day !== S.day) return; S.weather = w; refresh(true); render(); }

function weatherText() {
  const w = weatherNow();
  if (S.weatherSet) return `${{ cool: 'Cool', pleasant: 'Pleasant', hot: 'Hot' }[w.feels]}${w.rainy ? ' and rainy' : ''}, set by you`;
  if (w.guess) return 'No forecast right now, so assuming pleasant';
  return `Bengaluru feels ${Math.round(w.min)}–${Math.round(w.max)}°, ${w.rainy ? `${w.rain}% chance of rain` : w.rain >= 20 ? 'small chance of rain' : 'dry'}`;
}
const usualFit = () => ({ fitted: 'a slim fit', mid: 'a regular fit', relaxed: 'a relaxed fit' }[S.profile.usualFit] || 'any fit');
const styleWord = (id) => ({ western: 'western', indian: 'Indian', fusion: 'Indo-western' }[id] || 'any');
function viewToday() {
  const owned = COLOURS.filter((c) => ready().some((i) => i.colour === c.id));
  const occ = OCCASIONS.find((o) => o.id === S.occasion);
  const day = (n, name) => h('button', { type: 'button', 'aria-pressed': String(S.day === n), onclick: () => { S.day = n; S.weatherSet = null; loadWeather(); } }, name);
  return h('div', {},
    h('header', { class: 'bar' }, h('div', { class: 'days', role: 'group', 'aria-label': 'Day' }, day(0, 'Today'), day(1, 'Tomorrow')), h('button', { class: 'weather', type: 'button', 'aria-label': `${weatherText()}. Change`, onclick: openWeather }, weatherShort())),
    h('h1', { class: ready().length ? 'sentence' : 'sentence plainly' }, ready().length ? ['Dressing for ', word({ everyday: 'every day', office: 'the office', evening: 'an evening out', festive: 'a puja or festival', wedding: 'a wedding', workout: 'a workout' }[S.occasion], () => choose('What’s the occasion?', OCCASIONS, S.occasion, (v) => change({ occasion: v })), true, ','), ' in ',
      word(`${styleWord(S.style)} style`, () => choose('Which style?', [{ id: null, name: 'Any style' }, ...STYLES], S.style, (v) => change({ style: v })), S.style, ','), ' ',
      word(S.fit === 'fitted' ? 'a slim fit' : S.fit === 'relaxed' ? 'a relaxed fit' : usualFit(), () => choose('Which fit today?', [{ id: null, name: S.profile.usualFit ? `My usual, ${usualFit().slice(2)}` : 'Any fit' }, { id: 'fitted', name: 'Slim' }, { id: 'relaxed', name: 'Relaxed' }], S.fit, (v) => change({ fit: v })), S.fit), ' and ',
      word(S.colour ? colourOf(S.colour).name.toLowerCase() : 'any colour', () => choose('A colour for the day?', [{ id: null, name: 'Any colour' }, ...owned], S.colour, (v) => change({ colour: v })), S.colour, '.')] : 'Your clothes, put together for you.'),
    draftNote(), sampleNote(), planned(),
    S.shown.length ? [S.colour && !S.shown.some((o) => o.pieces.some((p) => p.colour === S.colour)) && h('p', { class: 'note' }, `Nothing in ${colourOf(S.colour).name.toLowerCase()} works for this, so here are the closest options.`),
      h('section', { class: 'outfits', 'aria-label': `Outfits for ${occ.name}` }, S.shown.map(outfitCard)),
      h('button', { class: 'wide', type: 'button', onclick: () => { S.rounds.push(...S.shown.map((o) => o.id)); refresh(false); render(); document.querySelector('.outfits:not(.planned), .empty')?.scrollIntoView({ block: 'start' }); } }, 'Show different outfits')] : emptyOutfits());
}
function weatherShort() {
  const w = weatherNow();
  if (S.weatherSet) return `${{ cool: 'Cool', pleasant: 'Pleasant', hot: 'Hot' }[w.feels]}${w.rainy ? ', rain' : ''}`;
  if (w.guess) return 'Set the weather';
  return `Bengaluru ${Math.round(w.min)}–${Math.round(w.max)}°, ${w.rainy ? 'rain' : 'dry'}`;
}
const draftNote = () => drafts().length > 0 && h('button', { class: 'note tap', type: 'button', onclick: () => openEditor(drafts()[0].id, true) }, `${plural(drafts().length, 'photo needs', 'photos need')} details before ${drafts().length === 1 ? 'it' : 'they'} can be used.`, h('span', { class: 'link' }, 'Finish'));

const sampleNote = () => ready().some((i) => i.sample) && ready().some((i) => !i.sample) && h('button', { class: 'note tap', type: 'button', onclick: clearSamples }, 'Sample clothes are still mixed in with yours.', h('span', { class: 'link' }, 'Remove them'));

function emptyOutfits() {
  const occ = OCCASIONS.find((o) => o.id === S.occasion).name.toLowerCase();
  const slotName = { top: 'tops', bottom: 'bottoms' };
  const box = (title, text, ...actions) => h('section', { class: 'empty' }, h('h2', {}, title), h('p', {}, text), h('div', { class: 'actions' }, actions));
  const addBtn = h('button', { class: 'main', type: 'button', onclick: () => $('files').click() }, 'Add photos');
  if (S.problem === 'none') return box('Start with ten pieces', 'Photograph a few tops, bottoms and shoes, one piece per photo. Lay each on a plain sheet so the colour is read correctly.', addBtn, h('button', { type: 'button', onclick: loadSamples }, 'Try it with sample clothes'));
  if (S.problem === 'seen-all') return box('That’s every combination', 'You’ve been through all the outfits that fit these choices.', h('button', { class: 'main', type: 'button', onclick: () => change({}) }, 'Start again'));
  if (S.problem === 'washing') return box('Everything suitable is in the wash', `Nothing clean is left for ${occ}.`, h('button', { class: 'main', type: 'button', onclick: laundryDone }, 'Laundry is done'));
  if (S.problem?.startsWith('missing')) return box(`Nothing for ${occ} yet`, `Add ${S.problem.split('-').slice(1).map((s) => slotName[s]).join(' and ')} marked for ${occ}, or open a piece in Wardrobe and tick ${occ} for it.`, addBtn);
  if (S.problem === 'style') return box('Nothing in that style', `You don’t have a full ${STYLES.find((s) => s.id === S.style).name} outfit for ${occ}.`, h('button', { class: 'main', type: 'button', onclick: () => change({ style: null }) }, 'Show any style'));
  return box('No outfit fits', 'The pieces for this don’t go together. Try another occasion, or add more clothes.', addBtn);
}

const slotOrder = ['onepiece', 'top', 'bottom', 'layer', 'footwear'];
function outfitCard(o) {
  const date = localDate(S.day);
  const wearing = samePieces(S.plans[date], o.pieces);
  const liked = S.liked.has(o.id);
  const pieces = [...o.pieces].sort((a, b) => slotOrder.indexOf(a.slot) - slotOrder.indexOf(b.slot));
  const why = o.why.join(', and ');
  return h('article', { class: 'outfit' },
    flatLay(pieces.map((p) => ({ item: p, onclick: () => openEditor(p.id) }))),
    h('div', { class: 'about' },
      h('h2', {}, pieces.map((p) => (p.open ? `Open ${labelOf(p).toLowerCase()}` : labelOf(p))).join(', ').replace(/, (\w)/g, (_, c) => `, ${c.toLowerCase()}`)),
      why && h('p', {}, `${why[0].toUpperCase()}${why.slice(1)}.`),
      h('div', { class: 'actions' },
        h('button', { class: wearing ? 'main done' : 'main', type: 'button', 'aria-pressed': String(wearing), onclick: () => wear(o, !wearing) }, wearing ? 'Wearing this' : 'Wear this'),
        o.pieces.some((p) => p.slot === 'bottom') && h('button', { type: 'button', 'aria-pressed': String(liked), onclick: async () => { S.liked[liked ? 'delete' : 'add'](o.id); await saveTaste(learn(S.taste, o.pieces, liked ? 'unlike' : 'like')); render(); if (!liked) toast('Noted. You’ll see more like this.'); } }, liked ? 'Liked' : 'Like'),
        h('button', { type: 'button', onclick: async () => { await saveTaste(learn(S.taste, o.pieces, 'never')); refresh(false); render(); toast('You won’t see that pairing again.', async () => { await saveTaste(unblock(S.taste, o.pieces)); refresh(false); render(); }); } }, 'Never together'))));
}
// ---- ideas ----
const listOf = (names) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
const lookFit = (slot) => slot === 'footwear' ? null : { fitted: 'Slim', relaxed: 'Relaxed' }[S.profile.usualFit] || 'Regular';
const drawPart = (p) => ({ sleeve: p.sleeve, type: p.types[0], colour: p.colours[0], pattern: p.pattern || 'Plain', slot: p.slot, open: p.open, fit: p.fit || lookFit(p.slot) });
const sorter = (a, b) => slotOrder.indexOf(a.slot) - slotOrder.indexOf(b.slot);
let owns = null;
function viewIdeas() {
  const L = S.look, set = (o) => { S.look = { ...S.look, shown: 20, ...o }; render(); };
  const pool = library().filter((l) => (!L.brand || L.tab === 'brands' || l.brand === L.brand) && (!L.occasion || l.occasions.includes(L.occasion)) && (!L.style || l.style === L.style) && (!L.colour || l.colours.includes(L.colour)));
  owns = ownership(pool, ready(), S.profile.usualFit);
  const brands = LOOKS.filter((l) => !L.occasion || l.occasions.includes(L.occasion)).filter((l) => !L.style || L.style === 'western').filter((l) => !L.colour || l.pieces.some((p) => p.colours[0] === L.colour));
  const tab = L.tab || (owns.ready.length ? 'ready' : 'hot');
  const fresh = pool.filter((l) => l.hot);
  const list = tab === 'brands' ? brands.filter((l) => !L.brand || l.brand === L.brand) : varied({ ready: owns.ready, away: owns.oneAway, hot: fresh, all: pool }[tab], 7, S.profile.usualFit);
  const names = [...new Set((tab === 'brands' ? LOOKS : library()).map((l) => l.brand))];
  const occ = OCCASIONS.filter((o) => o.id !== 'workout');
  return h('div', {}, h('h1', { class: 'sentence' }, 'Ideas for ',
    word(L.occasion ? { everyday: 'every day', office: 'the office', evening: 'an evening out', festive: 'a puja or festival', wedding: 'a wedding' }[L.occasion] : 'any occasion', () => choose('What’s the occasion?', [{ id: null, name: 'Any occasion' }, ...occ], L.occasion, (v) => set({ occasion: v })), L.occasion, ','), ' in ',
    word(`${styleWord(L.style)} style`, () => choose('Which style?', [{ id: null, name: 'Any style' }, ...STYLES], L.style, (v) => set({ style: v })), L.style, ','), ' with ',
    word(L.colour ? colourOf(L.colour).name.toLowerCase() : 'any colour', () => choose('Built around which colour?', [{ id: null, name: 'Any colour' }, ...COLOURS.filter((c) => !['magenta', 'orange', 'yellow', 'red', 'purple'].includes(c.id))], L.colour, (v) => set({ colour: v })), L.colour, '.')),
    tabs('Which ideas', [['ready', 'You own', owns.ready.length], ['away', 'One piece away', owns.oneAway.length], ['hot', 'New and trending', fresh.length], ['all', 'Everything', pool.length], ['brands', 'Style guides', brands.length]], tab, (id) => set({ tab: id, brand: (id === 'brands') === (tab === 'brands') ? L.brand : null })),
    h('div', { class: 'brandrow scroll', role: 'group', 'aria-label': 'Brand' }, [null, ...names].map((b) => h('button', { type: 'button', 'aria-pressed': String((L.brand || null) === b), onclick: () => set({ brand: b, tab }) }, b || 'All brands'))),
    tab === 'away' && owns.best.length > 0 && h('section', { class: 'worth' }, h('h2', {}, 'Worth buying next'), owns.best.map((b) => { const slot = typeOf(b.type).slot; const item = { ...b, slot, fit: lookFit(slot) }; return h('div', {}, h('span', { class: 'thumb' }, picture(item)), h('p', {}, h('strong', {}, named(b)), `Completes ${plural(b.count, 'more outfit')}. ${hintFor(slot)}`, b.product && h('a', { href: b.product.url, target: '_blank', rel: 'noopener noreferrer' }, `See one at ${b.product.brand}`))); })),
    list.length ? h('section', { class: 'looks', 'aria-label': 'Ideas' }, list.slice(0, L.shown).map((l) => h('button', { type: 'button', onclick: () => openLook(l) }, flatLay([...l.pieces].sort(sorter).map((p) => ({ item: drawPart(p) }))), h('span', {}, l.title), l.brand && h('small', {}, l.brand))))
      : h('section', { class: 'empty' }, h('h2', {}, tab === 'ready' ? 'Nothing complete yet' : 'No ideas for that mix'), h('p', {}, tab === 'ready' ? 'Add a few more of your clothes, or see which outfits are one piece away.' : 'Try another colour, style or occasion.'), tab === 'ready' && h('div', { class: 'actions' }, h('button', { class: 'main', type: 'button', onclick: () => set({ tab: 'away' }) }, 'See one piece away'))),
    list.length > L.shown && h('button', { class: 'wide', type: 'button', onclick: () => { S.look.shown += 20; render(); } }, 'Show more'));
}
const named = nameOf;
const needed = (b) => { const n = nameOf(b).toLowerCase(); return /[^s]s$/.test(n) ? n : `${/^[aeiou]/.test(n) ? 'an' : 'a'} ${n}`; };
function hintFor(slot) {
  if (slot === 'footwear') return '';
  const fit = { fitted: 'a slim fit', relaxed: 'a relaxed fit', mid: 'a regular fit' }[S.profile.usualFit];
  const size = slot === 'bottom' ? '' : [S.profile.sizes.length ? `size ${S.profile.sizes.join(' or ')}` : '', S.profile.chest ? `${S.profile.chest} chest` : ''].filter(Boolean).join(', ');
  const bits = [fit, size].filter(Boolean); return bits.length ? `Look for ${bits.join(', ')}.` : '';
}
function openLook(look) {
  const d = $('sheet'); d.className = 'look'; d.setAttribute('aria-label', look.title);
  const m = matchLook(look, ready(), S.profile);
  const parts = [...m.parts].sort((a, b) => sorter(a.part, b.part)), has = (p) => p.item && p.level !== 'other';
  const says = { ready: look.pieces[0].product ? 'You own a match for every piece.' : 'You own everything for this.', close: 'This is your closest version, with a different shade, pattern or sleeve.', missing: `You’d need ${listOf(m.missing.map((p) => needed({ type: p.types[0], colour: p.colours[0], pattern: p.pattern, sleeve: p.sleeve, open: p.slot === 'layer' && p.types[0] === 'shirt' })))}.` }[m.status];
  const hint = m.missing.length ? hintFor(m.missing[0].slot) : '';
  d.replaceChildren(flatLay(parts.map((p) => ({ item: has(p) ? { ...p.item, slot: p.part.slot } : drawPart(p.part), missing: !has(p) && !p.part.optional }))),
    h('div', { class: 'about' }, h('h2', {}, look.title), h('p', { class: 'status' }, `${says} ${hint}`), look.tip && h('p', {}, look.tip),
      look.pieces[0].product && h('div', { class: 'shop' }, h('h3', {}, `The pieces, from ${look.brand}`), look.pieces.map((p) => h('a', { href: p.product.url, target: '_blank', rel: 'noopener noreferrer' }, h('span', {}, p.product.name), h('small', {}, p.product.hot === 2 ? 'Bestseller, view' : p.product.hot ? 'New, view' : 'View'))), h('p', {}, `Listed on ${LISTED}. Some may have sold out since.`)),
      h('div', { class: 'actions' },
        m.status !== 'missing' && h('button', { class: 'main', type: 'button', onclick: async () => { const pieces = parts.filter(has).map((p) => ({ ...p.item, slot: p.part.slot })); d.close(); S.day = 0; S.tab = 'today'; refresh(true); await wear({ id: pieces.map((p) => p.id).sort().join('+'), pieces, why: [] }, true); scrollTo(0, 0); } }, 'Wear this today'),
        look.url && h('a', { class: 'button', href: look.url, target: '_blank', rel: 'noopener noreferrer' }, `See it on ${look.brand}`),
        h('button', { type: 'button', onclick: () => d.close() }, 'Close'))));
  d.showModal(); d.scrollTop = 0;
}

// ---- profile ----
function profileSection() {
  const p = S.profile;
  const set = async (o) => { S.profile = { ...S.profile, ...o }; await store.setMeta('profile', S.profile); refresh(true); render(); };
  const one = (k, v) => () => set({ [k]: p[k] === v ? null : v });
  const pick = (id, label, value, options, on) => h('label', { class: 'pick', for: id }, h('span', {}, label), h('select', { id, onchange: (e) => on(e.target.value ? Number(e.target.value) : null) }, h('option', { value: '' }, 'Not set'), options.map(([v, n]) => h('option', { value: String(v), selected: value === v }, n))));
  const heights = []; for (let i = 58; i <= 78; i++) heights.push([i, `${Math.floor(i / 12)}′${i % 12}″`]);
  const chests = []; for (let i = 34; i <= 50; i += 2) chests.push([i, `${i} inches`]);
  const group = (label, ...kids) => h('fieldset', {}, h('legend', {}, label), h('div', { class: 'wrap' }, kids));
  return h('section', { class: 'plain' }, h('h2', {}, 'My fit'), h('p', {}, 'Every suggestion follows this unless you pick a different fit for the day.'),
    h('div', { class: 'profile' },
      group('Build', BUILDS.map((b) => chip(b.name, p.build === b.id, one('build', b.id)))),
      group('What you like to wear', USUAL_FITS.map((f) => chip(f.name, p.usualFit === f.id, one('usualFit', f.id)))),
      group('Top size', SIZES.map((s) => chip(s, p.sizes.includes(s), () => set({ sizes: SIZES.filter((x) => (x === s ? !p.sizes.includes(s) : p.sizes.includes(x))) })))),
      h('div', { class: 'wrap' }, pick('height', 'Height', p.feet ? p.feet * 12 + (p.inches || 0) : null, heights, (v) => set({ feet: v ? Math.floor(v / 12) : null, inches: v ? v % 12 : null })), pick('chest', 'Chest', p.chest, chests, (v) => set({ chest: v })))));
}

const samePieces = (ids, pieces) => ids?.length === pieces.length && pieces.every((p) => ids.includes(p.id));
async function wear(o, on) {
  const date = localDate(S.day);
  const old = S.plans[date] || [], now = on ? o.pieces.map((p) => p.id) : [];
  const touched = [...new Set([...old, ...o.pieces.map((p) => p.id)])].map(find).filter(Boolean);
  await save(...touched.map((p) => { const rest = (p.wornOn || []).filter((d) => d !== date); return { ...p, wornOn: now.includes(p.id) ? [...rest, date].sort() : rest }; }));
  if (on) S.plans[date] = now; else delete S.plans[date];
  await store.setMeta('plans', S.plans);
  for (const x of S.shown) x.pieces = x.pieces.map((p) => ({ ...find(p.id), slot: p.slot, open: p.open }));
  render();
  if (on) toast(S.day ? 'Saved for tomorrow.' : 'Saved. These pieces will rest for a few days.');
}
function planned() {
  const ids = S.plans[localDate(S.day)];
  if (!ids || S.shown.some((o) => samePieces(ids, o.pieces))) return null;
  let pieces = ids.map(find).filter(Boolean);
  if (pieces.filter((p) => p.slot === 'top').length > 1) pieces = pieces.map((p) => (p.type === 'shirt' ? { ...p, slot: 'layer', open: true } : p));
  return pieces.length ? h('section', { class: 'outfits planned', 'aria-label': 'Your pick' }, outfitCard({ id: ids.slice().sort().join('+'), pieces, why: [] })) : null;
}
function openWeather() {
  const w = { feels: weatherNow().feels, rainy: weatherNow().rainy };
  const d = $('sheet'); d.className = ''; d.setAttribute('aria-label', 'Weather');
  const draw = () => d.replaceChildren(h('h2', {}, 'What’s it like outside?'), h('p', { class: 'quiet' }, weatherText()),
    h('div', { class: 'wrap' }, [['cool', 'Cool'], ['pleasant', 'Pleasant'], ['hot', 'Hot']].map(([id, n]) => chip(n, w.feels === id, () => { w.feels = id; draw(); }))),
    h('div', { class: 'wrap' }, chip('Dry', !w.rainy, () => { w.rainy = false; draw(); }), chip('Rainy', w.rainy, () => { w.rainy = true; draw(); })),
    h('div', { class: 'actions' }, h('button', { class: 'main', type: 'button', onclick: () => { d.close(); change({ weatherSet: w }); } }, 'Use this'), h('button', { type: 'button', onclick: () => { d.close(); S.weatherSet = null; loadWeather(); } }, 'Use the forecast')));
  draw(); d.showModal();
}

// ---- wardrobe ----
function viewWardrobe() {
  const list = ready().filter((i) => S.slot === 'all' || (S.slot === 'wash' ? i.inWash : i.slot === S.slot)).sort((a, b) => slotOrder.indexOf(a.slot) - slotOrder.indexOf(b.slot) || b.added - a.added);
  const washing = ready().filter((i) => i.inWash).length;
  const n = (id) => ready().filter((i) => i.slot === id).length;
  return h('div', {},
    h('h1', { class: 'sentence' }, ready().length ? `${plural(ready().length, 'piece')} in your wardrobe.` : 'Nothing in your wardrobe yet.'),
    draftNote(), sampleNote(),
    ready().length ? [tabs('Filter', [['all', 'All'], ...SLOTS.filter((x) => n(x.id)).map((x) => [x.id, x.name, n(x.id)]), ...(washing ? [['wash', 'In the wash', washing]] : [])], S.slot, (id) => { S.slot = id; render(); }),
      S.slot === 'wash' && washing > 0 && h('button', { class: 'wide', type: 'button', onclick: laundryDone }, 'Laundry is done'),
      h('div', { class: 'grid' }, list.map((i) => { const d = daysSinceWorn(i, localDate()); return h('button', { class: `tile${i.inWash ? ' washing' : ''}`, type: 'button', onclick: () => openEditor(i.id) }, picture(i),
        h('strong', {}, labelOf(i)), h('span', {}, i.inWash ? 'In the wash' : [i.fit, d === 0 ? 'worn today' : d === 1 ? 'worn yesterday' : d < Infinity ? `worn ${d} days ago` : null].filter(Boolean).join(', '))); }))]
      : !drafts().length && h('section', { class: 'empty' }, h('h2', {}, 'Add your clothes'), h('p', {}, 'Choose many photos at once. You’ll go through them one by one and tap the type and fit.'), h('div', { class: 'actions' }, h('button', { class: 'main', type: 'button', onclick: () => $('files').click() }, 'Add photos'), h('button', { type: 'button', onclick: loadSamples }, 'Try it with sample clothes'))));
}
async function laundryDone() { await save(...S.items.filter((i) => i.inWash).map((i) => ({ ...i, inWash: false }))); S.slot = 'all'; refresh(true); render(); toast('Everything is back in the wardrobe.'); }
async function loadSamples() { await save(...structuredClone(SAMPLES)); S.tab = 'today'; refresh(true); render(); }
async function clearSamples() { const ids = S.items.filter((i) => i.sample).map((i) => i.id); await store.removeItems(ids); S.items = S.items.filter((i) => !i.sample); refresh(true); render(); toast('Sample clothes removed.'); }

// ---- editor ----
function openEditor(id, queue = false) {
  const original = find(id); if (!original) return;
  let it = structuredClone({ ...original, photo: null, cut: null }); it.photo = original.photo; it.cut = original.cut;
  let slot = it.slot || 'top', armed = false;
  const total = drafts().length;
  const d = $('editor');
  const field = (label, hint, ...kids) => h('fieldset', {}, h('legend', {}, label, hint && h('small', {}, hint)), h('div', { class: 'wrap' }, kids));
  const set = (o) => { Object.assign(it, o); draw(); };
  const pickType = (k) => {
    const { colour, ...base } = newItem(k.id);
    set({ ...base, colour: it.colour, note: it.note || '', inWash: !!it.inWash, wornOn: it.wornOn || [], pattern: it.pattern || 'Plain', fit: original.type && FITS[k.slot].includes(it.fit) ? it.fit : null });
  };
  const needsFit = () => it.type && FITS[it.slot].length > 0 && !it.fit;
  const finish = async () => {
    if (!it.type) return toast('Choose what it is first.');
    if (needsFit()) { toast('Choose the fit.'); d.querySelector('.need')?.scrollIntoView({ block: 'center' }); return; }
    if (!it.colour) return toast('Choose a colour.');
    if (!it.occasions.length) return toast('Choose at least one occasion.');
    $('toast').classList.remove('on');
    await save(it); refresh(true);
    const next = queue && drafts()[0];
    if (next) return openEditor(next.id, true);
    d.close(); render(); toast(queue ? 'All photos are in your wardrobe.' : 'Saved.');
  };
  const del = async () => {
    if (!armed) { armed = true; draw(); return; }
    await store.removeItems([it.id]); S.items = S.items.filter((x) => x.id !== it.id); refresh(true);
    const next = queue && drafts()[0]; if (next) return openEditor(next.id, true);
    d.close(); render(); toast('Deleted.');
  };
  const draw = () => {
    const at = d.querySelector('.form')?.scrollTop || 0, same = d.dataset.id === it.id;
    d.dataset.id = it.id;
    d.replaceChildren(
      h('header', {}, h('button', { type: 'button', onclick: () => { d.close(); render(); } }, queue ? 'Finish later' : 'Cancel'), h('span', {}, queue ? `${plural(total, 'photo')} left` : ''), h('button', { class: 'main', type: 'button', onclick: finish }, queue && total > 1 ? 'Save, next' : 'Save')),
      h('div', { class: 'form' },
        h('div', { class: 'big' }, picture(it.type ? it : { ...it, type: 'tshirt' })),
        it.photo && h('div', { class: 'wrap cutrow' }, chip('Background removed', it.cut && it.useCut !== false, async () => { if (!it.cut) it.cut = await cutOutBlob(it.photo).catch(() => null); if (!it.cut) return toast('That background is too busy to remove. A plain sheet works best.'); set({ useCut: true }); }), chip('Original photo', !it.cut || it.useCut === false, () => set({ useCut: false }))),
        h('fieldset', {}, h('legend', {}, 'What is it?'),
          h('div', { class: 'wrap slots' }, SLOTS.map((s) => chip(s.name, slot === s.id, () => { slot = s.id; draw(); }))),
          h('div', { class: 'wrap' }, TYPES.filter((k) => k.slot === slot).map((k) => chip(k.name, it.type === k.id, () => pickType(k))))),
        it.type && FITS[it.slot].length > 0 && h('div', { class: needsFit() ? 'need' : '' }, field('Fit', needsFit() ? 'choose one' : null, FITS[it.slot].map((f) => chip(f, it.fit === f, () => set({ fit: f }))))),
        field('Main colour', !original.type && it.photo && it.colour === original.colour && it.colour ? `${colourOf(it.colour).name}, guessed from the photo` : colourOf(it.colour)?.name, COLOURS.map((c) => swatch(c, it.colour === c.id, () => set({ colour: c.id })))),
        it.type && [
          it.sleeve && field('Sleeves', null, SLEEVES.map((f) => chip(f, it.sleeve === f, () => set({ sleeve: f })))),
          it.slot !== 'footwear' && field('Pattern', null, PATTERNS.map((f) => chip(f, it.pattern === f, () => set({ pattern: f })))),
          field('Wear it for', null, OCCASIONS.map((o) => chip(o.name, it.occasions.includes(o.id), () => set({ occasions: it.occasions.includes(o.id) ? it.occasions.filter((x) => x !== o.id) : [...it.occasions, o.id] })))),
          field('Goes with', null, [['western', 'Western'], ['indian', 'Indian'], ['both', 'Both']].map(([v, n]) => chip(n, it.style === v, () => set({ style: v })))),
          it.slot !== 'footwear' && field('Fabric', null, WEIGHTS.map((w) => chip(w.name, it.weight === w.id, () => set({ weight: w.id })))),
          original.type && field('Laundry', null, chip('Clean', !it.inWash, () => set({ inWash: false })), chip('In the wash', it.inWash, () => set({ inWash: true }))),
        ],
        h('button', { class: 'danger', type: 'button', onclick: del }, armed ? 'Tap again to delete for good' : queue ? 'Delete this photo' : 'Delete this piece')));
    d.querySelector('.form').scrollTop = same ? at : 0;
  };
  draw(); if (!d.open) d.showModal();
}
$('editor').addEventListener('close', () => { delete $('editor').dataset.id; $('editor').replaceChildren(); render(); });

$('files').addEventListener('change', async (e) => {
  const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
  let bad = 0, first = null;
  for (const [n, f] of files.entries()) {
    toast(`Reading photo ${n + 1} of ${files.length}…`);
    try { const p = await preparePhoto(f); const it = { id: newId(), type: null, ...p, wornOn: [], added: Date.now() + n }; await save(it); first ||= it.id; }
    catch (err) { console.error(err); bad++; }
  }
  $('toast').classList.remove('on');
  if (bad) toast(`${plural(bad, 'photo')} couldn’t be read or saved. Try ${bad === 1 ? 'it' : 'them'} again as JPG.`);
  if (first) { navigator.storage?.persist?.(); openEditor(drafts()[0].id, true); }
});

// ---- backup ----
function viewMore() {
  const own = S.items.filter((i) => !i.sample).length, samples = S.items.some((i) => i.sample);
  const pairs = Object.keys(S.taste.pairs).length, blocked = S.taste.blocked.length;
  return h('div', {}, h('header', { class: 'top' }, h('h1', { class: 'sentence' }, 'How you like to dress.')),
    profileSection(),
    h('section', { class: 'plain' }, h('h2', {}, 'Your clothes stay on this device'), h('p', {}, 'Photos and choices are kept in this browser and aren’t uploaded anywhere. If you clear the browser or change phones, they’re gone unless you have a backup file.'),
      h('div', { class: 'actions' }, h('button', { class: 'main', type: 'button', disabled: !own, onclick: backup }, 'Save a backup file'), h('button', { type: 'button', onclick: () => $('restore').click() }, 'Restore from a file')),
      h('p', { class: 'quiet' }, S.lastBackup ? `Last backup: ${new Date(S.lastBackup).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}` : 'No backup yet.')),
    h('section', { class: 'plain' }, h('h2', {}, 'What it has learned'), h('p', {}, pairs || blocked ? `${plural(pairs, 'pairing')} liked, ${blocked} never to be shown.` : 'Nothing yet. It learns when you tap Like or Never together.'),
      (pairs > 0 || blocked > 0) && h('div', { class: 'actions' }, h('button', { type: 'button', onclick: async () => { const old = S.taste; const liked = S.liked; S.liked = new Set(); await saveTaste(emptyTaste()); refresh(true); render(); toast('Forgotten.', async () => { S.liked = liked; await saveTaste(old); refresh(true); render(); }); } }, 'Forget all of it'))),
    samples && h('section', { class: 'plain' }, h('h2', {}, 'Sample clothes'), h('p', {}, 'The drawn pieces are only there to try the app.'), h('div', { class: 'actions' }, h('button', { type: 'button', onclick: clearSamples }, 'Remove sample clothes'))));
}
async function backup() {
  const file = new File([await store.makeBackup(S.items, S.taste, S.profile)], `wardrobe-${localDate()}.json`, { type: 'application/json' });
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else { const a = h('a', { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
    S.lastBackup = Date.now(); await store.setMeta('lastBackup', S.lastBackup); render();
  } catch (e) { if (e.name !== 'AbortError') toast('The backup couldn’t be saved. Please try again.'); }
}
$('restore').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const b = await store.readBackup(f);
    const items = b.items.filter((i) => typeof i.id === 'string' && (i.type === null || typeOf(i.type))).map((i) => (i.type ? { ...newItem(i.type), ...i } : i));
    await save(...items); if (b.taste) await saveTaste({ ...emptyTaste(), ...b.taste });
    if (b.profile) { S.profile = { ...emptyProfile(), ...b.profile }; await store.setMeta('profile', S.profile); }
    refresh(true); render(); toast(`${plural(items.length, 'piece')} restored.`);
  } catch { toast('That isn’t a Wardrobe backup file.'); }
});

// ---- start ----
(async () => {
  try {
    S.items = await store.allItems(); S.taste = { ...emptyTaste(), ...(await store.getMeta('taste')) }; S.lastBackup = await store.getMeta('lastBackup'); S.plans = (await store.getMeta('plans')) || {}; S.profile = { ...emptyProfile(), ...(await store.getMeta('profile')) };
  } catch (e) {
    console.error(e); $('view').replaceChildren(h('section', { class: 'empty' }, h('h2', {}, 'This browser won’t save anything'), h('p', {}, 'Private browsing usually blocks storage. Open this page in a normal window.'))); return;
  }
  refresh(true); render(); loadWeather();
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(console.error);
})();
