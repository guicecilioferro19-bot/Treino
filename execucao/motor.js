// Motor de análise: recebe os pontos do corpo quadro a quadro e devolve repetições, medidas e avaliação.
// Não depende da tela nem do navegador, para poder ser testado sozinho.
export const P={orelhaE:7,orelhaD:8,ombroE:11,ombroD:12,cotE:13,cotD:14,punE:15,punD:16,quaE:23,quaD:24,joeE:25,joeD:26,torE:27,torD:28};
const LADO={E:{ombro:11,cot:13,pun:15,qua:23,joe:25,tor:27,pe:31},D:{ombro:12,cot:14,pun:16,qua:24,joe:26,tor:28,pe:32}};
const VIS=.5;
const grau=r=>r*180/Math.PI;
export function angulo(a,b,c){ // ângulo em b, 0 a 180
  const x1=a[0]-b[0],y1=a[1]-b[1],x2=c[0]-b[0],y2=c[1]-b[1];
  return grau(Math.abs(Math.atan2(x1*y2-y1*x2,x1*x2+y1*y2)));
}
// inclinação do segmento de baixo para cima em relação à vertical (com sinal)
const inclin=(baixo,cima)=>grau(Math.atan2(cima[0]-baixo[0],baixo[1]-cima[1]));
const meio=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const mediana=v=>{const s=[...v].sort((a,b)=>a-b),n=s.length;return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):NaN};
export const media=v=>v.length?v.reduce((a,b)=>a+b,0)/v.length:NaN;
const pct=(v,p)=>{const s=[...v].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.max(0,Math.round((s.length-1)*p)))]};

// ---- séries no tempo ----
function preencher(t,v,maxBuraco=.5){ // interpola falhas curtas; falhas longas continuam vazias
  const o=[...v];let i=0;
  while(i<o.length){
    if(Number.isFinite(o[i])){i++;continue}
    let j=i;while(j<o.length&&!Number.isFinite(o[j]))j++;
    if(i>0&&j<o.length&&t[j]-t[i-1]<=maxBuraco)for(let k=i;k<j;k++)o[k]=o[i-1]+(o[j]-o[i-1])*(t[k]-t[i-1])/(t[j]-t[i-1]);
    i=j;
  }
  return o;
}
function suavizar(v){
  const janela=(a,i,r)=>{const w=[];for(let k=Math.max(0,i-r);k<=Math.min(a.length-1,i+r);k++)if(Number.isFinite(a[k]))w.push(a[k]);return w};
  const m=v.map((x,i)=>Number.isFinite(x)?mediana(janela(v,i,1)):NaN);
  return m.map((x,i)=>Number.isFinite(x)?media(janela(m,i,1)):NaN);
}
export const tratar=(t,v)=>suavizar(preencher(t,v));

