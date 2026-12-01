const PREFIX='sakura-transmission:'+self.registration.scope+':';
const CACHE=PREFIX+'db0b865a6648';
const SHELL=new URL('./index.html',self.registration.scope).href;
const FILES=["./","./index.html","./icon.svg","./icon-192.png","./icon-512.png","./manifest.webmanifest","./release-db0b865a6648/style.css","./release-db0b865a6648/vendor/three/three.module.min.js","./release-db0b865a6648/src/app.js","./release-db0b865a6648/src/bicycle.js","./release-db0b865a6648/src/chain.js","./release-db0b865a6648/src/diagrams.js","./release-db0b865a6648/src/gears.js","./release-db0b865a6648/src/icons.js","./release-db0b865a6648/src/learning.js","./release-db0b865a6648/src/physics.js","./release-db0b865a6648/src/records.js","./release-db0b865a6648/src/render.js","./release-db0b865a6648/src/softwareRenderer.js","./release-db0b865a6648/src/workshop.js","./release-db0b865a6648/src/workshopBackdrop.js"];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{await cache.addAll(FILES.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})));}
 catch(err){await caches.delete(CACHE);throw err;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
 event.respondWith((async()=>{const c=await caches.open(CACHE);
 const found=await c.match(event.request);if(found)return found;
 if(event.request.mode==='navigate'){const shell=await c.match(SHELL);if(shell)return shell;}
 return fetch(event.request);})());
});