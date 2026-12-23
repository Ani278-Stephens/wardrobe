// Outfit recipes noted from brand styling pages, described in our own words and linked to the source.
// No brand photos are copied. `fits` lists the versions that suit a neat, slim-leaning wardrobe.
// First entry in types/colours is the one to look for if it's missing.
const top = (types, colours, fits = ['Slim', 'Regular']) => ({ slot: 'top', types, colours, fits });
const bottom = (types, colours, fits = ['Slim', 'Straight']) => ({ slot: 'bottom', types, colours, fits });
const layer = (types, colours, optional = false) => ({ slot: 'layer', types, colours, optional });
const shoes = (types, colours) => ({ slot: 'footwear', types, colours, optional: true });

const U = 'https://www.uniqlo.com/in/en/stylingbook/officialstyling/';
const S = 'https://www.snitch.com/men-shirts/buy';
const R = 'https://thehouseofrare.com/blogs/news/winter-layering-101-a-mens-guide-to-staying-warm-and-sharp';
export const LOOKS = [
  { id: 'u1', brand: 'Uniqlo', title: 'Green oxford, dark slim jeans', url: `${U}80000726`, occasions: ['everyday', 'evening'],
    pieces: [top(['shirt'], ['mint', 'green']), bottom(['jeans'], ['navy']), shoes(['loafers', 'sneakers'], ['black', 'brown'])],
    tip: 'Tuck the shirt in and add a slim belt. A white tee under it keeps the open collar neat.' },
  { id: 'u2', brand: 'Uniqlo', title: 'Navy blazer, beige chinos', url: `${U}80000727`, occasions: ['office', 'evening'],
    pieces: [layer(['blazer'], ['navy']), top(['shirt'], ['white', 'cream']), bottom(['chinos'], ['beige']), shoes(['loafers', 'formalshoes'], ['brown', 'black'])],
    tip: 'The blazer gives the shoulders some structure. Check that its shoulder seam ends where yours does.' },
  { id: 'u3', brand: 'Uniqlo', title: 'Blue knit polo, dark trousers', url: `${U}80000728`, occasions: ['everyday', 'office'],
    pieces: [top(['polo', 'sweater'], ['blue']), bottom(['trousers', 'chinos'], ['brown', 'black']), shoes(['sneakers'], ['white'])],
    tip: 'Good for a cool Bangalore evening. White sneakers stop it feeling formal.' },
  { id: 'u4', brand: 'Uniqlo', title: 'Light blue shirt, navy trousers', url: `${U}80000720`, occasions: ['office'],
    pieces: [top(['shirt'], ['sky']), bottom(['trousers', 'chinos'], ['navy']), shoes(['formalshoes', 'loafers'], ['black', 'brown'])],
    tip: 'The easiest office outfit to repeat. Skip the tie and it works for dinner too.' },
  { id: 'u5', brand: 'Uniqlo', title: 'Black knit, grey slim trousers', url: `${U}80000724`, occasions: ['office', 'evening'],
    pieces: [top(['sweater'], ['black']), bottom(['trousers', 'chinos'], ['grey']), shoes(['loafers', 'formalshoes'], ['black'])],
    tip: 'A checked shirt underneath adds a little bulk on a slim frame. Save it for cooler days.' },

  { id: 's1', brand: 'Snitch', title: 'Blue stripes, dark jeans', url: S, occasions: ['everyday', 'evening'],
    pieces: [top(['shirt'], ['sky', 'blue']), bottom(['jeans'], ['navy', 'black']), shoes(['sneakers'], ['white'])],
    tip: 'Narrow vertical stripes and a slim cut. Leave the top buttons open over a white tee.' },
  { id: 's2', brand: 'Snitch', title: 'Navy shirt, tan bottoms', url: S, occasions: ['everyday', 'office', 'evening'],
    pieces: [top(['shirt'], ['navy']), bottom(['chinos', 'linen'], ['beige', 'brown']), shoes(['loafers', 'sneakers'], ['brown', 'white'])],
    tip: 'Roll the sleeves to just below the elbow so the arms don’t look lost in the shirt.' },
  { id: 's3', brand: 'Snitch', title: 'Burgundy shirt, beige trousers', url: S, occasions: ['evening', 'office'],
    pieces: [top(['shirt'], ['maroon']), bottom(['chinos', 'trousers', 'linen'], ['beige']), shoes(['loafers', 'boots'], ['brown', 'black'])],
    tip: 'A textured fabric adds some body on a slim frame without going a size up.' },
  { id: 's4', brand: 'Snitch', title: 'Navy shirt, off-white bottoms', url: S, occasions: ['everyday', 'evening'],
    pieces: [top(['shirt'], ['navy']), bottom(['chinos', 'linen', 'jeans'], ['cream', 'white']), shoes(['loafers', 'sneakers'], ['brown', 'white'])],
    tip: 'Sharp for a dry evening. Avoid it when rain is likely.' },
  { id: 's5', brand: 'Snitch', title: 'Open check shirt, white tee', url: S, occasions: ['everyday'],
    pieces: [layer(['overshirt'], ['green', 'olive', 'mint']), top(['tshirt'], ['white']), bottom(['jeans'], ['grey', 'black']), shoes(['sneakers'], ['white'])],
    tip: 'Wearing the shirt open adds a layer, so keep the tee and jeans slim.' },

  { id: 'r1', brand: 'Rare Rabbit', title: 'Tee, overshirt, dark jeans', url: R, occasions: ['everyday', 'evening'],
    pieces: [layer(['overshirt'], ['brown', 'olive', 'navy']), top(['tshirt'], ['white']), bottom(['jeans'], ['navy', 'black']), shoes(['sneakers'], ['white'])],
    tip: 'Their version uses a checked overshirt. Its hem should end around the hip, not mid-thigh.' },
  { id: 'r2', brand: 'Rare Rabbit', title: 'Oxford shirt, chinos, navy blazer', url: R, occasions: ['office', 'evening'],
    pieces: [layer(['blazer'], ['navy']), top(['shirt'], ['sky', 'white']), bottom(['chinos'], ['beige', 'olive']), shoes(['boots', 'loafers'], ['brown'])],
    tip: 'They add a crew-neck sweater in winter. In Bangalore the blazer is usually enough.' },
  { id: 'r3', brand: 'Rare Rabbit', title: 'Black knit, charcoal trousers', url: R, occasions: ['evening'],
    pieces: [top(['sweater'], ['black']), bottom(['trousers', 'chinos'], ['grey']), shoes(['boots', 'formalshoes'], ['black'])],
    tip: 'Dark from top to bottom makes one long line. Leave out their long coat, which is too warm here.' },
];
