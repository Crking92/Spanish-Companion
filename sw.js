const CACHE='spanish-shell-v05';
const ROOT=self.registration.scope;
const VENDOR=ROOT+'vendor/fsrs.mjs';
const CORPUS=Array.from({length:10},(_,i)=>ROOT+'data/corpus-'+String(i).padStart(2,'0')+'.json');
const ASSETS=[VENDOR,...CORPUS,ROOT+'data/corpus-manifest.json'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);for(const url of [ROOT,...ASSETS]){const r=await fetch(url,{cache:'reload'});if(!r.ok)throw Error('Required asset download failed: '+url);await c.put(url,r)}await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const url=e.request.url.split(/[?#]/)[0];if(e.request.method!=='GET')return;if(ASSETS.includes(url)){e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(url)||await fetch(e.request)})());return}if(e.request.mode!=='navigate'||!(url===ROOT||url===ROOT+'index.html'))return;e.respondWith((async()=>{const c=await caches.open(CACHE);try{const r=await fetch(e.request,{cache:'no-store'});if(r.ok)await c.put(ROOT,r.clone());return r}catch(err){return await c.match(ROOT)||Response.error()}})())});
