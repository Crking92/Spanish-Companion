const CACHE='spanish-shell-v03';
const ROOT=self.registration.scope;
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);const r=await fetch(ROOT,{cache:'reload'});if(!r.ok)throw Error('Shell download failed');await c.put(ROOT,r);await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const url=e.request.url.split(/[?#]/)[0];if(e.request.method!=='GET'||e.request.mode!=='navigate'||!(url===ROOT||url===ROOT+'index.html'))return;e.respondWith((async()=>{const c=await caches.open(CACHE);try{const r=await fetch(e.request,{cache:'no-store'});if(r.ok)await c.put(ROOT,r.clone());return r}catch(err){return await c.match(ROOT)||Response.error()}})())});
