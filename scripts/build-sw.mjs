import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
const root = new URL('../dist/', import.meta.url).pathname;
async function walk(dir) { return (await Promise.all((await readdir(dir, { withFileTypes: true })).map(d => d.isDirectory() ? walk(join(dir, d.name)) : join(dir, d.name)))).flat(); }
const files = (await walk(root)).filter(f => !f.endsWith('/sw.js') && !f.includes('/runtime/') && !f.endsWith('.wasm'));
const hash = createHash('sha256');
for (const file of files) hash.update(await readFile(file));
const version = hash.digest('hex').slice(0, 12);
const urls = files.map(f => '/' + relative(root, f));
const source = `const SHELL = 'boarding-shell-${version}';
const RUNTIME = 'boarding-runtime-v1';
const CORE = ${JSON.stringify(urls)};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(names => Promise.all(names.filter(name => name.startsWith('boarding-shell-') && name !== SHELL).map(name => caches.delete(name)))),
    self.clients.claim()
  ]));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/runtime/') || url.pathname.endsWith('.wasm')) {
    event.respondWith(caches.open(RUNTIME).then(async cache => {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      return response;
    })); return;
  }
  if (event.request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request, { signal: AbortSignal.timeout(3500) });
        if (response.ok) return response;
      } catch {}
      const cached = await (await caches.open(SHELL)).match('/index.html');
      // Some static hosts redirect index.html to /. Reconstruct the response so
      // a redirected cached response is valid for a navigation with redirect=manual.
      return cached ? new Response(cached.body, { status: cached.status, statusText: cached.statusText, headers: cached.headers }) : new Response('Boarding is not saved offline yet. Reconnect and open the app once.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
    })());
    return;
  }
  if (CORE.includes(url.pathname)) {
    event.respondWith(caches.open(SHELL).then(async cache => (await cache.match(url.pathname)) || fetch(event.request)));
  }
});
`;
await writeFile(join(root, 'sw.js'), source);
console.log('Offline app shell:', urls.length, 'files; version', version);
