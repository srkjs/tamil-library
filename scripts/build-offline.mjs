import { readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const assets = (await readdir('dist/assets')).map(file => `./assets/${file}`);
import { stat } from 'node:fs/promises';
const pdfAssets = [];
for (const file of await readdir('dist/pdf-assets', { recursive: true })) {
  if ((await stat(`dist/pdf-assets/${file}`)).isFile()) pdfAssets.push(`./pdf-assets/${file}`);
}
const files = ['./', './index.html', './catalog.json', './favicon.svg', ...assets, ...pdfAssets];
const version = createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 12);
await writeFile('dist/sw.js', `
const CACHE = 'noolagam-shell-${version}';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES))); });
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('noolagam-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    // Vite preview sends Vary: Origin. Module requests and precache requests
    // differ in Origin headers, but these same-origin public assets are identical.
    const cached = await caches.match(event.request, { ignoreVary: true });
    if (cached) return cached;
    try {
      const response = await fetch(event.request);
      if (response.ok && url.pathname.includes('/covers/')) {
        const cache = await caches.open(CACHE); await cache.put(event.request, response.clone());
      }
      return response;
    } catch (error) {
      if (event.request.mode === 'navigate') return (await caches.match(new URL('./index.html', self.registration.scope))) || Response.error();
      throw error;
    }
  })());
});
`);
