// Shared pieces of logic with no page code in them, so they can be tested on their own.
export const COLOURS = [
  { id: 'white', name: 'White', hex: '#f6f6f3', hue: null },
  { id: 'cream', name: 'Cream', hex: '#e9dfc6', hue: null },
  { id: 'beige', name: 'Beige', hex: '#c9b18c', hue: null },
  { id: 'brown', name: 'Brown', hex: '#6f4a2f', hue: null },
  { id: 'grey', name: 'Grey', hex: '#8f9296', hue: null },
  { id: 'charcoal', name: 'Charcoal', hex: '#44484c', hue: null },
  { id: 'black', name: 'Black', hex: '#1d1d20', hue: null },
  { id: 'navy', name: 'Navy', hex: '#1f2c4d', hue: null },
  { id: 'denim', name: 'Denim blue', hex: '#4a6a91', hue: null },
  { id: 'blue', name: 'Blue', hex: '#2560c4', hue: 220 },
  { id: 'sky', name: 'Light blue', hex: '#a9cbe8', hue: 208 },
  { id: 'teal', name: 'Teal', hex: '#17777a', hue: 182 },
  { id: 'green', name: 'Green', hex: '#2c7d46', hue: 140 },
  { id: 'olive', name: 'Olive', hex: '#6a6b38', hue: null },
  { id: 'mint', name: 'Light green', hex: '#b3d9b8', hue: 128 },
  { id: 'yellow', name: 'Yellow', hex: '#f0cf45', hue: 50 },
  { id: 'mustard', name: 'Mustard', hex: '#c7932a', hue: 42 },
  { id: 'orange', name: 'Orange', hex: '#e2742b', hue: 24 },
  { id: 'rust', name: 'Rust', hex: '#9a4a2b', hue: 17 },
  { id: 'red', name: 'Red', hex: '#c22b30', hue: 358 },
  { id: 'maroon', name: 'Maroon', hex: '#6b1f30', hue: 347 },
  { id: 'pink', name: 'Pink', hex: '#ec9dba', hue: 338 },
  { id: 'magenta', name: 'Magenta', hex: '#b82a78', hue: 327 },
  { id: 'lavender', name: 'Lavender', hex: '#b9a6dc', hue: 261 },
  { id: 'purple', name: 'Purple', hex: '#5f3a8c', hue: 267 },
];
export const colourOf = (id) => COLOURS.find((c) => c.id === id);
export const KINDS = { shirt: 'Shirt', tshirt: 'T-shirt', polo: 'Polo', sweater: 'Sweater', hoodie: 'Hoodie', kurta: 'Kurta', jeans: 'Jeans', trousers: 'Trousers', shorts: 'Shorts', joggers: 'Joggers', jacket: 'Jacket', overshirt: 'Overshirt', blazer: 'Blazer', suit: 'Suit', nehru: 'Nehru jacket', shoes: 'Shoes', belt: 'Belt', other: 'Other' };
const PART = { Tops: ['shirt', 'tshirt', 'polo', 'sweater', 'hoodie', 'kurta'], Bottoms: ['jeans', 'trousers', 'shorts', 'joggers'], Layers: ['jacket', 'overshirt', 'blazer', 'suit', 'nehru'], 'Shoes and belts': ['shoes', 'belt'] };
export const PARTS = Object.keys(PART);
export const partOf = (type) => PARTS.find((p) => PART[p].includes(type)) || 'Other';

