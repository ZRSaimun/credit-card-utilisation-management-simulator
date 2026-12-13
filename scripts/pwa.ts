import type { Plugin } from "vite";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

/** Precache only public build files, never account responses or API traffic. */
export function offlineApp(): Plugin {
  let output = "dist";
  return {
    name: "simulator-offline-app",
    apply: "build",
    configResolved(config) { output = config.build.outDir; },
    closeBundle() {
      const walk = (dir: string): string[] => readdirSync(join(output, dir), { withFileTypes: true }).flatMap(entry => {
        const path = dir ? `${dir}/${entry.name}` : entry.name;
        return entry.isDirectory() ? walk(path) : [path];
      });
      const files = walk("").filter(path => !path.endsWith(".map") && path !== "sw.js");
      const hash = createHash("sha256");
      files.sort().forEach(path => { hash.update(path); hash.update(readFileSync(join(output, path))); });
      const cacheName = `cc-utilisation-pwa-${hash.digest("hex").slice(0, 16)}`;
      writeFileSync(join(output, "sw.js"), `
const CACHE = ${JSON.stringify(cacheName)};
const FILES = ${JSON.stringify(files)};
const URLS = FILES.map(file => new URL(file, self.registration.scope).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(URLS)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('cc-utilisation-pwa-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('message', event => {
  if (event.data === 'ACTIVATE_UPDATE') self.skipWaiting();
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(CACHE).then(cache => cache.match(new URL('index.html', scope).href))));
    return;
  }
  // Exact allowlist only: no API, authenticated page or third-party caching.
  if (!URLS.includes(url.href)) return;
  event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(event.request, { ignoreVary: true })) || fetch(event.request)));
});
`);
    },
  };
}
