// Picks outfits. No network, no AI service: hard rules first, then a score for whatever is left.
import { CLOSE_FITS, LOOSE_FITS, LIGHT_COLOURS, colourOf, labelOf, dressy } from './catalog.js';

export const emptyTaste = () => ({ pairs: {}, colours: {}, blocked: [] });
const key = (a, b) => [a, b].sort().join('|');

// Standing preference from the person's profile. A fit chosen for the day overrides it.
function profileFit(pieces, profile) {
  if (!profile) return { n: 0 };
  const shaped = pieces.filter((p) => p.fit && p.slot !== 'footwear');
  const want = { fitted: 'close', relaxed: 'loose', mid: 'mid' }[profile.usualFit];
  let n = 0, hits = 0;
  if (want) for (const p of shaped) {
    const g = fitGroup(p.fit);
    if (g === want) { n += 0.9; hits++; }
    else if (g !== 'mid' && want !== 'mid') n -= ['Oversized', 'Boxy', 'Wide', 'Flared', 'Skinny'].includes(p.fit) ? 1.6 : 0.8;
  }
  const loose = shaped.filter((p) => fitGroup(p.fit) === 'loose').length;
  if (profile.build === 'slim' && loose > 1) n -= 1.5;
  const cm = profile.feet ? (profile.feet * 12 + (profile.inches || 0)) * 2.54 : null;
  if (cm && cm < 175) n -= 0.6 * shaped.filter((p) => ['Wide', 'Flared'].includes(p.fit)).length;
  return { n, why: hits === shaped.length && hits > 0 && want === 'close' ? 'a neat fit from top to bottom, the way you like it' : null };
}

const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export function daysSinceWorn(item, today) {
  const past = (item.wornOn || []).filter((d) => d <= today);
  return past.length ? daysBetween(past.sort().at(-1), today) : Infinity;
}

// feels: 'cool' | 'pleasant' | 'hot'
export function readWeather({ max, min, rain }) {
  const day = max * 0.7 + min * 0.3;
  return { feels: day < 21 ? 'cool' : day > 29 ? 'hot' : 'pleasant', rainy: rain >= 50 };
}

export function colourMatch(a, b) {
  const A = colourOf(a.colour), B = colourOf(b.colour);
  if (!A || !B) return { score: 0 };
  if (A.id === B.id) {
    // head-to-toe one colour: fine for these, heavy otherwise
    return ['black', 'white', 'cream', 'navy'].includes(A.id)
      ? { score: 0.5, why: `all ${A.name.toLowerCase()} looks deliberate` } : { score: -1 };
  }
  if (key(A.id, B.id) === 'black|navy') return { score: -0.6 };
  if (A.hue === null && B.hue === null) {
    const contrast = LIGHT_COLOURS.includes(A.id) !== LIGHT_COLOURS.includes(B.id);
    return contrast ? { score: 1.8, why: `${A.name.toLowerCase()} and ${B.name.toLowerCase()} give clean contrast` } : { score: 0.7 };
  }
  if (A.hue === null || B.hue === null) {
    const [bold, calm] = A.hue === null ? [B, A] : [A, B];
    const c = calm.name.toLowerCase(), d = bold.name.toLowerCase();
    const lines = [`${c} lets the ${d} stand out`, `${d} is easy to wear against ${c}`, `${c} keeps the ${d} grounded`];
    return { score: 2, why: lines[(c.length + d.length) % 3] };
  }
  const gap = Math.min(Math.abs(A.hue - B.hue), 360 - Math.abs(A.hue - B.hue));
  if (gap <= 35) return { score: 1, why: `${A.name.toLowerCase()} and ${B.name.toLowerCase()} are close shades` };
  if (gap >= 150) return { score: 0.4 };
  return { score: -1.8 };
}

const styleOf = (pieces) => {
  const s = new Set(pieces.map((p) => p.style));
  if (s.has('indian') && s.has('western')) return 'clash';
  if (s.has('indian')) return pieces.some((p) => p.style === 'both' && ['bottom', 'layer'].includes(p.slot)) ? 'fusion' : 'indian';
  if (s.has('western')) return 'western';
  return 'both';
};

function styleAllowed(pieces, want) {
  const got = styleOf(pieces);
  if (got === 'clash') return false;
  if (want === 'indian') return got === 'indian' || (got === 'fusion' && pieces.find((p) => p.slot === 'top' || p.slot === 'onepiece')?.style === 'indian');
  if (want === 'western') return (got === 'western' || got === 'both') && !pieces.some((p) => ['shortkurta', 'kolhapuri', 'nehru'].includes(p.type));
  if (want === 'fusion') return got === 'fusion' || (got === 'both' && pieces.some((p) => ['shortkurta', 'nehru'].includes(p.type)));
  return true;
}