// A catalogue row is [type, colour, name, link, photo]; the brand entry holds the shared start and end of links.
export function product(brand, row) {
  return { id: `${brand.slug}:${row[3]}`, brand: brand.name, type: row[0], colour: row[1] || null, name: row[2], url: brand.url[0] + row[3] + brand.url[1], img: brand.img[0] + row[4], grow: brand.img[1], more: (row[5] || []).map((x) => brand.img[0] + x), pair: row[6] || null, loose: !row[3] };
}
// Photos come straight from the shop's servers, at a size that suits the screen.
export function photo(p, width, img = p.img) {
  if (!img) return null;
  if (img.includes('OFFICIAL_IMAGES')) return `${img}${width > 500 ? '' : '_r-480-640'}`;
  const grow = p.grow || '&width=';
  return `${img}${grow[0] === '&' && !img.includes('?') ? `?${grow.slice(1)}` : grow}${width}`;
}
export function search(rows, q, colour) {
  const words = (q || '').toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((r) => (!colour || r[1] === colour) && words.every((w) => r[2].toLowerCase().includes(w)));
}
// How much of a brand's look is already in the wardrobe: the same product, or one of the same kind and colour.
export function matchLook(look, items) {
  const used = new Set();
  const pieces = look.pieces.map((piece) => {
    let item = items.find((i) => i.id === piece.id), level = 'same';
    // a loose piece is only a colour read from the photo ("white trousers or jeans"): anything on that half of the body in that colour fits
    if (!item) { item = items.find((i) => !used.has(i.id) && i.colour && (piece.loose ? partOf(i.type) === partOf(piece.type) && shade(i.colour, piece.colour) : i.type === piece.type && i.colour === piece.colour)); level = 'close'; }
    if (item) used.add(item.id);
    return { piece, item: item || null, level: item ? level : 'none' };
  });
  const main = pieces.filter((p) => p.piece.type !== 'belt');
  const have = main.filter((p) => p.item).length;
  return { pieces, have, total: main.length, same: main.filter((p) => p.level === 'same').length, score: main.length ? (have + main.filter((p) => p.level === 'same').length * 0.5) / main.length : 0 };
}
const WARM = ['jacket', 'sweater', 'hoodie', 'blazer', 'suit'];
// Looks that use the wardrobe, fullest first. On a hot day layered looks drop down; on a cool day they rise.
export function forToday(looks, items, feels = 'pleasant', wornLately = new Set()) {
  return looks.map((look) => ({ look, m: matchLook(look, items) })).filter((x) => x.m.have > 0)
    .map((x) => {
      const layered = x.look.pieces.some((p) => WARM.includes(p.type));
      const rest = x.m.pieces.some((p) => p.item && wornLately.has(p.item.id)) ? -0.6 : 0;
      return { ...x, v: x.m.score + rest + (feels === 'hot' && layered ? -0.4 : feels === 'cool' && layered ? 0.2 : 0) };
    }).sort((a, b) => b.v - a.v);
}
export function readLooks(raw, brands) {
  return raw.map(([slug, img, url, rows], n) => { const brand = brands.find((b) => b.slug === slug); return { id: `look${n}`, brand: brand.name, img, url, pieces: rows.map((r) => product(brand, r)) }; });
}
export const feelsLike = ({ max, min }) => { const day = max * 0.7 + min * 0.3; return day < 21 ? 'cool' : day > 29 ? 'hot' : 'pleasant'; };

// A photo pairing is the colour the brand's model wears on the other half of the body, read from the product photo.
const BLUES = ['denim', 'blue', 'navy'];
export const shade = (a, b) => a === b || (BLUES.includes(a) && BLUES.includes(b) && (a === 'denim' || b === 'denim'));
export const otherHalf = (type) => (partOf(type) === 'Bottoms' ? 'Tops' : partOf(type) === 'Tops' || partOf(type) === 'Layers' ? 'Bottoms' : null);
// Pieces in the wardrobe that match what the brand's photo shows with this piece.
export function wornWith(piece, items) {
  const half = piece.pair && otherHalf(piece.type);
  return half ? items.filter((i) => i.id !== piece.id && partOf(i.type) === half && i.colour && shade(i.colour, piece.pair)) : [];
}
// Every pair in the wardrobe that some brand photo backs up, each pair once.
export function photoPairs(items) {
  const seen = new Set(), out = [];
  for (const a of items) for (const b of wornWith(a, items)) {
    const key = [a.id, b.id].sort().join('|');
    if (!seen.has(key)) { seen.add(key); out.push({ a, b }); }
  }
  return out;
}

// Outfits made only of the owner's clothes. Each one is backed by a brand: a published look whose top and bottom
// are both matched in the wardrobe, or a product photo in which the brand's model wears those two colours together.
export function outfits(looks, items) {
  const found = new Map();
  const add = (set, look) => {
    const key = set.map((i) => i.id).sort().join('|');
    const o = found.get(key) || { key, items: set, looks: [], photo: false };
    if (look) { if (o.looks.length < 6) o.looks.push(look); } else o.photo = true;
    found.set(key, o);
  };
  for (const look of looks) {
    if (look.pieces.length < 2) continue;
    const got = matchLook(look, items).pieces.filter((p) => p.item).map((p) => p.item);
    const pick = (part) => got.find((i) => partOf(i.type) === part);
    const top = pick('Tops'), bottom = pick('Bottoms'), layer = pick('Layers'), shoes = got.find((i) => i.type === 'shoes');
    if (bottom && (top || layer)) add([layer, top, bottom, shoes].filter(Boolean), look);
  }
  for (const { a, b } of photoPairs(items)) add(partOf(a.type) === 'Bottoms' ? [b, a] : [a, b], null);
  return [...found.values()].sort((x, y) => y.items.length - x.items.length || y.looks.length - x.looks.length);
}
