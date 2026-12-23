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
  return { photo, cut: await cutOut(c), colour: mainColour(x.getImageData(0, 0, 80, 80).data, 80) };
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

export async function cutOutBlob(blob) {
  const img = await load(blob); const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height; c.getContext('2d').drawImage(img, 0, 0);
  return cutOut(c);
}
// Lifts a garment off a plain background. Returns null when the background isn't plain enough to do it cleanly.
export function maskOf(px, w, h) {
  const L = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++) { const v = lab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]); L[i * 3] = v[0]; L[i * 3 + 1] = v[1]; L[i * 3 + 2] = v[2]; }
  const edge = []; for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  const mid = (k) => edge.map((i) => L[i * 3 + k]).sort((a, b) => a - b)[edge.length >> 1];
  const bg = [mid(0), mid(1), mid(2)];
  const far = (i) => Math.hypot((L[i * 3] - bg[0]) * 0.6, L[i * 3 + 1] - bg[1], L[i * 3 + 2] - bg[2]);
  const step = (i, j) => Math.hypot((L[i * 3] - L[j * 3]) * 0.6, L[i * 3 + 1] - L[j * 3 + 1], L[i * 3 + 2] - L[j * 3 + 2]);
  if (edge.filter((i) => far(i) < 15).length < edge.length * 0.8) return null;
  const out = new Uint8Array(w * h), stack = [];
  for (const i of edge) if (!out[i] && far(i) < 15) { out[i] = 1; stack.push(i); }
  while (stack.length) {
    const i = stack.pop(), x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= w * h || out[j]) continue;
      const d = far(j); if (d < 9 || (d < 20 && step(i, j) < 2.2)) { out[j] = 1; stack.push(j); }
    }
  }
  // keep only real pieces of clothing, not crumbs
  const seen = new Uint8Array(w * h), keep = new Uint8Array(w * h); let kept = 0;
  for (let s = 0; s < w * h; s++) {
    if (out[s] || seen[s]) continue;
    const part = [s]; seen[s] = 1;
    for (let k = 0; k < part.length; k++) { const i = part[k], x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !out[j] && !seen[j]) { seen[j] = 1; part.push(j); } }
    if (part.length > w * h * 0.008) { kept += part.length; for (const i of part) keep[i] = 1; }
  }
  const share = kept / (w * h);
  return share > 0.02 && share < 0.82 ? keep : null;
}
async function cutOut(src) {
  const k = Math.min(1, 360 / Math.max(src.width, src.height)), w = Math.round(src.width * k), h = Math.round(src.height * k);
  const s = document.createElement('canvas'); s.width = w; s.height = h; const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, w, h);
  const keep = maskOf(x.getImageData(0, 0, w, h).data, w, h); if (!keep) return null;
  let l = w, r = 0, t = h, b = 0;
  const m = x.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const X = i % w, Y = (i / w) | 0; let n = 0, c = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = X + dx, d = Y + dy; if (a >= 0 && a < w && d >= 0 && d < h) { c++; n += keep[d * w + a]; } }
    m.data[i * 4 + 3] = Math.max(0, Math.min(255, ((n / c) * 1.7 - 0.7) * 255)); // soft edge, pulled in slightly to lose the halo
    if (keep[i]) { l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); b = Math.max(b, Y); }
  }
  x.putImageData(m, 0, 0);
  const z = Math.min(1, 760 / Math.max(src.width, src.height)) / k, o = document.createElement('canvas');
  o.width = Math.round((r - l + 1) * z); o.height = Math.round((b - t + 1) * z);
  const y = o.getContext('2d'); y.imageSmoothingQuality = 'high';
  y.drawImage(s, l, t, r - l + 1, b - t + 1, 0, 0, o.width, o.height); y.globalCompositeOperation = 'source-in';
  y.drawImage(src, l / k, t / k, (r - l + 1) / k, (b - t + 1) / k, 0, 0, o.width, o.height);
  const webp = await new Promise((ok) => o.toBlob(ok, 'image/webp', 0.86));
  return webp?.type === 'image/webp' ? webp : new Promise((ok) => o.toBlob(ok, 'image/png'));
}
