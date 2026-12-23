// Screens. Clothes are picked from the brands' own catalogues and shown with the brands' own photos.
import { COLOURS, colourOf, KINDS, PARTS, partOf, product, photo, search, matchLook, forToday, readLooks, otherHalf, wornWith, outfits } from './core.js';
import * as store from './store.js';
import { forecast } from './weather.js';
import { preparePhoto } from './photo.js';

const $ = (id) => document.getElementById(id);
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) e.append(kid);
  return e;
}
const S = { tab: 'today', items: [], brands: [], looks: [], files: {}, weather: null, fits: 24, shop: { brand: null, group: null, q: '', colour: '', shown: 60 }, look: { mode: 'outfits', brand: null, kind: 'Jeans', shown: 30 }, part: null, listed: '' };
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const daysAgo = (d) => Math.round((new Date(today()) - new Date(d)) / 864e5);
const owned = (id) => S.items.some((i) => i.id === id);
const urls = new Map();
const src = (p, w) => { if (p.photo) { if (!urls.has(p.id)) urls.set(p.id, URL.createObjectURL(p.photo)); return urls.get(p.id); } return photo(p, w); };
const pic = (p, w = 360, alt = p.name || '') => { const s = src(p, w); return s ? h('img', { src: s, alt, loading: 'lazy', decoding: 'async', referrerPolicy: 'no-referrer', onerror: (e) => e.target.closest('.pic')?.classList.add('gone') }) : null; };
const frame = (p, w, extra) => h('span', { class: 'pic' }, pic(p, w), h('span', { class: 'fallback' }, p.name || KINDS[p.type] || ''), extra);
function toast(text) { const t = $('toast'); t.textContent = text; try { t.hidePopover(); t.showPopover(); } catch { /* older browsers */ } clearTimeout(toast.t); toast.t = setTimeout(() => { try { t.hidePopover(); } catch { /* */ } }, 2200); }
const chips = (label, options, current, pick) => h('div', { class: 'chips', role: 'group', 'aria-label': label }, options.map(([id, name, count]) => h('button', { type: 'button', 'aria-pressed': String(id === current), onclick: () => pick(id) }, name, count != null && h('small', {}, count.toLocaleString('en-IN')))));

async function save(item) { await store.putItems([item]); const i = S.items.findIndex((x) => x.id === item.id); if (i < 0) S.items.unshift(item); else S.items[i] = item; }
async function toggle(p) {
  if (owned(p.id)) { await store.removeItems([p.id]); S.items = S.items.filter((i) => i.id !== p.id); toast('Removed from your wardrobe.'); return false; }
  await save({ id: p.id, brand: p.brand, type: p.type, colour: p.colour, name: p.name, url: p.url, img: p.img, grow: p.grow, more: p.more || [], pair: p.pair || null, added: Date.now(), wornOn: [] });
  toast('Added to your wardrobe.'); return true;
}
async function wore(ids) {
  for (const id of ids) { const i = S.items.find((x) => x.id === id); if (i && !i.wornOn?.includes(today())) await save({ ...i, wornOn: [...(i.wornOn || []), today()] }); }
  toast('Saved as worn today.');
}
const wornLately = () => new Set(S.items.filter((i) => (i.wornOn || []).some((d) => daysAgo(d) <= 2)).map((i) => i.id));

// ---- pages ----
function head(title, sub, ...extra) { return h('header', { class: 'head' }, h('h1', {}, title), sub && h('p', {}, sub), extra); }
const grid = (...kids) => h('div', { class: 'grid' }, kids);
const empty = (title, text, ...actions) => h('section', { class: 'empty' }, h('h2', {}, title), h('p', {}, text), h('div', { class: 'actions' }, actions));
const goShop = () => h('button', { class: 'main', type: 'button', onclick: () => go('shop') }, 'Pick the clothes you own');

