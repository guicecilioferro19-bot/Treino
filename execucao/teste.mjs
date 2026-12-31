// Confere o motor com movimentos simulados, com ruído, de resposta conhecida.
import {analisar} from './motor.js';
import {porId} from './exercicios.js';
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,g=()=>Math.sqrt(-2*Math.log(rnd()))*Math.cos(6.283*rnd());
const R=Math.PI/180,ease=x=>(1-Math.cos(Math.PI*x))/2;
// posição 0..1 no tempo
function perfil({n,f1,p,f2,d,fps=15,encurta=0}){const o=[];let T=1+n*(f1+p+f2+d)+1;for(let i=0;i<T*fps;i++){let t=i/fps,u=t-1,x=0;if(u>0&&u<n*(f1+p+f2+d)){const k=Math.floor(u/(f1+p+f2+d));u-=k*(f1+p+f2+d);x=u<f1?ease(u/f1):u<f1+p?1:u<f1+p+f2?1-ease((u-f1-p)/f2):0;x*=1-encurta*k/(n-1)}o.push([t,x])}return o}
const base=()=>Array.from({length:33},()=>[0,0,.99]);
const seg=(o,ang,l)=>[o[0]+l*Math.sin(ang*R),o[1]-l*Math.cos(ang*R),.99]; // ang a partir da vertical p/ cima
const corpo={
 extensora:(x,o)=>{const p=base(),q=[300,400,.99],tr=(o.tr||-20)+(o.bal||0)*x;p[24]=p[23]=q;p[12]=p[11]=seg(q,tr,150);const j=seg(q,90,130);p[26]=p[25]=j;const k=o.a+(o.b-o.a)*x;p[28]=p[27]=seg(j,90+k,130);p[13]=p[14]=p[15]=p[16]=seg(q,60,60);return p}, // k = flexão: 90->pé p/ baixo
 lateral:(x,o)=>{const p=base(),y=400-(o.imp||0)*x;p[23]=[330,y,.99];p[24]=[270,y,.99];p[11]=[350,y-150,.99];p[12]=[250,y-150,.99];const e=o.a+(o.b-o.a)*x,d=e-(o.dif||0)*x;p[13]=seg(p[11],180-e,80);p[14]=seg(p[12],180+d,80);p[15]=seg(p[13],180-e-20,70);p[16]=seg(p[14],180+d+20,70);return p},
 triceps:(x,o)=>{const p=base(),q=[300,400,.99],tr=8+(o.bal||0)*x;p[24]=p[23]=q;p[12]=p[11]=seg(q,tr,150);const c=seg(p[12],180-(o.cot||0)*(1-x),85);p[13]=p[14]=c;const f=o.a+(o.b-o.a)*x;p[15]=p[16]=seg(c,180-(o.cot||0)*(1-x)-f,75);p[25]=p[26]=[300,530,.99];p[27]=p[28]=[300,660,.99];return p},
 stiff:(x,o)=>{const p=base(),an=[300,660,.99];const jf=5+(o.j-5)*x;const j=seg(an,jf/2,130),q=seg(j,-jf/2,130);p[27]=p[28]=an;p[25]=p[26]=j;p[23]=p[24]=q;const h=o.a+(o.b-o.a)*x;p[11]=p[12]=seg(q,-jf/2+h,150);p[15]=p[16]=[p[11][0]+(o.lon||0),p[11][1]+140,.99];p[13]=p[14]=[p[11][0],p[11][1]+70,.99];return p}};
let falhas=0;
function caso(nome,ex,tm,o,esp){
  const qs=perfil(tm).map(([t,x])=>({t,p:corpo[ex](x,o).map(q=>[q[0]+g()*2.5,q[1]+g()*2.5,q[2]])}));
  const r=analisar(qs,porId(ex));const m=r.ok?Object.fromEntries(r.criterios.map(c=>[c.id,c])):{};
  const e=[];
  if(!r.ok)e.push(r.motivo);else{
   if(r.reps.length!==tm.n)e.push(`reps ${r.reps.length}≠${tm.n}`);
   const [c,x]=porId(ex).comeca==='descida'?[tm.f2,tm.f1]:[tm.f1,tm.f2];
   for(const [k,v] of [['conc',c],['exc',x],['pausa',tm.p]])if(Math.abs(r.resumo[k]-v)>(/^mao/.test(porId(ex).sinal)?.75:.35))e.push(`${k} ${r.resumo[k].toFixed(2)}≠${v}`);
   for(const [k,v] of Object.entries(esp))if(m[k]?.nivel!==v)e.push(`${k}: ${m[k]?.nivel}(${m[k]?.valor}) esperado ${v}`)}
  if(e.length)falhas++;console.log(e.length?'FALHA':'ok   ',nome,r.ok?`nota ${r.nota} conf ${r.confianca} contr ${r.contracao} conc ${r.resumo.conc.toFixed(2)} exc ${r.resumo.exc.toFixed(2)} pausa ${r.resumo.pausa.toFixed(2)}`:'',e.join(' | '));
}
const T={n:8,f1:1.2,p:.5,f2:2.2,d:.4},Tr={n:10,f1:.6,p:0,f2:.7,d:.1},Tl={n:8,f1:1.2,p:.5,f2:2.2,d:.4,encurta:.45};
caso('extensora boa','extensora',T,{a:95,b:8},{inicio:'bom',fim:'bom',tronco:'bom',exc:'bom',conc:'bom',total:'bom',queda:'bom'});