// Acha as repetições. s sobe da posição inicial até o "pico" e volta.
export function acharReps(t,s,minAmp){
  const ok=s.filter(Number.isFinite);if(ok.length<8)return[];
  const lo=pct(ok,.05),hi=pct(ok,.95),amp=hi-lo;if(amp<minAmp)return[];
  const alto=lo+.62*amp,baixo=lo+.38*amp;
  const n=s.length;
  // picos: trechos acima de "alto", separados por passagens abaixo de "baixo"
  const picos=[];let dentro=null,visto=false;
  for(let i=0;i<n;i++){
    if(!Number.isFinite(s[i])){dentro=null;visto=false;continue}
    if(s[i]<baixo){if(dentro)picos.push({...dentro,fim:i});dentro=null;visto=true}
    else if(s[i]>alto&&visto){if(!dentro)dentro={ini:i,p:i};if(s[i]>s[dentro.p])dentro.p=i}
  }
  const reps=[];
  picos.forEach((k,j)=>{
    const limA=j?picos[j-1].fim:0,limB=j<picos.length-1?picos[j+1].ini:n-1;
    const valeA=argMin(s,limA,k.ini),valeB=argMin(s,k.fim,limB);
    if(valeA<0||valeB<0)return;
    // nível do topo e dos vales pela mediana dos pontos próximos, para o ruído de um quadro não mandar
    const a0=s[k.p]-s[valeA],b0=s[k.p]-s[valeB];
    const nivel=(i1,i2,ref,sinal,amp)=>{const v=[];for(let i=i1;i<=i2;i++)if(Number.isFinite(s[i])&&(ref-s[i])*sinal<=.08*amp)v.push(s[i]);return mediana(v)};
    const topo=nivel(k.ini,k.fim,s[k.p],1,Math.min(a0,b0)),vA=nivel(limA,k.ini,s[valeA],-1,a0),vB=nivel(k.fim,limB,s[valeB],-1,b0);
    const a=topo-vA,b=topo-vB,fA=Math.max(2.5,.05*a),fB=Math.max(2.5,.05*b);
    let ini=k.ini;while(ini>valeA&&s[ini]>vA+fA)ini--;
    let fim=k.fim;while(fim<valeB&&s[fim]>vB+fB)fim++;
    let p1=k.ini;while(p1<k.p&&s[p1]<topo-fA)p1++;
    let p2=k.fim;while(p2>k.p&&s[p2]<topo-fB)p2--;
    // as pontas (5% ou 2,5°) ficam fora do trecho medido; num movimento suave valem mais tempo do que ângulo, então são devolvidas à fase
    const q=(f,x)=>Math.min(.3,.85*Math.acos(1-2*Math.min(.4,f/x))/Math.PI),qA=q(fA,a),qB=q(fB,b);
    // instante exato em que cruza o nível, entre um quadro e o próximo
    const cruza=(i,j,y)=>{const d=s[j]-s[i];return !d||!Number.isFinite(d)?t[i]:t[i]+(t[j]-t[i])*Math.max(0,Math.min(1,(y-s[i])/d))};
    const T0=cruza(ini,Math.min(ini+1,n-1),vA+fA),T1=cruza(Math.max(0,p1-1),p1,topo-fA),T2=cruza(p2,Math.min(p2+1,n-1),topo-fB),T3=cruza(Math.max(0,fim-1),fim,vB+fB);
    const f1=(T1-T0)/(1-2*qA),f2=(T3-T2)/(1-2*qB),pausa=Math.max(0,T2-T1-qA*f1-qB*f2);
    reps.push({ini,p1,pico:k.p,p2,fim,amp:Math.min(a,b),fase1:f1,pausa,fase2:f2,total:f1+pausa+f2});
  });
  const med=mediana(reps.map(r=>r.amp));
  // repetição cortada pelo começo ou pelo fim do vídeo não conta: ela aparece menor do que foi
  const primeiro=s.findIndex(Number.isFinite),ultimo=n-1-[...s].reverse().findIndex(Number.isFinite);
  const cortada=r=>(r.ini<=primeiro+1||r.fim>=ultimo-1)&&r.amp<.88*med;
  return reps.filter(r=>!cortada(r)&&r.amp>=.5*med&&r.amp>=minAmp&&r.total<=20&&r.fase1>0&&r.fase2>0);
}
function argMin(s,a,b){let m=-1;for(let i=a;i<=b;i++)if(Number.isFinite(s[i])&&(m<0||s[i]<s[m]))m=i;return m}

// ---- medidas do corpo por quadro ----
function escolherLado(quadros,usa){
  const nota=l=>media(quadros.map(q=>q.p?Math.min(...usa.map(u=>q.p[LADO[l][u]][2])):0));
  return nota('E')>=nota('D')?'E':'D';
}
const bom=(q,ids)=>q.p&&ids.every(i=>q.p[i][2]>=VIS);

