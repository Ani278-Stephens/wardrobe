// The outfit library: real products from the brands' own shops, paired within each brand.
// js/products.js holds the products and js/outfits.js the pairings; both are written by the scripts in tools/.
import { typeOf, labelOf, colourOf } from './catalog.js';
import { KEYS, ROWS } from './products.js';
import { OUTFITS } from './outfits.js';

export const LISTED = '23 Dec 2026';
export const COUNT = ROWS.length;
const LINK = {
  'Louis Philippe': (u) => `https://louisphilippe.abfrl.in/p/${u}.html`, 'Rare Rabbit': (u) => `https://thehouseofrare.com/products/${u}`,
  Snitch: (u) => `https://www.snitch.com/${u}/buy`, Westside: (u) => `https://www.westside.com/products/${u}`,
};
const made = [];
export function product(i) {
  if (made[i]) return made[i];
  const r = ROWS[i], [brand, type, colour, pattern, fit, sleeve] = Object.keys(KEYS).map((k, n) => KEYS[k][r[n]] || null);
  return (made[i] = { id: i, brand, type, colour, pattern, fit, sleeve, hot: r[6], name: r[7], url: LINK[brand](r[8]) });
}
const SLEEVED = ['tshirt', 'polo', 'shirt', 'shortkurta'];
export function nameOf(p) {
  const [colour, noun] = [colourOf(p.colour).name, labelOf({ type: p.type })];
  const kind = { Stripes: 'striped ', Checks: 'checked ', Print: 'printed ', Graphic: 'graphic ', Embroidered: 'embroidered ' }[p.pattern] || '';
  const sleeve = p.sleeve === 'Half' && ['shirt', 'shortkurta'].includes(p.type) ? 'half-sleeve ' : p.sleeve === 'Full' && ['tshirt', 'polo'].includes(p.type) ? 'full-sleeve ' : '';
  return `${p.open ? `Open ${colour.toLowerCase()}` : colour} ${sleeve}${kind}${noun.charAt(0).toLowerCase()}${noun.slice(1)}`;
}
const partOf = (p, extra) => ({ slot: typeOf(p.type).slot, types: [p.type], colours: [p.colour], pattern: p.pattern, fit: p.fit, sleeve: SLEEVED.includes(p.type) ? p.sleeve : null, product: p, ...extra });
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const EASY = ['navy', 'denim', 'black', 'grey', 'charcoal', 'beige', 'cream', 'white', 'olive', 'brown'];
let cache;
export function library() {
  if (cache) return cache;
  cache = [];
  for (const row of OUTFITS) for (let k = 1; k < row.length; k += 3) {
    const [top, bottom, layer, shoe] = [row[0], row[k], row[k + 1], row[k + 2]].map((i) => (i < 0 ? null : product(i)));
    const open = layer?.type === 'shirt', ps = [top, bottom, layer].filter(Boolean), kinds = ps.map((p) => typeOf(p.type)), nehru = layer?.type === 'nehru';
    let occasions = kinds.map((t) => t.occasions).reduce((a, b) => a.filter((x) => b.includes(x)));
    if (nehru) occasions = [...new Set([...occasions, 'festive', ...(bottom.type === 'trousers' ? ['wedding'] : [])])];
    if (layer?.type === 'blazer' && bottom.type === 'trousers' && !occasions.includes('wedding')) occasions = [...occasions, 'wedding'];
    cache.push({
      id: `${row[0]}.${row[k]}.${row[k + 1]}`, brand: top.brand, title: ps.map((p) => nameOf(p === layer && open ? { ...p, open } : p)).map((l, n) => (n ? lower(l) : l)).join(', '),
      sleeve: top.sleeve, layers: ps.length, occasions, style: nehru || ['kurta', 'shortkurta'].includes(top.type) ? 'fusion' : 'western', colours: ps.map((p) => p.colour),
      hot: Math.min(...ps.map((p) => p.hot)), base: (EASY.includes(bottom.colour) ? 2 : 0.6) + ps.reduce((n, p) => n + p.hot, 0) / ps.length,
      pieces: [partOf(top), partOf(bottom), layer && partOf(layer, { slot: 'layer', open }), shoe && partOf(shoe, { optional: true })].filter(Boolean),
    });
  }
  return cache;
}
// Slim products first for someone who wears slim, and so on. Real pieces keep their own fit.
export function suits(look, usual) {
  const want = { fitted: ['Slim'], relaxed: ['Relaxed', 'Oversized'], mid: ['Regular', 'Straight'] }[usual]; if (!want) return 0;
  const against = { fitted: ['Relaxed', 'Oversized'], relaxed: ['Slim'], mid: ['Oversized'] }[usual];
  return look.pieces.reduce((n, p) => n + (p.optional || !p.fit ? 0 : want.includes(p.fit) ? 1 : against.includes(p.fit) ? -1.5 : 0), 0);
}

const keyOf = (p) => `${p.types[0]}|${p.colours[0]}|${p.pattern || 'Plain'}|${p.sleeve || ''}`;
// Fast ownership check for the whole library.
export function ownership(looks, items, usual = null) {
  const rate = (p) => p.hot + 2 * suits({ pieces: [p] }, usual);
  const own = new Set(), wash = items.filter((i) => !i.inWash);
  for (const i of wash) own.add(`${i.type}|${i.colour}|${i.pattern || 'Plain'}|${SLEEVED.includes(i.type) ? i.sleeve || '' : ''}`);
  const ready = [], oneAway = [], rest = [], unlock = new Map(), example = new Map();
  for (const l of looks) {
    const gone = l.pieces.filter((p) => !p.optional && !own.has(keyOf(p)));
    if (!gone.length) ready.push(l);
    else if (gone.length === 1) { oneAway.push(l); const k = keyOf(gone[0]); unlock.set(k, (unlock.get(k) || 0) + 1); const p = gone[0].product, was = example.get(k); if (p && (!was || rate(p) > rate(was))) example.set(k, p); }
    else rest.push(l);
  }
  const best = [];
  for (const [k, count] of [...unlock].sort((a, b) => b[1] - a[1])) {
    const [type, colour, pattern, sleeve] = k.split('|');
    if (best.length < 3 && !best.some((b) => b.type === type)) best.push({ type, colour, pattern, sleeve: sleeve || null, count, product: example.get(k) });
  }
  return { ready, oneAway, rest, best };
}
// Best first, but keeps neighbours different from each other.
export function varied(looks, seed = 0, usual = null) {
  const hash = (s) => { let x = 2166136261 ^ seed; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return (x >>> 0) / 4294967296; };
  const scored = looks.map((l) => ({ l, v: l.base + suits(l, usual) + hash(`${l.id}#${l.title}`) * 3 })).sort((a, b) => b.v - a.v).map((x) => x.l);
  const out = [], types = [], tones = [], lows = [], shops = [], mixed = new Set(looks.map((l) => l.brand)).size > 1;
  while (scored.length && out.length < 240) {
    const at = scored.findIndex((l, i) => i > 200 || (!types.slice(-2).includes(l.pieces[0].types[0]) && !tones.slice(-4).includes(l.colours[0]) && lows.at(-1) !== l.colours[1] && !(mixed && shops.at(-1) === l.brand)));
    const [l] = scored.splice(Math.max(0, at), 1); out.push(l);
    types.push(l.pieces[0].types[0]); tones.push(l.colours[0]); lows.push(l.colours[1]); shops.push(l.brand);
  }
  return out;
}
