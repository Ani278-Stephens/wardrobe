import { newItem } from './catalog.js';
const s = (id, type, colour, over = {}) => ({ ...newItem(type, { colour, ...over }), id: `sample-${id}`, sample: true, photo: null, added: 0 });
export const SAMPLES = [
  s(1, 'tshirt', 'white', { fit: 'Oversized' }), s(2, 'tshirt', 'olive', { fit: 'Regular' }), s(3, 'shirt', 'sky', { fit: 'Slim' }),
  s(4, 'shirt', 'maroon', { fit: 'Regular' }), s(5, 'polo', 'navy', { fit: 'Slim' }), s(6, 'kurta', 'mustard'),
  s(7, 'kurta', 'cream', { pattern: 'Embroidered' }), s(8, 'shortkurta', 'teal'), s(9, 'gymtee', 'grey'),
  s(10, 'jeans', 'denim', { fit: 'Straight' }), s(11, 'chinos', 'beige'), s(12, 'trousers', 'grey'), s(13, 'churidar', 'white'),
  s(14, 'joggers', 'black'), s(15, 'linen', 'cream'), s(16, 'overshirt', 'brown'), s(17, 'nehru', 'maroon'), s(18, 'blazer', 'navy'),
  s(19, 'sneakers', 'white'), s(20, 'loafers', 'brown'), s(21, 'kolhapuri', 'brown'), s(22, 'running', 'black'), s(23, 'juttis', 'beige'),
];
