// Garde le site et les affiches sur l'appareil, pour les réseaux faibles.
const CACHE = 'cineclub-1';
self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const image = url.pathname.startsWith('/img/') || url.pathname === '/.netlify/images';
  if (!image && url.pathname.startsWith('/.netlify/')) return; // comptes et commentaires : toujours en direct
  const key = req.mode === 'navigate' ? '/' : req;
  const network = fetch(req).then(async res => {
    if (res.status === 200) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  event.waitUntil(network.catch(() => {}));
  event.respondWith(image
    // affiche : celle de l'appareil tout de suite, rafraîchie ensuite
    ? caches.match(key).then(saved => saved || network)
    // page et liste des films : la version en ligne, sinon celle de l'appareil
    : network.catch(async () => (await caches.match(key)) || Response.error()));
});