export function medir(quadros,ex){
  const t=quadros.map(q=>q.t),larg=[];
  for(const q of quadros)if(bom(q,[11,12,23,24])){const om=meio(q.p[11],q.p[12]),qu=meio(q.p[23],q.p[24]);larg.push(Math.abs(q.p[11][0]-q.p[12][0])/(dist(om,qu)||1))}
  const abertura=larg.length?mediana(larg):NaN,serie={};
  let lado=null,visivel;
  const add=(nome,ids,f)=>{serie[nome]=tratar(t,quadros.map(q=>bom(q,ids)?f(q.p):NaN))};
  if(ex.vista==='lado'){
    lado=escolherLado(quadros,ex.usa);const L=LADO[lado];
    const ids=ex.usa.map(u=>L[u]);visivel=media(quadros.map(q=>bom(q,ids)?1:0));
    add('joelho',[L.qua,L.joe,L.tor],p=>angulo(p[L.qua],p[L.joe],p[L.tor]));
    add('quadril',[L.ombro,L.qua,L.joe],p=>angulo(p[L.ombro],p[L.qua],p[L.joe]));
    add('cotovelo',[L.ombro,L.cot,L.pun],p=>angulo(p[L.ombro],p[L.cot],p[L.pun]));
    add('tronco',[L.qua,L.ombro],p=>inclin(p[L.qua],p[L.ombro]));
    add('braco',[L.qua,L.ombro,L.cot],p=>{const a=inclin(p[L.cot],p[L.ombro])-inclin(p[L.qua],p[L.ombro]);return ((a+540)%360)-180});
    // distância da mão até a perna, em "troncos"
    add('barra',[L.pun,L.qua,L.joe,L.tor,L.ombro],p=>Math.min(ateSeg(p[L.pun],p[L.qua],p[L.joe]),ateSeg(p[L.pun],p[L.joe],p[L.tor]))/(dist(p[L.ombro],p[L.qua])||1));
    // distâncias em % do tronco: servem quando o braço vem na direção da câmera e o ângulo do cotovelo engana
    const tr=mediana(quadros.filter(q=>bom(q,[L.ombro,L.qua])).map(q=>dist(q.p[L.ombro],q.p[L.qua])))||1;
    add('maoOmbro',[L.pun,L.ombro],p=>100*dist(p[L.pun],p[L.ombro])/tr);
    add('maoAlt',[L.pun,L.ombro],p=>100*(p[L.ombro][1]-p[L.pun][1])/tr);
    add('cotAlt',[L.cot,L.ombro],p=>100*(p[L.ombro][1]-p[L.cot][1])/tr);
    add('antebraco',[L.cot,L.pun],p=>Math.abs(inclin(p[L.cot],p[L.pun])));
    // braço para o alto: medido a partir da linha acima da cabeça, para não saltar de 180° para -180°
    add('bracoAlto',[L.qua,L.ombro,L.cot],p=>{const a=inclin(p[L.ombro],p[L.cot])-inclin(p[L.qua],p[L.ombro]);return ((a+540)%360)-180});
    add('tornozelo',[L.joe,L.tor,L.pe],p=>angulo(p[L.joe],p[L.tor],p[L.pe]));
    // para onde a pessoa olha (nariz contra orelha): cotovelo à frente do tronco é positivo, atrás é negativo
    const or=lado==='E'?P.orelhaE:P.orelhaD,rumo=Math.sign(mediana(quadros.filter(q=>bom(q,[0,or])).map(q=>q.p[0][0]-q.p[or][0])));
    serie.cotFrente=serie.braco.map(x=>rumo?-rumo*x:NaN);
  }else{
    const ids=ex.ve||[11,12,13,14,23,24];visivel=media(quadros.map(q=>bom(q,ids)?1:0));
    // braço contra o eixo do tronco: 90° é braço na horizontal
    const abd=(p,o,c)=>{const om=meio(p[11],p[12]),qu=meio(p[23],p[24]);return angulo([p[o][0]+qu[0]-om[0],p[o][1]+qu[1]-om[1]],p[o],p[c])};
    add('abdE',[11,12,13,23,24],p=>abd(p,11,13));
    add('abdD',[11,12,14,23,24],p=>abd(p,12,14));
    serie.abd=serie.abdE.map((x,i)=>(x+serie.abdD[i])/2);
    add('cotE',[11,13,15],p=>angulo(p[11],p[13],p[15]));
    add('cotD',[12,14,16],p=>angulo(p[12],p[14],p[16]));
    add('lateral',[11,12,23,24],p=>inclin(meio(p[23],p[24]),meio(p[11],p[12])));
    // sobe-e-desce do quadril (impulso das pernas), em % do tronco
    const tr=mediana(quadros.filter(q=>bom(q,ids)).map(q=>dist(meio(q.p[11],q.p[12]),meio(q.p[23],q.p[24]))));
    add('impulso',[23,24],p=>meio(p[23],p[24])[1]/tr*100);
    add('maos',[15,16],p=>100*dist(p[15],p[16])/tr);
    add('maosAlt',[11,12,15,16],p=>100*(meio(p[11],p[12])[1]-meio(p[15],p[16])[1])/tr);
    add('joelhos',[25,26],p=>100*dist(p[25],p[26])/tr);
    // diferença entre os lados, medida a partir do meio do corpo
    const des=(a,b)=>p=>{const c=meio(p[23],p[24])[0];return 100*Math.abs(Math.abs(p[a][0]-c)-Math.abs(p[b][0]-c))/tr};
    add('difMaos',[15,16,23,24],des(15,16));add('difJoelhos',[25,26,23,24],des(25,26));
    // antebraço para fora (positivo) ou cruzando a barriga (negativo)
    const fora=(o,x,c,m)=>p=>100*Math.sign(p[o][0]-p[x][0])*(p[m][0]-p[c][0])/tr;
    add('foraE',[11,12,13,15],fora(11,12,13,15));add('foraD',[11,12,14,16],fora(12,11,14,16));
    if(ex.umBraco){ // um braço por vez: vale o que se mexe mais
      const amp=n=>{const v=serie[n].filter(Number.isFinite);return v.length<8?0:pct(v,.95)-pct(v,.05)},l=amp(ex.umBraco+'E')>=amp(ex.umBraco+'D')?'E':'D';
      serie.abdU=serie['abd'+l];serie.cotU=serie['cot'+l];serie.foraU=serie['fora'+l];
      const B=l==='E'?[11,13,15]:[12,14,16];visivel=media(quadros.map(q=>bom(q,[...ids,...B])?1:0));
    }
  }
  return {t,serie,lado,visivel,abertura,coerencia:coerencia(quadros,ex,lado)};
}
function ateSeg(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],k=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return dist(p,[a[0]+k*dx,a[1]+k*dy])}

