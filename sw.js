/* Apacheta service worker: app sin conexión + caché de mapas */
const APP = 'rs-app-v6';
const TILES = 'rs-tiles-v1';
const IMG = 'rs-img-v1';
const MAX_IMG = 300;
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'data/trails.js', 'data/parks.js', 'data/events.js', 'privacidad.html', 'vendor/leaflet.js', 'vendor/leaflet.css',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/logo.svg'];
const TILE_HOSTS = ['tile.opentopomap.org', 'tile.openstreetmap.org', 'server.arcgisonline.com'];
const MAX_TILES = 6000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => ![APP, TILES, IMG].includes(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const trimming = {};
async function trim(name, max) {
  if (trimming[name]) return; trimming[name] = true;
  try {
    const c = await caches.open(name), keys = await c.keys();
    if (keys.length > max) for (const k of keys.slice(0, keys.length - max)) await c.delete(k);
  } finally { trimming[name] = false; }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Teselas: primero caché (para usar el mapa sin señal), luego red
  if (TILE_HOSTS.some(h => url.hostname.endsWith(h))) {
    e.respondWith((async () => {
      const c = await caches.open(TILES);
      const hit = await c.match(req, { ignoreVary: true });
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') { c.put(req, res.clone()); if (Math.random() < .02) trim(TILES, MAX_TILES); }
        return res;
      } catch (err) {
        return new Response('', { status: 504 });
      }
    })());
    return;
  }

  // Fotos (Wikimedia Commons y Flickr): caché primero, con límite de tamaño
  if (url.hostname === 'upload.wikimedia.org' || url.hostname === 'thumb.wikimedia.org' || url.hostname === 'live.staticflickr.com') {
    if (req.mode === 'cors') return; // la imagen para compartir necesita la foto con CORS; la copia guardada es opaca
    e.respondWith((async () => {
      const c = await caches.open(IMG);
      const hit = await c.match(req, { ignoreVary: true });
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') { c.put(req, res.clone()); if (Math.random() < .05) trim(IMG, MAX_IMG); }
        return res;
      } catch (err) {
        return new Response('', { status: 504 });
      }
    })());
    return;
  }

  // Clima: siempre directo a la red. La app guarda su propia copia con la hora real de
  // descarga, así nunca muestra un pronóstico viejo como si fuera nuevo.
  if (url.hostname.endsWith('open-meteo.com')) return;

  // App: red primero (versión más nueva); sin señal o red lenta (>3 s), la copia guardada
  if (url.origin === self.location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(APP);
      const key = req.mode === 'navigate' && /\/(index\.html)?$/.test(url.pathname) ? 'index.html' : req;
      const net = fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) c.put(key, res.clone()); return res; }).catch(() => null);
      const slow = new Promise(r => setTimeout(() => r(null), 3000));
      const first = await Promise.race([net, slow]);
      if (first) return first;
      const hit = await c.match(key, { ignoreSearch: true });
      if (hit) return hit;
      const res = await net;
      if (res) return res;
      // enlace compartido (r/<id>, parque/<id>) sin señal: directo a la ficha dentro de la app guardada
      const m = req.mode === 'navigate' && url.pathname.match(/\/(r|parque)\/([\w-]+?)(\.html)?$/);
      if (m) return Response.redirect(new URL(`../#/${m[1] === 'r' ? 'ruta' : 'parque'}/${m[2]}`, url).href, 302);
      return new Response('Sin conexión', { status: 503 });
    })());
  }
});
