// Fichas dos exercícios. As faixas são folgadas de propósito: a leitura por vídeo erra em torno de 7 a 10 graus.
// base: 'estudo' = apoiado em pesquisa; 'pratica' = orientação técnica de entidades e treinadores; 'app' = critério nosso.
export const FONTES={
  tempo:{t:'Schoenfeld et al., 2015, Sports Medicine: duração da repetição e hipertrofia (meta-análise)',u:'https://pubmed.ncbi.nlm.nih.gov/25601394/',d:'Repetições de 0,5 a 8 s, levadas até a falha, deram crescimento parecido.'},
  tecnica:{t:'Androulakis Korakakis, Wolf, Coleman, Burke, Piñero, Nippard e Schoenfeld, 2024, JFMK: técnica e hipertrofia (revisão)',u:'https://doi.org/10.3390/jfmk9010009',d:'Sugere 2 a 8 s por repetição e amplitude que carregue o músculo alongado. Diz que a pesquisa sobre técnica ainda é limitada.'},
  rom:{t:'Wolf et al., 2023, IJSC: amplitude de movimento (meta-análise)',u:'https://doaj.org/article/99e86b317bec40f5abc2f0008358737e',d:'Pequena vantagem, não conclusiva, para a amplitude completa.'},
  rom2:{t:'Kassiano et al., 2023, JSCR: amplitude e hipertrofia (revisão sistemática)',u:'https://pubmed.ncbi.nlm.nih.gov/36662126/',d:'Treinar com o músculo alongado tende a favorecer quadríceps, bíceps e tríceps.'},
  extensora:{t:'Pedrosa et al., 2022, EJSS: amplitude parcial na extensão de joelho',u:'https://pubmed.ncbi.nlm.nih.gov/33977835/',d:'A parte inicial do movimento (joelho mais dobrado) gerou mais crescimento em algumas regiões do quadríceps.'},
  banco:{t:'Larsen et al., 2025, J Sports Sci: ângulo do quadril na cadeira extensora',u:'https://pubmed.ncbi.nlm.nih.gov/39699974/',d:'Com o encosto mais reclinado, o reto femoral cresceu mais; o vasto lateral cresceu igual.'},
  ombro:{t:'Características de impacto no ombro em praticantes de musculação, 2014, JSCR',u:'https://pubmed.ncbi.nlm.nih.gov/24077379/',d:'Elevações laterais acima de 90° apareceram associadas a sinais de impacto no ombro. É associação, não prova de causa.'},
  ace:{t:'ACE (American Council on Exercise): tríceps na polia',u:'https://www.acefitness.org/resources/everyone/exercise-library/185/triceps-pushdowns/',d:'Cotovelos junto ao tronco, extensão completa sem travar; se o cotovelo avança, as costas ajudam.'},
  rdl:{t:'Estudo comparando variações de levantamento terra, 2018 (PMC6323186)',u:'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6323186/',d:'Descreve o terra romeno com cerca de 15° de joelho dobrado e a barra próxima das pernas.'},
  camera:{t:'Validação do BlazePose, 2026, JMIR (pré-publicação)',u:'https://preprints.jmir.org/preprint/102399',d:'Erro médio de cerca de 7° em movimento, maior quando o joelho dobra muito ou o corpo fica tapado.'}
};
const ritmo=(o={})=>[
  {id:'exc',nome:'Controle da descida',un:'s',casas:1,peso:3,bom:[1.5,5],atencao:[1,6],alvo:'1,5 a 5 s',base:'pratica',fonte:'tecnica',margem:.3,valor:c=>c.med(r=>r.exc),
   texto:(v,n)=>n==='bom'?'Descida controlada.':v>5?'Descida lenta demais: ela cansa sem ganho comprovado. Mire em 2 a 3 segundos.':n==='atencao'?'A volta está um pouco rápida. Conte 2 segundos, segurando a carga até o fim.':'Você larga o peso rápido. Conte 2 segundos na volta, segurando a carga até o fim.',...o.exc},
  {id:'conc',nome:o.nomeConc||'Velocidade da subida',un:'s',casas:1,peso:2,bom:[.4,3],atencao:[.25,4],alvo:'0,4 a 3 s',base:'pratica',fonte:'tempo',margem:.2,valor:c=>c.med(r=>r.conc),
   texto:(v,n)=>n==='bom'?'Fase de força em boa velocidade.':v<.4?'Fase de força muito rápida, possível sinal de impulso. Comece sem tranco e acelere aos poucos.':'Fase de força muito lenta. Se não for de propósito, a carga pode estar alta demais.'},
  {id:'total',nome:'Duração da repetição',un:'s',casas:1,peso:1,bom:[2,8],atencao:[1.5,10],alvo:'2 a 8 s',base:'estudo',fonte:'tecnica',margem:.4,valor:c=>c.med(r=>r.total),
   texto:(v,n)=>n==='bom'?'Duração dentro da faixa recomendada.':v<2?'Repetição curta demais. Desacelere, principalmente a volta.':'Repetição longa demais. Acima de 8 a 10 segundos o ganho tende a cair.'},
  {id:'queda',nome:'Amplitude até o fim da série',un:'%',peso:2,bom:[null,12],atencao:[null,25],alvo:'perda de até 12%',base:'app',margem:8,valor:c=>Math.max(0,c.quedaAmp),
   texto:(v,n)=>n==='bom'?'Você manteve o tamanho do movimento até o fim.':'O movimento encurta nas últimas repetições. Reduza um pouco a carga ou pare quando perder a amplitude.'}
];
const contracaoPadrao=(estavel,limite,pico)=>c=>{
  const p=pico(c),e=c.var(estavel),ex=c.med(r=>r.exc),pa=c.med(r=>r.pausa);
  return [Number.isFinite(p)?p>0:null,Number.isFinite(e)?e<=limite:null,Number.isFinite(ex)?ex>=1.5:null,Number.isFinite(pa)?pa>=.3:null];
};
// conferido: a leitura já foi comparada com vídeo real do exercício; sem isso, o app avisa que está em teste.
export const EXERCICIOS=[
{id:'extensora',nome:'Cadeira extensora',tipo:'Máquina',musculo:'Quadríceps',vista:'lado',usa:['qua','joe','tor'],sinal:'joelho',minAmp:25,comeca:'subida',
 camera:{lado:'De lado, no lado em que a máquina tapa menos a perna',altura:'Na altura do joelho',distancia:'2 a 3 metros',quadro:'Do ombro ao pé, o tempo todo'},
 dicas:['Joelho alinhado com o eixo da máquina.','Quadril e costas colados no banco.','Se o banco reclina, um encosto mais deitado favorece o reto femoral.'],
 naoVe:['Alinhamento exato com o eixo da máquina','Rotação do pé'],fontes:['extensora','banco','rom2'],
 regras:[
  {id:'inicio',nome:'Joelho dobrado no início',un:'°',peso:3,bom:[82,null],atencao:[70,null],alvo:'perto de 90° ou mais',base:'estudo',fonte:'extensora',margem:10,valor:c=>180-c.em('joelho','ini'),
   texto:{bom:'Você começa com o joelho bem dobrado, onde o quadríceps está mais alongado.',atencao:'Dobre um pouco mais o joelho antes de subir. Ajuste o rolo para trás, se der.',corrigir:'Você perde a parte de baixo do movimento. Volte até a canela ficar quase na vertical antes de cada repetição.'}},
  {id:'fim',nome:'Extensão no topo',un:'°',peso:3,bom:[null,20],atencao:[null,32],alvo:'faltar no máximo 20° para esticar',base:'pratica',fonte:'rom',margem:10,valor:c=>180-c.em('joelho','pico'),
   texto:{bom:'Você estica quase todo o joelho no topo.',atencao:'Falta um pouco para esticar o joelho no topo.',corrigir:'Você para antes de esticar o joelho. Reduza a carga até conseguir completar.'}},
  {id:'tronco',nome:'Tronco firme no banco',un:'°',peso:2,bom:[null,8],atencao:[null,15],alvo:'balanço de até 8°',base:'app',margem:5,valor:c=>c.var('tronco'),
   texto:{bom:'Tronco estável no encosto.',atencao:'O tronco balança um pouco. Segure nas alças e cole as costas.',corrigir:'Você usa o tronco para dar impulso. Segure firme nas alças e baixe a carga.'}},
  ...ritmo()],
 contracao:contracaoPadrao('tronco',10,c=>c.em('joelho','pico')-155)},
{id:'lateral',nome:'Elevação lateral',tipo:'Halter',musculo:'Deltoide lateral',vista:'frente',sinal:'abd',minAmp:25,comeca:'subida',
 camera:{lado:'De frente, com você centralizado',altura:'Na altura do peito',distancia:'2,5 a 3 metros',quadro:'Da cabeça ao joelho, com espaço para os braços abertos'},
 dicas:['Cotovelo levemente dobrado e fixo.','Suba até a altura do ombro.','Pense em afastar os halteres do corpo, e não em jogar para cima.'],
 naoVe:['Balanço do tronco para frente e para trás (a câmera está de frente)','Rotação do ombro'],fontes:['ombro'],
 regras:[
  {id:'topo',nome:'Altura no topo',un:'°',peso:3,bom:[75,100],atencao:[62,112],alvo:'perto de 90° (altura do ombro)',base:'estudo',fonte:'ombro',margem:10,valor:c=>c.em('abd','pico'),
   texto:(v,n)=>n==='bom'?'Você sobe até a altura do ombro, sem passar.':v>100?'Você passa da altura do ombro. Pare na altura do ombro: acima disso há associação com sinais de impacto no ombro.':'Os braços param baixos. Suba até a altura do ombro, mesmo que precise de menos carga.'},
  {id:'baixo',nome:'Descida completa',un:'°',peso:2,bom:[null,30],atencao:[null,42],alvo:'até 30° do corpo',base:'pratica',fonte:'rom',margem:10,valor:c=>c.em('abd','ini'),
   texto:{bom:'Você desce o braço até perto do corpo.',atencao:'Desça um pouco mais antes de repetir.',corrigir:'Você corta a descida. Traga os halteres até perto do corpo.'}},
  {id:'simetria',nome:'Igualdade entre os lados',un:'°',peso:2,bom:[null,10],atencao:[null,18],alvo:'diferença de até 10°',base:'app',margem:6,valor:c=>c.med(r=>Math.abs(c.serie.abdE[r.pico]-c.serie.abdD[r.pico])),
   texto:{bom:'Os dois braços sobem iguais.',atencao:'Um braço sobe um pouco mais que o outro.',corrigir:'Um braço sobe bem mais que o outro. Iguale pela altura do lado mais fraco.'}},
  {id:'cotovelo',nome:'Cotovelo fixo',un:'°',peso:1,bom:[null,25],atencao:[null,40],alvo:'variação de até 25°',base:'pratica',fonte:'tecnica',margem:12,valor:c=>Math.max(c.var('cotE'),c.var('cotD')),
   texto:{bom:'Cotovelo quase fixo durante o movimento.',atencao:'O cotovelo dobra e estica um pouco. Mantenha o mesmo ângulo.',corrigir:'O cotovelo muda muito de ângulo. Trave uma leve dobra e mova só o ombro.'}},
  {id:'impulso',nome:'Sem impulso do corpo',un:'%',peso:3,bom:[null,6],atencao:[null,12],alvo:'quadril parado (até 6% do tronco)',base:'app',margem:4,valor:c=>c.var('impulso'),
   texto:{bom:'Quadril e pernas parados: o ombro faz o trabalho.',atencao:'Há um pequeno impulso das pernas. Firme o abdome e os pés.',corrigir:'Você usa as pernas para jogar o peso. Reduza a carga.'}},
  ...ritmo()],
 contracao:contracaoPadrao('impulso',7,c=>c.em('abd','pico')-72)},
{id:'triceps',nome:'Tríceps corda',conferido:true,tipo:'Polia',musculo:'Tríceps',vista:'lado',usa:['ombro','cot','pun','qua'],sinal:'cotovelo',minAmp:25,comeca:'subida',
 camera:{lado:'Exatamente de lado para você',altura:'Na altura do cotovelo',distancia:'2 a 3 metros',quadro:'Da cabeça ao joelho'},
 dicas:['Cotovelo ao lado do tronco, sem avançar.','Estique até o fim, sem bater o cotovelo.','Volte devagar até o antebraço passar da horizontal.'],
 naoVe:['Abertura da corda no final','Diferença entre os braços (um tapa o outro)'],fontes:['ace','rom2'],
 regras:[
  {id:'inicio',nome:'Cotovelo dobrado no início',un:'°',peso:3,
   // Conferido em vídeo real: com o cotovelo dobrado, o leitor marca o ponto para dentro da articulação e lê uns 10° a menos. 78° lidos são perto de 90° reais.
   bom:[78,null],atencao:[64,null],alvo:'78° ou mais na leitura (cerca de 90° reais)',base:'pratica',fonte:'rom2',margem:10,valor:c=>180-c.em('cotovelo','ini'),
   texto:{bom:'Boa volta: o tríceps alonga antes de cada repetição.',atencao:'Deixe a corda subir um pouco mais antes de empurrar.',corrigir:'Você faz só a metade de baixo. Suba a corda até o antebraço passar da horizontal.'}},
  {id:'fim',nome:'Extensão embaixo',un:'°',peso:3,bom:[null,22],atencao:[null,35],alvo:'faltar no máximo 22° para esticar',base:'pratica',fonte:'ace',margem:10,valor:c=>180-c.em('cotovelo','pico'),
   texto:{bom:'Você estica bem o cotovelo no final.',atencao:'Falta um pouco para esticar o cotovelo.',corrigir:'Você para antes de esticar o braço. Reduza a carga e complete.'}},
  {id:'braco',nome:'Cotovelo parado ao lado do corpo',un:'°',peso:3,bom:[null,20],atencao:[null,31],alvo:'variação de até 20°',base:'pratica',fonte:'ace',margem:7,valor:c=>c.var('braco'),
   texto:{bom:'Cotovelo bem fixo: o tríceps faz o trabalho.',atencao:'O cotovelo avança um pouco na volta. Prenda-o ao lado do tronco.',corrigir:'O cotovelo vai e volta, e as costas ajudam a puxar. Fixe o cotovelo e reduza a carga.'}},
  {id:'tronco',nome:'Tronco parado',un:'°',peso:2,bom:[null,8],atencao:[null,15],alvo:'balanço de até 8°',base:'app',margem:5,valor:c=>c.var('tronco'),
   texto:{bom:'Tronco estável.',atencao:'O tronco balança um pouco. Firme o abdome.',corrigir:'Você empurra com o peso do corpo. Firme o tronco e reduza a carga.'}},
  ...ritmo({nomeConc:'Velocidade ao empurrar',exc:{nome:'Controle da volta'}})],
 contracao:contracaoPadrao('tronco',10,c=>c.em('cotovelo','pico')-153)},
{id:'stiff',nome:'Stiff',tipo:'Peso livre',musculo:'Posterior de coxa e glúteo',vista:'lado',usa:['ombro','qua','joe','tor'],sinal:'quadril',inverte:true,minAmp:30,comeca:'descida',
 camera:{lado:'Exatamente de lado para você',altura:'Na altura do quadril',distancia:'3 metros',quadro:'Corpo inteiro, da cabeça aos pés. Anilha grande tapa o joelho: prefira halteres ou anilhas menores no vídeo'},
 dicas:['Leve o quadril para trás, como se fechasse uma porta.','Joelho levemente dobrado e fixo.','Peso rente às pernas. Desça até onde a lombar continua neutra.'],
 naoVe:['Curvatura da lombar: o app não enxerga a coluna. Confira você mesmo na foto do ponto mais baixo'],alerta:'O app não enxerga a curvatura da lombar. Olhe a foto do ponto mais baixo: as costas devem estar retas, não arredondadas.',fontes:['rdl'],
 regras:[
  {id:'fundo',nome:'Dobra do quadril embaixo',un:'°',peso:3,bom:[60,null],atencao:[45,null],alvo:'60° ou mais, com a lombar neutra',base:'app',fonte:'rom',margem:10,valor:c=>180-c.em('quadril','pico'),
   texto:{bom:'Boa profundidade, com alongamento do posterior.',atencao:'Dá para descer um pouco mais, se a lombar continuar neutra.',corrigir:'Você desce pouco. Leve o quadril para trás até sentir o posterior alongar, sem arredondar as costas.'}},
  {id:'joelho',nome:'Joelho quase fixo',un:'°',peso:3,bom:[null,35],atencao:[null,50],alvo:'dobra leve, até 35°',base:'pratica',fonte:'rdl',margem:10,valor:c=>180-c.em('joelho','pico'),
   texto:{bom:'Joelho com dobra leve, como deve ser.',atencao:'O joelho dobra um pouco demais. Pense em quadril para trás, não em agachar.',corrigir:'Está virando agachamento. Trave uma dobra leve no joelho e mova só o quadril.'}},
  {id:'topo',nome:'Subida completa',un:'°',peso:2,bom:[null,18],atencao:[null,30],alvo:'faltar no máximo 18° para ficar ereto',base:'pratica',fonte:'rom',margem:10,valor:c=>180-c.em('quadril','ini'),
   texto:{bom:'Você termina de pé, com o quadril estendido.',atencao:'Suba um pouco mais, contraindo o glúteo.',corrigir:'Você não completa a subida. Fique ereto no topo, sem jogar o tronco para trás.'}},
  {id:'barra',nome:'Peso perto das pernas',un:' tronco',casas:2,peso:2,bom:[null,.3],atencao:[null,.45],alvo:'até 0,30 do tamanho do tronco',base:'pratica',fonte:'rdl',margem:.1,valor:c=>c.em('barra','pico'),
   texto:{bom:'O peso desce rente às pernas.',atencao:'O peso se afasta um pouco das pernas.',corrigir:'O peso está longe das pernas, o que aumenta o esforço na lombar. Deslize-o rente à coxa e à canela.'}},
  ...ritmo()],
 contracao:c=>{const f=c.em('quadril','pico'),j=c.em('joelho','pico'),e=c.med(r=>r.exc),h=c.em('quadril','ini');return [f<=120,j>=140,e>=1.5,h>=158]}}
];
export const porId=id=>EXERCICIOS.find(e=>e.id===id);