// Osso não muda de tamanho: se o comprimento lido varia muito, a leitura errou o lugar da articulação (ex.: anilha na frente).
// Devolve o quanto o pior segmento varia, em proporção (1 = constante).
function coerencia(quadros,ex,lado){
  if(ex.vista!=='lado')return 1; // de frente o braço muda de tamanho aparente ao girar
  const L=LADO[lado],pares=ex.ossos||[['ombro','qua'],['ombro','cot'],['cot','pun'],['qua','joe'],['joe','tor']].filter(([a,b])=>ex.usa.includes(a)&&ex.usa.includes(b));
  return Math.max(...pares.map(([a,b])=>{const v=quadros.filter(q=>bom(q,[L[a],L[b]])).map(q=>dist(q.p[L[a]],q.p[L[b]]));return v.length<8?1:pct(v,.93)/(pct(v,.07)||1)}));
}
const variacao=(s,a,b)=>{const v=s.slice(a,b+1).filter(Number.isFinite);return v.length<3?NaN:pct(v,.95)-pct(v,.05)};
const valorEm=(s,i)=>{const v=s.slice(Math.max(0,i-1),i+2).filter(Number.isFinite);return v.length?mediana(v):NaN};

export const NIVEIS={bom:2,atencao:1,corrigir:0};
export const VERSAO_NOTA=3;
// Pontos de 0 a 100, sem degraus: 100 com folga na faixa ideal, 85 no limite dela, 45 no limite do aceitável, e daí até 0.
// Assim uma oscilação pequena da leitura muda pouco a nota.
export function pontos(v,r){
  const lado=(d,larg)=>{const folga=(r.margem??0)/2; // d: quanto passou do limite ideal (negativo = dentro)
    if(d<=0)return folga?Math.min(100,85+15*-d/folga):100;
    return d<=larg?85-40*d/larg:Math.max(0,45-45*(d-larg)/larg)};
  const p=[];
  if(r.bom[0]!==null)p.push(lado(r.bom[0]-v,r.bom[0]-r.atencao[0]));
  if(r.bom[1]!==null)p.push(lado(v-r.bom[1],r.atencao[1]-r.bom[1]));
  return Math.min(...p);
}
// itens: [{v, regra}]. Um erro importante não se esconde atrás de vários acertos: cada um baixa o teto da nota em até 40 pontos.
export function calcularNota(itens){
  const l=itens.map(i=>({p:pontos(i.v,i.regra),w:i.regra.peso}));
  const teto=100-l.filter(x=>x.w>=3&&x.p<65).reduce((a,x)=>a+40*(65-x.p)/65,0);
  return Math.round(Math.max(0,Math.min(teto,l.reduce((a,x)=>a+x.p*x.w,0)/l.reduce((a,x)=>a+x.w,0))));
}
// Regra de faixa: r.bom e r.atencao são [mín,máx]
export function classificar(v,r){
  if(!Number.isFinite(v))return null;
  const em=f=>v>=(f[0]??-Infinity)&&v<=(f[1]??Infinity);
  return em(r.bom)?'bom':em(r.atencao)?'atencao':'corrigir';
}

