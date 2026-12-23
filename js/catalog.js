// What the app knows about clothes. Everything the tagging screen pre-fills comes from here.

export const OCCASIONS = [
  { id: 'everyday', name: 'Everyday' },
  { id: 'office', name: 'Office' },
  { id: 'evening', name: 'Evening out' },
  { id: 'festive', name: 'Festive / puja' },
  { id: 'wedding', name: 'Wedding' },
  { id: 'workout', name: 'Workout' },
];

export const STYLES = [
  { id: 'western', name: 'Western' },
  { id: 'indian', name: 'Indian' },
  { id: 'fusion', name: 'Indo-western' },
];

export const FITS = {
  top: ['Slim', 'Regular', 'Relaxed', 'Oversized', 'Boxy'],
  bottom: ['Skinny', 'Slim', 'Straight', 'Relaxed', 'Wide', 'Flared'],
  onepiece: ['Fitted', 'Regular', 'Relaxed', 'Flared'],
  layer: ['Slim', 'Regular', 'Relaxed', 'Oversized'],
  footwear: [],
};
export const CLOSE_FITS = ['Slim', 'Skinny', 'Fitted'];
export const LOOSE_FITS = ['Relaxed', 'Oversized', 'Boxy', 'Wide', 'Flared'];

// What a person says about themselves. Kept on their device only.
export const BUILDS = [{ id: 'slim', name: 'Slim' }, { id: 'average', name: 'Average' }, { id: 'broad', name: 'Broad' }];
export const USUAL_FITS = [{ id: 'fitted', name: 'Mostly slim' }, { id: 'mid', name: 'Mostly regular' }, { id: 'relaxed', name: 'Mostly relaxed' }];
export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const emptyProfile = () => ({ build: null, usualFit: null, sizes: [], chest: null, feet: null, inches: null });

export const SLEEVES = ['Sleeveless', 'Half', 'Three-quarter', 'Full'];
export const PATTERNS = ['Plain', 'Stripes', 'Checks', 'Print', 'Embroidered', 'Graphic'];
export const WEIGHTS = [
  { id: 'light', name: 'Light' },
  { id: 'mid', name: 'Medium' },
  { id: 'warm', name: 'Warm' },
];

export const SLOTS = [
  { id: 'top', name: 'Tops' },
  { id: 'bottom', name: 'Bottoms' },
  { id: 'onepiece', name: 'One-piece' },
  { id: 'layer', name: 'Layers' },
  { id: 'footwear', name: 'Footwear' },
];

const t = (id, name, slot, style, occasions, extra = {}) =>
  ({ id, name, slot, style, occasions, fit: 'Regular', sleeve: null, weight: 'light', shape: slot, ...extra });