caso('extensora parcial','extensora',T,{a:62,b:28,bal:22},{inicio:'corrigir',fim:'atencao',tronco:'corrigir'});
caso('extensora largada','extensora',Tr,{a:95,b:8},{exc:'corrigir',total:'corrigir'});
caso('extensora encurta','extensora',Tl,{a:95,b:8},{queda:'corrigir'});
caso('lateral boa','lateral',T,{a:12,b:90},{topo:'bom',baixo:'bom',simetria:'bom',impulso:'bom',cotovelo:'bom'});
caso('lateral alta torta','lateral',T,{a:12,b:125,dif:25,imp:25},{topo:'corrigir',simetria:'corrigir',impulso:'corrigir'});
caso('triceps bom','triceps',T,{a:105,b:8},{inicio:'bom',fim:'bom',braco:'bom',tronco:'bom'});
caso('triceps roubado','triceps',T,{a:105,b:45,cot:40,bal:-20},{fim:'corrigir',braco:'corrigir',tronco:'corrigir'});
caso('stiff bom','stiff',{n:8,f1:2.4,p:.3,f2:1.4,d:.4},{a:4,b:80,j:20,lon:0},{fundo:'bom',joelho:'bom',topo:'bom',exc:'bom'});
caso('stiff agachado','stiff',{n:8,f1:2.4,p:.3,f2:1.4,d:.4},{a:4,b:38,j:65},{fundo:'corrigir',joelho:'corrigir'});

// ---- os outros 24: corpo montado por ângulos (a partir da vertical para cima; de lado, a pessoa olha para a direita). Cada valor é [início, ponto final]
const L=(v,x)=>Array.isArray(v)?v[0]+(v[1]-v[0])*x:v;
corpo.deLado=(x,o)=>{const p=base(),q=[300,400,.99],s=seg(q,L(o.tr??0,x),150),j=seg(q,L(o.coxa??180,x),130),t=seg(j,L(o.canela??180,x),130),c=seg(s,L(o.braco??180,x),85),m=seg(c,L(o.ante??180,x),80),f=seg(t,L(o.pe??90,x),55);
  p[0]=[s[0]+22,s[1]-40,.99];p[7]=p[8]=[s[0],s[1]-42,.99];p[11]=p[12]=s;p[23]=p[24]=q;p[25]=p[26]=j;p[27]=p[28]=t;p[31]=p[32]=f;p[13]=p[14]=c;p[15]=p[16]=m;return p};
corpo.deFrente=(x,o)=>{const p=base(),d=150*Math.tan(L(o.lean??0,x)*R);p[23]=[330,400,.99];p[24]=[270,400,.99];p[11]=[350+d,250,.99];p[12]=[250+d,250,.99];
  const e=L(o.abd??15,x),k=L(o.abdD??o.abd??15,x);p[13]=seg(p[11],180-e,85);p[14]=seg(p[12],180+k,85);p[15]=seg(p[13],180-e-(o.dobra??15),75);p[16]=seg(p[14],180+k+(o.dobra??15),75);
  if(o.maos){const w=L(o.maos,x)/2;p[15]=[300+w,270,.99];p[16]=[300-w,270,.99]}if(o.fora)p[15]=[p[13][0]+L(o.fora,x),p[13][1]+5,.99];
  const w=L(o.joe??60,x)/2;p[25]=[300+w,430,.99];p[26]=[300-w,430,.99];p[27]=[300+w,550,.99];p[28]=[300-w,550,.99];return p};