// veredito de um critério a partir do valor medido (o mesmo número que aparece na tela)
export function julgar(v,r){
  const nivel=classificar(v,r);if(!nivel)return null;
  return {nivel,texto:typeof r.texto==='function'?r.texto(v,nivel):r.texto[nivel]||r.texto.corrigir,alvo:r.alvo,base:r.base,margem:r.margem,
    limite:nivel==='atencao'&&Math.min(...r.bom.filter(x=>x!==null).map(x=>Math.abs(v-x)))<=(r.margem??0)/2};
}

export function analisar(quadros,ex){
  const m=medir(quadros,ex),{t,serie}=m,avisos=[];
  const falha=msg=>({ok:false,motivo:msg,visivel:m.visivel});
  if(!(m.visivel>=.5))return falha('Não consegui enxergar bem as articulações deste exercício. Confira a posição da câmera, a luz e se nada está tapando o corpo.');
  const s=serie[ex.sinal].map(x=>ex.inverte?180-x:x);
  const reps=acharReps(t,s,ex.minAmp);
  if(reps.length<2)return falha('Encontrei menos de 2 repetições completas. Ou o movimento ficou curto demais, ou o vídeo cortou a série. Grave a série inteira, com a câmera parada e o corpo todo no quadro.');
  // confiança
  let conf=2;
  if(m.visivel<.8){conf--;avisos.push('As articulações sumiram em parte do vídeo, talvez tapadas pela máquina.')}
  if(ex.vista==='lado'&&m.abertura>.45){conf-=m.abertura>.65?2:1;avisos.push('A câmera não parece estar bem de lado. Isso atrapalha a leitura.')}
  if(ex.vista!=='lado'&&m.abertura<.4){conf-=2;avisos.push(`A câmera não parece estar bem de ${ex.vista}. Isso atrapalha a leitura.`)}
  if(m.coerencia>1.45){conf-=m.coerencia>1.7?2:1;avisos.push('O tamanho do corpo lido variou durante o vídeo. Alguma articulação deve ter sido tapada (por anilha ou máquina) e lida no lugar errado.')}
  if(!Number.isFinite(m.abertura))avisos.push('Não deu para conferir o ângulo da câmera neste vídeo.');
  if(reps.length<5)avisos.push(`Só ${reps.length} repetições completas: com 6 ou mais, a avaliação da regularidade fica melhor.`);
  const conc=r=>ex.comeca==='descida'?r.fase2:r.fase1,exc=r=>ex.comeca==='descida'?r.fase1:r.fase2;
  const linhas=reps.map((r,i)=>({n:i+1,...r,conc:conc(r),exc:exc(r),tIni:t[r.ini],tPico:t[r.pico],tFim:t[r.fim]}));
  const med=f=>{const v=linhas.map(f).filter(Number.isFinite);return v.length>=Math.max(2,linhas.length*.5)?mediana(v):NaN};
  const ctx={med,linhas,serie,var:(nome)=>med(r=>variacao(serie[nome],r.ini,r.fim)),em:(nome,onde)=>med(r=>valorEm(serie[nome],r[onde]))};
  // perda de amplitude: duas últimas contra duas primeiras
  const n=linhas.length,k=Math.min(2,Math.floor(n/2));
  ctx.quedaAmp=n>=4?100*(1-media(linhas.slice(-k).map(r=>r.amp))/media(linhas.slice(0,k).map(r=>r.amp))):NaN;
  ctx.perdaVel=n>=4?100*(1-media(linhas.slice(0,k).map(conc2))/media(linhas.slice(-k).map(conc2))):NaN;
  function conc2(r){return r.conc}
  const criterios=[],brutos=[];
  for(const r of ex.regras){
    const bruto=r.valor(ctx),v=+bruto.toFixed(r.casas??0),j=julgar(v,r);
    if(!j){criterios.push({id:r.id,nome:r.nome,un:r.un,peso:r.peso,nivel:'semdado',valor:null});continue}
    brutos.push({v:bruto,regra:r});
    criterios.push({id:r.id,nome:r.nome,un:r.un,peso:r.peso,valor:v,fonte:r.fonte,...j});
  }
  const aval=criterios.filter(c=>c.nivel!=='semdado');
  const nota=calcularNota(brutos);
  if(aval.length<criterios.length){conf=Math.min(conf,1);avisos.push('Alguns pontos não puderam ser medidos neste vídeo e ficaram fora da nota.')}
  // curva do movimento, para o gráfico (0 = início, 100 = ponto final), só no trecho avaliado
  const ca=Math.max(0,linhas[0].ini-8),cb=Math.min(s.length-1,linhas.at(-1).fim+8),cv=s.slice(ca,cb+1),fin=cv.filter(Number.isFinite),cmin=Math.min(...fin),cmax=Math.max(...fin);
  const curva={t0:+t[ca].toFixed(3),dt:+((t[cb]-t[ca])/Math.max(1,cb-ca)).toFixed(4),v:cv.map(x=>Number.isFinite(x)?Math.round(100*(x-cmin)/(cmax-cmin||1)):null)};
  // sinais indiretos de contração
  const sin=ex.contracao(ctx).filter(x=>x!==null),forca=sin.length?sin.filter(Boolean).length/sin.length:NaN;
  return {ok:true,nota,vNota:VERSAO_NOTA,coerencia:+m.coerencia.toFixed(2),confianca:['baixa','média','alta'][Math.max(0,conf)],avisos,lado:m.lado,criterios,curva,
    contracao:!Number.isFinite(forca)?'sem dado':forca>=.75?'fortes':forca>=.5?'médios':'fracos',
    perdaVel:Number.isFinite(ctx.perdaVel)?Math.round(ctx.perdaVel):null,
    resumo:{reps:n,conc:med(r=>r.conc),exc:med(r=>r.exc),pausa:med(r=>r.pausa),total:med(r=>r.total),amp:med(r=>r.amp)},
    reps:linhas.map(r=>({n:r.n,tIni:r.tIni,tPico:r.tPico,tFim:r.tFim,conc:r.conc,exc:r.exc,pausa:r.pausa,amp:r.amp}))};
}
export const ordemCorrecao=cs=>cs.filter(c=>c.nivel==='corrigir'||c.nivel==='atencao').sort((a,b)=>(NIVEIS[a.nivel]-NIVEIS[b.nivel])||(b.peso-a.peso));