const fitGroup = (f) => (CLOSE_FITS.includes(f) ? 'close' : LOOSE_FITS.includes(f) ? 'loose' : 'mid');

function score(pieces, ask, taste) {
  const { weather, today } = ask;
  const why = [];
  let s = 0;
  const add = (n, text) => { s += n; if (text) why.push({ n, text }); };
  const by = (slot) => pieces.find((p) => p.slot === slot);
  const top = by('top'), bottom = by('bottom'), layer = by('layer'), shoes = by('footwear');
  const main = by('onepiece') || top;

  if (top && bottom) { const m = colourMatch(top, bottom); add(m.score, m.why); }
  if (layer) add(colourMatch(layer, main).score * 0.6);
  if (shoes) add(colourMatch(shoes, bottom || main).score * 0.3);
  if (pieces.filter((p) => p.pattern && p.pattern !== 'Plain').length > 1) add(-1.5);

  if (top && bottom) {
    const a = fitGroup(top.fit), b = fitGroup(bottom.fit);
    if (a === 'loose' && b === 'close') add(0.8, `${top.fit.toLowerCase()} top balanced by ${bottom.fit.toLowerCase()} bottoms`);
    else if (a === 'close' && b === 'loose') add(0.8, `${top.fit.toLowerCase()} top balances the ${bottom.fit.toLowerCase()} bottoms`);
    else if (a === 'close' && b === 'close') add(-0.2);
  }
  // The further apart two pieces are in dressiness, the worse they look together.
  const apart = (a, b, slack) => -2.4 * Math.max(0, Math.abs(dressy(a) - dressy(b)) - slack);
  if (top && bottom) add(apart(top, bottom, 0.8));
  if (layer) add(apart(layer, main, 1.2) + (bottom ? apart(layer, bottom, 1.2) : 0));
  if (shoes) add(apart(shoes, bottom || main, 1) * 0.8 + (bottom ? apart(shoes, top, 1.3) * 0.5 : 0));

  if (!ask.fit) { const f = profileFit(pieces, ask.profile); add(f.n, f.why); }
  if (ask.profile?.build === 'slim' && layer && weather.feels !== 'hot' && ['overshirt', 'denimjacket', 'blazer', 'nehru'].includes(layer.type)) add(0.5, `the ${labelOf(layer).toLowerCase()} adds some shape to a slim frame`);
  const like = ask.looks && lookFor(pieces, ask.looks);
  if (like) add(1.2, `close to a ${like.brand} look`);

  if (ask.fit) {
    const shaped = pieces.filter((p) => p.fit && p.slot !== 'footwear');
    const hits = shaped.filter((p) => fitGroup(p.fit) === (ask.fit === 'fitted' ? 'close' : 'loose')).length;
    const misses = shaped.filter((p) => fitGroup(p.fit) === (ask.fit === 'fitted' ? 'loose' : 'close')).length;
    add(hits * 1.6 - misses * 1.6, hits ? (ask.fit === 'fitted' ? 'keeps the fit close' : 'keeps the fit easy') : null);
  }

  if (layer?.open) why.push({ n: 1.4, text: 'the shirt goes on open over the tee' });
  const sleeve = main.sleeve;
  if (weather.feels === 'hot') {
    if (['Half', 'Sleeveless'].includes(sleeve)) add(0.5);
    add(-2.2 * pieces.filter((p) => p.weight === 'warm').length - (layer && layer.weight !== 'light' ? 2.5 : 0));
    if (main.weight === 'light') add(0.6, 'light enough for the heat');
  } else if (weather.feels === 'cool') {
    if (layer && layer.weight !== 'light') add(1.8, `the ${labelOf(layer).toLowerCase()} covers the chill`);
    else if (main.weight === 'warm') add(1.8, 'warm enough for a cool day');
    if (bottom?.type === 'shorts' || main.sleeve === 'Sleeveless') add(-1.5);
  } else {
    add(-0.9 * pieces.filter((p) => p.weight === 'warm').length);
    if (layer?.open) add(-0.4);
    else if (layer && !['blazer', 'nehru', 'dupatta'].includes(layer.type)) add(-1.3);
  }
  if (weather.rainy) {
    const low = bottom || main;
    if (LIGHT_COLOURS.includes(low.colour)) add(-1.8);
    else if (bottom) add(0.4, 'darker bottoms hide rain splashes');
    if (shoes && ['juttis', 'kolhapuri', 'heels'].includes(shoes.type)) add(-1.5);
    if (['saree', 'lehenga', 'dhoti', 'palazzo'].includes(low.type)) add(-0.8);
  }

  if (['festive', 'wedding'].includes(ask.occasion)) {
    if (main.style === 'indian') add(1.5, 'traditional for the occasion');
    if (layer && ['nehru', 'dupatta'].includes(layer.type)) add(1);
    if (main.pattern === 'Embroidered') add(0.8);
    if (pieces.every((p) => p.colour === 'black')) add(-1.5);
  }
  if (ask.occasion === 'office' && layer?.type === 'blazer' && weather.feels !== 'hot') add(0.6);

  if (ask.colour) {
    const at = pieces.find((p) => p.colour === ask.colour);
    if (at) add(at.slot === 'footwear' ? 1.5 : 5, `has the ${colourOf(ask.colour).name.toLowerCase()} you asked for`);
  }

  for (const p of pieces) {
    const gap = daysSinceWorn(p, today);
    const rest = { top: 7, onepiece: 14, bottom: 3, layer: 2, footwear: 0 }[p.slot];
    if (gap < rest) add(-3 * (1 - gap / rest));
  }
  if (main.wornOn?.length && daysSinceWorn(main, today) > 30) add(0.5, `you haven't worn the ${labelOf(main).toLowerCase()} in a while`);

  if (top && bottom) {
    const liked = taste.pairs[key(top.id, bottom.id)] || 0;
    if (liked) add(Math.min(liked, 3) * 0.7, 'you liked this pairing before');
    if (top.colour && bottom.colour) add(Math.min(taste.colours[key(top.colour, bottom.colour)] || 0, 4) * 0.25);
  }
  why.sort((a, b) => b.n - a.n);
  return { score: s, why: why.filter((w) => w.n > 0).slice(0, 2).map((w) => w.text) };
}

