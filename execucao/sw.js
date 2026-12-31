// Offline. App: busca a versão nova e usa a guardada se estiver sem internet. Leitor de movimento (pesado): guardado uma vez.
const APP='execucao-app-v7',LEITOR='execucao-leitor-0.10.21';
const FILES=['./','index.html','estilo.css','app.js','motor.js','exercicios.js','planilha.js','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','fontes/geist.woff2','img/abertura.webp','img/cam-abdutora.webp','img/cam-adutora.webp','img/cam-afundo.webp','img/cam-barrafixa.webp','img/cam-bayesian.webp','img/cam-desenv.webp','img/cam-extensora.webp','img/cam-facepull.webp','img/cam-flexora.webp','img/cam-frances.webp','img/cam-hack.webp','img/cam-lateral.webp','img/cam-latpolia.webp','img/cam-leg.webp','img/cam-lowrow.webp','img/cam-manguito.webp','img/cam-pallof.webp','img/cam-pantpe.webp','img/cam-pantsent.webp','img/cam-puxada.webp','img/cam-remada.webp','img/cam-scott.webp','img/cam-stiff.webp','img/cam-supinc.webp','img/cam-supreto.webp','img/cam-terra.webp','img/cam-triceps.webp','img/cam-voador.webp','img/ex-abdutora.webp','img/ex-adutora.webp','img/ex-afundo.webp','img/ex-barrafixa.webp','img/ex-bayesian.webp','img/ex-desenv.webp','img/ex-extensora.webp','img/ex-facepull.webp','img/ex-flexora.webp','img/ex-frances.webp','img/ex-hack.webp','img/ex-lateral.webp','img/ex-latpolia.webp','img/ex-leg.webp','img/ex-lowrow.webp','img/ex-manguito.webp','img/ex-pallof.webp','img/ex-pantpe.webp','img/ex-pantsent.webp','img/ex-puxada.webp','img/ex-remada.webp','img/ex-scott.webp','img/ex-stiff.webp','img/ex-supinc.webp','img/ex-supreto.webp','img/ex-terra.webp','img/ex-triceps.webp','img/ex-voador.webp','img/vazio-evolucao.webp','img/vazio-semana.webp'];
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
