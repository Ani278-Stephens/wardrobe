// Flat-lay garment illustrations, tinted to the piece's colour. Used wherever there is no photo.
// Each entry: size of the drawing, the silhouette, darker parts (collars, cuffs, linings), and seams.
const SHIRT = 'M74 20 L52 29 C38 35 30 46 26 63 L7 184 L31 190 L48 104 C48 146 46 186 43 224 C62 233 84 230 100 226 C116 230 138 233 157 224 C154 186 152 146 152 104 L169 190 L193 184 L174 63 C170 46 162 35 148 29 L126 20 Z';
const TEE = 'M70 17 C82 31 118 31 130 17 L157 28 C171 34 179 46 185 64 L196 100 L164 111 L155 88 C154 134 155 176 157 212 C130 219 70 219 43 212 C45 176 46 134 45 88 L36 111 L4 100 L15 64 C21 46 29 34 43 28 Z';
const COLLAR = 'M75 13 L100 36 L83 54 L65 24 Z|M125 13 L100 36 L117 54 L135 24 Z';
const NECK = 'M75 13 C88 7 112 7 125 13 L100 36 Z';
const ARM = ['M48 104 C47 84 50 66 56 50', 'M152 104 C153 84 150 66 144 50'];
const CUFF = ['M10 166 L34 172', 'M190 166 L166 172'];
const FOLDS = ['M50 112 C58 122 70 128 84 129', 'M51 122 C57 129 64 133 72 135', 'M150 112 C142 124 130 130 116 131', 'M48 200 C60 196 72 188 80 174', 'M152 204 C142 200 130 192 124 180'];
const PANTS = (o, i) => `M31 10 L99 10 C103 60 ${108 + o} 120 ${102 + o} 288 L${74 + i} 288 C73 214 70 146 65 98 C60 146 57 214 ${56 - i} 288 L${28 - o} 288 C${22 - o} 120 27 60 31 10 Z`;
const pants = (o, i, seams = [], extra = {}) => ({ box: [130, 298], body: PANTS(o, i), dark: '', seams: ['M30 24 L100 24', 'M65 24 L65 62 C65 70 60 74 57 74', ...seams], ...extra });
const PAIR = (one) => ({ box: [200, 210], pair: one });

