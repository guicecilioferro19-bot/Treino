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
   for(const [k,v] of [['conc',c],['exc',x],['pausa',tm.p]])if(Math.abs(r.resumo[k]-v)>.35)e.push(`${k} ${r.resumo[k].toFixed(2)}≠${v}`);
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
console.log('falhas',falhas);
process.exit(falhas?1:0);