// O que fazer, em uma ordem curta. É o título da correção; a explicação vem do texto de cada regra.
const COMUM={
  exc:v=>v>5?'Desça um pouco mais rápido':'Desça mais devagar',conc:v=>v<.4?'Comece sem tranco':'Suba com mais firmeza',
  total:v=>v<2?'Faça a repetição mais devagar':'Faça a repetição mais rápido',queda:()=>'Mantenha o movimento completo até o fim'};
const FACA={
  extensora:{inicio:()=>'Dobre mais o joelho',fim:()=>'Estique mais a perna',tronco:()=>'Cole as costas no banco'},
  lateral:{topo:v=>v>100?'Pare na altura do ombro':'Suba até a altura do ombro',baixo:()=>'Desça mais o braço',simetria:()=>'Suba os dois braços iguais',cotovelo:()=>'Trave o cotovelo',impulso:()=>'Não use as pernas'},
  triceps:{inicio:()=>'Suba mais a corda',fim:()=>'Estique mais o braço',braco:()=>'Deixe o cotovelo parado',tronco:()=>'Firme o tronco',exc:v=>v>5?'Volte um pouco mais rápido':'Segure mais a volta',conc:v=>v<.4?'Comece sem tranco':'Empurre com mais firmeza'},
  stiff:{fundo:()=>'Leve mais o quadril para trás',joelho:()=>'Dobre menos o joelho',topo:()=>'Suba até ficar reto',barra:()=>'Traga o peso para perto das pernas'}};
