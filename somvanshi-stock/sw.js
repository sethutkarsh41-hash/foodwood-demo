const CACHE='somvanshi-stock-v26';
const CORE=['./','./index.html','./manifest.webmanifest','./icon.svg','./somvanshi-icon.png','./somvanshi-home.svg','./somvanshi-icon.png'];
const EXTERNAL=[
  'https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/gsap.min.js',
  'https://unpkg.com/lenis@1.3.32/dist/lenis.min.js',
  'https://unpkg.com/lenis@1.3.32/dist/lenis.css',
  'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'
];

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await Promise.all([
      ...CORE.map(async path=>{
        try{
          const url=new URL(path,self.registration.scope).href;
          const response=await fetch(new Request(url,{cache:'reload'}));
          if(response.ok)await cache.put(url,response);
        }catch(_){}
      }),
      ...EXTERNAL.map(async url=>{
        try{
          const response=await fetch(new Request(url,{mode:'cors',cache:'reload'}));
          if(response.ok&&response.type!=='opaque')await cache.put(url,response);
        }catch(_){}
      })
    ]);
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
  if(request.method!=='GET')return;
  const url=new URL(request.url);

  if(url.origin!==self.location.origin){
    if(!EXTERNAL.includes(url.href))return;
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      const cached=await cache.match(request);
      if(cached)return cached;
      try{
        const response=await fetch(request);
        if(response.ok&&response.type!=='opaque')await cache.put(request,response.clone());
        return response;
      }catch(_){
        return Response.error();
      }
    })());
    return;
  }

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
        return await caches.match(request)||
          await caches.match(new URL('./index.html',self.registration.scope).href)||
          Response.error();
      }
    })());
    return;
  }

  event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
    if(response.ok)caches.open(CACHE).then(cache=>cache.put(request,response.clone()));
    return response;
  }).catch(()=>caches.match(new URL('./index.html',self.registration.scope).href))));
});