// Says plainly whether a piece is the very one in the look, or only one of the same kind and colour.
function owns(look, m) {
  if (!look.pieces.length) return 'Styled photo';
  if (!m || !m.have) return `${look.pieces.length} pieces`;
  const close = m.have - m.same;
  if (!close) return `You own ${m.same} of ${m.total} pieces`;
  return m.same ? `You own ${m.same} of ${m.total}, and ${close} close` : `Close match for ${close} of ${m.total} pieces`;
}
function swatch(id) { const e = h('span', { class: 'thumb swatch' }); e.style.background = colourOf(id)?.hex || '#ccc'; return e; }
const pairWords = (i) => { const c = colourOf(i.pair)?.name.toLowerCase() || i.pair; return otherHalf(i.type) === 'Bottoms' ? `${c} trousers or jeans` : `a ${c} top`; };
function lookCard(look, m) {
  return h('button', { class: 'card', type: 'button', onclick: () => openLook(look) }, frame(look, 480, m && m.total > 0 && m.same === m.total && h('span', { class: 'tag' }, 'You own it all')),
    h('small', {}, look.brand), h('span', {}, owns(look, m)));
}
// An outfit drawn with the owner's own pieces: tops above, bottoms below.
function part(i) { const p = partOf(i.type); return h('span', { class: `pic ${p === 'Bottoms' ? 'low' : i.type === 'shoes' ? 'feet' : 'high'}${i.photo ? ' own' : ''}` }, pic(i, 360), h('span', { class: 'fallback' }, i.name || '')); }
function fitPic(o) {
  const up = o.items.filter((i) => partOf(i.type) === 'Tops' || partOf(i.type) === 'Layers'), down = o.items.filter((i) => !up.includes(i));
  return h('span', { class: 'fit' }, h('span', { class: 'half' }, up.map(part)), h('span', { class: 'half' }, down.map(part)));
}
const fitWords = (o) => o.items.map((i) => `${colourOf(i.colour)?.name || ''} ${(KINDS[i.type] || 'piece').toLowerCase()}`.trim()).join(' + ');
const fitFrom = (o) => { const b = [...new Set(o.looks.map((l) => l.brand))]; return b.length ? `From ${b.slice(0, 2).join(', ')}` : `From ${o.items[0].brand || 'a brand'} photo`; };
function fitCard(o) { return h('button', { class: 'card', type: 'button', onclick: () => openFit(o) }, fitPic(o), h('small', {}, fitFrom(o)), h('span', {}, fitWords(o))); }
function viewToday() {
  const w = S.weather, line = w ? `Bengaluru ${Math.round(w.min)}–${Math.round(w.max)}°${w.rainy ? ', rain likely' : ''}` : null;
  if (!S.items.length) return h('div', {}, head('Outfits', line), empty('Start with your wardrobe', 'Pick the clothes you own from Snitch, Louis Philippe, Rare Rabbit, Westside and Uniqlo. Then this page shows how those brands style them.', goShop()));
  const looks = forToday(S.looks, S.items, w?.feels, wornLately()).slice(0, 12);
  const lately0 = wornLately(), all = outfits(S.looks, S.items), fresh = all.filter((o) => !o.items.some((i) => lately0.has(i.id))), fits = [...fresh, ...all.filter((o) => !fresh.includes(o))];
  const lately = wornLately(), mine = S.items.filter((i) => i.img && partOf(i.type) !== 'Shoes and belts').sort((a, b) => lately.has(a.id) - lately.has(b.id)).slice(0, 12);
  return h('div', {}, head('Outfits', line),
    fits.length > 0 && h('section', {}, h('h2', {}, 'From your wardrobe'), h('p', { class: 'note' }, `${fits.length.toLocaleString('en-IN')} ${fits.length === 1 ? 'outfit' : 'outfits'} made only of your clothes. Each one copies a combination a brand has put together.`), grid(fits.slice(0, S.fits).map(fitCard)), fits.length > S.fits && h('button', { class: 'more', type: 'button', onclick: () => { S.fits += 24; render(); } }, 'Show more')),
    looks.length > 0 && h('section', {}, h('h2', {}, 'Brand looks with your clothes'), h('p', { class: 'note' }, 'The brands’ own photos of outfits that use pieces you own.'), grid(looks.map((x) => lookCard(x.look, x.m)))),
    mine.length > 0 && h('section', {}, h('h2', {}, 'How the brand wears it'), h('p', { class: 'note' }, 'Each photo is the brand’s own styling of a piece you own.'), grid(mine.map((i) => itemCard(i)))),
    !looks.length && !mine.length && !fits.length && empty('Nothing to show yet', 'Add a few more clothes from the catalogue.', goShop()));
}
const KINDS_SHOWN = ['Shirts', 'T-shirts', 'Polos', 'Knits and sweatshirts', 'Jeans', 'Trousers', 'Jackets', 'Blazers and suits', 'Shorts', 'Kurtas'];
// Every product photo is the brand's own styling of that piece, so each one is an outfit idea too.
function styledPhotos(L) {
  const brands = S.brands.filter((b) => (!L.brand || b.name === L.brand) && b.groups.some((g) => g.name === L.kind));
  const lists = brands.map((b) => { const g = b.groups.find((x) => x.name === L.kind), rows = S.files[g.file]; if (rows === undefined) loadGroup(b, g); return Array.isArray(rows) ? rows.map((r) => [b, r]) : null; });
  if (lists.some((l) => l === null) && !lists.some((l) => l && l.length)) return null;
  const ready = lists.filter(Boolean), out = [];  // newest of each brand in turn, so the page is a mix
  for (let n = 0; out.length < L.shown && ready.some((l) => n < l.length); n++) for (const l of ready) if (n < l.length && out.length < L.shown) out.push(product(...l[n]));
  return { list: out, total: ready.reduce((t, l) => t + l.length, 0) };
}
function viewLooks() {
  const L = S.look, set = (o) => { S.look = { ...L, shown: 30, ...o }; render(); };
  const modes = chips('Show', [['outfits', 'Full outfits', S.looks.length], ['photos', 'Styled photos']], L.mode, (m) => set({ mode: m, brand: null }));
  if (L.mode === 'photos') {
    const kinds = KINDS_SHOWN.filter((k) => S.brands.some((b) => b.groups.some((g) => g.name === k)));
    const brands = S.brands.filter((b) => b.groups.some((g) => g.name === L.kind)), got = styledPhotos(L);
    return h('div', {}, head('Looks', 'How each brand styles a piece on its model. The brand names that piece only, not the rest of the outfit.'), modes,
      chips('Kind', kinds.map((k) => [k, k]), L.kind, (k) => set({ kind: k, brand: null })),
      chips('Brand', [[null, 'All brands'], ...brands.map((b) => [b.name, b.name, b.groups.find((g) => g.name === L.kind).count])], L.brand, (b) => set({ brand: b })),
      !got ? h('p', { class: 'note' }, 'Loading…') : [h('p', { class: 'note' }, `${got.total.toLocaleString('en-IN')} photos, newest first`),
        grid(got.list.map((p) => h('button', { class: 'card', type: 'button', onclick: () => openItem(p) }, frame(p, 480, owned(p.id) && h('span', { class: 'tag' }, 'In wardrobe')), h('small', {}, p.brand), h('span', {}, p.name)))),
        got.total > got.list.length && h('button', { class: 'more', type: 'button', onclick: () => { L.shown += 30; render(); } }, 'Show more')]);
  }
  const brands = [...new Set(S.looks.map((l) => l.brand))], list = S.looks.filter((l) => !L.brand || l.brand === L.brand);
  return h('div', {}, head('Looks', 'Outfits put together by the brands themselves. Tap one to see every piece.'), modes,
    chips('Brand', [[null, 'All', S.looks.length], ...brands.map((b) => [b, b, S.looks.filter((l) => l.brand === b).length])], L.brand, (b) => set({ brand: b })),
    grid(list.slice(0, L.shown).map((l) => lookCard(l, S.items.length ? matchLook(l, S.items) : null))),
    list.length > L.shown && h('button', { class: 'more', type: 'button', onclick: () => { L.shown += 30; render(); } }, 'Show more'));
}
function productCard(p) {
  const on = owned(p.id);
  return h('button', { class: `card pick${on ? ' on' : ''}`, type: 'button', 'aria-pressed': String(on), onclick: async (e) => { const b = e.currentTarget, now = await toggle(p); b.classList.toggle('on', now); b.setAttribute('aria-pressed', String(now)); b.querySelector('.tick').textContent = now ? 'In wardrobe' : 'I have this'; paintNav(); } },
    frame(p, 360, h('span', { class: 'tick' }, on ? 'In wardrobe' : 'I have this')), h('span', {}, p.name));
}
async function loadGroup(brand, group) {
  const key = group.file;
  if (!S.files[key]) { S.files[key] = 'loading'; try { S.files[key] = await (await fetch(`data/${key}`)).json(); } catch { S.files[key] = null; toast('Could not load that list. Check your connection.'); } if (S.tab === 'shop' || S.tab === 'looks') render(); }
  return S.files[key];
}
function viewShop() {
  const C = S.shop, brand = S.brands.find((b) => b.slug === C.brand) || S.brands[0];
  if (!brand) return h('div', {}, head('Add clothes'), empty('Catalogue not loaded', 'Check your connection and open the page again.'));
  const group = brand.groups.find((g) => g.name === C.group) || brand.groups[0];
  const rows = S.files[group.file]; if (rows === undefined) loadGroup(brand, group);
  const ready = Array.isArray(rows), found = ready ? search(rows, C.q, C.colour) : [];
  const tones = ready ? COLOURS.filter((c) => rows.some((r) => r[1] === c.id)) : [];
  const set = (o) => { S.shop = { ...C, shown: 60, ...o }; render(); };
  return h('div', {}, head('Add clothes', 'Find what you own and tap it. It goes into your wardrobe with the brand’s photo. Not from these brands? Add your own photos, one piece in each; you can pick many at once.', h('button', { class: 'main small', type: 'button', onclick: () => $('files').click() }, 'Add your own photos')),
    chips('Brand', S.brands.filter((b) => b.groups.length).map((b) => [b.slug, b.name]), brand.slug, (b) => set({ brand: b, group: null, q: '', colour: '' })),
    chips('Kind', brand.groups.map((g) => [g.name, g.name, g.count]), group.name, (g) => set({ group: g, colour: '' })),
    h('div', { class: 'find' },
      h('input', { type: 'search', id: 'q', placeholder: `Search ${brand.name} ${group.name.toLowerCase()}`, 'aria-label': 'Search by name', value: C.q, oninput: (e) => { clearTimeout(viewShop.t); const v = e.target.value; viewShop.t = setTimeout(() => { S.shop = { ...S.shop, q: v, shown: 60 }; render(); const q = $('q'); q.focus(); q.setSelectionRange(v.length, v.length); }, 250); } }),
      h('select', { 'aria-label': 'Colour', onchange: (e) => set({ colour: e.target.value }) }, h('option', { value: '' }, 'Any colour'), tones.map((c) => h('option', { value: c.id, selected: c.id === C.colour }, c.name)))),
    !ready ? h('p', { class: 'note' }, rows === null ? 'Could not load this list.' : 'Loading…')
      : found.length ? [h('p', { class: 'note' }, `${found.length.toLocaleString('en-IN')} ${found.length === 1 ? 'piece' : 'pieces'}, newest first`), grid(found.slice(0, C.shown).map((r) => productCard(product(brand, r)))),
        found.length > C.shown && h('button', { class: 'more', type: 'button', onclick: () => { C.shown += 60; render(); } }, 'Show more')]
        : empty('Nothing matches', 'Try fewer words or another colour.'));
}
function itemCard(i) { return h('button', { class: 'card', type: 'button', onclick: () => openItem(i) }, frame(i, 360), h('small', {}, i.brand || 'Yours'), h('span', {}, i.name || KINDS[i.type] || 'Piece')); }
function viewWardrobe() {
  if (!S.items.length) return h('div', {}, head('Wardrobe'), empty('Your wardrobe is empty', 'Pick your clothes from the brand catalogues. One tap each.', goShop()));
  const parts = [...PARTS, 'Other'].filter((p) => S.items.some((i) => partOf(i.type) === p));
  const list = S.items.filter((i) => !S.part || partOf(i.type) === S.part);
  return h('div', {}, head('Wardrobe', `${S.items.length} ${S.items.length === 1 ? 'piece' : 'pieces'}`, h('button', { class: 'main small', type: 'button', onclick: () => go('shop') }, 'Add clothes')),
    chips('Kind', [[null, 'All', S.items.length], ...parts.map((p) => [p, p, S.items.filter((i) => partOf(i.type) === p).length])], S.part, (p) => { S.part = p; render(); }),
    grid(list.map((i) => itemCard(i))));
}
function viewYou() {
  return h('div', {}, head('You'),
    h('section', { class: 'plain' }, h('h2', {}, 'Your wardrobe stays on this device'), h('p', {}, 'Your choices are kept in this browser and aren’t uploaded anywhere. Save a backup file before you clear the browser or change phones.'),
      h('div', { class: 'actions' }, h('button', { class: 'main', type: 'button', onclick: backup }, 'Save a backup file'), h('button', { type: 'button', onclick: () => $('restore').click() }, 'Restore from a file'))),
    h('section', { class: 'plain' }, h('h2', {}, 'Where the pictures come from'), h('p', {}, `Photos, names and outfits belong to the brands. Photos load straight from each brand’s website, so they need a connection, and a brand can change or remove them. The catalogue was listed on ${S.listed}.`)),
    S.items.length > 0 && h('section', { class: 'plain' }, h('h2', {}, 'Start again'), h('p', {}, 'Removes every piece from this device.'), h('div', { class: 'actions' }, h('button', { type: 'button', onclick: async () => { if (!confirm(`Remove all ${S.items.length} pieces from this device? This can’t be undone.`)) return; await store.removeItems(S.items.map((i) => i.id)); S.items = []; render(); toast('Wardrobe emptied.'); } }, 'Empty my wardrobe'))));
}

