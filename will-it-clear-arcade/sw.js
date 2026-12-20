// Each installation owns just the assets under its own URL scope.
const scope=self.registration.scope;
const prefix='will-it-clear@'+scope+'|';
const CACHE=prefix+'v18';
const FILES=['./','index.html','watch.html','style.css','app.js','sidegames.js','engine.js','meta.js','hub.js','art.js','backdrop.js','goo.js','crash.js','surprises.js','audio.js','icons.js','arcade.woff','icon.png','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png','manifest.webmanifest'];
const known=new Set(FILES.map(path=>new URL(path,scope).pathname));

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(path=>new Request(new URL(path,scope),{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==CACHE)await caches.delete(key);
      if(key==='will-it-clear-v15'){
        const legacy=await caches.open(key);
        if(await legacy.match(new URL('app.js',scope)))await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||!known.has(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    return await cache.match(req,{ignoreSearch:true})||fetch(req);
  })());
});
