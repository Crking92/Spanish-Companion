const CACHE='spanish-shell-v08';
const ROOT=self.registration.scope;
const VENDOR=ROOT+'vendor/fsrs.mjs';
const CORPUS=Array.from({length:10},(_,i)=>ROOT+'data/corpus-'+String(i).padStart(2,'0')+'.json');
const ASSETS=[ROOT+'vendor/webllm.mjs',VENDOR,...CORPUS,ROOT+'data/corpus-manifest.json'];
// Only retire this application's old shell. Model caches and sibling apps share this origin.
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 for(const url of [ROOT,...ASSETS]){
  const r=await fetch(url,{cache:'reload'});
  if(!r.ok||r.redirected||r.status&&r.status!==200)throw Error('Required asset unavailable');
  await c.put(url,r);
 }
 // Wait for open clients to exit so they retain their matching assets.
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 await caches.delete('spanish-shell-v07').catch(()=>{});
})()));
function runtime(url){
 const u=new URL(url);
 if(u.origin==='https://esm.run')return u.pathname==='/@mlc-ai/web-llm@0.2.79';
 return u.origin==='https://cdn.jsdelivr.net'&&
 /^\/npm\/(?:@huggingface\/transformers@3\.7\.2(?:$|\/(?:\+esm|dist\/[\w.-]+\.(?:m?js|wasm)))|onnxruntime-web(?:@[\w.-]+)?\/dist\/[\w.-]+\.(?:m?js|wasm))$/.test(u.pathname)
}
async function serve(request,key,name,navigation){
 let cache,hit;
 try{cache=await caches.open(name);hit=await cache.match(key)}catch{}
 if(hit&&!navigation)return hit;
 try{
  const r=await fetch(request,navigation?{cache:'no-store'}:undefined);
  if(!r.ok||r.redirected||r.type==='opaque'||r.status!==200)return hit||r;
  if(cache)try{await cache.put(key,r.clone())}catch{}
  return r
 }catch{return hit||Response.error()}
}
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||r.headers?.has('Range'))return;
 const url=r.url.split(/[?#]/)[0];
 if(ASSETS.includes(url)){
  // Cache only the canonical asset. A query variant cannot replace it.
  e.respondWith(serve(url,url,CACHE,false));
 }else if(r.mode==='navigate'&&(url===ROOT||url===ROOT+'index.html')){
  e.respondWith(serve(r,ROOT,CACHE,true));
 }else if(['script','worker',''].includes(r.destination||'')&&runtime(r.url)){
  e.respondWith(serve(r,r,'spanish-runtime-v01',false));
 }
});
