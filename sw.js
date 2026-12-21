const CACHE='spanish-shell-v04';
const ROOT=self.registration.scope;
const VENDOR=ROOT+'vendor/fsrs.mjs';
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);for(const url of [ROOT,VENDOR]){const r=await fetch(url,{cache:'reload'});if(!r.ok)throw Error('Required asset download failed: '+url);await c.put(url,r)}await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const url=e.request.url.split(/[?#]/)[0];if(e.request.method!=='GET')return;if(url===VENDOR){e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(VENDOR)||await fetch(e.request)})());return}if(e.request.mode!=='navigate'||!(url===ROOT||url===ROOT+'index.html'))return;e.respondWith((async()=>{const c=await caches.open(CACHE);try{const r=await fetch(e.request,{cache:'no-store'});if(r.ok)await c.put(ROOT,r.clone());return r}catch(err){return await c.match(ROOT)||Response.error()}})())});