// ---- brand looks ----
// A look lists what each piece should be. "have" = right type and colour, "close" = right type only.
const OTHER_COLOURS = [['white', 'cream'], ['beige', 'cream'], ['black', 'grey'], ['navy', 'black'], ['navy', 'denim'], ['green', 'mint'], ['green', 'olive'], ['sky', 'blue'], ['navy', 'blue'], ['charcoal', 'grey'], ['charcoal', 'black'], ['rust', 'maroon'], ['rust', 'brown'], ['maroon', 'red'], ['brown', 'beige']];
const nearColour = (a, list) => list.some((b) => OTHER_COLOURS.some((p) => p.includes(a) && p.includes(b) && a !== b));
function fillPart(part, items, profile) {
  let best = null, bestN = -Infinity;
  for (const i of items) {
    if (i.inWash || !part.types.includes(i.type)) continue;
    const colour = part.colours.includes(i.colour) ? 3 : nearColour(i.colour, part.colours) ? 1.5 : 0;
    const fit = !part.fits || part.fits.includes(i.fit) ? 1 : 0;
    const n = colour + fit + (part.types[0] === i.type ? 0.5 : 0) + (part.pattern === (i.pattern || 'Plain') ? 0.6 : 0) + (part.sleeve && part.sleeve === i.sleeve ? 0.4 : 0) + profileFit([i], profile).n * 0.5;
    if (n > bestN) { bestN = n; best = { item: i, level: colour === 3 && (!part.pattern || part.pattern === (i.pattern || 'Plain')) && (!part.sleeve || part.sleeve === i.sleeve) ? 'have' : colour ? 'close' : 'other' }; }
  }
  return best || { item: null, level: 'missing' };
}
export function matchLook(look, items, profile) {
  const parts = look.pieces.map((part) => ({ part, ...fillPart(part, items, profile) }));
  const worst = parts.filter((p) => !p.part.optional).map((p) => p.level);
  const status = worst.includes('missing') || worst.includes('other') ? 'missing' : worst.includes('close') ? 'close' : 'ready';
  return { look, parts, status, missing: parts.filter((p) => !p.part.optional && ['missing', 'other'].includes(p.level)).map((p) => p.part) };
}
function lookFor(pieces, looks) {
  return looks.find((l) => l.pieces.filter((p) => !p.optional).every((part) => pieces.some((i) => i.slot === part.slot && part.types.includes(i.type) && part.colours.includes(i.colour) && (!part.pattern || part.pattern === i.pattern) && (!part.sleeve || part.sleeve === i.sleeve) && (!part.fits || part.fits.includes(i.fit)))));
}

const blockKey = (pieces) => {
  const one = pieces.find((p) => p.slot === 'onepiece');
  if (one) return key(one.id, pieces.find((p) => p.slot === 'footwear')?.id || pieces.find((p) => p.slot === 'layer')?.id || 'alone');
  return key(pieces.find((p) => p.slot === 'top').id, pieces.find((p) => p.slot === 'bottom').id);
};

