import {analisar,ordemCorrecao,calcularNota,julgar,VERSAO_NOTA,P} from './motor.js';
import {EXERCICIOS,FONTES,porId} from './exercicios.js';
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
  if(a.r.vNota===VERSAO_NOTA)return a;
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
  for(const [a,b] of OSSOS){if(!so(a)||!so(b)||p[a][2]<.5||p[b][2]<.5)continue;for(const [cor,l] of [['#04140a',7],['#3dff74',3.5]]){x.strokeStyle=cor;x.lineWidth=l*k;x.beginPath();x.moveTo(p[a][0]*k0,p[a][1]*k0);x.lineTo(p[b][0]*k0,p[b][1]*k0);x.stroke()}}
  for(const i of Object.values(P)){if(i<11||!so(i)||p[i][2]<.5)continue;x.fillStyle='#fff';x.beginPath();x.arc(p[i][0]*k0,p[i][1]*k0,4.5*k,0,7);x.fill()}
}
let k0=1; // escala dos pontos para a tela onde se desenha
async function foto(v,corpo,t,lado){
  await irParaQuadro(v,t+.008);const c=document.createElement('canvas'),e=Math.min(1,640/Math.max(corpo.w,corpo.h));c.width=corpo.w*e;c.height=corpo.h*e;const x=c.getContext('2d');
  x.drawImage(v,0,0,c.width,c.height);k0=e;desenhar(x,quadroEm(corpo,t),1,lado);return c.toDataURL('image/jpeg',.72);
}
const quadroEm=(corpo,t)=>corpo.quadros[Math.max(0,Math.min(corpo.quadros.length-1,Math.round(t*FPS)))]?.p;

