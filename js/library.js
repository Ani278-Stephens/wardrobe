// The outfit library. Every sensible pairing of common menswear pieces is generated, then only those that pass
// the same colour, dressiness and style rules as the daily suggestions are kept.
// One entry = one distinct top + bottom + optional layer. Shoes are picked to match and don't inflate the count.
import { newItem, typeOf, labelOf, colourOf, dressy } from './catalog.js';
import { colourMatch } from './engine.js';

const c = (s) => s.split(' ');
// [type, colours, pattern, sleeves]
const TOPS = [
  ['tshirt', c('white black navy grey charcoal olive maroon sky beige rust teal cream green brown'), 'Plain', ['Half']],
  ['tshirt', c('white black navy grey charcoal olive maroon'), 'Plain', ['Full']],
  ['tshirt', c('navy white black'), 'Stripes', ['Half']],
  ['polo', c('white black navy olive maroon sky cream green grey beige teal brown'), 'Plain', ['Half']],
  ['polo', c('navy black olive maroon cream charcoal'), 'Plain', ['Full']],
  ['shirt', c('white sky navy black olive maroon pink cream grey mint beige teal lavender brown rust green charcoal'), 'Plain', ['Full', 'Half']],
  ['shirt', c('sky white navy maroon'), 'Stripes', ['Full', 'Half']], ['shirt', c('green navy grey maroon rust'), 'Checks', ['Full']],
  ['shirt', c('navy olive cream maroon black'), 'Print', ['Half']],
  ['sweater', c('navy grey charcoal black maroon olive cream beige green rust'), 'Plain', ['Full']],
  ['shortkurta', c('white cream sky navy teal olive maroon mustard mint pink'), 'Plain', ['Full', 'Half']],
  ['kurta', c('white cream sky navy maroon teal mustard yellow olive black pink green mint lavender beige'), 'Plain', ['Full']],
  ['kurta', c('cream white maroon navy teal'), 'Embroidered', ['Full']],
];
const BOTTOMS = [
  ['jeans', c('navy denim black grey white')], ['chinos', c('beige navy olive grey charcoal black cream brown')], ['trousers', c('charcoal grey navy black beige brown')],
  ['linen', c('cream white beige navy olive')], ['churidar', c('white cream beige navy black')],
];
const LAYERS = [
  ['overshirt', c('olive navy brown beige grey black')], ['denimjacket', c('denim navy black')], ['blazer', c('navy grey charcoal beige black brown')], ['nehru', c('navy maroon black beige olive')], ['jacket', c('black olive brown navy')],
];
// A shirt worn open over a plain tee.
const OPEN = [['shirt', c('white sky navy olive beige black charcoal')], ['shirt', c('green navy grey maroon rust'), 'Checks'], ['shirt', c('sky navy'), 'Stripes']];
const SHOES = { workwear: ['formalshoes', ['black', 'brown']], smart: ['loafers', ['brown', 'black']], casual: ['sneakers', ['white', 'black']], indian: ['juttis', ['beige', 'brown']], easy: ['kolhapuri', ['brown']] };
const build = (list) => list.flatMap(([type, colours, pattern = 'Plain', sleeves = [null]]) => colours.flatMap((colour) => sleeves.map((sleeve) => newItem(type, { colour, pattern, ...(sleeve && { sleeve }) }))));

function shoesFor(top, bottom, layer) {
  const level = Math.max(dressy(top), dressy(bottom), layer ? dressy(layer) : 0);
  const kind = top.style === 'indian' ? (layer?.type === 'nehru' || top.pattern === 'Embroidered' ? 'indian' : 'easy') : bottom.type === 'trousers' && level >= 3 ? 'workwear' : level >= 2.3 && bottom.type !== 'jeans' ? 'smart' : 'casual';
  const [type, colours] = SHOES[kind];
  return { type, colour: kind === 'workwear' && ['black', 'grey', 'navy'].includes(bottom.colour) ? 'black' : colours[0] };
}
const styleName = (ps) => { const s = ps.map((p) => p.style); return s.includes('indian') ? (ps[1].style === 'indian' ? 'indian' : 'fusion') : ps[0].type === 'shortkurta' || ps[2]?.type === 'nehru' ? 'fusion' : 'western'; };

