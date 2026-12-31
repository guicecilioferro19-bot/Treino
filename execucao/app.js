import {analisar,ordemCorrecao,calcularNota,julgar,VERSAO_NOTA,P} from './motor.js';
import {EXERCICIOS,FONTES,porId,ordem,FASES,APERTE,CENAS,TREINOS} from './exercicios.js';
import {gerarXlsx,S} from './planilha.js';
const $=s=>document.querySelector(s),tela=$('#tela');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ROT={bom:'Manter',atencao:'Ajustar',corrigir:'Corrigir',semdado:'Sem leitura'},BASE={estudo:'Apoiado em estudo',pratica:'Orientação técnica',app:'Critério do app'};
const num=(v,c=0)=>Number.isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:c,maximumFractionDigits:c}):'–';
const casas=u=>u==='s'?1:u.includes('tronco')?2:0,val=c=>c.valor===null||c.valor===undefined?'–':num(c.valor,casas(c.un))+(c.un==='s'?' s':c.un);
const data=d=>new Date(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});
function avisar(t){const a=$('#aviso');a.innerHTML=`<span>${esc(t)}</span>`;clearTimeout(avisar.t);avisar.t=setTimeout(()=>a.innerHTML='',3500)}

// ---- armazenamento no aparelho ----
let bd;const abrir=()=>bd??=new Promise((ok,no)=>{const r=indexedDB.open('execucao',1);r.onupgradeneeded=()=>r.result.createObjectStore('analises',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>{bd=null;no(r.error)}});
const op=async(modo,f)=>{const b=await abrir();return new Promise((ok,no)=>{const t=b.transaction('analises',modo),r=f(t.objectStore('analises'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})};
// avaliações antigas são rejulgadas com as faixas e a fórmula atuais, para a comparação ser justa
function atualizarNota(a){
  if(a.r.vNota===VERSAO_NOTA){for(const c of a.r.criterios){const r=porId(a.ex)?.regras.find(x=>x.id===c.id),j=r&&Number.isFinite(c.valor)&&julgar(c.valor,r);if(j&&j.nivel===c.nivel)c.texto=j.texto}return a}
  const it=a.r.criterios.map(c=>({v:c.valor,regra:porId(a.ex)?.regras.find(r=>r.id===c.id)})).filter(i=>i.regra&&Number.isFinite(i.v));
  if(it.length)a.r.nota=calcularNota(it);
  for(const c of a.r.criterios){const r=porId(a.ex)?.regras.find(x=>x.id===c.id);if(r&&Number.isFinite(c.valor))Object.assign(c,julgar(c.valor,r))}
  return a;
}
const todas=async()=>(await op('readonly',s=>s.getAll())).map(atualizarNota).sort((a,b)=>a.quando-b.quando);
const guardar=a=>op('readwrite',s=>s.put(a)),apagar=id=>op('readwrite',s=>s.delete(id));

// ---- leitura do corpo ----
let detector;
async function carregarDetector(){
  if(detector)return detector;
  const {FilesetResolver,PoseLandmarker}=await import('./vendor/vision_bundle.mjs');
  const arq=await FilesetResolver.forVisionTasks(new URL('vendor/wasm',location.href).href);
  const criar=delegate=>PoseLandmarker.createFromOptions(arq,{baseOptions:{modelAssetPath:new URL('vendor/pose.task',location.href).href,delegate},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minTrackingConfidence:.5});
  try{detector=await criar('GPU')}catch(e){console.warn('GPU indisponível',e);detector=await criar('CPU')}
  return detector;
}
const FPS=15,MAXSEG=120;let relogio=0;
function irPara(v,t){return new Promise((ok,no)=>{
  if(Math.abs(v.currentTime-t)<.001&&v.readyState>=2)return ok();
  const fim=e=>{clearTimeout(x);v.removeEventListener('seeked',fim);e instanceof Error?no(e):ok()},x=setTimeout(()=>fim(new Error('O vídeo parou de responder. Tente de novo ou use um vídeo mais curto.')),8000);
  v.addEventListener('seeked',fim);v.currentTime=t})}
// Espera o quadro novo chegar de fato à tela: o Safari às vezes avisa antes, e o quadro lido seria o anterior.
async function irParaQuadro(v,t){
  const novo='requestVideoFrameCallback' in v?new Promise(ok=>v.requestVideoFrameCallback(ok)):null;
  await irPara(v,t);if(novo)await Promise.race([novo,new Promise(r=>setTimeout(r,60))]);
}
async function abrirVideo(url){
  const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;
  await new Promise((ok,no)=>{const x=setTimeout(()=>no(new Error('O vídeo demorou demais para abrir.')),30000);v.onloadeddata=()=>{clearTimeout(x);ok()};v.onerror=()=>{clearTimeout(x);no(new Error('Este vídeo não abre neste aparelho. Tente gravar de novo pela câmera.'))};v.load();v.play().then(()=>v.pause()).catch(()=>{})});
  v.pause();
  if(!Number.isFinite(v.duration)){v.currentTime=1e7;await new Promise(r=>{v.ondurationchange=()=>Number.isFinite(v.duration)&&r();setTimeout(r,4000)});if(!Number.isFinite(v.duration))throw new Error('Não consegui ler a duração do vídeo.')}
  return v;
}
async function lerCorpo(v,progresso,parou){
  const d=await carregarDetector(),esc=Math.min(1,720/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement('canvas');
  c.width=Math.round(v.videoWidth*esc);c.height=Math.round(v.videoHeight*esc);const x=c.getContext('2d',{willReadFrequently:false}),q=[],n=Math.floor(v.duration*FPS);
  await d.setOptions({runningMode:'IMAGE'});await d.setOptions({runningMode:'VIDEO'}); // esquece o vídeo anterior
  const base=relogio+1000;
  for(let i=0;i<n;i++){
    if(parou())return null;
    const t=i/FPS;await irParaQuadro(v,Math.min(v.duration,t+.008));x.drawImage(v,0,0,c.width,c.height); // +8 ms: cai no meio do quadro, nunca na divisa entre dois
    relogio=base+Math.round(t*1000);
    let p=null;d.detectForVideo(c,relogio,r=>{const l=r.landmarks[0];if(l)p=l.map(o=>[+(o.x*c.width).toFixed(1),+(o.y*c.height).toFixed(1),+(o.visibility??1).toFixed(2)])});
    q.push({t,p});if(i%3===0){progresso(i/n);await new Promise(r=>setTimeout(r))}
  }
  return {quadros:q,w:c.width,h:c.height};
}
const OSSOS=[[11,12],[11,23],[12,24],[23,24],[11,13],[13,15],[12,14],[14,16],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32]];
function desenhar(x,p,k,lado){
  if(!p)return;const so=lado==='E'?i=>i%2===1:lado==='D'?i=>i%2===0:()=>true;
  x.lineCap='round';
  for(const [a,b] of OSSOS){if(!so(a)||!so(b)||p[a][2]<.5||p[b][2]<.5)continue;for(const [cor,l] of [['#0f0f1066',5.5],['#ff4f00',3]]){x.strokeStyle=cor;x.lineWidth=l*k;x.beginPath();x.moveTo(p[a][0]*k0,p[a][1]*k0);x.lineTo(p[b][0]*k0,p[b][1]*k0);x.stroke()}}
  for(const i of Object.values(P)){if(i<11||!so(i)||p[i][2]<.5)continue;x.fillStyle='#fff';x.beginPath();x.arc(p[i][0]*k0,p[i][1]*k0,4*k,0,7);x.fill()}
}
let k0=1; // escala dos pontos para a tela onde se desenha
async function foto(v,corpo,t,lado,{max=640,q=.72,pb=false}={}){
  await irParaQuadro(v,t+.008);const c=document.createElement('canvas'),e=Math.min(max/Math.max(corpo.w,corpo.h),Math.max(v.videoWidth,v.videoHeight)/Math.max(corpo.w,corpo.h));c.width=corpo.w*e;c.height=corpo.h*e;const x=c.getContext('2d');
  x.drawImage(v,0,0,c.width,c.height);
  if(pb){const d=x.getImageData(0,0,c.width,c.height),p=d.data;for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=Math.min(255,(p[i]*.3+p[i+1]*.59+p[i+2]*.11)*1.1);x.putImageData(d,0,0)}
  k0=e;desenhar(x,quadroEm(corpo,t),Math.max(1,max/640),lado);return c.toDataURL('image/jpeg',q);
}
const quadroEm=(corpo,t)=>corpo.quadros[Math.max(0,Math.min(corpo.quadros.length-1,Math.round(t*FPS)))]?.p;

// ---- peças do visual ----
const LAR='#ff4f00';
// régua: v = você; antes = marca cinza; ideal = barra grossa
function regua(v,{h=26,rot=false,antes=null,fina=false}={}){
  const W=342,n=fina?100:50,X=k=>1+k/100*(W-2);let p='';
  for(let i=0;i<=n;i++){const g=i%(n/5)===0,m=i%(n/10)===0;p+=`<path d="M${X(i*100/n)} ${h*(g?.12:m?.4:.55)}V${h}" stroke="currentColor" stroke-opacity="${g?.95:.42}"/>`}
  return `<svg class="regua" viewBox="0 -6 ${W} ${h+(rot?28:10)}" aria-hidden="true">${p}${antes===null?'':`<path d="M${X(antes)} -4V${h+3}" stroke="currentColor" stroke-opacity=".55" stroke-width="4"/>`}${v===null?'':`<path d="M${X(v)} -5V${h+3}" stroke="${LAR}" stroke-width="4"/>`}${rot?[0,20,40,60,80,100].map(k=>`<text x="${X(k)}" y="${h+19}" font-size="13" text-anchor="${k===0?'start':k===100?'end':'middle'}" fill="currentColor" fill-opacity=".72">${k}</text>`).join(''):''}</svg>`}
const reguaEmPe=v=>`<svg class="empe" viewBox="0 0 60 400" aria-hidden="true">${Array.from({length:51},(_,i)=>`<path d="M${i%10?i%5?42:34:20} ${1+i/50*398}H60" stroke="#fff" stroke-opacity="${i%10?.5:1}"/>`).join('')}<path d="M0 ${Math.max(2,Math.min(398,400*(1-v/100)))}H60" stroke="${LAR}" stroke-width="4"/></svg>`;
// gráfico do movimento: laranja = fase de força; claro ou escuro = volta. Os segundos ficam embaixo de cada repetição.
function ritmo(r,e){
  const R=r.reps,desc=e.comeca==='descida',H=66,sala=60,W=Math.max(342,R.length*sala+24);if(!R.length)return'';
  let c=r.curva;
  if(!c){const t0=R[0].tIni-.4,t1=R.at(-1).tFim+.4,ea=x=>(1-Math.cos(Math.PI*x))/2,v=[];for(let t=t0;t<=t1;t+=1/15){const q=R.find(k=>t>=k.tIni&&t<=k.tFim);v.push(!q?0:Math.round(100*(t<q.tPico?ea(Math.min(1,(t-q.tIni)/Math.max(.1,q.tPico-q.tIni))):1-ea((t-q.tPico)/Math.max(.1,q.tFim-q.tPico)))))}c={t0,dt:1/15,v}}
  const fim=c.t0+c.dt*(c.v.length-1),X=t=>4+(t-c.t0)/(fim-c.t0||1)*(W-8),Y=v=>4+(desc?v:100-v)/100*(H-8);
  const tr=(a,b)=>{const p=[];for(let i=Math.max(0,Math.round((a-c.t0)/c.dt));i<=Math.min(c.v.length-1,Math.round((b-c.t0)/c.dt));i++)if(c.v[i]!==null)p.push(`${X(c.t0+i*c.dt).toFixed(1)} ${Y(c.v[i]).toFixed(1)}`);return p.length>1?'M'+p.join('L'):''};
  const L=(d,cor,l,o=1)=>`<path d="${d}" fill="none" stroke="${cor}" stroke-opacity="${o}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const [f1,f2]=FASES[e.id];
  return `<div class="rolar"><svg viewBox="0 0 ${W} ${H+40}" style="width:${W===342?'100%':W+'px'}" role="img" aria-label="${R.map((x,i)=>`Repetição ${i+1}: ${f1.toLowerCase()} em ${num(x.conc,1)} s, ${f2.toLowerCase()} em ${num(x.exc,1)} s`).join('. ')}">${L(tr(c.t0,fim),'currentColor',2,.3)}${R.map(x=>{const a=[x.tIni,x.tPico],b=[x.tPico,x.tFim],[fo,vo]=desc?[b,a]:[a,b],m=X((x.tIni+x.tFim)/2);return L(tr(...vo),'currentColor',3)+L(tr(...fo),LAR,3)+`<text x="${m}" y="${H+18}" text-anchor="middle" font-size="14" font-weight="600" fill="var(--laranja-txt)">${num(x.conc,1)} s</text><text x="${m}" y="${H+36}" text-anchor="middle" font-size="14" fill="currentColor">${num(x.exc,1)} s</text>`}).join('')}</svg></div><p class="legenda"><span><i style="background:${LAR}"></i>${f1}</span><span><i style="background:currentColor"></i>${f2}</span></p>`;
}
const foco=a=>`style="object-position:${Math.round((Number.isFinite(a.foco)?a.foco:.5)*100)}% 30%"`;
const cabeca=(t,resto='',volta='')=>`<header class="cabeca">${volta}<h1>${t}</h1>${resto}</header>`;
const vazio=(img,t,p,b='')=>`<div class="vazio"><img src="img/${img}.webp" alt="" class="${img}"><h2>${t}</h2><p>${p}</p>${b}</div>`;
const kg=v=>num(v,v%1?1:0)+' kg',temCarga=a=>Number.isFinite(a?.carga);
const TESTE='Leitura em teste: este exercício ainda não foi conferido com vídeo real. Use a nota só como referência.';
// lembrete de backup: a cada 5 avaliações novas desde o último backup (ou desde o último "Agora não")
const CHAVE='execucao-backup-em',marcarBackup=()=>{try{localStorage.setItem(CHAVE,Date.now())}catch{}},semBackup=l=>{let t=0;try{t=+localStorage.getItem(CHAVE)||0}catch{}return l.filter(a=>a.quando>t).length};
const salvarBackup=async l=>{if(await entregar(new File([JSON.stringify({app:'execucao',v:1,analises:l.map(({loop,...a})=>a)})],`execucao-backup-${new Date().toISOString().slice(0,10)}.json`,{type:'application/json'}))){marcarBackup();return true}};
const avaliadoEm=a=>a.quando>=inicioSemana(Date.now())?'Avaliado nesta semana':`Avaliado em ${data(a.quando)}`;

// ---- telas ----
// treino aberto na lista: o de hoje ou, em dia de descanso, o próximo
let treino=(h=>TREINOS.map((x,i)=>[(x.dia-h+7)%7,i]).sort((a,b)=>a[0]-b[0])[0][1])(new Date().getDay());
let sessao=null,tarefa=0; // sessao: vídeo aberto agora (não é salvo)
function mostrar(html,aba,modo=''){tela.innerHTML=html;document.body.className=modo;scrollTo(0,0);document.querySelectorAll('nav button').forEach(b=>b.dataset.ir===aba?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))}
function soltar(){tarefa++;if(sessao){URL.revokeObjectURL(sessao.url);sessao=null}}
const inicioSemana=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-(x.getDay()+6)%7);return x.getTime()};
const maisDias=(s,n)=>{const x=new Date(s);x.setDate(x.getDate()+n);return x.getTime()};
const TELAS={
  async avaliar(){
    const l=await todas(),ult=Object.fromEntries(l.map(a=>[a.ex,a])),u=l.at(-1),e=u&&porId(u.ex);
    mostrar(`${u?`<button class="destaque" data-ver="${u.id}"><img class="fundo ${u.fotos.capa?'':'pb'}" src="${u.fotos.capa||u.fotos.pico}" alt="" ${foco(u)}><span class="texto"><small>${avaliadoEm(u)}</small><span class="par"><b>${e.nome}</b><span class="nota">${u.r.nota}</span></span>${regua(u.r.nota,{h:30,rot:true})}</span></button>`:cabeca('Escolha o exercício','<p>Veja como gravar, envie o vídeo da série e receba a nota com o que melhorar.</p>')}
    <div class="corpo ${u?'junto':''}"><div class="treinos" role="group" aria-label="Treino">${TREINOS.map((x,i)=>`<button data-treino="${i}" aria-pressed="${i===treino}">${x.nome}</button>`).join('')}</div><div id="lista"></div><p class="m p">${EXERCICIOS.length} exercícios, na ordem da sua tabela. “Em teste” é o que ainda não foi conferido com vídeo real.</p></div>`,'avaliar',u?'com-foto':'');
    const listar=()=>{$('#lista').innerHTML=TREINOS[treino].ex.map(porId).map(x=>{const a=ult[x.id];return `<button class="ex${a?' av':''}" ${a?`data-ver="${a.id}"`:`data-ex="${x.id}"`}><img src="img/ex-${x.id}.webp" alt=""><span><b>${x.nome}</b><small>${a?avaliadoEm(a):x.tipo}${x.conferido?'':', em teste'}</small>${a?`<span class="nota">${a.r.nota}</span>`:''}${regua(a?a.r.nota:null,{h:20})}</span></button>`}).join('');
      tela.querySelectorAll('[data-treino]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.treino===treino))};
    tela.querySelectorAll('[data-treino]').forEach(b=>b.onclick=()=>{treino=+b.dataset.treino;listar()});listar();
    const nb=semBackup(l);if(nb>=5){$('.treinos').insertAdjacentHTML('beforebegin',`<div class="card" id="lembrete"><b>Salve um backup</b><p>${nb} avaliações estão só neste celular.</p><div class="linha"><button id="lb1">Salvar</button><button id="lb0">Agora não</button></div></div>`);
      $('#lb1').onclick=()=>salvarBackup(l).then(ok=>ok&&$('#lembrete')?.remove()).catch(erro);$('#lb0').onclick=()=>{marcarBackup();$('#lembrete').remove()}}
  },
  async semana(sem=inicioSemana(Date.now())){
    const l=await todas(),d=daSemana(l,sem),semanas=[...new Set([inicioSemana(Date.now()),...l.map(a=>inicioSemana(a.quando))])].sort((a,b)=>b-a);
    const tem=EXERCICIOS.filter(e=>d[e.id]),falta=EXERCICIOS.filter(e=>!d[e.id]);
    mostrar(`${cabeca('Semana',`<label class="p">Período<select id="sem">${semanas.map(s=>`<option value="${s}" ${s===sem?'selected':''}>${data(s)} a ${data(maisDias(s,6))}</option>`).join('')}</select></label><p>${tem.length} de ${EXERCICIOS.length} exercícios avaliados.${falta.length&&falta.length<=8?` Faltam: ${falta.map(e=>e.nome).join(', ')}.`:''}</p>`)}<div class="corpo">
    ${tem.length?tem.map(e=>{const a=d[e.id],r=a.r,c=ordemCorrecao(r.criterios);return `<button class="card sem" data-ver="${a.id}"><span class="par"><b>${e.nome}</b><span class="nota">${r.nota}</span></span>${temCarga(a)||!e.conferido?`<small class="m">${[temCarga(a)?kg(a.carga):'',e.conferido?'':'leitura em teste'].filter(Boolean).join(', ')}</small>`:''}${regua(r.nota,{h:20})}${r.confianca==='baixa'?'<span class="alerta">Leitura pouco confiável: grave de novo antes de mudar algo.</span>':''}
      <span class="faca">${c.length?c.map((x,i)=>`<span><i>${i+1}</i>${ordem(e.id,x)}</span>`).join(''):'Nada a corrigir. Continue assim.'}</span></button>`}).join('')+'<button class="pri" data-rel="png">Salvar relatório em imagem</button><button class="larga" data-rel="xlsx">Baixar planilha com todas as medidas</button><p class="m p">No iPhone, prefira a imagem: ela vai direto para as Fotos. A planilha é melhor no computador.</p>':vazio('vazio-semana','Nada avaliado nesta semana','Grave uma série e o relatório da semana aparece aqui.','<button class="pri" data-ir="avaliar">Escolher exercício</button>')}</div>`,'semana');
    $('#sem').onchange=ev=>TELAS.semana(+ev.target.value);
    tela.querySelectorAll('[data-rel]').forEach(b=>b.onclick=()=>exportar(b.dataset.rel,sem,d).catch(erro));
  },
  async evolucao(id,a1,a2){
    const l=await todas(),com=EXERCICIOS.filter(e=>l.some(a=>a.ex===e.id));
    if(!com.length)return mostrar(cabeca('Evolução')+`<div class="corpo">${vazio('vazio-evolucao','Seu antes e depois','Avalie o mesmo exercício duas vezes, com algumas semanas de diferença, e compare aqui.','<button class="pri" data-ir="avaliar">Escolher exercício</button>')}</div>`,'evolucao');
    id=id||com.find(e=>l.filter(a=>a.ex===e.id).length>1)?.id||com[0].id;const h=l.filter(a=>a.ex===id),A=h.find(a=>a.id===a1)||h[0],B=h.find(a=>a.id===a2)||h.at(-1);
    const sel=(nome,x)=>`<label class="p">${nome}<select data-cmp>${h.map(a=>`<option value="${a.id}" ${a===x?'selected':''}>${new Date(a.quando).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit'})} (${a.r.nota})</option>`).join('')}</select></label>`;
    let corpo=vazio('vazio-evolucao','Falta o segundo vídeo','Só há uma avaliação deste exercício. Grave de novo daqui a algumas semanas para comparar.',`<button class="pri" data-ex="${id}">Gravar de novo</button>`);
    if(h.length>1){
      corpo=`<div class="linha">${sel('Antes',A)}${sel('Depois',B)}</div>
      <div class="fotos">${[A,B].map((a,i)=>`<figure><img src="${a.fotos.pico}" alt="${i?'Depois':'Antes'}, no ponto final do movimento" ${foco(a)}><figcaption><span>${i?'Depois':'Antes'}</span><b>${a.r.nota}</b></figcaption></figure>`).join('')}</div>
      ${regua(B.r.nota,{h:34,rot:true,antes:A.r.nota})}<p class="p m">${Math.abs(A.r.nota-B.r.nota)<5?'A diferença de nota é pequena: conta como igual.':'Cinza é antes, laranja é depois.'}</p>
      <ul class="lista"><li><span>Carga</span><b>${temCarga(A)||temCarga(B)?`${temCarga(A)?kg(A.carga):'não informada'} → ${temCarga(B)?kg(B.carga):'não informada'}`:'Não informada'}</b></li></ul>
      ${temCarga(A)&&temCarga(B)&&B.carga>A.carga&&B.r.nota-A.r.nota<=-5?'<p>A nota caiu com mais carga. Isso é comum: firme a execução neste peso antes de subir de novo.</p>':''}
      ${A.r.confianca==='baixa'||B.r.confianca==='baixa'?'<p class="alerta">Uma das leituras foi pouco confiável. Compare com cuidado.</p>':''}
      <h2>Ponto a ponto</h2><ul class="lista">${B.r.criterios.map(c=>{const o=A.r.criterios.find(x=>x.id===c.id),m=mudou(o,c);return `<li><span>${c.nome}${c.un==='s'&&o&&c.valor!==null?`<small>${val(o)} → ${val(c)}</small>`:''}</span><b class="${m[1]}">${m[0]}</b></li>`}).join('')}</ul>
      <p class="m p">Mudanças menores que o erro da câmera aparecem como “Igual”. Grave sempre da mesma posição e com carga parecida.</p>`}
    mostrar(cabeca('Evolução',`<label class="p">Exercício<select id="exs">${com.map(e=>`<option value="${e.id}" ${e.id===id?'selected':''}>${e.nome}</option>`).join('')}</select></label>`)+`<div class="corpo">${corpo}</div>`,'evolucao');
    $('#exs').onchange=e=>TELAS.evolucao(e.target.value);const c=tela.querySelectorAll('[data-cmp]');c.forEach(s=>s.onchange=()=>TELAS.evolucao(id,c[0].value,c[1].value));
  },
  async sobre(){
    const l=await todas();
    mostrar(cabeca('Sobre')+`<div class="corpo"><h2>O que o app mede</h2><p>A posição das articulações, o tempo de cada fase, a regularidade e os movimentos de compensação, a partir do vídeo.</p><h2>O que ele não mede</h2><p>A força da contração. Isso exige sensores na pele. Por isso o app só dá dicas que você consegue conferir, como segurar a pausa no ponto final.</p><p>Ele também não vê a curvatura da coluna e não substitui um profissional de educação física. Se sentir dor, pare e procure avaliação.</p>
    <h2>Margem de erro</h2><p>A leitura por vídeo erra em média uns 7 a 10 graus. Por isso as faixas são folgadas, e diferenças pequenas de nota não significam nada.</p>
    <h2>Privacidade</h2><p>O vídeo é analisado no aparelho e não é salvo nem enviado. Ficam guardadas só as medidas, as fotos e uma repetição animada da última avaliação de cada exercício.</p>
    <h2>Seus dados</h2><p>${l.length} ${l.length===1?'avaliação guardada':'avaliações guardadas'} neste aparelho. Faça um backup de vez em quando.</p><button class="larga" id="bkp" ${l.length?'':'disabled'}>Salvar backup</button><label class="botao larga">Restaurar backup<input id="rst" type="file" accept=".json,application/json" class="so-leitor"></label>
    <h2>Fontes</h2><p class="m p">Consultadas pelos resumos e trechos publicados, não pelos textos completos.</p><ul class="lista fontes">${Object.values(FONTES).map(f=>`<li><span><a href="${f.u}" target="_blank" rel="noopener noreferrer">${esc(f.t)}</a><small>${esc(f.d)}</small></span></li>`).join('')}</ul></div>`,'sobre');
    $('#bkp').onclick=()=>salvarBackup(l).catch(erro);
    $('#rst').onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(j.app!=='execucao'||!Array.isArray(j.analises))throw 0;const ok=j.analises.filter(valida);for(const a of ok){delete a.loop;const ja=l.find(x=>x.id===a.id);if(ja?.loop)a.loop=ja.loop;if(!foto64(a.fotos.capa))delete a.fotos.capa;if(!curvaOk(a.r.curva))delete a.r.curva;if(!(a.carga>0&&a.carga<1000))delete a.carga;await guardar(a)}avisar(`${ok.length} ${ok.length===1?'avaliação restaurada':'avaliações restauradas'}`);TELAS.sobre()}catch{avisar('Este arquivo não é um backup do Execução')}};
  }
};
const curvaOk=c=>c&&Number.isFinite(c.t0)&&c.dt>0&&Array.isArray(c.v)&&c.v.length<3000&&c.v.every(x=>x===null||Number.isFinite(x));
// só aceita do backup o que tem o formato esperado
const foto64=s=>typeof s==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
const valida=a=>a&&/^[a-z0-9-]+$/i.test(a.id)&&porId(a.ex)&&Number.isFinite(a.quando)&&Number.isFinite(a.r?.nota)&&Number.isFinite(a.r.resumo?.reps)&&['baixa','média','alta'].includes(a.r.confianca)&&Array.isArray(a.r.reps)&&Array.isArray(a.r.avisos)&&Array.isArray(a.r.criterios)&&a.r.criterios.every(c=>ROT[c.nivel]&&!/[<>&"]/.test(`${c.nome}${c.un}${c.alvo??''}${c.base??''}`)&&(c.valor===null||Number.isFinite(c.valor)))&&foto64(a.fotos?.inicio)&&foto64(a.fotos?.pico)&&['fortes','médios','fracos','sem dado'].includes(a.r.contracao);
const daSemana=(l,s)=>{const f=maisDias(s,7),o={};for(const a of l)if(a.quando>=s&&a.quando<f)o[a.ex]=a;return o};
const G={corrigir:0,atencao:1,bom:2};
function mudou(o,c){if(!o||o.valor===null||c.valor===null)return['Sem comparação','semdado'];const d=Math.abs(o.valor-c.valor);if(d<(c.margem??0))return['Igual','semdado'];if(G[c.nivel]>G[o.nivel])return['Melhorou','bom'];if(G[c.nivel]<G[o.nivel])return['Piorou','corrigir'];return['Mudou, mesma faixa','semdado']}

async function telaExercicio(id){
  soltar();const e=porId(id),c=e.camera,minha=tarefa,u=(await todas()).filter(a=>a.ex===id&&a.r.confianca!=='baixa').at(-1),f=u&&ordemCorrecao(u.r.criterios)[0];if(tarefa!==minha)return;
  mostrar(`${cabeca(e.nome,'',`<button class="volta" data-ir="avaliar">Exercícios</button>`)}<div class="corpo">
  ${f?`<div class="card hoje"><small>Hoje, foque em</small><b>${ordem(id,f)}</b><p>${esc(f.texto)}</p>${temCarga(u)?`<small>Última carga: ${kg(u.carga)}</small>`:''}</div>`:''}
  <h2>Onde pôr o celular</h2>${cena(e)}
  <dl><dt>Posição</dt><dd>${c.lado}</dd><dt>Altura</dt><dd>${c.altura}</dd><dt>Distância</dt><dd>${c.distancia}</dd><dt>No quadro</dt><dd>${c.quadro}</dd></dl>
  ${e.conferido?'':`<p class="alerta">${TESTE}</p>`}<label class="botao pri">Gravar ou escolher vídeo<input id="arq" type="file" accept="video/*" class="so-leitor"></label>
  <h2>Antes de gravar</h2><ul class="lista"><li>Celular apoiado, em pé, sem mexer.</li><li>Uma série de 6 a 12 repetições, até ${MAXSEG} segundos.</li><li>Vídeo normal, sem câmera lenta.</li><li>Só você no quadro, com roupa que mostre as articulações.</li></ul>
  <h2>Como executar</h2><div class="execute"><img src="img/ex-${id}.webp" alt="${e.nome}, com ${e.musculo.toLowerCase()} em laranja"><ul class="lista">${e.dicas.map(d=>`<li>${d}</li>`).join('')}</ul></div><p class="m p">O app não avalia: ${e.naoVe.map(x=>x[0].toLowerCase()+x.slice(1)).join('; ')}.</p></div>`,'avaliar');
  $('#arq').onchange=ev=>ev.target.files[0]&&rodar(e,ev.target.files[0]);
}
// cena em escala: linha no chão = distância; faixa clara = o que o celular enxerga
function cena(e){
  const k=CENAS[e.id],cima=!k.reto,esq=Math.min(0,...k.cone.map(p=>p[0]-6)),dir=Math.max(k.w,...k.cone.map(p=>p[0]+6)),larg=Math.max(dir-esq,400),x0=(dir+esq-larg)/2,[bx,by]=k.base,[ex,ey]=k.eu,[cx,cy]=k.cel,mx=bx+(ex-bx)*.5-(cima?0:104),my=by+(ey-by)*.5,dist=e.camera.distancia,alt=e.camera.altura,f=Math.max(1,larg/400),w1=(dist.length*7.6+22)*f,h1=28*f,halo=`font-size="${15*f}" font-weight="600" fill="#111" stroke="#e9eaec" stroke-width="${4*f}" stroke-linejoin="round" paint-order="stroke"`;
  const tx=cima?(cx>k.w/2?k.w-4:4):cx+26,ta=cima&&cx>k.w/2?'end':'start',ty=cima?cy-36:cy+5;
  return `<svg class="cena" viewBox="${x0} 0 ${larg} ${k.h}" role="img" aria-label="Celular ${{lado:'ao seu lado',frente:'na sua frente',costas:'atrás de você'}[e.vista]}, ${alt.toLowerCase()}, a ${dist}"><path d="M${k.cone.map(p=>p.join(' ')).join('L')}Z" fill="${LAR}" fill-opacity=".13"/><path d="M${bx} ${by}L${ex} ${ey}" stroke="${LAR}" stroke-width="2.5" stroke-dasharray="7 6"/><image href="img/cam-${e.id}.webp" width="${k.w}" height="${k.h}" style="mix-blend-mode:multiply"/><rect x="${mx-w1/2}" y="${my-h1/2}" width="${w1}" height="${h1}" rx="3" fill="#0f0f10"/><text x="${mx}" y="${my+5*f}" text-anchor="middle" font-size="${15*f}" font-weight="600" fill="#fff">${dist}</text><text x="${tx}" y="${ty}" text-anchor="${ta}" ${halo}>${alt}</text></svg>`;
}

async function rodar(e,arquivo){
  soltar();const minha=tarefa,url=URL.createObjectURL(arquivo);sessao={url};const parou=()=>tarefa!==minha;
  mostrar(`<section class="espera"><img src="img/abertura.webp" alt=""><div><h1>Analisando</h1><p id="et" role="status">Abrindo o vídeo…</p><progress id="pg" max="1" value="0" aria-label="Progresso da análise"></progress><p class="m p">Mantenha esta tela aberta. A primeira vez demora mais, porque o app baixa o leitor de movimento.</p><button class="larga" data-ex="${e.id}">Cancelar</button></div></section>`,'avaliar','escuro');
  let trava;try{trava=await navigator.wakeLock?.request('screen')}catch{}
  try{
    const v=await abrirVideo(url);if(parou())return;
    if(v.duration>MAXSEG)throw new Error(`O vídeo tem ${Math.round(v.duration)} segundos. Corte para até ${MAXSEG}, só com a série.`);
    $('#et').textContent='Preparando o leitor de movimento…';await carregarDetector();if(parou())return;
    $('#et').textContent='Lendo o movimento quadro a quadro…';
    const corpo=await lerCorpo(v,p=>{const g=$('#pg');if(g&&!parou())g.value=p},parou);if(!corpo||parou())return;
    const r=analisar(corpo.quadros,e);
    if(!r.ok){mostrar(`${cabeca('Não deu para avaliar')}<div class="corpo"><p class="alerta">${esc(r.motivo)}</p><p>Sem uma leitura boa, a nota sairia errada.</p><button class="pri" data-ex="${e.id}">Ver como gravar e tentar de novo</button></div>`,'avaliar');return}
    // repetição mais próxima da amplitude típica
    const rep=[...r.reps].sort((a,b)=>Math.abs(a.amp-r.resumo.amp)-Math.abs(b.amp-r.resumo.amp))[0];
    const fotos={inicio:await foto(v,corpo,rep.tIni,r.lado),pico:await foto(v,corpo,rep.tPico,r.lado),capa:await foto(v,corpo,rep.tIni,r.lado,{max:960,q:.7,pb:true})};
    // uma repetição animada, para rever depois sem guardar o vídeo
    const N=Math.max(10,Math.min(24,Math.round((rep.tFim-rep.tIni)*8))),loop={dt:(rep.tFim-rep.tIni)/N,q:[]};$('#et')&&($('#et').textContent='Montando o resultado…');
    for(let i=0;i<N&&!parou();i++)loop.q.push(await foto(v,corpo,rep.tIni+i*loop.dt,r.lado,{max:720,q:.55}));if(parou())return;
    const xs=corpo.quadros.filter(q=>q.p).map(q=>(Math.min(...q.p.map(o=>o[0]))+Math.max(...q.p.map(o=>o[0])))/2/corpo.w).sort((m,n)=>m-n),foco=+Math.max(0,Math.min(1,xs[xs.length>>1]??.5)).toFixed(2);
    const a={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),ex:e.id,quando:Date.now(),r,fotos,loop,foco};
    sessao={url,corpo,id:a.id};
    try{await guardar(a);for(const o of await todas())if(o.ex===a.ex&&o.id!==a.id&&o.loop){delete o.loop;await guardar(o)}navigator.storage?.persist?.()}catch(x){console.error(x);avisar('Avaliação pronta, mas não consegui salvar neste aparelho')}
    telaResultado(a);
  }catch(x){if(!parou()){console.error(x);mostrar(`${cabeca('Não deu para analisar')}<div class="corpo"><p class="alerta">${esc(x.message||x)}</p><button class="pri" data-ex="${e.id}">Tentar de novo</button></div>`,'avaliar')}}
  finally{trava?.release?.().catch(()=>{})}
}
function telaResultado(a){
  const e=porId(a.ex),r=a.r,cor=ordemCorrecao(r.criterios),bons=r.criterios.filter(c=>c.nivel==='bom'&&c.id!=='total').sort((x,y)=>y.peso-x.peso),sem=r.criterios.filter(c=>c.nivel==='semdado'),vivo=sessao?.id===a.id,baixa=r.confianca==='baixa';
  const p=cor[0],aperte=APERTE[e.id]&&Number.isFinite(r.resumo.pausa)&&r.resumo.pausa<.3?APERTE[e.id]:'';
  const midia=vivo?`<video id="vd" class="fundo" src="${sessao.url}" poster="${a.fotos.inicio}" preload="auto" playsinline muted loop autoplay ${foco(a)}></video><canvas id="cv" class="fundo" ${foco(a)}></canvas>`:`<img class="fundo" src="${a.fotos.pico}" alt="Você no ponto final do movimento" ${foco(a)}>${a.loop?`<canvas id="cv" class="fundo" ${foco(a)}></canvas>`:''}`;
  mostrar(`<section class="palco">${midia}<div class="sombra"></div>${reguaEmPe(r.nota)}<p class="nota grande" style="top:calc(var(--rt) + var(--rh)*${(1-Math.max(8,Math.min(94,r.nota))/100).toFixed(3)})"><span class="so-leitor">Nota </span>${r.nota}</p>
  <div class="acoes"><button class="volta" data-ir="avaliar">Exercícios</button>${vivo||a.loop?'<button id="tocar">Pausar</button><button id="cheio">Ver sem texto</button>':''}</div>
  <div class="texto"><p class="ex-nome">${e.nome}<span>${data(a.quando)}, ${r.resumo.reps} repetições</span></p>
  ${baixa?'<h1>Grave de novo para confirmar</h1><p>A leitura deste vídeo foi pouco confiável. Não mude nada ainda: ajuste o celular e repita.</p>':p?`<h1>${ordem(e.id,p)}</h1><p>${esc(p.texto)}</p>`:'<h1>Execução no ponto</h1><p>Nada a corrigir nesta série. Repita assim na próxima.</p>'}
  ${ritmo(r,e)}</div></section>
  <div class="corpo escuro">
  <label class="carga"><span>Carga desta série<small>Opcional. Deixa a comparação justa.</small></span><span class="campo"><input id="carga" inputmode="decimal" autocomplete="off" maxlength="6" value="${temCarga(a)?String(a.carga).replace('.',','):''}">kg</span></label>
  ${e.conferido?'':`<p class="alerta">${TESTE}</p>`}
  ${r.avisos.length?`<div class="alerta">${r.avisos.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:''}
  ${(baixa?cor:cor.slice(1)).length?`<h2>${baixa?'O que apareceu neste vídeo':'Depois, melhore também'}</h2><ol class="passos">${(baixa?cor:cor.slice(1)).map(c=>`<li><b>${ordem(e.id,c)}</b><p>${esc(c.texto)}</p></li>`).join('')}</ol>`:''}
  ${aperte&&!baixa?`<h2>Para contrair melhor</h2><p>${aperte}</p>`:''}
  ${e.alerta?`<h2>Confira suas costas</h2><p>${e.alerta}</p><img class="conferir" src="${a.fotos[e.fotoAlerta||'pico']}" alt="${e.fotoAlerta?'Início':'Ponto mais baixo'} do movimento">`:''}
  ${bons.length?`<h2>Continue assim</h2><ul class="bons">${bons.map(c=>`<li>${esc(c.texto)}</li>`).join('')}</ul>`:''}
  ${sem.length?`<p class="m p">Sem leitura neste vídeo: ${sem.map(c=>c.nome.toLowerCase()).join(', ')}.</p>`:''}
  ${Number.isFinite(r.perdaVel)&&r.perdaVel>=25?`<p class="m p">A fase de força ficou ${r.perdaVel}% mais lenta no fim, sinal normal de cansaço.</p>`:''}
  <button class="pri" data-ex="${e.id}">Gravar nova série</button><button class="larga" data-del="${a.id}">Apagar esta avaliação</button></div>`,'avaliar','escuro');
  $('#carga').onchange=async ev=>{const t=ev.target.value.trim(),v=Math.round(parseFloat(t.replace(',','.'))*10)/10;
    if(t&&!(/^\d+([.,]\d+)?$/.test(t)&&v>0&&v<1000)){avisar('Digite a carga em kg, só o número');return}
    if(t)a.carga=v;else delete a.carga;try{await guardar(a);avisar(t?'Carga salva':'Carga removida')}catch(x){erro(x)}};
  const palco=$('.palco'),bt=$('#tocar'),c=$('#cv');if($('#cheio'))$('#cheio').onclick=ev=>{const s=palco.classList.toggle('cheio');ev.target.textContent=s?'Ver com texto':'Ver sem texto';scrollTo(0,0)};
  const rotulo=t=>{if(bt)bt.textContent=t?'Pausar':'Tocar'};
  const v=$('#vd');if(v){const x=c.getContext('2d'),corpo=sessao.corpo,esc2=Math.min(2,1440/Math.max(corpo.w,corpo.h));let tq=null,tocou=false;c.width=corpo.w*esc2;c.height=corpo.h*esc2; // mesma proporção do vídeo: o recorte da tela é igual nos dois
    v.addEventListener('play',()=>{tocou=true;rotulo(true)});v.addEventListener('pause',()=>rotulo(false));v.play().catch(()=>rotulo(false));bt.onclick=()=>v.paused?v.play():v.pause();
    // No iPhone, currentTime pode ficar parado durante a reprodução: usa a hora do quadro que está mesmo na tela.
    const temQuadro='requestVideoFrameCallback' in v,quadro=(_,m)=>{tq=m.mediaTime;if(v.isConnected)v.requestVideoFrameCallback(quadro)};if(temQuadro)v.requestVideoFrameCallback(quadro);
    const pinta=()=>{if(!v.isConnected)return;x.clearRect(0,0,c.width,c.height);const agora=temQuadro?tq:v.currentTime;if(tocou&&agora!==null){k0=esc2;desenhar(x,quadroEm(corpo,agora),esc2*1.15,r.lado)}requestAnimationFrame(pinta)};pinta()}
  else if(a.loop){let toca=!matchMedia('(prefers-reduced-motion:reduce)').matches,i=0,ult=0;const x=c.getContext('2d'),q=a.loop.q.map(s=>{const m=new Image();m.src=s;return m});rotulo(toca);bt.onclick=()=>rotulo(toca=!toca);
    Promise.all(q.map(m=>m.decode())).then(()=>{if(!c.isConnected)return;c.width=q[0].width;c.height=q[0].height;const pinta=t=>{if(!c.isConnected)return;if(toca&&t-ult>=a.loop.dt*1000){ult=t;x.drawImage(q[i],0,0);i=(i+1)%q.length}requestAnimationFrame(pinta)};requestAnimationFrame(pinta)}).catch(console.warn)}
}

// ---- relatório semanal ----
async function entregar(f){
  if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}}
  const u=URL.createObjectURL(f),l=document.createElement('a');l.href=u;l.download=f.name;l.click();setTimeout(()=>URL.revokeObjectURL(u),60000);return true;
}
async function exportar(tipo,sem,d){
  const nome=`execucao-semana-${new Date(sem-new Date(sem).getTimezoneOffset()*6e4).toISOString().slice(0,10)}`;
  if(tipo==='xlsx')return entregar(new File([gerarXlsx(abasSemana(sem,d))],nome+'.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const c=await imagemSemana(sem,d);return entregar(new File([await new Promise(r=>c.toBlob(r,'image/png'))],nome+'.png',{type:'image/png'}));
}
function abasSemana(sem,d){
  const per=`${data(sem)} a ${data(maisDias(sem,6))}`,cab=l=>l.map(v=>({v,s:S.cab})),r1=v=>Number.isFinite(v)?Math.round(v*10)/10:null;
  const res=[[{v:`Execução: semana de ${per}`,s:S.titulo}],cab(['Exercício','Data','Nota','Confiança','Corrigir (em ordem)','Manter','Sinais de contração (estimativa)','Fase de força (s)','Pausa (s)','Fase de descida ou volta (s)','Carga (kg)','Leitura'])];
  const pts=[cab(['Exercício','Ponto avaliado','Situação','Medida','Unidade','Alvo','O que fazer','Base'])],rep=[cab(['Exercício','Repetição','Fase de força (s)','Pausa (s)','Fase de descida ou volta (s)','Amplitude (° ou % do tronco)'])];
  for(const e of EXERCICIOS){const a=d[e.id];if(!a){res.push([e.nome,'Não avaliado nesta semana',null,null,null,null,null,null,null,null,null,null]);continue}
    const r=a.r,c=ordemCorrecao(r.criterios),b=r.criterios.filter(x=>x.nivel==='bom');
    res.push([e.nome,data(a.quando),{v:r.nota,s:S.nota},r.confianca,{v:c.map((x,i)=>`${i+1}. ${x.nome}: ${x.texto}`).join('\n')||'Nada a corrigir',s:c.some(x=>x.nivel==='corrigir')?S.corrigir:c.length?S.atencao:S.bom},{v:b.map(x=>'• '+x.nome).join('\n'),s:S.bom},r.contracao,...['conc','pausa','exc'].map(k=>({v:r1(r.resumo[k]),s:S.num})),temCarga(a)?a.carga:null,e.conferido?'Conferida':'Em teste']);
    for(const x of [...c,...b,...r.criterios.filter(x=>x.nivel==='semdado')])pts.push([e.nome,x.nome,{v:ROT[x.nivel],s:S[x.nivel]??0},x.valor,x.un==='s'?'segundos':x.un==='°'?'graus':x.un.trim(),x.alvo,x.texto,BASE[x.base]]);
    for(const x of r.reps)rep.push([e.nome,x.n,...[x.conc,x.pausa,x.exc].map(v=>({v:r1(v),s:S.num})),Math.round(x.amp)]);
  }
  return [{nome:'Resumo',cabecalho:2,larguras:[20,13,8,11,62,34,17,12,10,16,11,12],linhas:res},{nome:'Pontos',cabecalho:1,larguras:[20,32,13,10,11,30,60,22],linhas:pts},{nome:'Repetições',cabecalho:1,larguras:[20,11,14,10,18,14],linhas:rep}];
}
async function imagemSemana(sem,d){
  await Promise.all([400,500,600].map(p=>document.fonts.load(`${p} 30px Geist`))).catch(()=>{});
  const W=1080,M=64,c=document.createElement('canvas'),x=c.getContext('2d'),F='Geist,-apple-system,system-ui,sans-serif',ESC='#111',CZ='#5d6066';
  const passo=pinta=>{let y=124;
    const txt=(s,X,larg,tam,cor,peso=400)=>{x.font=`${peso} ${tam}px ${F}`;x.fillStyle=cor;let l='';for(const p of String(s).split(' ')){const n=l?l+' '+p:p;if(l&&x.measureText(n).width>larg){if(pinta)x.fillText(l,X,y);y+=tam*1.32;l=p}else l=n}if(pinta)x.fillText(l,X,y);y+=tam*1.32};
    if(pinta){x.fillStyle='#0f0f10';x.fillRect(0,0,W,236)}
    txt('Execução da semana',M,W-2*M,62,'#fff',500);txt(`${data(sem)} a ${data(maisDias(sem,6))}`,M,W-2*M,30,'#b5b4b0');y=300;
    for(const e of EXERCICIOS){const a=d[e.id];if(!a)continue;const r=a.r,cs=ordemCorrecao(r.criterios);y+=30;
      if(pinta){x.font=`500 92px ${F}`;x.fillStyle=ESC;x.textAlign='right';x.fillText(r.nota,W-M,y+12);x.textAlign='left'}
      txt(e.nome,M,W-2*M-180,46,ESC,500);const inf=[temCarga(a)?kg(a.carga):'',e.conferido?'':'leitura em teste'].filter(Boolean).join(', ');if(inf)txt(inf,M,W-2*M-180,28,CZ);y+=4;
      if(pinta){const L=W-2*M;for(let i=0;i<=50;i++){const g=i%10===0;x.globalAlpha=g?.95:.42;x.fillStyle=ESC;x.fillRect(M+i/50*(L-2),y+(g?0:22),2,g?46:24)}x.globalAlpha=1;x.fillStyle=LAR;x.fillRect(M+r.nota/100*L-5,y-8,10,62)}y+=100;
      if(r.confianca==='baixa'){txt('Leitura pouco confiável: grave de novo antes de mudar algo.',M,W-2*M,28,'#b83a00',600);y+=8}
      if(cs.length)cs.forEach((k,i)=>{txt(`${i+1}. ${ordem(e.id,k)}`,M,W-2*M,34,'#b83a00',600);txt(k.texto,M,W-2*M,28,ESC);y+=12});else txt('Nada a corrigir. Continue assim.',M,W-2*M,34,ESC,500);
      const b=r.criterios.filter(k=>k.nivel==='bom');if(b.length){y+=6;txt('Manter: '+b.map(k=>k.nome.toLowerCase()).join(', ')+'.',M,W-2*M,28,CZ)}
      y+=16;if(pinta){x.fillStyle='#c0c3c7';x.fillRect(M,y,W-2*M,2)}y+=44}
    const f=EXERCICIOS.filter(e=>!d[e.id]);if(f.length)txt(f.length>8?`${f.length} exercícios não avaliados nesta semana.`:'Não avaliados: '+f.map(e=>e.nome).join(', '),M,W-2*M,26,CZ);
    txt('Avaliação feita por vídeo. Diferenças pequenas de nota não significam nada.',M,W-2*M,26,CZ);return y+30};
  c.width=W;c.height=10;const H=Math.ceil(passo(false)),k=Math.min(1,Math.sqrt(16e6/(W*H))); // o iPhone não desenha imagens acima de uns 16,7 milhões de pontos
  c.width=Math.floor(W*k);c.height=Math.floor(H*k);x.scale(k,k);x.fillStyle='#e9eaec';x.fillRect(0,0,W,H);passo(true);return c;
}
const erro=e=>{console.error(e);avisar('Algo deu errado: '+(e?.message||e))};
document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-ir],[data-ex],[data-ver],[data-del]');if(!b)return;const d=b.dataset;
  try{
    if(d.ir){soltar();await TELAS[d.ir]()}else if(d.ex)await telaExercicio(d.ex);
    else if(d.ver){soltar();const a=(await todas()).find(x=>x.id===d.ver);if(a)telaResultado(a)}
    else if(d.del&&confirm('Apagar esta avaliação? Não dá para desfazer.')){await apagar(d.del);soltar();avisar('Avaliação apagada');await TELAS.avaliar()}
  }catch(e){erro(e)}
});
// abertura: some sozinha; no primeiro uso, espera o toque em Começar
const ab=$('#abertura'),entrar=()=>{ab.classList.add('sai');document.body.classList.remove('abrindo');setTimeout(()=>ab.remove(),500)};
TELAS.avaliar().then(async()=>{const novo=!(await todas()).length;ab.onclick=entrar;if(novo)$('#comecar').hidden=false;else setTimeout(entrar,1100)}).catch(e=>{entrar();erro(e)});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(console.warn);