const G = {
  tshirt: { box: [200, 224], body: TEE, inner: 'M73 16 C85 27 115 27 127 16 C114 11 86 11 73 16 Z', dark: 'M70 17 C82 36 118 36 130 17 L127 15 C117 29 83 29 73 15 Z', seams: ['M45 88 C47 68 47 46 43 28', 'M155 88 C153 68 153 46 157 28', 'M44 205 C70 212 130 212 156 205', 'M9 93 L38 103', 'M191 93 L162 103'], folds: ['M52 104 C60 118 74 124 88 124', 'M146 114 C140 130 126 138 114 138', 'M54 188 C68 184 78 174 82 164'] },
  polo: { box: [200, 224], body: TEE, inner: NECK, dark: 'M72 14 L100 38 L84 52 L64 24 Z|M128 14 L100 38 L116 52 L136 24 Z', seams: ['M45 88 C47 68 47 46 43 28', 'M155 88 C153 68 153 46 157 28', 'M94 40 L94 92 L106 92 L106 40', 'M8 91 L38 102', 'M192 91 L162 102', 'M44 205 C70 212 130 212 156 205'], buttons: [[100, 56], [100, 74]], folds: ['M52 108 C60 122 74 128 88 128', 'M146 118 C140 134 126 142 114 142'] },
  shirt: { box: [200, 238], body: SHIRT, inner: NECK, dark: COLLAR, seams: [...ARM, ...CUFF, 'M95 40 L95 227', 'M105 40 L105 227', 'M118 88 L142 88 L142 110 L130 117 L118 110 Z'], buttons: [[100, 62], [100, 90], [100, 118], [100, 146], [100, 174], [100, 202]], folds: FOLDS },
  overshirt: { box: [200, 238], body: SHIRT, inner: NECK, dark: COLLAR, seams: [...ARM, ...CUFF, 'M94 40 L94 227', 'M106 40 L106 227', 'M58 86 L86 86 L86 114 L58 114 Z M58 94 L72 99 L86 94', 'M114 86 L142 86 L142 114 L114 114 Z M114 94 L128 99 L142 94', 'M44 214 C70 222 130 222 156 214'], buttons: [[100, 64], [100, 98], [100, 132], [100, 166], [100, 200]] },
  shortkurta: { box: [200, 238], body: SHIRT, inner: 'M78 14 C90 8 110 8 122 14 L100 28 Z', dark: 'M74 20 L78 11 C84 22 94 29 100 31 L100 38 C88 36 79 30 74 20 Z|M126 20 L122 11 C116 22 106 29 100 31 L100 38 C112 36 121 30 126 20 Z', seams: [...ARM, ...CUFF, 'M94 38 L94 122 L106 122 L106 38'], buttons: [[100, 56], [100, 76], [100, 96]], folds: FOLDS },
  sweater: { box: [200, 238], body: SHIRT, inner: 'M74 16 C87 27 113 27 126 16 C113 10 87 10 74 16 Z', dark: 'M70 18 C82 38 118 38 130 18 L126 14 C115 28 85 28 74 14 Z|M44 212 C70 221 130 221 156 212 L157 224 C138 233 116 230 100 226 C84 230 62 233 43 224 Z|M9 170 L33 176 L31 190 L7 184 Z|M191 170 L167 176 L169 190 L193 184 Z', seams: ['M48 104 C48 78 58 50 74 34', 'M152 104 C152 78 142 50 126 34'], folds: FOLDS },
  hoodie: { box: [200, 242], body: 'M70 26 C60 8 84 2 100 2 C116 2 140 8 130 26 L150 33 C164 39 172 50 176 66 L193 186 L169 192 L153 108 C153 150 154 190 157 226 C138 234 116 232 100 230 C84 232 62 234 43 226 C46 190 47 150 47 108 L31 192 L7 186 L24 66 C28 50 36 39 50 33 Z', inner: 'M80 14 C90 8 110 8 120 14 C122 28 112 42 100 48 C88 42 78 28 80 14 Z', dark: 'M66 150 L134 150 L148 196 L52 196 Z|M43 215 C70 223 130 223 157 215 L157 226 C130 235 70 235 43 226 Z', seams: ['M92 48 L90 86', 'M108 48 L110 86', 'M48 108 C47 86 50 66 56 50', 'M152 108 C153 86 150 66 144 50'] },
  kurta: { box: [200, 312], body: 'M76 16 L54 25 C40 31 32 42 29 58 L12 176 L34 181 L50 100 C50 170 44 240 40 300 C60 306 84 306 100 304 C116 306 140 306 160 300 C156 240 150 170 150 100 L166 181 L188 176 L171 58 C168 42 160 31 146 25 L124 16 Z', inner: 'M80 11 C90 6 110 6 120 11 L100 26 Z', dark: 'M75 18 L79 8 C85 19 94 26 100 28 L100 36 C88 34 79 28 75 18 Z|M125 18 L121 8 C115 19 106 26 100 28 L100 36 C112 34 121 28 125 18 Z', seams: ['M50 100 C49 80 52 62 58 46', 'M150 100 C151 80 148 62 142 46', 'M14 162 L37 167', 'M186 162 L163 167', 'M94 36 L94 140 L106 140 L106 36', 'M45 232 L52 236 L48 301', 'M155 232 L148 236 L152 301'], buttons: [[100, 54], [100, 76], [100, 98], [100, 120]], folds: ['M60 128 C68 150 72 190 70 232', 'M138 150 C132 180 130 214 132 250'] },
  tank: { box: [180, 224], body: 'M58 12 L72 12 C74 48 106 48 108 12 L122 12 C122 46 134 62 148 72 L149 212 C124 219 56 219 31 212 L32 72 C46 62 58 46 58 12 Z', dark: 'M69 12 C70 54 110 54 111 12 L108 12 C106 48 74 48 72 12 Z', seams: ['M32 204 C58 211 122 211 148 204'], folds: ['M44 110 C54 122 68 126 80 126'] },
  blazer: { box: [200, 244], body: 'M76 16 L52 25 C37 31 29 43 25 60 L8 188 L33 194 L48 108 C48 146 44 190 40 230 C60 239 84 238 98 232 L102 232 C116 238 140 239 160 230 C156 190 152 146 152 108 L167 194 L192 188 L175 60 C171 43 163 31 148 25 L124 16 Z', inner: 'M76 14 C88 8 112 8 124 14 L101 126 L99 126 Z', dark: 'M76 14 L68 22 L56 60 L74 64 L66 74 L99 130 C96 92 86 48 76 14 Z|M124 14 L132 22 L144 60 L126 64 L134 74 L101 130 C104 92 114 48 124 14 Z', seams: [...ARM, 'M100 130 L98 232', 'M54 172 L84 176 L84 184 L54 180 Z', 'M146 172 L116 176 L116 184 L146 180 Z', 'M118 96 L140 92'], buttons: [[104, 142], [104, 166]] },
  denimjacket: { box: [200, 216], body: 'M74 20 L52 29 C38 35 30 46 26 63 L9 176 L33 182 L48 102 C48 134 47 170 46 200 C70 206 130 206 154 200 C153 170 152 134 152 102 L167 182 L191 176 L174 63 C170 46 162 35 148 29 L126 20 Z', inner: NECK, dark: `${COLLAR}|M46 188 C70 194 130 194 154 188 L154 200 C130 206 70 206 46 200 Z`, seams: [...ARM, 'M95 40 L95 192', 'M105 40 L105 192', 'M50 78 L95 78', 'M105 78 L150 78', 'M60 78 L60 98 L72 104 L84 98 L84 78', 'M116 78 L116 98 L128 104 L140 98 L140 78', 'M66 104 L74 190', 'M134 104 L126 190', 'M11 162 L35 168', 'M189 162 L165 168'], buttons: [[100, 58], [100, 86], [100, 114], [100, 142], [100, 170]] },
  nehru: { box: [180, 236], body: 'M66 14 L46 22 C52 50 48 74 34 90 C36 134 32 180 30 222 C54 231 78 230 90 226 C102 230 126 231 150 222 C148 180 144 134 146 90 C132 74 128 50 134 22 L114 14 Z', inner: 'M70 10 C80 5 100 5 110 10 L90 24 Z', dark: 'M65 16 L69 6 C75 17 84 24 90 26 L90 35 C78 33 69 26 65 16 Z|M115 16 L111 6 C105 17 96 24 90 26 L90 35 C102 33 111 26 115 16 Z|M108 82 L130 78 L130 86 L108 90 Z', seams: ['M90 35 L90 227', 'M44 168 L70 172', 'M136 168 L110 172'], buttons: [[95, 54], [95, 82], [95, 110], [95, 138], [95, 166], [95, 194]] },
  dupatta: { box: [150, 260], body: 'M40 8 C70 2 96 6 112 12 C104 80 118 160 108 244 L34 250 C46 170 30 90 40 8 Z', dark: 'M36 230 L110 224 L108 244 L34 250 Z', seams: ['M58 10 C52 90 62 170 54 246', 'M78 8 C72 90 84 170 74 246', 'M96 10 C90 90 102 170 92 244'] },
  trousers: pants(-6, 2, ['M45 30 L42 282', 'M85 30 L88 282', 'M32 30 L42 52', 'M98 30 L88 52']),
  chinos: pants(-7, 2, ['M33 28 C38 44 34 52 29 56', 'M97 28 C92 44 96 52 101 56'], { belt: true }),
  jeans: pants(-8, 2, ['M33 26 C36 46 46 52 58 48 L58 26', 'M97 26 C94 46 84 52 72 48 L72 26', 'M34 276 L54 276', 'M96 276 L76 276'], { stitch: true, buttons: [[65, 17]] }),
  linen: pants(0, 0, ['M60 24 L54 48', 'M70 24 L74 46', 'M42 60 C46 120 42 200 40 280', 'M90 60 C86 120 90 200 92 280']),
  joggers: { ...pants(-4, 2, ['M60 24 L56 50', 'M70 24 L74 48', 'M33 28 L42 56', 'M97 28 L88 56']), dark: 'M31 10 L99 10 L100 24 L30 24 Z|M33 274 L55 274 L54 288 L34 288 Z|M97 274 L75 274 L76 288 L96 288 Z' },
  churidar: pants(-14, 2, ['M44 226 L58 230', 'M43 238 L57 242', 'M43 250 L57 254', 'M42 262 L56 266', 'M86 226 L72 230', 'M87 238 L73 242', 'M87 250 L73 254', 'M88 262 L74 266', 'M60 24 L56 46', 'M70 24 L73 44']),
  palazzo: pants(16, -4, ['M44 40 C40 120 34 200 30 280', 'M86 40 C90 120 96 200 100 280'], { box: [150, 298], shift: 10 }),
  shorts: { box: [150, 170], body: 'M34 10 L116 10 C122 50 130 100 134 150 L84 158 C83 130 80 104 75 84 C70 104 67 130 66 158 L16 150 C20 100 28 50 34 10 Z', seams: ['M33 24 L117 24', 'M75 24 L75 60', 'M36 28 C40 44 34 54 28 58', 'M114 28 C110 44 116 54 122 58', 'M18 142 L66 149', 'M132 142 L84 149'] },
  dhoti: { box: [160, 280], body: 'M44 10 L116 10 C124 80 138 180 134 264 C110 274 50 274 26 264 C22 180 36 80 44 10 Z', dark: 'M26 254 C50 264 110 264 134 254 L134 264 C110 274 50 274 26 264 Z', seams: ['M43 22 L117 22', 'M80 22 C70 100 74 190 66 268', 'M92 22 C96 100 90 190 98 268', 'M60 22 C52 100 54 190 46 266', 'M106 22 C112 100 110 190 116 264'] },
  dress: { box: [180, 290], body: 'M62 12 C74 34 106 34 118 12 L132 18 C130 44 134 62 136 78 C128 104 128 116 130 128 C148 180 158 230 162 274 C120 286 60 286 18 274 C22 230 32 180 50 128 C52 116 52 104 44 78 C46 62 50 44 48 18 Z', dark: 'M62 12 C74 40 106 40 118 12 L114 11 C104 32 76 32 66 11 Z', seams: ['M50 128 C76 134 104 134 130 128', 'M70 134 C62 184 54 234 50 278', 'M110 134 C118 184 126 234 130 278'] },
  sneaker: PAIR({ body: 'M46 12 C64 12 74 26 75 48 C76 70 71 88 72 112 C73 140 78 156 72 178 C67 194 56 200 46 200 C36 200 25 194 20 178 C14 156 19 140 20 112 C21 88 16 70 17 48 C18 26 28 12 46 12 Z', sole: true, inner: 'M46 118 C58 118 64 130 65 148 C66 172 58 186 46 186 C34 186 26 172 27 148 C28 130 34 118 46 118 Z', seams: ['M24 56 C36 44 56 44 68 56', 'M34 62 L32 118', 'M58 62 L60 118'], laces: [70, 82, 94, 106] }),
  loafer: PAIR({ body: 'M46 10 C62 10 71 28 72 52 C73 74 69 92 70 114 C71 142 75 156 70 178 C66 194 56 200 46 200 C36 200 26 194 22 178 C17 156 21 142 22 114 C23 92 19 74 20 52 C21 28 30 10 46 10 Z', inner: 'M46 92 C60 92 63 120 64 146 C65 172 58 188 46 188 C34 188 27 172 28 146 C29 120 32 92 46 92 Z', dark: 'M22 82 C34 74 58 74 70 82 L70 98 C58 90 34 90 22 98 Z', seams: ['M28 74 C28 36 64 36 64 74', 'M38 84 L54 84'] }),
  oxford: PAIR({ body: 'M46 8 C60 8 69 28 70 54 C71 76 68 94 69 114 C70 142 74 156 69 178 C65 194 56 200 46 200 C36 200 27 194 23 178 C18 156 22 142 23 114 C24 94 21 76 22 54 C23 28 32 8 46 8 Z', inner: 'M46 122 C58 122 62 134 63 150 C64 174 57 188 46 188 C35 188 28 174 29 150 C30 134 34 122 46 122 Z', seams: ['M24 50 C36 58 56 58 68 50', 'M36 76 L34 124', 'M56 76 L58 124'], laces: [82, 94, 106] }),
  sandal: PAIR({ body: 'M46 12 C64 12 73 28 73 52 C73 78 66 96 67 120 C68 146 73 158 69 178 C65 194 56 200 46 200 C36 200 27 194 23 178 C19 158 24 146 25 120 C26 96 19 78 19 52 C19 28 28 12 46 12 Z', dark: 'M18 60 L46 34 L74 60 L73 84 L46 56 L19 84 Z|M23 116 L69 116 L69 132 L23 132 Z', seams: ['M46 34 L46 56'] }),
};
const HALF = [['M45 88 C47 68 47 46 43 28', 'M155 88 C153 68 153 46 157 28'], ['M8 91 L38 102', 'M192 91 L162 102']];
const OPEN = 'M74 20 L52 29 C38 35 30 46 26 63 L7 184 L31 190 L48 104 C48 146 46 186 43 224 C56 230 68 230 79 228 C84 170 86 110 84 54 Z M126 20 L148 29 C162 35 170 46 174 63 L193 184 L169 190 L152 104 C152 146 154 186 157 224 C144 230 132 230 121 228 C116 170 114 110 116 54 Z';
const LAPEL = 'M75 13 L88 42 L78 58 L64 24 Z|M125 13 L112 42 L122 58 L136 24 Z';
Object.assign(G, {
  shirtHalf: { ...G.shirt, box: [200, 224], body: TEE, seams: [...HALF[0], ...HALF[1], 'M95 40 L95 214', 'M105 40 L105 214', 'M118 86 L142 86 L142 108 L130 115 L118 108 Z'], buttons: [[100, 62], [100, 90], [100, 118], [100, 146], [100, 174]], folds: G.tshirt.folds },
  tshirtFull: { ...G.tshirt, box: [200, 238], body: SHIRT, seams: [...ARM, 'M44 216 C70 224 130 224 156 216', 'M9 178 L32 184', 'M191 178 L168 184'], folds: FOLDS },
  poloFull: { ...G.polo, box: [200, 238], body: SHIRT, seams: [...ARM, ...CUFF, 'M94 40 L94 92 L106 92 L106 40'], folds: FOLDS },
  shortkurtaHalf: { ...G.shortkurta, box: [200, 224], body: TEE, seams: [...HALF[0], ...HALF[1], 'M94 38 L94 122 L106 122 L106 38'], folds: G.tshirt.folds },
  shirtOpen: { box: [200, 238], body: OPEN, inner: 'M75 13 C88 7 112 7 125 13 L116 40 C108 34 92 34 84 40 Z', dark: LAPEL, seams: [...ARM, ...CUFF, 'M76 60 C78 120 76 180 72 228', 'M124 60 C122 120 124 180 128 228'], folds: [] },
});
G.overshirt = { ...G.shirtOpen, seams: [...G.shirtOpen.seams, 'M52 92 L72 92 L72 116 L52 116 Z M52 99 L72 99', 'M128 92 L148 92 L148 116 L128 116 Z M128 99 L148 99'] };
const FOR_TYPE = { gymtee: 'tshirt', blouse: 'tshirt', shorts: 'shorts', gymshorts: 'shorts', leggings: 'churidar', skirt: 'dhoti', jumpsuit: 'dress', saree: 'dress', lehenga: 'dress', suit: 'blazer', sherwani: 'kurta', jacket: 'denimjacket', sneakers: 'sneaker', running: 'sneaker', loafers: 'loafer', juttis: 'loafer', formalshoes: 'oxford', boots: 'oxford', heels: 'loafer', sandals: 'sandal', kolhapuri: 'sandal' };
const WIDTH = { Slim: 0.93, Skinny: 0.88, Fitted: 0.92, Relaxed: 1.05, Oversized: 1.1, Boxy: 1.08, Wide: 1.14, Flared: 1.12 };