const SLEEVED = ['tshirt', 'polo', 'shirt', 'shortkurta'];
export function nameOf(p) {
  const [colour, noun] = [colourOf(p.colour).name, labelOf({ type: p.type })];
  const kind = { Stripes: 'striped ', Checks: 'checked ', Print: 'printed ', Embroidered: 'embroidered ' }[p.pattern] || '';
  const sleeve = p.open ? 'open ' : p.sleeve === 'Half' && ['shirt', 'shortkurta'].includes(p.type) ? 'half-sleeve ' : p.sleeve === 'Full' && ['tshirt', 'polo'].includes(p.type) ? 'full-sleeve ' : '';
  return `${colour} ${sleeve}${kind}${noun.charAt(0).toLowerCase()}${noun.slice(1)}`;
}
let cache;
export function library() {
  if (cache) return cache;
  const out = [], tops = build(TOPS), bottoms = build(BOTTOMS), layers = [...build(LAYERS), ...build(OPEN).map((x) => ({ ...x, slot: 'layer', open: true }))];
  for (const top of tops) for (const bottom of bottoms) {
    if (new Set([top.style, bottom.style]).has('indian') && [top.style, bottom.style].includes('western')) continue;
    if (bottom.style === 'indian' && top.style === 'western') continue;
    const gap = Math.abs(dressy(top) - dressy(bottom));
    const base = colourMatch(top, bottom).score;
    if (gap > 1.05 || base < 1.5) continue;
    for (const layer of [null, ...layers]) {
      if (layer) {
        if (layer.open && (top.type !== 'tshirt' || top.sleeve !== 'Half' || top.pattern !== 'Plain' || !['white', 'black', 'grey', 'charcoal', 'navy', 'cream'].includes(top.colour) || bottom.type === 'trousers')) continue;
        if (!layer.open && layer.type !== 'nehru' && top.type === 'shirt' && top.sleeve === 'Half') continue; // a jacket over half sleeves bunches up
        if (top.pattern === 'Print' || (top.pattern === 'Stripes' && layer.pattern !== 'Plain')) continue;
        if (top.style === 'indian' ? layer.type !== 'nehru' : layer.type === 'nehru' && !(top.type === 'shortkurta' || (top.type === 'shirt' && top.pattern === 'Plain' && ['white', 'sky', 'cream', 'black'].includes(top.colour)))) continue;
        if (top.type === 'shortkurta' && layer.type !== 'nehru') continue;
        if (top.type === 'sweater' && layer.type === 'overshirt') continue;
        if (layer.type === 'overshirt' && !(top.type === 'tshirt' || (top.type === 'polo' && top.sleeve === 'Full'))) continue;
        if (layer.type === 'blazer' && (bottom.type === 'jeans' ? dressy(top) < 1 : dressy(top) < 1.7)) continue;
        if (['jacket', 'denimjacket'].includes(layer.type) && (bottom.type === 'trousers' || dressy(top) > 2.4)) continue;
        if (layer.type === 'denimjacket' && bottom.type === 'jeans' && layer.colour === bottom.colour) continue;
        if (layer.colour === top.colour || colourMatch(layer, top).score < 1.5 || colourMatch(layer, bottom).score < (layer.colour === bottom.colour && ['overshirt', 'blazer'].includes(layer.type) ? -2 : 0.7)) continue;
        if (layer.type === 'nehru' && layer.colour === bottom.colour) continue;
      }
      const ps = [top, bottom, layer].filter(Boolean);
      const occasions = ps.map((p) => p.occasions).reduce((a, b) => a.filter((x) => b.includes(x)));
      if (!occasions.length) continue;
      const shoe = shoesFor(top, bottom, layer);
      const part = (p, optional = false) => ({ slot: p.slot || typeOf(p.type).slot, types: [p.type], colours: [p.colour], pattern: p.pattern, sleeve: optional ? null : SLEEVED.includes(p.type) ? p.sleeve : null, open: !!p.open, optional });
      out.push({
        id: ps.map((p) => [p.type, p.colour, p.pattern, SLEEVED.includes(p.type) ? p.sleeve : ''].join('.')).join('_'),
        title: ps.map(nameOf).map((l, k) => (k ? l.charAt(0).toLowerCase() + l.slice(1) : l)).join(', '), sleeve: top.sleeve, layers: ps.length,
        occasions, style: styleName(ps), warm: ps.some((p) => p.weight === 'warm') || !!layer, colours: ps.map((p) => p.colour),
        base: base - gap * 0.6 + (layer ? -0.5 : 0) + (['navy', 'white', 'sky', 'beige', 'black', 'grey', 'olive', 'maroon'].includes(top.colour) ? 0.5 : 0), pieces: [...ps.map((p) => part(p)), part(shoe, true)],
      });
    }
  }
  cache = out;
  return out;
}

const keyOf = (p) => `${p.types[0]}|${p.colours[0]}|${p.pattern || 'Plain'}|${p.sleeve || ''}`;
// Fast ownership check for the whole library.
export function ownership(looks, items) {
  const own = new Set(), wash = items.filter((i) => !i.inWash);
  for (const i of wash) own.add(`${i.type}|${i.colour}|${i.pattern || 'Plain'}|${SLEEVED.includes(i.type) ? i.sleeve || '' : ''}`);
  const ready = [], oneAway = [], rest = [], unlock = new Map();
  for (const l of looks) {
    const gone = l.pieces.filter((p) => !p.optional && !own.has(keyOf(p)));
    if (!gone.length) ready.push(l);
    else if (gone.length === 1) { oneAway.push(l); const k = keyOf(gone[0]); unlock.set(k, (unlock.get(k) || 0) + 1); }
    else rest.push(l);
  }
  const best = [];
  for (const [k, count] of [...unlock].sort((a, b) => b[1] - a[1])) {
    const [type, colour, pattern, sleeve] = k.split('|');
    if (best.length < 3 && !best.some((b) => b.type === type)) best.push({ type, colour, pattern, sleeve: sleeve || null, count });
  }
  return { ready, oneAway, rest, best };
}
// Best first, but keeps neighbours different from each other.
export function varied(looks, seed = 0) {
  const hash = (s) => { let x = 2166136261 ^ seed; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return (x >>> 0) / 4294967296; };
  const scored = looks.map((l) => ({ l, v: l.base + hash(`${l.id}#${l.title}`) * 3 })).sort((a, b) => b.v - a.v).map((x) => x.l);
  const out = [], types = [], tones = [], lows = [];
  while (scored.length && out.length < 240) {
    const at = scored.findIndex((l, i) => i > 200 || (!types.slice(-2).includes(l.pieces[0].types[0]) && !tones.slice(-4).includes(l.colours[0]) && lows.at(-1) !== l.colours[1]));
    const [l] = scored.splice(Math.max(0, at), 1); out.push(l);
    types.push(l.pieces[0].types[0]); tones.push(l.colours[0]); lows.push(l.colours[1]);
  }
  return out;
}
