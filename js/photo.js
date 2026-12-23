// Shrinks a photo (which also drops its location data) and guesses the main colour.
import { COLOURS } from './catalog.js';

async function load(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* older Safari */ }
  const url = URL.createObjectURL(file);
  try { const i = new Image(); i.src = url; await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
}
export async function preparePhoto(file) {
  const img = await load(file);
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const k = Math.min(1, 900 / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const photo = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
  const s = document.createElement('canvas'); s.width = s.height = 80;
  const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 80, 80);
  return { photo, colour: mainColour(x.getImageData(0, 0, 80, 80).data, 80) };
}

function lab(r, g, b) {
  const f = (v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; };
  const [R, G, B] = [f(r), f(g), f(b)];
  const q = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const X = q((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), Y = q(0.2126 * R + 0.7152 * G + 0.0722 * B), Z = q((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}
// Lightness counts for less than hue, because shadows and folds change it.
const dist = (a, b) => Math.hypot((a[0] - b[0]) * 0.6, a[1] - b[1], a[2] - b[2]);
const NAMED = COLOURS.map((c) => ({ id: c.id, lab: lab(...[1, 3, 5].map((i) => parseInt(c.hex.slice(i, i + 2), 16))) }));

export function mainColour(px, n) {
  const at = (x, y) => { const i = (y * n + x) * 4; return lab(px[i], px[i + 1], px[i + 2]); };
  const edge = [];
  for (let i = 0; i < n; i++) edge.push(at(i, 1), at(i, n - 2), at(1, i), at(n - 2, i));
  const mid = (k) => edge.map((e) => e[k]).sort((a, b) => a - b)[edge.length >> 1];
  const bg = [mid(0), mid(1), mid(2)];
  const count = (skipBg) => {
    const votes = {}; let kept = 0;
    for (let y = Math.round(n * 0.15); y < n * 0.85; y++) for (let x = Math.round(n * 0.15); x < n * 0.85; x++) {
      const p = at(x, y);
      if (skipBg && dist(p, bg) < 11) continue;
      const near = Math.hypot(x / n - 0.5, y / n - 0.5);
      let best = null, d = Infinity;
      for (const c of NAMED) { const v = dist(p, c.lab); if (v < d) { d = v; best = c.id; } }
      votes[best] = (votes[best] || 0) + (1.2 - near); kept++;
    }
    return { votes, kept };
  };
  // If almost nothing differs from the background, the garment is the same colour as it: count everything.
  let r = count(true); if (r.kept < n * n * 0.05) r = count(false);
  return Object.entries(r.votes).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}