// style: western | indian | both (both = goes with either)
export const TYPES = [
  t('tshirt', 'T-shirt', 'top', 'western', ['everyday'], { sleeve: 'Half', shape: 'tshirt' }),
  t('polo', 'Polo', 'top', 'western', ['everyday', 'office'], { sleeve: 'Half', shape: 'polo' }),
  t('shirt', 'Shirt', 'top', 'western', ['everyday', 'office', 'evening'], { sleeve: 'Full', shape: 'shirt' }),
  t('blouse', 'Top / blouse', 'top', 'western', ['everyday', 'office', 'evening'], { sleeve: 'Half', shape: 'tshirt' }),
  t('tank', 'Tank / vest', 'top', 'western', ['everyday', 'workout'], { sleeve: 'Sleeveless', shape: 'tank' }),
  t('gymtee', 'Gym tee', 'top', 'western', ['workout'], { sleeve: 'Half', shape: 'tshirt' }),
  t('sweater', 'Sweater', 'top', 'western', ['everyday', 'office', 'evening'], { sleeve: 'Full', weight: 'warm', shape: 'sweater' }),
  t('hoodie', 'Hoodie', 'top', 'western', ['everyday'], { sleeve: 'Full', weight: 'warm', fit: 'Relaxed', shape: 'sweater' }),
  t('shortkurta', 'Short kurta', 'top', 'both', ['everyday', 'office', 'evening', 'festive'], { sleeve: 'Full', shape: 'shirt' }),
  t('kurta', 'Kurta / kurti', 'top', 'indian', ['everyday', 'office', 'festive', 'wedding'], { sleeve: 'Full', shape: 'kurta' }),

  t('jeans', 'Jeans', 'bottom', 'both', ['everyday', 'evening'], { fit: 'Straight', weight: 'mid', shape: 'trousers' }),
  t('chinos', 'Chinos', 'bottom', 'both', ['everyday', 'office', 'evening'], { fit: 'Slim', shape: 'trousers' }),
  t('trousers', 'Formal trousers', 'bottom', 'western', ['office', 'evening', 'wedding'], { fit: 'Straight', shape: 'trousers' }),
  t('linen', 'Linen / cotton pants', 'bottom', 'both', ['everyday', 'office', 'evening', 'festive'], { fit: 'Relaxed', shape: 'trousers' }),
  t('shorts', 'Shorts', 'bottom', 'western', ['everyday'], { shape: 'shorts', fit: 'Relaxed' }),
  t('joggers', 'Joggers / track pants', 'bottom', 'western', ['everyday', 'workout'], { fit: 'Relaxed', shape: 'trousers' }),
  t('gymshorts', 'Gym shorts', 'bottom', 'western', ['workout'], { shape: 'shorts', fit: 'Relaxed' }),
  t('leggings', 'Leggings', 'bottom', 'both', ['everyday', 'workout'], { fit: 'Skinny', shape: 'trousers' }),
  t('skirt', 'Skirt', 'bottom', 'both', ['everyday', 'evening', 'festive'], { fit: 'Flared', shape: 'skirt' }),
  t('churidar', 'Churidar / pyjama', 'bottom', 'indian', ['everyday', 'festive', 'wedding'], { fit: 'Slim', shape: 'trousers' }),
  t('palazzo', 'Palazzo / salwar', 'bottom', 'indian', ['everyday', 'office', 'festive', 'wedding'], { fit: 'Wide', shape: 'trousers' }),
  t('dhoti', 'Dhoti / panche / veshti', 'bottom', 'indian', ['festive', 'wedding'], { fit: 'Relaxed', shape: 'skirt' }),

  t('dress', 'Dress', 'onepiece', 'western', ['everyday', 'evening'], { sleeve: 'Half', shape: 'dress' }),
  t('jumpsuit', 'Jumpsuit', 'onepiece', 'western', ['everyday', 'evening'], { sleeve: 'Sleeveless', shape: 'dress' }),
  t('suit', 'Suit', 'onepiece', 'western', ['office', 'evening', 'wedding'], { sleeve: 'Full', weight: 'mid', shape: 'jacket' }),
  t('saree', 'Saree', 'onepiece', 'indian', ['office', 'festive', 'wedding'], { shape: 'dress' }),
  t('lehenga', 'Lehenga', 'onepiece', 'indian', ['festive', 'wedding'], { fit: 'Flared', weight: 'mid', shape: 'dress' }),
  t('sherwani', 'Sherwani / bandhgala set', 'onepiece', 'indian', ['wedding'], { sleeve: 'Full', weight: 'mid', shape: 'kurta' }),

  t('overshirt', 'Overshirt', 'layer', 'both', ['everyday', 'evening'], { sleeve: 'Full', weight: 'mid', shape: 'shirt' }),
  t('denimjacket', 'Denim jacket', 'layer', 'both', ['everyday', 'evening'], { sleeve: 'Full', weight: 'mid', shape: 'jacket' }),
  t('jacket', 'Jacket', 'layer', 'western', ['everyday', 'evening'], { sleeve: 'Full', weight: 'warm', shape: 'jacket' }),
  t('blazer', 'Blazer', 'layer', 'western', ['office', 'evening', 'wedding'], { sleeve: 'Full', weight: 'mid', shape: 'jacket' }),
  t('nehru', 'Nehru jacket', 'layer', 'both', ['office', 'evening', 'festive', 'wedding'], { sleeve: 'Sleeveless', weight: 'mid', shape: 'vest' }),
  t('dupatta', 'Dupatta / stole', 'layer', 'indian', ['everyday', 'office', 'festive', 'wedding'], { weight: 'light', shape: 'vest' }),

  t('sneakers', 'Sneakers', 'footwear', 'both', ['everyday', 'evening'], { shape: 'shoe' }),
  t('running', 'Sports shoes', 'footwear', 'western', ['workout', 'everyday'], { shape: 'shoe' }),
  t('loafers', 'Loafers', 'footwear', 'both', ['everyday', 'office', 'evening', 'festive'], { shape: 'shoe' }),
  t('formalshoes', 'Formal shoes', 'footwear', 'western', ['office', 'evening', 'wedding'], { shape: 'shoe' }),
  t('boots', 'Boots', 'footwear', 'western', ['everyday', 'evening'], { shape: 'shoe' }),
  t('heels', 'Heels', 'footwear', 'both', ['office', 'evening', 'festive', 'wedding'], { shape: 'shoe' }),
  t('sandals', 'Sandals / floaters', 'footwear', 'both', ['everyday'], { shape: 'shoe' }),
  t('kolhapuri', 'Kolhapuris', 'footwear', 'both', ['everyday', 'festive'], { shape: 'shoe' }),
  t('juttis', 'Juttis / mojaris', 'footwear', 'indian', ['festive', 'wedding'], { shape: 'shoe' }),
];
// How dressy a piece is, 0 (gym) to 4 (wedding). Used to keep joggers away from shirts.
const DRESSY = { tank: 0.5, gymtee: 0, gymshorts: 0, joggers: 0, leggings: 0.5, running: 0, hoodie: 0.5, tshirt: 1, shorts: 0.5, sandals: 1, denimjacket: 1.3, overshirt: 1.5, jacket: 1.5, jeans: 1.5, sneakers: 1.3, polo: 1.7, skirt: 2, blouse: 2, sweater: 1.8, linen: 2, chinos: 2.1, shortkurta: 2, kolhapuri: 2, boots: 2, shirt: 2.3, dress: 2.2, jumpsuit: 2.2, kurta: 2.5, palazzo: 2.5, churidar: 2.7, dupatta: 2.7, loafers: 2.5, trousers: 3, blazer: 3, nehru: 3, juttis: 3, heels: 3, formalshoes: 3.4, dhoti: 3, saree: 3, suit: 3.5, lehenga: 3.8, sherwani: 4 };
export const dressy = (item) => DRESSY[item.type] ?? 2;
export const typeOf = (id) => TYPES.find((x) => x.id === id);

// hue is null for colours that go with everything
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
export const colourOf = (id) => COLOURS.find((x) => x.id === id);
export const LIGHT_COLOURS = ['white', 'cream', 'beige', 'sky', 'mint', 'pink', 'yellow', 'lavender'];

export function newItem(typeId, over = {}) {
  const k = typeOf(typeId);
  return {
    type: k.id, slot: k.slot, style: k.style, occasions: [...k.occasions],
    fit: FITS[k.slot].length ? k.fit : null, sleeve: k.sleeve, weight: k.weight,
    pattern: 'Plain', colour: null, note: '', inWash: false, wornOn: [], ...over,
  };
}
export const labelOf = (item) => {
  const c = colourOf(item.colour);
  const n = item.type === 'linen' ? 'Linen pants' : (typeOf(item.type)?.name || 'Piece').split(' / ')[0];
  return c ? `${c.name} ${n.charAt(0).toLowerCase()}${n.slice(1)}` : n;
};