// ---- telas ----
let sessao=null,tarefa=0; // sessao: vídeo aberto agora (não é salvo)
function mostrar(html,aba){tela.innerHTML=html;scrollTo(0,0);document.querySelectorAll('nav button').forEach(b=>b.dataset.ir===aba?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))}
function soltar(){tarefa++;if(sessao){URL.revokeObjectURL(sessao.url);sessao=null}}
const inicioSemana=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-(x.getDay()+6)%7);return x.getTime()};
const maisDias=(s,n)=>{const x=new Date(s);x.setDate(x.getDate()+n);return x.getTime()};
const TELAS={
  async avaliar(){
    const l=await todas(),ult=Object.fromEntries(l.map(a=>[a.ex,a])),sem=inicioSemana(Date.now());
    mostrar(`<h1>Avaliar execução</h1><p class="m">Escolha o exercício. O app diz onde pôr a câmera, e você envia o vídeo da série.</p>
    ${EXERCICIOS.map(e=>{const a=ult[e.id];return `<button class="ex" data-ex="${e.id}"><span><b>${e.nome}</b><br><small class="m">${e.tipo} · ${e.musculo}${a?` · ${a.quando>=sem?'feito nesta semana':'última em '+data(a.quando)}`:''}</small></span>${a?`<span class="nota">${a.r.nota}</span>`:'<span class="m">›</span>'}</button>`}).join('')}
    <p class="m p">Versão piloto: 4 exercícios, para conferir se a medição é confiável antes de incluir os outros.</p>`,'avaliar');
  },
  async semana(sem=inicioSemana(Date.now())){
    const l=await todas(),d=daSemana(l,sem),semanas=[...new Set([inicioSemana(Date.now()),...l.map(a=>inicioSemana(a.quando))])].sort((a,b)=>b-a);
    const tem=EXERCICIOS.filter(e=>d[e.id]),falta=EXERCICIOS.filter(e=>!d[e.id]);
    mostrar(`<h1>Relatório da semana</h1><label class="m p">Semana<select id="sem">${semanas.map(s=>`<option value="${s}" ${s===sem?'selected':''}>${data(s)} a ${data(maisDias(s,6))}</option>`).join('')}</select></label>
    <p>${tem.length} de ${EXERCICIOS.length} exercícios avaliados.${falta.length&&tem.length?` Faltam: ${falta.map(e=>e.nome).join(', ')}.`:''}</p>
    ${tem.length?`<button class="pri" data-rel="png">Relatório em imagem</button><button class="larga" data-rel="xlsx">Planilha (.xlsx)</button><p class="m p">No iPhone, a imagem abre direto nas Fotos. A planilha é melhor no computador.</p>`:'<div class="card">Nenhuma avaliação nesta semana. Comece pela aba Avaliar.</div>'}
    ${tem.map(e=>{const r=d[e.id].r,c=ordemCorrecao(r.criterios);return `<div class="card"><div class="cab ex" style="padding:0;margin:0;"><h3>${e.nome}</h3><span class="nota">${r.nota}</span></div>${r.confianca==='baixa'?'<p class="atencao"><b>Leitura pouco confiável: grave de novo antes de mudar algo.</b></p>':''}
      ${c.length?`<p><b>Corrigir, em ordem</b></p><ol>${c.map(x=>`<li><b class="${x.nivel}">${x.nome}:</b> ${esc(x.texto)}</li>`).join('')}</ol>`:'<p class="bom">Nada a corrigir.</p>'}
      <p><b>Manter</b></p><p class="m">${r.criterios.filter(x=>x.nivel==='bom').map(x=>x.nome).join(', ')||'Nenhum ponto ainda.'}</p><button data-ver="${d[e.id].id}">Ver avaliação</button></div>`}).join('')}`,'semana');
    $('#sem').onchange=ev=>TELAS.semana(+ev.target.value);
    tela.querySelectorAll('[data-rel]').forEach(b=>b.onclick=()=>exportar(b.dataset.rel,sem,d).catch(erro));
  },
  async evolucao(id,a1,a2){
    const l=await todas(),com=EXERCICIOS.filter(e=>l.some(a=>a.ex===e.id));
    if(!com.length)return mostrar('<h1>Evolução</h1><div class="card">Quando você avaliar o mesmo exercício duas vezes, a comparação aparece aqui.</div>','evolucao');
    id=id||com.find(e=>l.filter(a=>a.ex===e.id).length>1)?.id||com[0].id;const h=l.filter(a=>a.ex===id),A=h.find(a=>a.id===a1)||h[0],B=h.find(a=>a.id===a2)||h.at(-1);
    const sel=(nome,x)=>`<label class="m p">${nome}<select data-cmp>${h.map(a=>`<option value="${a.id}" ${a===x?'selected':''}>${data(a.quando)} · nota ${a.r.nota}</option>`).join('')}</select></label>`;
    let corpo='<div class="card">Só há uma avaliação deste exercício. Grave de novo daqui a algumas semanas para comparar.</div>';
    if(h.length>1){
      corpo=`<div class="linha">${sel('Antes',A)}${sel('Depois',B)}</div><div class="card topo"><span class="nota">${A.r.nota} → ${B.r.nota}</span><span class="m p">Nota geral${Math.abs(A.r.nota-B.r.nota)<5?'<br>Diferença pequena: conta como igual':''}</span></div>
      ${A.r.confianca==='baixa'||B.r.confianca==='baixa'?'<div class="card alerta p">Uma das avaliações tem confiança baixa. Compare com cuidado.</div>':''}
      <div class="fotos">${[A,B].map((a,i)=>`<figure><img src="${a.fotos.pico}" alt="${i?'Depois':'Antes'}, no ponto final do movimento"><figcaption>${i?'Depois':'Antes'} · ${data(a.quando)}</figcaption></figure>`).join('')}</div>
      <h2>Ponto a ponto</h2><div class="card">${B.r.criterios.map(c=>{const o=A.r.criterios.find(x=>x.id===c.id),m=mudou(o,c);return `<div class="crit"><div class="cab"><b>${c.nome}</b><span class="sel ${m[1]}">${m[0]}</span></div><span class="m p">${o?val(o):'–'} → ${val(c)}${c.alvo?` · alvo: ${c.alvo}`:''}</span></div>`}).join('')}</div>
      <p class="m p">Diferenças menores que a margem de erro da câmera aparecem como “igual”. Grave sempre da mesma posição e com carga parecida.</p>`}
    mostrar(`<h1>Evolução</h1><label class="m p">Exercício<select id="exs">${com.map(e=>`<option value="${e.id}" ${e.id===id?'selected':''}>${e.nome}</option>`).join('')}</select></label>${corpo}`,'evolucao');
    $('#exs').onchange=e=>TELAS.evolucao(e.target.value);const c=tela.querySelectorAll('[data-cmp]');c.forEach(s=>s.onchange=()=>TELAS.evolucao(id,c[0].value,c[1].value));
  },
  async sobre(){
    const l=await todas();
    mostrar(`<h1>Sobre a avaliação</h1><div class="card"><h3>O que o app mede</h3><p>Ângulos das articulações, tempo de cada fase, regularidade e movimentos de compensação, a partir do vídeo.</p><h3 style="margin-top:12px">O que ele não mede</h3><p>A contração do músculo. Isso exige sensores na pele. O app mostra só sinais indiretos, como amplitude, pausa e controle.</p><p>Ele também não vê a curvatura da coluna e não substitui um profissional de educação física. Se sentir dor, pare e procure avaliação.</p></div>
    <div class="card"><h3>Margem de erro</h3><p>A leitura por vídeo erra em média uns 7 a 10 graus. Por isso as faixas são folgadas. Nota e limites sem estudo direto estão marcados como “critério do app”.</p></div>
    <div class="card"><h3>Privacidade</h3><p>O vídeo é analisado no aparelho e não é salvo nem enviado. Ficam guardadas só as medidas e duas fotos por avaliação.</p></div>
    <h2>Seus dados</h2><p class="m p">${l.length} ${l.length===1?'avaliação guardada':'avaliações guardadas'} neste aparelho. Faça um backup de vez em quando.</p><button class="larga" id="bkp" ${l.length?'':'disabled'}>Salvar backup</button><label class="botao larga">Restaurar backup<input id="rst" type="file" accept=".json,application/json" hidden></label>
    <h2>Fontes</h2><p class="m p">Consultadas pelos resumos e trechos publicados, não pelos textos completos.</p><div class="card">${Object.values(FONTES).map(f=>`<div class="crit"><a href="${f.u}" target="_blank" rel="noopener noreferrer">${esc(f.t)}</a><p class="p m">${esc(f.d)}</p></div>`).join('')}</div>`,'sobre');
    $('#bkp').onclick=()=>entregar(new File([JSON.stringify({app:'execucao',v:1,analises:l})],`execucao-backup-${new Date().toISOString().slice(0,10)}.json`,{type:'application/json'})).catch(erro);
    $('#rst').onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(j.app!=='execucao'||!Array.isArray(j.analises))throw 0;const ok=j.analises.filter(valida);for(const a of ok)await guardar(a);avisar(`${ok.length} avaliações restauradas`);TELAS.sobre()}catch{avisar('Este arquivo não é um backup do Execução')}};
  }
};
// só aceita do backup o que tem o formato esperado
const foto64=s=>typeof s==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
const valida=a=>a&&/^[a-z0-9-]+$/i.test(a.id)&&porId(a.ex)&&Number.isFinite(a.quando)&&Number.isFinite(a.r?.nota)&&Number.isFinite(a.r.resumo?.reps)&&['baixa','média','alta'].includes(a.r.confianca)&&Array.isArray(a.r.reps)&&Array.isArray(a.r.avisos)&&Array.isArray(a.r.criterios)&&a.r.criterios.every(c=>ROT[c.nivel]&&!/[<>&"]/.test(`${c.nome}${c.un}${c.alvo??''}${c.base??''}`)&&(c.valor===null||Number.isFinite(c.valor)))&&foto64(a.fotos?.inicio)&&foto64(a.fotos?.pico)&&['fortes','médios','fracos','sem dado'].includes(a.r.contracao);
const daSemana=(l,s)=>{const f=maisDias(s,7),o={};for(const a of l)if(a.quando>=s&&a.quando<f)o[a.ex]=a;return o};
const G={corrigir:0,atencao:1,bom:2};
function mudou(o,c){if(!o||o.valor===null||c.valor===null)return['Sem comparação','semdado'];const d=Math.abs(o.valor-c.valor);if(d<(c.margem??0))return['Igual','semdado'];if(G[c.nivel]>G[o.nivel])return['Melhorou','bom'];if(G[c.nivel]<G[o.nivel])return['Piorou','corrigir'];return['Mudou, mesma faixa','semdado']}

function telaExercicio(id){
  soltar();const e=porId(id),c=e.camera;
  mostrar(`<button class="volta" data-ir="avaliar">‹ Exercícios</button><h1>${e.nome}</h1><p class="m">${e.tipo} · ${e.musculo}</p>
  <div class="card"><h3>Onde pôr a câmera</h3>${desenhoCamera(e.vista)}<dl><dt>Posição</dt><dd>${c.lado}</dd><dt>Altura</dt><dd>${c.altura}</dd><dt>Distância</dt><dd>${c.distancia}</dd><dt>No quadro</dt><dd>${c.quadro}</dd></dl></div>
  <div class="card"><h3>Antes de gravar</h3><ul><li>Celular apoiado, sem mexer.</li><li>Uma série de 6 a 12 repetições, até ${MAXSEG} segundos.</li><li>Vídeo normal, sem câmera lenta.</li><li>Roupa que mostre as articulações e só você no quadro.</li></ul></div>
  <label class="botao pri">Gravar ou escolher vídeo<input id="arq" type="file" accept="video/*" hidden></label>
  <div class="card"><h3>Pontos-chave do exercício</h3><ul>${e.dicas.map(d=>`<li>${d}</li>`).join('')}</ul><p class="m p"><b>O app não avalia:</b> ${e.naoVe.join('; ')}.</p></div>`,'avaliar');
  $('#arq').onchange=ev=>ev.target.files[0]&&rodar(e,ev.target.files[0]);
}
const desenhoCamera=v=>`<svg viewBox="0 0 300 110" role="img" aria-label="Visto de cima: câmera ${v==='lado'?'ao lado':'na frente'} de você" style="width:100%;max-width:360px;display:block;margin:6px auto 12px"><g fill="none" stroke="#3dff74" stroke-width="2"><rect x="24" y="38" width="16" height="30" rx="3"/><path d="M44 53 L205 22 M44 53 L205 84" stroke-dasharray="5 5" stroke="#3b5a45"/></g><g fill="#eef6f0"><ellipse cx="235" cy="53" rx="${v==='lado'?26:12}" ry="${v==='lado'?12:26}"/><circle cx="235" cy="53" r="9" fill="#93a599"/><path d="${v==='lado'?'M235 28 l-7 9 h14z':'M208 53 l10 -7 v14z'}" fill="#3dff74"/></g><text x="32" y="86" fill="#93a599" font-size="12" text-anchor="middle">câmera</text><text x="235" y="100" fill="#93a599" font-size="12" text-anchor="middle">você, visto de cima</text></svg>`;

async function rodar(e,arquivo){
  soltar();const minha=tarefa,url=URL.createObjectURL(arquivo);sessao={url};const parou=()=>tarefa!==minha;
  mostrar(`<h1>Analisando</h1><p id="et">Abrindo o vídeo…</p><progress id="pg" max="1" value="0" aria-label="Progresso da análise"></progress><p class="m p">Mantenha esta tela aberta. A primeira vez demora mais, porque o app baixa o leitor de movimento.</p><button class="larga" data-ex="${e.id}">Cancelar</button>`,'avaliar');
  let trava;try{trava=await navigator.wakeLock?.request('screen')}catch{}
  try{
    const v=await abrirVideo(url);if(parou())return;
    if(v.duration>MAXSEG)throw new Error(`O vídeo tem ${Math.round(v.duration)} segundos. Corte para até ${MAXSEG}, só com a série.`);
    $('#et').textContent='Preparando o leitor de movimento…';await carregarDetector();if(parou())return;
    $('#et').textContent='Lendo o movimento quadro a quadro…';
    const corpo=await lerCorpo(v,p=>{const g=$('#pg');if(g&&!parou())g.value=p},parou);if(!corpo||parou())return;
    const r=analisar(corpo.quadros,e);
    if(!r.ok){mostrar(`<button class="volta" data-ex="${e.id}">‹ ${e.nome}</button><h1>Não deu para avaliar</h1><div class="card alerta">${esc(r.motivo)}</div><p class="m">Prefiro não dar nota a dar uma nota errada.</p><button class="pri" data-ex="${e.id}">Tentar outro vídeo</button>`,'avaliar');return}
    // repetição mais próxima da amplitude típica
    const rep=[...r.reps].sort((a,b)=>Math.abs(a.amp-r.resumo.amp)-Math.abs(b.amp-r.resumo.amp))[0];
    const fotos={inicio:await foto(v,corpo,rep.tIni,r.lado),pico:await foto(v,corpo,rep.tPico,r.lado)};if(parou())return;
    const a={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),ex:e.id,quando:Date.now(),r,fotos};
    sessao={url,corpo,id:a.id};
    try{await guardar(a);navigator.storage?.persist?.()}catch(x){console.error(x);avisar('Avaliação pronta, mas não consegui salvar neste aparelho')}
    telaResultado(a);
  }catch(x){if(!parou()){console.error(x);mostrar(`<h1>Não deu para analisar</h1><div class="card alerta">${esc(x.message||x)}</div><button class="pri" data-ex="${e.id}">Tentar de novo</button>`,'avaliar')}}
  finally{trava?.release?.().catch(()=>{})}
}
function telaResultado(a){
  const e=porId(a.ex),r=a.r,cor=ordemCorrecao(r.criterios),manter=r.criterios.filter(c=>c.nivel==='bom'),sem=r.criterios.filter(c=>c.nivel==='semdado'),desc=e.comeca==='descida';
  const item=(c,i)=>`<div class="crit"><div class="cab"><b>${i?i+'. ':''}${c.nome}</b><span class="sel ${c.nivel}">${ROT[c.nivel]} · ${val(c)}</span></div><p>${esc(c.texto)}</p>${c.limite?'<p class="p m">No limite: a diferença para a faixa ideal é menor que o erro da câmera.</p>':''}<small class="m">Alvo: ${c.alvo} · ${BASE[c.base]}</small></div>`;
  mostrar(`<button class="volta" data-ex="${e.id}">‹ ${e.nome}</button><h1>${e.nome}</h1><p class="m">${data(a.quando)} · ${r.resumo.reps} repetições</p>
  <div class="card topo"><span class="nota">${r.nota}</span><div><b>de 100</b><br><span class="p">Confiança da leitura: <b>${r.confianca}</b></span><br><span class="p">Sinais de contração: <b>${r.contracao}</b> <span class="m">(estimativa)</span></span></div></div>
  ${r.avisos.length?`<div class="card alerta p">${r.avisos.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:''}${e.alerta?`<div class="card alerta p">${e.alerta}</div>`:''}
  ${r.confianca==='baixa'?'<div class="card alerta"><b>Leitura pouco confiável.</b> Não mude sua execução com base neste vídeo. Ajuste a câmera e grave de novo.</div>':''}
  <h2>Corrigir, em ordem de prioridade</h2><div class="card">${cor.length?cor.map((c,i)=>item(c,i+1)).join(''):'Nada a corrigir nesta série.'}</div>
  <h2>Manter</h2><div class="card">${manter.length?manter.map(c=>item(c)).join(''):'Nenhum ponto na faixa ideal ainda.'}</div>
  ${sem.length?`<p class="m p">Sem leitura neste vídeo: ${sem.map(c=>c.nome).join(', ')}.</p>`:''}
  <h2>Imagens</h2>${sessao?.id===a.id?`<div class="player"><video id="vd" src="${sessao.url}" poster="${a.fotos.inicio}" preload="auto" playsinline muted loop controls></video><canvas id="cv"></canvas></div><p class="m p">O vídeo só fica disponível agora: ele não é salvo.</p>`:''}
  <div class="fotos"><figure><img src="${a.fotos.inicio}" alt="Posição inicial"><figcaption>Início</figcaption></figure><figure><img src="${a.fotos.pico}" alt="Final do movimento"><figcaption>${desc?'Ponto mais baixo':'Final do movimento'}</figcaption></figure></div>
  <h2>Repetição por repetição</h2><div class="card"><table><thead><tr><th>Nº</th><th>${desc?'Descida':'Força'}</th><th>Pausa</th><th>${desc?'Subida':'Volta'}</th><th>Amplitude</th></tr></thead><tbody>${r.reps.map(x=>`<tr><td>${+x.n}</td><td>${num(desc?x.exc:x.conc,1)} s</td><td>${num(x.pausa,1)} s</td><td>${num(desc?x.conc:x.exc,1)} s</td><td>${num(x.amp)}°</td></tr>`).join('')}</tbody></table>
  ${Number.isFinite(r.perdaVel)&&r.perdaVel>=25?`<p class="m p">A fase de força ficou ${r.perdaVel}% mais lenta no fim, sinal normal de cansaço.</p>`:''}</div>
  <button class="larga" data-del="${a.id}">Apagar esta avaliação</button>`,'avaliar');
  const v=$('#vd');if(v){const c=$('#cv'),x=c.getContext('2d'),corpo=sessao.corpo;let vivo=true,tq=null,tocou=false;v.addEventListener('play',()=>{tocou=true}); // a capa já traz o esqueleto desenhado
    // No iPhone, currentTime pode ficar parado durante a reprodução: usa a hora do quadro que está mesmo na tela.
    const temQuadro='requestVideoFrameCallback' in v,quadro=(_,m)=>{tq=m.mediaTime;if(v.isConnected)v.requestVideoFrameCallback(quadro)};if(temQuadro)v.requestVideoFrameCallback(quadro);
    const pinta=()=>{if(!v.isConnected){vivo=false;return}const w=v.clientWidth,h=v.clientHeight,d=devicePixelRatio||1;if(c.width!==w*d||c.height!==h*d){c.width=w*d;c.height=h*d}
      const e=Math.min(w/corpo.w,h/corpo.h)*d;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.translate((c.width-corpo.w*e)/2,(c.height-corpo.h*e)/2);k0=e;const agora=temQuadro?tq:v.currentTime;if(tocou&&agora!==null)desenhar(x,quadroEm(corpo,agora),d*.8,r.lado);if(vivo)requestAnimationFrame(pinta)};pinta()}
}

// ---- relatório semanal ----
async function entregar(f){
  if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
  const u=URL.createObjectURL(f),l=document.createElement('a');l.href=u;l.download=f.name;l.click();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
async function exportar(tipo,sem,d){
  const nome=`execucao-semana-${new Date(sem-new Date(sem).getTimezoneOffset()*6e4).toISOString().slice(0,10)}`;
  if(tipo==='xlsx')return entregar(new File([gerarXlsx(abasSemana(sem,d))],nome+'.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const c=imagemSemana(sem,d);return entregar(new File([await new Promise(r=>c.toBlob(r,'image/png'))],nome+'.png',{type:'image/png'}));
}
function abasSemana(sem,d){
  const per=`${data(sem)} a ${data(maisDias(sem,6))}`,cab=l=>l.map(v=>({v,s:S.cab})),r1=v=>Number.isFinite(v)?Math.round(v*10)/10:null;
  const res=[[{v:`Execução: semana de ${per}`,s:S.titulo}],cab(['Exercício','Data','Nota','Confiança','Corrigir (em ordem)','Manter','Sinais de contração (estimativa)','Fase de força (s)','Pausa (s)','Fase de descida ou volta (s)'])];
  const pts=[cab(['Exercício','Ponto avaliado','Situação','Medida','Unidade','Alvo','O que fazer','Base'])],rep=[cab(['Exercício','Repetição','Fase de força (s)','Pausa (s)','Fase de descida ou volta (s)','Amplitude (°)'])];
  for(const e of EXERCICIOS){const a=d[e.id];if(!a){res.push([e.nome,'Não avaliado nesta semana',null,null,null,null,null,null,null,null]);continue}
    const r=a.r,c=ordemCorrecao(r.criterios),b=r.criterios.filter(x=>x.nivel==='bom');
    res.push([e.nome,data(a.quando),{v:r.nota,s:S.nota},r.confianca,{v:c.map((x,i)=>`${i+1}. ${x.nome}: ${x.texto}`).join('\n')||'Nada a corrigir',s:c.some(x=>x.nivel==='corrigir')?S.corrigir:c.length?S.atencao:S.bom},{v:b.map(x=>'• '+x.nome).join('\n'),s:S.bom},r.contracao,...['conc','pausa','exc'].map(k=>({v:r1(r.resumo[k]),s:S.num}))]);
    for(const x of [...c,...b,...r.criterios.filter(x=>x.nivel==='semdado')])pts.push([e.nome,x.nome,{v:ROT[x.nivel],s:S[x.nivel]??0},x.valor,x.un==='s'?'segundos':x.un==='°'?'graus':x.un.trim(),x.alvo,x.texto,BASE[x.base]]);
    for(const x of r.reps)rep.push([e.nome,x.n,...[x.conc,x.pausa,x.exc].map(v=>({v:r1(v),s:S.num})),Math.round(x.amp)]);
  }
  return [{nome:'Resumo',cabecalho:2,larguras:[20,13,8,11,62,34,17,12,10,16],linhas:res},{nome:'Pontos',cabecalho:1,larguras:[20,32,13,10,11,30,60,22],linhas:pts},{nome:'Repetições',cabecalho:1,larguras:[20,11,14,10,18,14],linhas:rep}];
}
function imagemSemana(sem,d){
  const W=1080,M=56,c=document.createElement('canvas'),x=c.getContext('2d'),F='-apple-system,system-ui,sans-serif',CO={bom:'#6dff96',atencao:'#ffc857',corrigir:'#ff7a6b'};
  const passo=pinta=>{let y=90;
    const txt=(s,X,larg,tam,cor,peso=400)=>{x.font=`${peso} ${tam}px ${F}`;x.fillStyle=cor;let l='';for(const p of String(s).split(' ')){const n=l?l+' '+p:p;if(l&&x.measureText(n).width>larg){if(pinta)x.fillText(l,X,y);y+=tam*1.32;l=p}else l=n}if(pinta)x.fillText(l,X,y);y+=tam*1.32};
    txt('Execução da semana',M,W-2*M,54,'#eef6f0',800);txt(`${data(sem)} a ${data(maisDias(sem,6))}`,M,W-2*M,30,'#93a599');y+=24;
    for(const e of EXERCICIOS){const a=d[e.id];if(!a)continue;const r=a.r,cs=ordemCorrecao(r.criterios),y0=y-10;
      if(pinta){x.fillStyle='#223026';x.fillRect(M,y0-26,W-2*M,2)}y+=34;
      if(pinta){x.font=`800 64px ${F}`;x.fillStyle='#eef6f0';x.textAlign='right';x.fillText(r.nota,W-M,y+14);x.textAlign='left'}
      txt(e.nome,M,W-2*M-160,40,'#eef6f0',700);if(r.confianca==='baixa')txt('Leitura pouco confiável: grave de novo antes de mudar algo.',M,W-2*M-160,26,CO.atencao,700);txt(`Força ${num(r.resumo.conc,1)} s · pausa ${num(r.resumo.pausa,1)} s · volta ${num(r.resumo.exc,1)} s · confiança ${r.confianca}`,M,W-2*M-160,26,'#93a599');y+=16;
      if(cs.length){txt('Corrigir, em ordem',M,W-2*M,28,'#eef6f0',700);cs.forEach((k,i)=>{txt(`${i+1}. ${k.nome} (${val(k)})`,M,W-2*M,28,CO[k.nivel],700);txt(k.texto,M+34,W-2*M-34,28,'#eef6f0');y+=6})}
      const b=r.criterios.filter(k=>k.nivel==='bom');if(b.length){y+=8;txt('Manter',M,W-2*M,28,CO.bom,700);txt(b.map(k=>k.nome).join(' · '),M,W-2*M,28,'#eef6f0')}y+=40}
    const f=EXERCICIOS.filter(e=>!d[e.id]);if(f.length)txt('Não avaliados: '+f.map(e=>e.nome).join(', '),M,W-2*M,26,'#93a599');
    txt('Medidas feitas por vídeo, com erro médio de 7 a 10 graus.',M,W-2*M,24,'#93a599');return y+20};
  c.width=W;c.height=10;c.height=Math.ceil(passo(false));x.fillStyle='#09090a';x.fillRect(0,0,W,c.height);passo(true);return c;
}
const erro=e=>{console.error(e);avisar('Algo deu errado: '+(e?.message||e))};
document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-ir],[data-ex],[data-ver],[data-del]');if(!b)return;const d=b.dataset;
  try{
    if(d.ir){soltar();await TELAS[d.ir]()}else if(d.ex)telaExercicio(d.ex);
    else if(d.ver){soltar();const a=(await todas()).find(x=>x.id===d.ver);if(a)telaResultado(a)}
    else if(d.del&&confirm('Apagar esta avaliação? Não dá para desfazer.')){await apagar(d.del);soltar();avisar('Avaliação apagada');await TELAS.avaliar()}
  }catch(e){erro(e)}
});
TELAS.avaliar().catch(erro);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(console.warn);