let n = 0;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (hex, to, k) => `rgb(${rgb(hex).map((v) => Math.round(v + (to - v) * k)).join(',')})`;
function fabric(pattern, id, line) {
  if (pattern === 'Stripes') return `<pattern id="p${id}" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M2 0V9" stroke="${line}" stroke-width="1.6"/></pattern>`;
  if (pattern === 'Checks') return `<pattern id="p${id}" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M6 0V24M0 6H24" stroke="${line}" stroke-width="5" opacity=".55"/><path d="M17 0V24M0 17H24" stroke="${line}" stroke-width="1.2"/></pattern>`;
  if (pattern === 'Print' || pattern === 'Graphic') return `<pattern id="p${id}" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M7 3q5 4 0 9q-5 -5 0 -9M20 15q5 4 0 9q-5 -5 0 -9" fill="${line}"/></pattern>`;
  if (pattern === 'Embroidered') return `<pattern id="p${id}" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1.7" fill="${line}"/><circle cx="15" cy="15" r="1.7" fill="${line}"/></pattern>`;
  return '';
}
export function shape(item, hex) {
  const kind = FOR_TYPE[item.type] || item.type;
  const g = G[item.type === 'shirt' && item.slot === 'layer' ? 'shirtOpen' : item.sleeve === 'Half' && G[`${kind}Half`] ? `${kind}Half` : item.sleeve === 'Full' && G[`${kind}Full`] ? `${kind}Full` : kind] || G.tshirt;
  const id = `g${++n}`, [r, gr, b] = rgb(hex), light = (r * 0.3 + gr * 0.59 + b * 0.11) / 255;
  const line = light < 0.3 ? 'rgba(255,255,255,.34)' : 'rgba(10,18,16,.36)';
  const dark = light < 0.16 ? mix(hex, 255, 0.1) : mix(hex, 0, 0.13), inner = light < 0.16 ? mix(hex, 0, 0.45) : mix(hex, 0, 0.36);
  const each = (s, a) => (s || '').split('|').filter(Boolean).map((d) => `<path d="${d}" ${a}/>`).join('');
  const seam = `fill="none" stroke="${g.stitch ? (light < 0.45 ? '#c79a5b' : line) : line}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"${g.stitch ? ' stroke-dasharray="3 2"' : ''}`;
  const draw = (o) => {
    const clip = `${id}${o === g ? '' : 'q'}`;
    return `<clipPath id="c${clip}"><path d="${o.body}"/></clipPath>${o.sole ? `<path d="${o.body}" fill="#f4f4f0" stroke="rgba(10,18,16,.35)" stroke-width="7" stroke-linejoin="round"/><path d="${o.body}" fill="none" stroke="#f1f1ed" stroke-width="5"/>` : ''}<path d="${o.body}" fill="${hex}"/>`
      + `<g clip-path="url(#c${clip})">${item.pattern && item.pattern !== 'Plain' && !g.pair ? `<rect width="100%" height="100%" fill="url(#p${id})"/>` : ''}<rect width="100%" height="100%" fill="url(#s${id})"/>`
      + (o.folds || []).map((d) => `<path d="${d}" fill="none" stroke="${light < 0.3 ? 'rgba(255,255,255,.12)' : 'rgba(10,18,16,.12)'}" stroke-width="1.2" stroke-linecap="round"/>`).join('') + '</g>'
      + each(o.inner, `fill="${inner}"`) + each(o.dark, `fill="${dark}" stroke="${line}" stroke-width=".9" stroke-linejoin="round"`)
      + (o.belt ? `<path d="M31 11 L99 11 L100 22 L30 22 Z" fill="#4a3122"/><rect x="59" y="9.500" width="13" height="14" rx="1.500" fill="none" stroke="#cdb07a" stroke-width="2"/>` : '')
      + (o.seams || []).map((d) => `<path d="${d}" ${seam}/>`).join('')
      + (o.laces || []).map((y) => `<path d="M35 ${y}H57" stroke="${light > 0.6 ? 'rgba(10,18,16,.4)' : '#f1f1ed'}" stroke-width="3" stroke-linecap="round"/>`).join('')
      + (o.buttons || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.300" fill="${light < 0.4 ? '#d9d6cd' : '#fbfaf6'}" stroke="rgba(10,18,16,.45)" stroke-width=".7"/>`).join('')
      + `<path d="${o.body}" fill="none" stroke="${light < 0.3 ? 'rgba(255,255,255,.2)' : 'rgba(10,18,16,.3)'}" stroke-width=".9" stroke-linejoin="round"/>`;
  };
  const [w, hgt] = g.box, k = g.pair ? 1 : WIDTH[item.fit] || 1, W = w * Math.max(1, k);
  const art = g.pair ? `<g transform="translate(6 0) rotate(-4 46 105)">${draw(g.pair)}</g><g transform="translate(194 0) scale(-1 1) rotate(-4 46 105)">${draw(g.pair)}</g>`
    : `<g transform="translate(${W / 2} 0) scale(${k} 1) translate(${-w / 2 + (g.shift || 0)} 0)">${draw(g)}</g>`;
  const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${hgt}" class="shape" aria-hidden="true"><defs><linearGradient id="s${id}"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity=".09"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>${fabric(item.pattern, id, light < 0.45 ? 'rgba(255,255,255,.5)' : 'rgba(24,44,84,.42)')}</defs>${art}</svg>`, 'image/svg+xml');
  return document.importNode(doc.documentElement, true);
}
