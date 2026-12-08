/* Ledger offline support. The app opens straight from the copy saved on the phone, so it
   starts instantly even with no signal. A new version downloads in the background and
   takes over the next time Ledger is opened. */
const VERSION = 'ledger-20eec31af471';
const SHELL = ["index.html", "manifest.webmanifest", "vendor/chart.umd.min.js", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png", "fonts/Barlow-Regular.woff2", "fonts/Barlow-Medium.woff2", "fonts/Barlow-SemiBold.woff2", "fonts/Barlow-Bold.woff2", "fonts/BarlowCondensed-SemiBold.woff2", "fonts/BarlowCondensed-Bold.woff2", "fonts/BarlowCondensed-ExtraBold.woff2"];

self.addEventListener('install', e=>{
  e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys()
    .then(keys=>Promise.all(keys.filter(k=>k!==VERSION).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  const req = e.request;
  if(req.method!=='GET') return;
  const url = new URL(req.url);
  if(url.origin!==self.location.origin) return;
  if(req.mode==='navigate'){
    e.respondWith((async()=>{
      const cache = await caches.open(VERSION);
      const cached = await cache.match('index.html');
      const fresh = fetch(req).then(res=>{ if(res && res.ok) cache.put('index.html', res.clone()); return res; }).catch(()=>null);
      if(cached){ e.waitUntil(fresh); return cached; }
      return (await fresh) || new Response('Ledger needs a connection the first time it opens. Connect once and try again.',
        {status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}});
    })());
    return;
  }
  e.respondWith(caches.match(req).then(hit=>hit || fetch(req).then(res=>{
    if(res && res.ok){ const copy = res.clone(); caches.open(VERSION).then(c=>c.put(req, copy)); }
    return res;
  })));
});