// ---- sheets ----
function sheet(label, ...kids) { const d = $('sheet'); d.setAttribute('aria-label', label); d.replaceChildren(h('button', { class: 'close', type: 'button', 'aria-label': 'Close', onclick: () => d.close() }, 'Close'), ...kids.flat()); if (!d.open) d.showModal(); d.scrollTop = 0; }
function openLook(look) {
  const m = matchLook(look, S.items);
  const row = ({ piece, item, level }) => piece.loose ? h('div', { class: 'row' }, swatch(piece.colour), h('div', {}, h('strong', {}, piece.name), h('small', {}, 'Colour read from the photo'), level === 'close' && h('small', {}, `You have: ${item.name}`))) : h('div', { class: 'row' }, h('a', { class: 'thumb', href: piece.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${piece.name} at ${piece.brand}` }, frame(piece, 160)),
    h('div', {}, h('strong', {}, piece.name), level === 'close' && h('small', {}, `You have something close: ${item.name}`),
      h('div', { class: 'actions' }, h('button', { class: owned(piece.id) ? 'on' : '', type: 'button', onclick: async () => { await toggle(piece); openLook(look); render(); } }, owned(piece.id) ? 'In wardrobe' : 'I have this'), h('a', { href: piece.url, target: '_blank', rel: 'noopener noreferrer' }, `View at ${piece.brand}`))));
  const mine = m.pieces.filter((p) => p.item).map((p) => p.item.id);
  sheet(`${look.brand} look`, h('div', { class: 'two' }, h('a', { class: 'big', href: look.url, target: '_blank', rel: 'noopener noreferrer' }, frame(look, 900)),
    h('div', {}, h('small', { class: 'brand' }, look.brand), h('h2', {}, !look.pieces.length ? `Styled by ${look.brand}` : m.have ? owns(look, m) : 'The pieces in this look'), !look.pieces.length && h('p', { class: 'note' }, `${look.brand} lists the pieces on its own page, which this site couldn’t read. Open it there to see them.`), m.pieces.map(row),
      h('div', { class: 'actions foot' }, mine.length > 0 && h('button', { class: 'main', type: 'button', onclick: async () => { await wore(mine); $('sheet').close(); render(); } }, 'I wore this today'), h('a', { href: look.url, target: '_blank', rel: 'noopener noreferrer' }, `See it at ${look.brand}`)))));
}
function openFit(o) {
  sheet('Outfit', h('div', { class: 'two' }, h('span', { class: 'big' }, fitPic(o)),
    h('div', {}, h('small', { class: 'brand' }, fitFrom(o)), h('h2', {}, fitWords(o)),
      o.items.map((i) => h('div', { class: 'row' }, h('button', { class: 'thumb', type: 'button', 'aria-label': i.name, onclick: () => openItem(i) }, frame(i, 160)), h('div', {}, h('strong', {}, i.name), h('small', {}, [i.brand || 'Your photo', KINDS[i.type]].filter(Boolean).join(' · '))))),
      o.looks.length > 0 && [h('h3', {}, 'Where the idea comes from'), h('p', { class: 'note' }, 'Brand outfits with the same kinds and colours of pieces.'), h('div', { class: 'strip' }, o.looks.map((l) => h('button', { type: 'button', 'aria-label': `${l.brand} look`, onclick: () => openLook(l) }, frame(l, 240))))],
      o.photo && h('p', { class: 'note' }, 'A brand’s model wears these two colours together in its product photo. The colour is read from the photo, so the shade can be slightly off.'),
      h('div', { class: 'actions foot' }, h('button', { class: 'main', type: 'button', onclick: async () => { await wore(o.items.map((i) => i.id)); $('sheet').close(); render(); } }, 'I wore this today')))));
}
function openItem(p) {
  const i = S.items.find((x) => x.id === p.id) || p, mine = owned(i.id);
  const looks = S.looks.filter((l) => l.pieces.some((p) => p.id === i.id)).slice(0, 6), last = (i.wornOn || []).at(-1);
  const shots = i.img ? [i.img, ...(i.more || [])] : [];
  const mates = wornWith(i, S.items.filter((x) => x.id !== i.id)).slice(0, 8);
  sheet(i.name || 'Piece', h('div', { class: 'two' }, h('span', { class: 'big' }, frame(i, 900)),
    h('div', {}, h('small', { class: 'brand' }, i.brand || 'Your photo'), h('h2', {}, i.name || KINDS[i.type]), h('p', { class: 'note' }, [KINDS[i.type], colourOf(i.colour)?.name, last && `last worn ${daysAgo(last) === 0 ? 'today' : `${daysAgo(last)} days ago`}`].filter(Boolean).join(' · ')),
      shots.length > 1 && [h('h3', {}, `How ${i.brand} styles it`), h('div', { class: 'strip' }, shots.map((u, n) => h('button', { type: 'button', 'aria-label': `Photo ${n + 1}`, 'aria-pressed': String(n === 0), onclick: (e) => { const big = $('sheet').querySelector('.big img'); if (big) big.src = photo(i, 900, u); $('sheet').querySelector('.big .pic').classList.remove('gone'); for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, h('span', { class: 'pic' }, h('img', { src: photo(i, 240, u), alt: '', loading: 'lazy', referrerPolicy: 'no-referrer', onerror: (e) => e.target.closest('button').remove() })))))],
      i.pair && [h('h3', {}, 'In the photo'), h('p', { class: 'note' }, `${i.brand} wears it with ${pairWords(i)}. Read from the photo, so the shade can be slightly off.`),
        mates.length > 0 && [h('p', { class: 'note' }, 'From your wardrobe:'), h('div', { class: 'strip' }, mates.map((x) => h('button', { type: 'button', 'aria-label': x.name, onclick: () => openItem(x) }, frame(x, 240))))]],
      looks.length > 0 && [h('h3', {}, `${i.brand} looks with this piece`), h('div', { class: 'strip' }, looks.map((l) => h('button', { type: 'button', onclick: () => openLook(l) }, frame(l, 240))))],
      h('div', { class: 'actions foot' }, mine ? h('button', { class: 'main', type: 'button', onclick: async () => { await wore([i.id]); $('sheet').close(); render(); } }, 'I wore this today') : h('button', { class: 'main', type: 'button', onclick: async () => { await toggle(i); openItem(i); render(); } }, 'I have this'), i.url && h('a', { href: i.url, target: '_blank', rel: 'noopener noreferrer' }, `View at ${i.brand}`),
        mine && h('button', { type: 'button', onclick: async () => { await store.removeItems([i.id]); S.items = S.items.filter((x) => x.id !== i.id); $('sheet').close(); render(); toast('Removed from your wardrobe.'); } }, 'Remove')))));
}
async function addOwn(files, n = 0) {
  const file = files[n], many = files.length > 1, next = () => { if (n + 1 < files.length) addOwn(files, n + 1); else { $('sheet').close(); go('wardrobe'); toast(many ? 'Photos added to your wardrobe.' : 'Added to your wardrobe.'); } };
  let made; try { made = await preparePhoto(file); } catch { toast('That file isn’t a photo this browser can read.'); if (many) next(); return; }
  const item = { id: `own:${Date.now()}-${n}`, brand: null, type: 'shirt', colour: made.colour, name: '', photo: made.cut || made.photo, added: Date.now(), wornOn: [] };
  const pick = (label, options, value, on) => h('label', {}, h('span', {}, label), h('select', { onchange: (e) => on(e.target.value) }, options.map(([v, n]) => h('option', { value: v, selected: v === value }, n))));
  sheet('Your photo', h('div', { class: 'two' }, h('span', { class: 'big' }, frame(item, 900)), h('div', { class: 'form' }, h('h2', {}, many ? `What is it? Photo ${n + 1} of ${files.length}` : 'What is it?'),
    pick('Kind', Object.entries(KINDS), item.type, (v) => { item.type = v; }), pick('Main colour', COLOURS.map((c) => [c.id, c.name]), item.colour || 'white', (v) => { item.colour = v; }),
    h('label', {}, h('span', {}, 'Name'), h('input', { type: 'text', maxLength: 60, placeholder: 'For example, blue linen shirt', oninput: (e) => { item.name = e.target.value; } })),
    h('div', { class: 'actions foot' }, h('button', { class: 'main', type: 'button', onclick: async () => { item.colour ||= 'white'; item.name = item.name.trim() || `${colourOf(item.colour).name} ${KINDS[item.type].toLowerCase()}`; await save(item); next(); } }, many && n + 1 < files.length ? 'Add and next' : 'Add to wardrobe'), many && h('button', { type: 'button', onclick: next }, 'Skip this photo')))));
}
async function backup() {
  const blob = await store.makeBackup(S.items, {}, {}), a = h('a', { href: URL.createObjectURL(blob), download: `wardrobe-${today()}.json` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Backup saved to your downloads.');
}
async function restore(file) {
  try { const b = await store.readBackup(file); const items = b.items.filter((i) => i.id && (i.img || i.photo)); if (!items.length) throw new Error('empty'); await store.putItems(items); S.items = await load(); render(); toast(`${items.length} pieces restored.`); } catch { toast('That file isn’t a wardrobe backup.'); }
}

// ---- frame ----
const TABS = [['today', 'Outfits'], ['looks', 'Looks'], ['shop', 'Add'], ['wardrobe', 'Wardrobe'], ['you', 'You']];
function paintNav() { $('nav').replaceChildren(h('strong', {}, 'Wardrobe'), ...TABS.map(([id, name]) => h('button', { type: 'button', 'aria-current': S.tab === id ? 'page' : null, onclick: () => go(id) }, name, id === 'wardrobe' && S.items.length > 0 && h('small', {}, S.items.length)))); }
function render() {
  const rows = [...document.querySelectorAll('#view .chips')].map((e) => e.scrollLeft), y = scrollY;
  $('view').replaceChildren(({ today: viewToday, looks: viewLooks, shop: viewShop, wardrobe: viewWardrobe, you: viewYou })[S.tab]());
  [...document.querySelectorAll('#view .chips')].forEach((e, i) => { e.scrollLeft = rows[i] || 0; });
  scrollTo(0, y); paintNav();
}
function go(tab) { S.tab = tab; render(); scrollTo(0, 0); }
// Clothes saved by the first version of this site had no name; keep the ones with a photo, drop the samples.
async function load() {
  const all = await store.allItems(), gone = all.filter((i) => i.sample || (!i.img && !i.photo));
  if (gone.length) await store.removeItems(gone.map((i) => i.id));
  return all.filter((i) => !gone.includes(i)).map((i) => ({ ...i, photo: i.useCut === false ? i.photo : i.cut || i.photo, name: i.name || [colourOf(i.colour)?.name, (KINDS[i.type] || 'piece').toLowerCase()].filter(Boolean).join(' ') })).sort((a, b) => (b.added || 0) - (a.added || 0));
}
async function start() {
  $('files').addEventListener('change', (e) => { const f = [...e.target.files]; e.target.value = ''; if (f.length) addOwn(f); });
  $('restore').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(f); });
  $('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) $('sheet').close(); });
  S.items = await load().catch(() => []);
  render();
  try {
    const [index, looks] = await Promise.all([fetch('data/index.json').then((r) => r.json()), fetch('data/looks.json').then((r) => r.json())]);
    S.brands = index.brands; S.listed = index.listed; S.looks = readLooks(looks, index.brands); render();
  } catch { toast('Could not load the catalogue. Check your connection.'); }
  forecast(today()).then((w) => { S.weather = w; if (S.tab === 'today') render(); }).catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
start();
