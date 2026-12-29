// Offline cache. Progress lives in localStorage/IndexedDB, which this never touches.
const CACHE="mst-d8eab5059f",FILES=["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "data.js", "app.js"];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);
 for(const f of FILES){let ok=false;for(let t=0;t<3&&!ok;t++){try{const r=await fetch(f,{cache:'reload'});if(r.ok){await c.put(f,r);ok=true}}catch(e){}}if(!ok)throw new Error('download failed: '+f)}
 await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE&&k.startsWith('mst-'))await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith((async()=>{const c=await caches.open(CACHE);
 const hit=await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?await c.match('index.html'):null);
 return hit||fetch(e.request)})())});
