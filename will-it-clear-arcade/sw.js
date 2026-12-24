// Each installation owns just the assets under its own URL scope.
const scope=self.registration.scope;
const prefix='will-it-clear@'+scope+'|';
// Bump with each shell release so addAll installs the entire build atomically.
const CACHE=prefix+'v24';
const FILES=['index.html','watch.html','help.html','privacy.html','terms.html','licenses.html','pages.css','style.css','app.js','platform.js','rush.js','sidegames.js','engine.js','meta.js','hub.js','art.js','backdrop.js','goo.js','crash.js','surprises.js','audio.js','music.js','themes.js','title.js','card.js','fullgame.js','icons.js','arcade.woff','mrdafoe.woff2','icon.png','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png','manifest.webmanifest'];
// The directory, explicit index and challenge links all use the same document.
// Keep watch.html separate. Only static files in this game's scope are eligible.
const shell=new Map(FILES.map(path=>{
  const url=new URL(path,scope);
  return [url.pathname,url.href];
}));
shell.set(new URL(scope).pathname,new URL('index.html',scope).href);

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
  const key=shell.get(url.pathname);
  if(req.method!=='GET'||url.origin!==self.location.origin||!key)return;
  event.respondWith((async()=>{
    // iOS can purge website storage while the worker remains registered.
    // Fall through to the network on either a cache miss or a storage error.
    const hit=await caches.match(key,{cacheName:CACHE}).catch(()=>null);
    return hit||fetch(req);
  })());
});
