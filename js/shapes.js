// Simple garment drawings, used when a piece has no photo.
const P = {
  tshirt: 'M35 14 L14 26 L22 44 L31 39 L31 88 L69 88 L69 39 L78 44 L86 26 L65 14 Q50 27 35 14Z',
  polo: 'M35 14 L14 26 L22 44 L31 39 L31 88 L69 88 L69 39 L78 44 L86 26 L65 14 L50 24Z|M50 24 L50 42',
  shirt: 'M36 12 L20 20 L11 72 L23 74 L30 42 L30 88 L70 88 L70 42 L77 74 L89 72 L80 20 L64 12 L50 22Z|M50 22 L50 88',
  tank: 'M36 12 L42 12 Q50 34 58 12 L64 12 Q64 34 72 40 L72 88 L28 88 L28 40 Q36 34 36 12Z',
  sweater: 'M37 13 L20 21 L10 74 L22 77 L30 44 L30 86 L70 86 L70 44 L78 77 L90 74 L80 21 L63 13 Q50 22 37 13Z|M30 80 L70 80',
  kurta: 'M38 6 L25 12 L16 54 L26 56 L33 32 L28 94 L72 94 L67 32 L74 56 L84 54 L75 12 L62 6 Q50 14 38 6Z|M50 11 L50 40|M34 94 L35 74|M66 94 L65 74',
  trousers: 'M31 8 L69 8 L76 94 L57 94 L50 36 L43 94 L24 94Z|M31 15 L69 15',
  shorts: 'M28 22 L72 22 L80 72 L54 74 L50 46 L46 74 L20 72Z|M28 30 L72 30',
  skirt: 'M36 12 L64 12 L80 88 Q50 95 20 88Z|M35 19 L65 19',
  dress: 'M37 8 L43 8 Q50 20 57 8 L63 8 L66 30 L60 42 L80 92 L20 92 L40 42 L34 30Z',
  jacket: 'M36 12 L18 20 L10 74 L23 76 L29 44 L28 88 L72 88 L71 44 L77 76 L90 74 L82 20 L64 12 L50 40Z|M50 40 L50 88',
  vest: 'M37 10 L30 12 Q33 32 26 40 L26 88 L74 88 L74 40 Q67 32 70 12 L63 10 Q50 20 37 10Z|M50 15 L50 88',
  shoe: 'M12 40 L32 36 Q42 52 62 54 Q88 57 89 70 L89 74 L12 74Z|M12 67 L89 67',
  onepiece: 'M37 8 L43 8 Q50 20 57 8 L63 8 L66 30 L60 42 L80 92 L20 92 L40 42 L34 30Z',
};
export function shape(name, hex) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('aria-hidden', 'true'); svg.classList.add('shape');
  const [body, ...lines] = (P[name] || P.tshirt).split('|');
  const add = (d, cls) => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); if (cls === 'body') p.style.fill = hex; svg.append(p); };
  add(body, 'body'); lines.forEach((l) => add(l, 'seam'));
  return svg;
}
