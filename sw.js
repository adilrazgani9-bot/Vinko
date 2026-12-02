/* Registre de Marée — service worker : l'application s'ouvre même sans réseau.
   Réseau d'abord (toujours la dernière version quand on est en ligne), copie locale en secours. */
const CACHE = 'registre-maree-v1';
const FICHIERS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;           // le serveur (Supabase) n'est jamais mis en cache
  e.respondWith(
    fetch(r).then(rep => {
      if (rep && rep.ok) { const copie = rep.clone(); caches.open(CACHE).then(c => c.put(r, copie)).catch(() => {}); }
      return rep;
    }).catch(() => caches.match(r).then(m => m || caches.match('./index.html')))
  );
});
