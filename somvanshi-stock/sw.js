const CACHE='somvanshi-stock-v14';
const CORE=['./','./index.html','./manifest.webmanifest','../assets/somvanshi-mark.jpg'];

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await Promise.all(CORE.map(async path=>{
      try{
        const request=new Request(path,{cache:'reload'});
        const response=await fetch(request);
        if(response.ok)await cache.put(path,response);
      }catch(_){}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys()
    .then(keys=>Promise.all(keys.filter(key=>key.startsWith('somvanshi-stock-')&&key!==CACHE).map(key=>caches.delete(key))))
    .then(()=>self.clients.claim()));
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||new URL(request.url).origin!==location.origin)return;

  const url=new URL(request.url);
  const isPage=request.mode==='navigate'||url.pathname.endsWith('/index.html');

  if(isPage){
    event.respondWith((async()=>{
      try{
        const response=await fetch(new Request(request,{cache:'no-store'}));
        if(response.ok){
          const cache=await caches.open(CACHE);
          await cache.put(request,response.clone());
        }
        return response;
      }catch(_){
        return await caches.match(request)||await caches.match('./index.html')||Response.error();
      }
    })());
    return;
  }

  event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
    if(response.ok)caches.open(CACHE).then(cache=>cache.put(request,response.clone()));
    return response;
  }).catch(()=>caches.match('./index.html'))));
});
