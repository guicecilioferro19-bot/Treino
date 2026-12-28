// Funciona offline: guarda o app no aparelho e atualiza em segundo plano.
const CACHE='meu-treino-v5';
const FILES=['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-180.png',
  'img/anatomia-a.jpg','img/anatomia-b.jpg','img/anatomia-c.jpg','img/anatomia-d.jpg','img/dia-a.jpg','img/dia-b.jpg','img/dia-d.jpg',
  'img/corpo-neutro.webp','img/corpo-ouro.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(e.request,{ignoreSearch:true});
    const net=fetch(e.request).then(r=>{if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r}).catch(()=>hit);
    return hit||net;
  }));
});