export function suggest(items, ask, taste = emptyTaste(), { count = 4, skip = [] } = {}) {
  const ready = items.filter((i) => !i.inWash);
  const fits = ready.filter((i) => i.occasions.includes(ask.occasion));
  const of = (slot) => fits.filter((i) => i.slot === slot);
  const shoes = of('footwear'), layers = of('layer');
  const bases = [...of('onepiece').map((o) => [o])];
  for (const a of of('top')) for (const b of of('bottom')) bases.push([a, b]);

  // A shirt can also be worn open over a plain tee.
  const open = ask.occasion === 'workout' ? [] : of('top').filter((i) => i.type === 'shirt').map((i) => ({ ...i, slot: 'layer', open: true }));
  const all = [];
  for (const base of bases) {
    const main = base[0];
    const noLayer = ['suit', 'sherwani', 'saree', 'lehenga'].includes(main.type) || ask.occasion === 'workout';
    for (const l of [null, ...(noLayer ? [] : layers), ...(['tshirt', 'tank'].includes(main.type) && (main.pattern || 'Plain') === 'Plain' ? open : [])]) {
      if (l?.type === 'overshirt' && main.type === 'shirt') continue;
      if (l?.type === 'dupatta' && main.style !== 'indian') continue;
      if (l && ['kurta', 'shortkurta'].includes(main.type) && !['nehru', 'dupatta'].includes(l.type)) continue;
      for (const f of shoes.length ? shoes : [null]) {
        const pieces = [...base, l, f].filter(Boolean);
        if (!styleAllowed(pieces, ask.style) || taste.blocked.includes(blockKey(pieces))) continue;
        all.push({ id: pieces.map((p) => p.id).sort().join('+'), pieces, ...score(pieces, ask, taste) });
      }
    }
  }
  all.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));

  // Take the best, then prefer outfits that don't reuse the same main pieces.
  const picks = [];
  const pool = all.filter((o) => !skip.includes(o.id));
  while (picks.length < count && pool.length) {
    let best = null, bestScore = -Infinity;
    // By the third option, offer a layered version if nobody has yet and one is good enough.
    const layered = (o) => o.pieces.some((x) => x.slot === 'layer');
    const wantLayer = picks.length === 2 && ask.weather.feels !== 'hot' && !picks.some(layered);
    for (const o of pool) {
      let v = o.score + (wantLayer && layered(o) ? 2.5 : 0);
      if (picks.length && picks.every((p) => p.pieces[0].sleeve === o.pieces[0].sleeve)) v -= 0.4;
      for (const p of picks) for (const x of o.pieces) if (p.pieces.some((y) => y.id === x.id)) v -= { top: 4, onepiece: 4, bottom: 1.8, layer: 1, footwear: 0.4 }[x.slot];
      if (v > bestScore) { best = o; bestScore = v; }
    }
    const base = (o) => o.pieces.filter((x) => ['top', 'bottom', 'onepiece'].includes(x.slot)).map((x) => x.id).join('+');
    picks.push(best);
    for (let i = pool.length - 1; i >= 0; i--) if (base(pool[i]) === base(best)) pool.splice(i, 1);
  }

  return { outfits: picks, total: all.length, problem: picks.length ? null : explainEmpty(ready, items, fits, ask, all.length) };
}

function explainEmpty(ready, items, fits, ask, total) {
  if (!items.length) return 'none';
  if (total) return 'seen-all';
  const has = (list, slot) => list.some((i) => i.slot === slot);
  if (!has(fits, 'onepiece')) {
    const missing = ['top', 'bottom'].filter((s) => !has(fits, s));
    if (missing.length) {
      const washing = missing.some((s) => items.some((i) => i.slot === s && i.inWash && i.occasions.includes(ask.occasion)));
      return washing ? 'washing' : `missing-${missing.join('-')}`;
    }
  }
  return ask.style ? 'style' : 'no-match';
}

// Feedback. Returns a new taste object.
export function learn(taste, pieces, verdict) {
  const next = structuredClone(taste);
  const top = pieces.find((p) => p.slot === 'top'), bottom = pieces.find((p) => p.slot === 'bottom');
  if (verdict === 'never') {
    const k = blockKey(pieces);
    if (!next.blocked.includes(k)) next.blocked.push(k);
  } else if (top && bottom) {
    const step = verdict === 'unlike' ? -1 : 1;
    const bump = (o, k) => { o[k] = Math.max(0, (o[k] || 0) + step); if (!o[k]) delete o[k]; };
    bump(next.pairs, key(top.id, bottom.id));
    if (top.colour && bottom.colour) bump(next.colours, key(top.colour, bottom.colour));
  }
  return next;
}
export function unblock(taste, pieces) {
  const next = structuredClone(taste);
  next.blocked = next.blocked.filter((k) => k !== blockKey(pieces));
  return next;
}