const D={n:8,f1:2.2,p:.5,f2:1.2,d:.4};
const C24={
 supinc:[{tr:-60,braco:[5,110],ante:0},{fundo:'bom',topo:'bom',punho:'bom'},{tr:-60,braco:[5,75],ante:[0,-8]},{fundo:'corrigir'}],
 supreto:[{tr:-88,braco:[5,110],ante:0},{fundo:'bom',topo:'bom',punho:'bom'},{tr:-88,braco:[78,130],ante:[15,48]},{topo:'corrigir',punho:'corrigir'}],
 remada:[{coxa:80,braco:[90,200],ante:90},{estica:'bom',puxa:'bom',tronco:'bom'},{coxa:80,tr:[25,-12],braco:[110,136],ante:[48,28]},{estica:'corrigir',puxa:'corrigir',tronco:'corrigir'}],
 lowrow:[{coxa:80,braco:[90,200],ante:90},{estica:'bom',puxa:'bom',tronco:'bom'},{coxa:80,tr:[12,-12],braco:[90,205],ante:90},{estica:'bom',tronco:'corrigir'}],
 bayesian:[{braco:200,ante:[200,80]},{estica:'bom',contrai:'bom',atras:'bom',braco:'bom'},{braco:[165,120],ante:[118,36]},{estica:'corrigir',contrai:'corrigir',braco:'corrigir'}],
 frances:[{braco:8,ante:[-97,0]},{inicio:'bom',fim:'bom',braco:'bom'},{braco:[25,-15],ante:[-50,-50]},{inicio:'corrigir',braco:'corrigir'}],
 flexora:[{coxa:85,canela:[100,190]},{dobra:'bom',estica:'bom',tronco:'bom'},{coxa:85,canela:[135,163],tr:[0,-20]},{estica:'corrigir',tronco:'corrigir'}],
 hack:[{tr:-35,coxa:[160,85],canela:[175,190]},{fundo:'bom',topo:'bom',tronco:'bom'},{tr:[-35,-15],coxa:[160,130],canela:[175,190]},{fundo:'corrigir',tronco:'corrigir'}],
 leg:[{tr:-50,coxa:[50,10],canela:[65,110]},{fundo:'bom',topo:'bom',tronco:'bom'},{tr:-50,coxa:[50,35],canela:[65,95]},{fundo:'corrigir'}],
 afundo:[{tr:10,coxa:[165,92],canela:[180,185]},{fundo:'bom',topo:'bom',inclina:'bom'},{tr:[10,52],coxa:[165,130],canela:[180,185]},{fundo:'corrigir',inclina:'corrigir'}],
 pantsent:[{coxa:88,pe:[72,112]},{amplitude:'bom',joelho:'bom'},{coxa:88,pe:[87,101]},{amplitude:'corrigir'}],
 pantpe:[{pe:[72,112]},{amplitude:'bom',joelho:'bom'},{coxa:[178,155],canela:[182,205],pe:[82,135]},{joelho:'corrigir'}],
 facepull:[{braco:[90,-90],ante:90},{estica:'bom',puxa:'bom',cotovelo:'bom'},{braco:[90,200],ante:[90,45]},{cotovelo:'corrigir'}],
 scott:[{tr:15,braco:135,ante:[120,18]},{estica:'bom',contrai:'bom',braco:'bom'},{tr:15,braco:135,ante:[82,43]},{estica:'corrigir'}],
 terra:[{tr:[45,5],coxa:[140,177],canela:[200,182],braco:180,ante:180},{topo:'bom',joelho:'bom',barra:'bom'},{tr:[75,25],coxa:[170,172],canela:[180,180],braco:[150,180],ante:[150,180]},{topo:'corrigir',joelho:'corrigir'}],
 pallof:[{braco:[160,90],ante:[10,90]},{estica:'bom',volta:'bom',tronco:'bom'},{braco:[160,140],ante:[0,38],tr:[0,18]},{estica:'corrigir',tronco:'corrigir'}],
 voador:[{maos:[420,45]},{fecha:'bom',abre:'bom',simetria:'bom'},{maos:[215,135]},{fecha:'corrigir',abre:'corrigir'}],
 puxada:[{abd:[158,50]},{alto:'bom',baixo:'bom',simetria:'bom',lateral:'bom'},{abd:[115,80],abdD:[115,52],lean:[0,18]},{alto:'corrigir',simetria:'corrigir',lateral:'corrigir'}],
 barrafixa:[{abd:[158,50]},{alto:'bom',baixo:'bom'},{abd:[158,95]},{alto:'bom',baixo:'corrigir'}],
 desenv:[{abd:[78,162]},{topo:'bom',baixo:'bom'},{abd:[78,122]},{topo:'corrigir'}],
 latpolia:[{abd:[8,90],abdD:15},{topo:'bom',baixo:'bom',cotovelo:'bom',lateral:'bom'},{abd:15,abdD:[10,125],lean:[0,-18]},{topo:'corrigir',lateral:'corrigir'}],
 manguito:[{abd:12,fora:[-60,62]},{abre:'bom',volta:'bom',colado:'bom'},{abd:45,fora:[-50,8]},{abre:'corrigir',colado:'corrigir'}],
 abdutora:[{joe:[60,195]},{abre:'bom',fecha:'bom',simetria:'bom'},{joe:[62,108]},{abre:'corrigir'}],
 adutora:[{joe:[195,55]},{abre:'bom',fecha:'bom'},{joe:[185,125]},{fecha:'corrigir'}]};
for(const [ex,[b,eb,r,er]] of Object.entries(C24)){const e=porId(ex),g=e.vista==='lado'?'deLado':'deFrente',t=e.comeca==='descida'?D:T;corpo[ex]=corpo[g];caso(ex+' bom',ex,t,b,{...eb,exc:'bom',conc:'bom'});caso(ex+' ruim',ex,t,r,er)}
for(const e of (await import('./exercicios.js')).EXERCICIOS)if(!corpo[e.id]){falhas++;console.log('sem teste',e.id)}
console.log('falhas',falhas);
process.exit(falhas?1:0);
