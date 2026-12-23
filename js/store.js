// Everything lives in this browser's own storage. Nothing here talks to a server.
const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('wardrobe', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('items', { keyPath: 'id' }); r.result.createObjectStore('meta'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
let dbp;
async function run(store, mode, fn) {
  const db = await (dbp ||= open());
  return new Promise((ok, no) => {
    const tx = db.transaction(store, mode); const req = fn(tx.objectStore(store));
    tx.oncomplete = () => ok(req?.result); tx.onerror = tx.onabort = () => no(tx.error);
  });
}
export const allItems = () => run('items', 'readonly', (s) => s.getAll());
export const putItems = (items) => run('items', 'readwrite', (s) => { items.forEach((i) => s.put(i)); });
export const removeItems = (ids) => run('items', 'readwrite', (s) => { ids.forEach((i) => s.delete(i)); });
export const getMeta = (k) => run('meta', 'readonly', (s) => s.get(k));
export const setMeta = (k, v) => run('meta', 'readwrite', (s) => s.put(v, k));

const toDataUrl = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
function fromDataUrl(url) {
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(url);
  if (!m) return null;
  const bin = atob(m[2]);
  return new Blob([Uint8Array.from(bin, (c) => c.charCodeAt(0))], { type: `image/${m[1]}` });
}
export async function makeBackup(items, taste, profile) {
  const out = [];
  for (const i of items.filter((x) => !x.sample)) out.push({ ...i, photo: i.photo ? await toDataUrl(i.photo) : null, cut: i.cut ? await toDataUrl(i.cut) : null });
  return new Blob([JSON.stringify({ app: 'wardrobe', version: 1, savedAt: new Date().toISOString(), taste, profile, items: out })], { type: 'application/json' });
}
export async function readBackup(file) {
  const d = JSON.parse(await file.text());
  if (d.app !== 'wardrobe' || !Array.isArray(d.items)) throw new Error('not a backup');
  return { taste: d.taste, profile: d.profile, items: d.items.map((i) => ({ ...i, photo: i.photo ? fromDataUrl(i.photo) : null, cut: i.cut ? fromDataUrl(i.cut) : null })) };
}