export const ordem=(ex,c)=>(FACA[ex]?.[c.id]||COMUM[c.id]||(()=>c.nome))(c.valor);
// Nome das fases no gráfico e a dica de contração (só aparece quando falta a pausa no ponto final).
export const FASES={extensora:['Sobe','Desce'],lateral:['Sobe','Desce'],triceps:['Empurra','Volta'],stiff:['Sobe','Desce']};
export const APERTE={extensora:'Segure 1 segundo com a perna esticada e aperte a coxa.',lateral:'Segure 1 segundo com os braços na altura do ombro.',triceps:'Segure 1 segundo com o braço esticado e aperte o tríceps.'};
// Cena de como gravar: posição de cada coisa no desenho (img/cam-*.webp). A distância foi montada em escala com a pessoa.
export const CENAS={"triceps":{"cone":[[359.4,387.0],[16.1,295.0],[257.1,221.4]],"w":436,"h":431,"eu":[164,274],"base":[359.4,387.0],"cel":[364.4,243.0]},"extensora":{"cone":[[403.1,347.4],[21.7,287.4],[221.1,194.4]],"w":480,"h":392,"eu":[156,254],"base":[403.1,347.4],"cel":[408.1,270.4]},"stiff":{"cone":[[65.0,335.4],[237.3,151.8],[465.5,232.2]],"w":405,"h":380,"eu":[321.5,207],"base":[65.0,335.4],"cel":[70.0,211.4]},"lateral":{"cone":[[104.0,424.7],[-45.0,193.8],[253.0,193.8]],"w":208,"h":469,"eu":[104.0,219.8],"base":[104.0,424.7],"cel":[109.0,259.7]}};
