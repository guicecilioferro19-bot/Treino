// Offline. App: busca a versão nova e usa a guardada se estiver sem internet. Leitor de movimento (pesado): guardado uma vez.
const APP='execucao-app-v5',LEITOR='execucao-leitor-0.10.21';
const FILES=['./','index.html','estilo.css','app.js','motor.js','exercicios.js','planilha.js','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','fontes/geist.woff2','img/abertura.webp','img/cam-extensora.webp','img/cam-lateral.webp','img/cam-stiff.webp','img/cam-triceps.webp','img/ex-extensora.webp','img/ex-lateral.webp','img/ex-stiff.webp','img/ex-triceps.webp','img/vazio-evolucao.webp','img/vazio-semana.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(APP).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('execucao-')&&k!==APP&&k!==LEITOR).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const leitor=u.pathname.includes('/vendor/');
  e.respondWith(caches.open(leitor?LEITOR:APP).then(async c=>{
    const busca=async()=>{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone()).catch(()=>{});return r};
    if(leitor)return await c.match(e.request)||busca();
    try{return await busca()}catch(x){const g=await c.match(e.request,{ignoreSearch:true});if(g)return g;throw x}
  }));
});
