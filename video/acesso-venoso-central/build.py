# Gera index.html (composição HyperFrames) da aula de acesso venoso central em jugular interna.
import html, json, pathlib

OUT = pathlib.Path(__file__).with_name("index.html")

VEIN, ART, MUS, BONE, SKIN = "#5b8fe0", "#e0525a", "#b8654f", "#e9dcc2", "#d9a98c"
ACC, GOLD, INK, MUTED = "#3cc8b4", "#f0b84a", "#eef3f6", "#93a4b3"

def defs():
    return f"""<defs>
  <linearGradient id="usbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3f44"/><stop offset="1" stop-color="#15181b"/></linearGradient>
  <radialGradient id="usfan" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#5a6066"/><stop offset=".7" stop-color="#2a2e32"/><stop offset="1" stop-color="#121417"/></radialGradient>
  <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{GOLD}"/></marker>
</defs>"""

def label(x, y, t, anchor="start", color=INK, size=24, weight=700, cls="lbl"):
    return f'<text class="{cls}" x="{x}" y="{y}" fill="{color}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}">{html.escape(t)}</text>'

def leader(x1, y1, x2, y2):
    return f'<path class="lbl" d="M{x1} {y1}L{x2} {y2}" stroke="{MUTED}" stroke-width="2" fill="none"/>'

# ---------- Diagramas ----------
def d_neck():
    # Vista anterior do lado direito do pescoço: linha média à esquerda, lateral à direita.
    return f"""<svg viewBox="0 0 900 760">{defs()}
  <path d="M90 40 C180 60 330 70 600 30 L760 160 L760 760 L60 760 L60 40Z" fill="#2a2320" opacity=".55"/>
  <path d="M120 70 C260 110 420 110 600 60" stroke="{SKIN}" stroke-width="4" fill="none" opacity=".5"/>
  <!-- vasos (profundos) -->
  <path class="draw" pathLength="1" d="M360 90 C330 300 300 480 262 700" stroke="{ART}" stroke-width="26" stroke-linecap="round" fill="none" opacity=".9"/>
  <path class="draw" pathLength="1" d="M445 95 C420 300 380 470 330 700" stroke="{VEIN}" stroke-width="40" stroke-linecap="round" fill="none" opacity=".9"/>
  <!-- músculo esternocleidomastoideo: cabeças esternal e clavicular -->
  <path class="mus" d="M178 690 L240 690 L575 175 L525 150Z" fill="{MUS}" opacity="1"/>
  <path class="mus" d="M382 672 L472 666 L470 392 L430 402Z" fill="#a85a46" opacity="1"/>
  <path d="M240 690 L575 175 M382 672 L430 402" stroke="#8f4a39" stroke-width="2" fill="none" opacity=".6"/>
  <path d="M360 90 C330 300 300 480 262 700" stroke="#ff9aa0" stroke-width="3" stroke-dasharray="9 9" fill="none" opacity=".75"/>
  <path d="M445 95 C420 300 380 470 330 700" stroke="#a9c6f5" stroke-width="3" stroke-dasharray="9 9" fill="none" opacity=".75"/>
  <!-- clavícula e esterno -->
  <path d="M150 700 C300 680 520 672 720 640" stroke="{BONE}" stroke-width="34" stroke-linecap="round" fill="none"/>
  <path d="M80 690 L170 690 L170 760 L80 760Z" fill="{BONE}" opacity=".85"/>
  <!-- triângulo e alvo -->
  <path class="tri" d="M416 418 L250 672 L380 668Z" fill="{GOLD}" fill-opacity=".14" stroke="{GOLD}" stroke-width="3" stroke-dasharray="10 8"/>
  <g class="tgt"><circle cx="412" cy="440" r="15" fill="none" stroke="{GOLD}" stroke-width="4"/><circle cx="412" cy="440" r="4" fill="{GOLD}"/></g>
  <path class="tgt" d="M428 456 L500 560" stroke="{GOLD}" stroke-width="4" fill="none" marker-end="url(#arr)" stroke-dasharray="8 7"/>
  {leader(505,545,610,575)}{label(616,572,"Em direção ao")}{label(616,602,"mamilo ipsilateral")}{label(860,700,"Tracejado: vasos sob o músculo",anchor="end",color=MUTED,size=20,weight=600)}
  {leader(520,230,600,230)}{label(608,238,"Cabeça esternal")}
  {leader(468,520,600,505)}{label(608,512,"Cabeça clavicular")}
  {label(560,738,"Clavícula",color=BONE)}
  {leader(436,200,600,320)}{label(608,328,"V. jugular interna",color=VEIN)}
  {leader(345,200,190,150)}{label(70,140,"A. carótida comum",color=ART)}
  {leader(398,452,250,470)}{label(60,478,"Ápice do triângulo",color=GOLD)}
  {label(110,40,"Linha média ←",color=MUTED,size=20,weight=600)}{label(860,40,"→ Lateral",anchor="end",color=MUTED,size=20,weight=600)}
</svg>"""

def us_screen(extra="", title="Corte transversal (eixo curto)"):
    return f"""<svg viewBox="0 0 800 690">{defs()}
  <rect x="20" y="20" width="760" height="600" rx="26" fill="#0c0e10" stroke="#2b3238" stroke-width="3"/>
  <path d="M130 70 L670 70 L740 600 L60 600Z" fill="url(#usfan)"/>
  <path d="M130 120 C300 135 500 135 670 118 L676 175 C500 195 300 195 124 178Z" fill="#8b9197" opacity=".55"/>
  <g class="speck" opacity=".35">{''.join(f'<circle cx="{110+ (i*97)%560}" cy="{210+ (i*53)%360}" r="{1.5+(i%3)}" fill="#cfd5da"/>' for i in range(70))}</g>
  <g class="art"><circle cx="300" cy="360" r="52" fill="#050607" stroke="#e8eef2" stroke-width="5"/></g>
  <g class="vein"><ellipse class="veinShape" cx="490" cy="320" rx="92" ry="66" fill="#050607" stroke="#c9d1d6" stroke-width="3"/></g>
  {extra}
  {label(400,664,title,anchor="middle",color=MUTED,size=24,weight=600)}
  {label(150,96,"Medial",color=MUTED,size=20,weight=600)}{label(650,96,"Lateral",anchor="end",color=MUTED,size=20,weight=600)}
  {label(300,452,"Carótida",anchor="middle",color=ART,size=24)}
  {label(490,420,"V. jugular interna",anchor="middle",color=VEIN,size=24)}
  {label(400,150,"Esternocleidomastoideo",anchor="middle",color="#d7dde2",size=20,weight=600)}
</svg>"""

def d_us():
    probe = f'<g class="probe"><rect x="300" y="-8" width="200" height="30" rx="8" fill="{ACC}"/><path d="M400 22 L400 60" stroke="{ACC}" stroke-width="4" marker-end="url(#arr)"/></g>'
    return us_screen(probe)

def d_needle():
    extra = f"""<g class="ndl"><circle cx="490" cy="300" r="9" fill="#ffffff"/><circle cx="490" cy="300" r="20" fill="none" stroke="{GOLD}" stroke-width="3"/></g>
  {label(560,250,"Ponta da agulha",color=GOLD,size=22,cls="lbl ndlLbl")}"""
    return us_screen(extra, "Eixo curto: siga a ponta da agulha")

def d_wire():
    return f"""<svg viewBox="0 0 800 640">{defs()}
  <rect x="20" y="20" width="760" height="600" rx="26" fill="#0c0e10" stroke="#2b3238" stroke-width="3"/>
  <rect x="60" y="70" width="680" height="520" rx="10" fill="url(#usfan)"/>
  <path d="M60 160 C300 170 500 170 740 158 L740 200 C500 214 300 214 60 204Z" fill="#8b9197" opacity=".5"/>
  <path d="M60 280 C300 270 500 270 740 282 L740 440 C500 452 300 452 60 440Z" fill="#050607"/>
  <path d="M60 280 C300 270 500 270 740 282 M60 440 C300 452 500 452 740 440" stroke="#c9d1d6" stroke-width="4" fill="none"/>
  <path class="draw" pathLength="1" d="M70 300 C250 335 450 362 700 372" stroke="#ffffff" stroke-width="6" fill="none"/>
  {label(400,58,"Eixo longo: fio-guia dentro da veia",anchor="middle",color=MUTED,size=22,weight=600)}
  {label(400,500,"Linha brilhante = fio-guia",anchor="middle",color=GOLD,size=26)}
  {label(400,540,"dentro do lúmen da jugular",anchor="middle",color=VEIN,size=26)}
</svg>"""

def mini(n, title, body):
    x = 30 + (n % 2) * 380; y = 40 + (n // 2) * 330
    return f"""<g class="pnl" transform="translate({x} {y})">
  <rect width="350" height="300" rx="18" fill="#141b21" stroke="#2b3640" stroke-width="2"/>
  <path d="M0 90 L350 90" stroke="{SKIN}" stroke-width="5"/><rect y="93" width="350" height="62" fill="#3a2b25" opacity=".5"/>
  <rect y="190" width="350" height="56" fill="{VEIN}" opacity=".85"/>
  {body}
  <text x="18" y="40" fill="{GOLD}" font-size="26" font-weight="800">{n+1}</text>
  <text x="52" y="40" fill="{INK}" font-size="24" font-weight="700">{html.escape(title)}</text>
</g>"""

def d_seldinger():
    wire = f'<path d="M85 58 L200 218 L330 218" stroke="#e9eef2" stroke-width="4" fill="none"/>'
    return f"""<svg viewBox="0 0 800 700">{defs()}
  {mini(0,"Agulha na veia", f'<path d="M95 62 L210 212" stroke="#c7ced4" stroke-width="9" stroke-linecap="round"/><circle cx="210" cy="212" r="6" fill="{GOLD}"/>')}
  {mini(1,"Passe o fio-guia", f'<path d="M95 62 L170 156" stroke="#c7ced4" stroke-width="9" stroke-linecap="round" opacity=".7"/>' + wire + f'<path d="M330 218 q18 0 18 -12" stroke="#e9eef2" stroke-width="4" fill="none"/>')}
  {mini(2,"Dilate só o trajeto", wire + f'<path d="M100 62 L176 160" stroke="{GOLD}" stroke-width="18" stroke-linecap="round"/>')}
  {mini(3,"Cateter sobre o fio", wire + f'<path d="M110 82 L200 212 L300 212" stroke="#f5f0e6" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".9"/>')}
</svg>"""

def d_chest(show_len=True):
    return f"""<svg viewBox="0 0 800 760">{defs()}
  <path d="M120 120 C150 60 650 60 680 120 L740 700 C600 740 200 740 60 700Z" fill="#1a2128" stroke="#33404b" stroke-width="3"/>
  <path d="M150 300 C160 200 300 170 360 230 L360 640 C260 660 170 620 150 560Z" fill="#26323c" opacity=".9"/>
  <path d="M650 300 C640 200 500 170 440 230 L440 640 C540 660 630 620 650 560Z" fill="#26323c" opacity=".9"/>
  <path d="M400 60 L400 300 M400 300 L340 380 M400 300 L460 380" stroke="#8fa3b3" stroke-width="18" stroke-linecap="round" fill="none" opacity=".55"/>
  <path d="M330 300 L470 300" stroke="{GOLD}" stroke-width="2" stroke-dasharray="8 7"/>
  {label(480,306,"Carina",color=GOLD,size=22)}
  <path d="M352 150 L352 330 C352 370 360 400 380 420" stroke="{VEIN}" stroke-width="40" stroke-linecap="round" fill="none" opacity=".85"/>
  <path d="M190 190 C260 205 320 215 352 222" stroke="{VEIN}" stroke-width="26" stroke-linecap="round" fill="none" opacity=".6"/>
  <path d="M610 190 C520 220 420 240 360 252" stroke="{VEIN}" stroke-width="24" stroke-linecap="round" fill="none" opacity=".55"/>
  <ellipse cx="410" cy="500" rx="110" ry="95" fill="#7a3c49" opacity=".85"/>
  {label(410,508,"AD",anchor="middle",size=26)}
  {label(300,170,"VCS",anchor="end",color=VEIN,size=24)}
  <path class="draw" pathLength="1" d="M330 20 L340 150 L352 230 L352 372" stroke="#ffffff" stroke-width="7" stroke-linecap="round" fill="none"/>
  <circle class="tip" cx="352" cy="380" r="12" fill="{GOLD}"/>
  {leader(366,384,520,420)}{label(528,416,"Junção cavoatrial",color=GOLD,size=24)}{label(528,446,"(VCS distal)",color=GOLD,size=22,weight=600)}
  {label(250,30,"JI direita",anchor="end",color=MUTED,size=22,weight=600)}
</svg>"""

def d_trend():
    return f"""<svg viewBox="0 0 800 560">{defs()}
  <g transform="rotate(-15 400 330)">
    <rect x="90" y="300" width="620" height="30" rx="10" fill="#3a4855"/>
    <path d="M150 300 C150 255 200 240 250 250 L640 262 C670 265 680 300 680 300Z" fill="#7f95a8"/>
    <circle cx="170" cy="262" r="40" fill="{SKIN}"/>
  </g>
  <path d="M110 470 L700 470" stroke="#3a4855" stroke-width="4"/>
  <path d="M110 470 A110 110 0 0 1 128 412" stroke="{GOLD}" stroke-width="3" fill="none"/>
  {label(150,440,"10–20°",color=GOLD,size=30,weight=800)}
  {label(140,160,"Cabeça mais baixa",color=INK,size=26)}
  {label(140,192,"distende a veia e reduz",color=MUTED,size=22,weight=600)}
  {label(140,220,"o risco de embolia gasosa",color=MUTED,size=22,weight=600)}
</svg>"""

def d_cath():
    hubs = "".join(f'<path d="M560 {y} L700 {y2}" stroke="{c}" stroke-width="16" stroke-linecap="round"/><rect x="694" y="{y2-16}" width="60" height="32" rx="8" fill="{c}"/>'
                   for y, y2, c in [(330, 240, "#8a5a3a"), (340, 340, "#3f7fd0"), (350, 440, "#e6e6e6")])
    return f"""<svg viewBox="0 0 800 640">{defs()}
  <path d="M60 340 L540 340" stroke="#f5f0e6" stroke-width="22" stroke-linecap="round"/>
  <rect x="520" y="310" width="70" height="60" rx="14" fill="#cfd6dc"/>
  {hubs}
  <circle cx="64" cy="340" r="7" fill="{GOLD}"/>
  {leader(64,352,64,420)}{label(40,450,"Ponta = saída do lúmen distal",color=GOLD,size=22)}
  {label(770,210,"Distal",anchor="end",color="#c49a78",size=22)}
  {label(770,310,"Medial",anchor="end",color="#7fb0ea",size=22)}
  {label(770,410,"Proximal",anchor="end",color="#cfd6dc",size=22)}
  {label(60,250,"Cateter de triplo lúmen",color=INK,size=30,weight=800)}
  {label(60,560,"Marcas de cm no corpo do cateter",color=MUTED,size=22,weight=600)}
  {''.join(f'<path d="M{100+i*60} 326 L{100+i*60} 354" stroke="#666" stroke-width="3"/>' for i in range(7))}
</svg>"""

def d_flow():
    box = lambda x, y, w, h, c, t1, t2="": f'<g class="pnl"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="18" fill="#141b21" stroke="{c}" stroke-width="3"/>' + label(x+w/2, y+h/2-(6 if t2 else -10), t1, anchor="middle", size=26) + (label(x+w/2, y+h/2+28, t2, anchor="middle", color=MUTED, size=22, weight=600) if t2 else "") + "</g>"
    return f"""<svg viewBox="0 0 800 680">{defs()}
  {box(200,20,400,110,ART,"Sangue vermelho vivo,","pulsátil?")}
  <path d="M340 130 L200 230" stroke="{MUTED}" stroke-width="3" marker-end="url(#arr)"/><path d="M460 130 L600 230" stroke="{MUTED}" stroke-width="3" marker-end="url(#arr)"/>
  {box(20,240,360,140,GOLD,"Só a agulha","na artéria")}
  {box(420,240,360,140,ART,"Dilatador ou cateter","na artéria")}
  <path d="M200 380 L200 450" stroke="{MUTED}" stroke-width="3" marker-end="url(#arr)"/><path d="M600 380 L600 450" stroke="{MUTED}" stroke-width="3" marker-end="url(#arr)"/>
  {box(20,460,360,190,ACC,"Retire a agulha","comprima ≥ 10 min")}
  {box(420,460,360,190,ART,"NÃO retire!","deixe no lugar e chame")}
  {label(600,630,"a cirurgia vascular",anchor="middle",color=MUTED,size=22,weight=600)}
</svg>"""

DIAG = {"neck": d_neck, "us": d_us, "needle": d_needle, "wire": d_wire, "seld": d_seldinger,
        "chest": d_chest, "trend": d_trend, "cath": d_cath, "flow": d_flow}

# ---------- Roteiro ----------
S = [
 dict(kind="title", dur=8),
 dict(kind="note", dur=7, title="Antes de começar",
      text="Material educativo. Não substitui o treinamento supervisionado nem os protocolos da sua instituição."),
 dict(tag="Indicações", title="Quando indicar", dur=13, diag="cath", items=[
   "Drogas vasoativas e soluções irritantes (NPT, quimioterapia, potássio concentrado)",
   "Acesso periférico impossível ou insuficiente",
   "Monitorização: PVC e saturação venosa central",
   "Hemodiálise ou plasmaférese (cateter específico)"]),
 dict(tag="Contraindicações", title="Quando evitar este sítio", dur=14, items=[
   "<b>Absolutas:</b> trombose da jugular interna · infecção no local da punção",
   "<b>Relativas:</b> coagulopatia ou anticoagulação · anatomia distorcida (cirurgia, radioterapia, trauma cervical)",
   "Síndrome da veia cava superior",
   "Cuidado com cabeça baixa se hipertensão intracraniana ou insuficiência cardiorrespiratória grave"]),
 dict(tag="Por que a direita", title="Jugular interna direita", dur=12, diag="chest", items=[
   "Trajeto mais curto e retilíneo até a veia cava superior",
   "Maior calibre e menos mau posicionamento",
   "À esquerda passa o ducto torácico"]),
 dict(tag="Preparo", title="Paciente e posição", dur=13, diag="trend", items=[
   "Consentimento quando possível · time-out",
   "Monitorização: ECG e oximetria (o fio-guia pode causar arritmia)",
   "Decúbito dorsal em Trendelenburg 10–20°",
   "Rotação leve da cabeça: em excesso, a carótida passa a ficar por baixo da veia"]),
 dict(tag="Ultrassom", title="Avalie antes de preparar o campo", dur=15, diag="us", anim="compress", items=[
   "Sonda linear de alta frequência",
   "Confirme localização, calibre e patência da veia",
   "<b>Veia:</b> maior, ovalada, colaba ao comprimir",
   "<b>Artéria:</b> redonda, pulsátil, não colaba",
   "Trombo = veia que não colaba: escolha outro sítio"]),
 dict(tag="Material", title="Separe tudo antes", dur=13, diag="cath", items=[
   "Kit: agulha, seringa, fio-guia em J, bisturi, dilatador, cateter",
   "Lidocaína 1–2% · clorexidina alcoólica > 0,5%",
   "Capa estéril para a sonda e gel estéril",
   "Preencha todos os lúmens com soro fisiológico",
   "Fio de sutura e curativo estéril"]),
 dict(tag="Barreira máxima", title="Prevenção de infecção", dur=14, items=[
   "Higiene das mãos",
   "Gorro, máscara, avental estéril e luvas estéreis",
   "Antissepsia com clorexidina alcoólica: espere secar",
   "Campo estéril grande, cobrindo o paciente inteiro",
   "Use o checklist de inserção"]),
 dict(tag="Ponto de punção", title="Onde entrar", dur=13, diag="neck", items=[
   "Triângulo entre as cabeças do esternocleidomastoideo e a clavícula",
   "Entrada no ápice do triângulo",
   "Veia lateral à carótida",
   "Agulha a 30–45°, em direção ao mamilo ipsilateral"]),
 dict(tag="Punção guiada", title="Agulha sob visão contínua", dur=15, diag="needle", anim="needle", items=[
   "Anestesie pele e trajeto com lidocaína",
   "Bisel para cima, aspiração contínua",
   "Mantenha a ponta da agulha sempre visível na tela",
   "Refluxo de sangue escuro, não pulsátil"]),
 dict(tag="Técnica de Seldinger", title="Passe o fio-guia", dur=15, diag="seld", anim="seld12", items=[
   "Estabilize a agulha e retire a seringa",
   "Passe o fio com a ponta em J, sem forçar",
   "Não avance além de cerca de 20 cm",
   "Arritmia no monitor? Recue o fio",
   "<b>Nunca solte o fio-guia</b>"]),
 dict(tag="Segurança", title="Confirme a veia antes de dilatar", dur=13, diag="wire", items=[
   "Veja o fio dentro da veia no ultrassom, em eixo curto e longo",
   "Alternativa: manometria",
   "Dilatar uma artéria por engano pode ser catastrófico"]),
 dict(tag="Técnica de Seldinger", title="Dilate e passe o cateter", dur=16, diag="seld", anim="seld34", items=[
   "Pequena incisão na pele, junto ao fio",
   "Dilatador só pelo trajeto (pele e subcutâneo), sem empurrar fundo",
   "Retire o dilatador e comprima o local",
   "Antes de avançar o cateter, segure o fio na saída do lúmen distal",
   "Retire o fio e confira que saiu inteiro"]),
 dict(tag="Profundidade", title="Onde deve ficar a ponta", dur=13, diag="chest", anim="tip", items=[
   "Alvo: veia cava superior distal / junção cavoatrial",
   "JI direita: altura (cm) ÷ 10 (≈ 15 cm)",
   "JI esquerda: altura ÷ 10 + 4 cm",
   "Fórmulas são estimativas: sempre confirme"]),
 dict(tag="Finalização", title="Antes de sair do campo", dur=12, items=[
   "Aspire e lave todos os lúmens",
   "Fixe com sutura ou dispositivo próprio",
   "Curativo estéril (de preferência com clorexidina)",
   "Registre: data, sítio, tentativas, comprimento na pele"]),
 dict(tag="Confirmação", title="Confirme antes de usar", dur=12, diag="chest", anim="tip", items=[
   "Radiografia de tórax: ponta próxima à carina",
   "Afaste pneumotórax",
   "Ultrassom à beira-leito também ajuda",
   "Só então libere drogas vasoativas"]),
 dict(tag="Complicações", title="Conheça e previna", dur=14, items=[
   "<b>Imediatas:</b> punção arterial, hematoma, pneumotórax, hemotórax",
   "Arritmia, embolia gasosa, mau posicionamento, fio-guia retido",
   "<b>Tardias:</b> infecção da corrente sanguínea, trombose",
   "Retire o cateter assim que não for mais necessário"]),
 dict(tag="Punção arterial", title="Se atingir a carótida", dur=13, diag="flow", items=[
   "Sangue vivo e pulsátil = suspeite",
   "Só agulha: retire e comprima",
   "Dilatador ou cateter na artéria: <b>não retire</b>",
   "Mantenha no lugar e chame a cirurgia vascular"]),
 dict(kind="rules", dur=14, title="Regras de ouro", items=[
   "Ultrassom sempre, antes e durante a punção",
   "Nunca solte o fio-guia",
   "Confirme a veia antes de dilatar",
   "No máximo 2 a 3 tentativas: depois, chame ajuda",
   "Confirme a posição antes de usar"]),
 dict(kind="refs", dur=10, title="Referências", items=[
   "Apfelbaum JL et al. Practice Guidelines for Central Venous Access 2020 (ASA). Anesthesiology. 2020;132:8–43.",
   "Ortega R et al. Ultrasound-guided internal jugular vein cannulation. N Engl J Med. 2010;362:e57.",
   "MSD Manual Profissional. Cateterização da veia jugular interna guiada por ultrassom.",
   "Buetti N et al. Strategies to prevent CLABSI in acute-care hospitals: 2022 update. Infect Control Hosp Epidemiol. 2022.",
   "CDC/HICPAC. Guidelines for the Prevention of Intravascular Catheter-Related Infections. 2011.",
   "Peres PW. Positioning central venous catheters: a prospective survey. Anaesth Intensive Care. 1990;18:536–9."]),
]

# ---------- Montagem ----------
secs, tl = [], []
t = 0.0
total = sum(s["dur"] for s in S)
step = 0
for i, s in enumerate(S):
    sid, d, kind = f"s{i}", s["dur"], s.get("kind", "std")
    if kind == "title":
        body = f"""<div class="ttl"><div class="eyebrow">Aula prática para o internato</div>
  <h1>Acesso venoso central</h1><h2>Veia jugular interna guiada por ultrassom</h2><div class="bar"></div></div>
  <div class="ttlArt">{d_neck()}</div>"""
        tl += [f'tl.fromTo("#{sid} .ttl > *",{{opacity:0,y:40}},{{opacity:1,y:0,duration:.7,stagger:.18,ease:"power3.out"}},{t+.3})',
               f'tl.fromTo("#{sid} .ttlArt",{{opacity:0,x:80}},{{opacity:.9,x:0,duration:1.2,ease:"power2.out"}},{t+.4})']
    elif kind == "note":
        body = f'<div class="note"><div class="nIcon">!</div><h2>{s["title"]}</h2><p>{s["text"]}</p></div>'
        tl += [f'tl.fromTo("#{sid} .note > *",{{opacity:0,y:30}},{{opacity:1,y:0,duration:.6,stagger:.2,ease:"power3.out"}},{t+.2})']
    elif kind in ("rules", "refs"):
        cls = "rules" if kind == "rules" else "refs"
        lis = "".join(f'<li><span class="n">{k+1}</span><span>{it}</span></li>' for k, it in enumerate(s["items"]))
        body = f'<div class="{cls}"><h2>{s["title"]}</h2><ol>{lis}</ol></div>'
        tl += [f'tl.fromTo("#{sid} h2",{{opacity:0,y:30}},{{opacity:1,y:0,duration:.5}},{t+.2})',
               f'tl.fromTo("#{sid} li",{{opacity:0,x:-40}},{{opacity:1,x:0,duration:.45,stagger:{.7 if kind=="rules" else .3},ease:"power3.out"}},{t+.6})']
    else:
        step += 1
        lis = "".join(f"<li>{it}</li>" for it in s["items"])
        wide = "" if s.get("diag") else " wide"
        body = f"""<div class="txt{wide}"><div class="tag"><span>{step:02d}</span>{s['tag']}</div><h2>{s['title']}</h2><ul>{lis}</ul></div>"""
        if s.get("diag"):
            body += f'<div class="diag">{DIAG[s["diag"]]()}</div>'
        n = len(s["items"])
        gap = min(1.6, (d - 4.5) / max(1, n))
        tl += [f'tl.fromTo("#{sid} .tag, #{sid} h2",{{opacity:0,y:30}},{{opacity:1,y:0,duration:.5,stagger:.12,ease:"power3.out"}},{t+.15})',
               f'tl.fromTo("#{sid} li",{{opacity:0,x:-30}},{{opacity:1,x:0,duration:.45,stagger:{gap:.2f},ease:"power3.out"}},{t+.8})']
        if s.get("diag"):
            tl += [f'tl.fromTo("#{sid} .diag",{{opacity:0,scale:.96}},{{opacity:1,scale:1,duration:.7,ease:"power2.out"}},{t+.3})',
                   f'tl.fromTo("#{sid} .draw",{{strokeDashoffset:1}},{{strokeDashoffset:0,duration:1.6,ease:"power2.inOut"}},{t+.8})',
                   f'tl.fromTo("#{sid} .lbl",{{opacity:0}},{{opacity:1,duration:.5,stagger:.05}},{t+1.4})']
            if s["diag"] == "neck":
                tl += [f'tl.fromTo("#{sid} .tri",{{opacity:0}},{{opacity:1,duration:.6}},{t+2.4})',
                       f'tl.fromTo("#{sid} .tgt",{{opacity:0,scale:.4,transformOrigin:"50% 50%"}},{{opacity:1,scale:1,duration:.5,ease:"back.out(2)"}},{t+3.0})']
        a = s.get("anim")
        if a == "compress":
            for k in range(2):
                b = t + 6.5 + k * 3.2
                tl += [f'tl.to("#{sid} .probe",{{y:26,duration:.6,ease:"power2.inOut"}},{b})',
                       f'tl.to("#{sid} .veinShape",{{attr:{{ry:7,cy:300}},duration:.6,ease:"power2.inOut"}},{b})',
                       f'tl.to("#{sid} .probe",{{y:0,duration:.6,ease:"power2.inOut"}},{b+1.6})',
                       f'tl.to("#{sid} .veinShape",{{attr:{{ry:66,cy:320}},duration:.6,ease:"power2.inOut"}},{b+1.6})']
            tl += [f'tl.to("#{sid} .art circle",{{attr:{{r:56}},duration:.35,yoyo:true,repeat:{int((d-2)/0.7)},ease:"sine.inOut"}},{t+1})']
        if a == "needle":
            tl += [f'tl.fromTo("#{sid} .ndl",{{y:-190}},{{y:0,duration:5,ease:"power1.inOut"}},{t+2})',
                   f'tl.fromTo("#{sid} .ndlLbl",{{y:-190}},{{y:0,duration:5,ease:"power1.inOut"}},{t+2})',
                   f'tl.to("#{sid} .veinShape",{{attr:{{ry:48,cy:338}},duration:.6}},{t+6.2})',
                   f'tl.to("#{sid} .veinShape",{{attr:{{ry:66,cy:320}},duration:.4}},{t+7.2})']
        if a in ("seld12", "seld34"):
            on = [0, 1] if a == "seld12" else [2, 3]
            tl += [f'tl.set("#{sid} .pnl",{{opacity:.28}},{t})']
            for k, idx in enumerate(on):
                tl += [f'tl.fromTo("#{sid} .pnl:nth-of-type({idx+1})",{{opacity:.28,scale:.97,transformOrigin:"50% 50%"}},{{opacity:1,scale:1,duration:.5}},{t+1.2+k*4})']
        if a == "tip":
            tl += [f'tl.fromTo("#{sid} .tip",{{scale:.3,transformOrigin:"50% 50%"}},{{scale:1.4,duration:.5,yoyo:true,repeat:5}},{t+2.6})']
        if s.get("diag") == "flow":
            tl += [f'tl.fromTo("#{sid} .pnl",{{opacity:0,y:20}},{{opacity:1,y:0,duration:.45,stagger:.6}},{t+.8})']
    tl += [f'tl.to("#{sid}",{{opacity:0,duration:.35}},{t+d-.35})']
    secs.append(f'<section id="{sid}" class="clip scene" data-start="{t:g}" data-duration="{d}" data-track-index="0">{body}</section>')
    t += d

tl.append(f'tl.fromTo("#prog",{{scaleX:0}},{{scaleX:1,duration:{total},ease:"none"}},0)')

CSS = f"""
:root{{--bg:#0b1117;--panel:#121a21;--ink:{INK};--muted:{MUTED};--acc:{ACC};--gold:{GOLD};--vein:{VEIN};--art:{ART};--f:"DejaVu Sans",sans-serif}}
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:1920px;height:1080px;overflow:hidden;background:var(--bg)}}
#root{{position:relative;width:100%;height:100%;font-family:var(--f);color:var(--ink);
  background:radial-gradient(90% 80% at 85% 40%,#14212b 0%,var(--bg) 60%)}}
.clip{{position:absolute;inset:0}}
.scene{{padding:110px 110px 90px}}
.txt{{position:absolute;left:110px;top:120px;width:820px}}
.txt.wide{{width:1500px}}
.tag{{display:flex;align-items:center;gap:16px;font-size:26px;font-weight:700;color:var(--acc);text-transform:uppercase;letter-spacing:.12em}}
.tag span{{display:inline-grid;place-items:center;min-width:58px;height:40px;padding:0 10px;border-radius:10px;background:rgba(60,200,180,.14);color:var(--acc);letter-spacing:0}}
h2{{font-size:62px;font-weight:800;letter-spacing:-.02em;line-height:1.08;margin:22px 0 40px}}
ul{{list-style:none;display:grid;gap:24px}}
ul li{{position:relative;padding-left:44px;font-size:33px;line-height:1.32;color:#dbe4ea}}
ul li::before{{content:"";position:absolute;left:4px;top:15px;width:14px;height:14px;border-radius:4px;background:var(--gold)}}
.txt.wide ul li{{font-size:36px}}
b{{color:#fff;font-weight:800}}
.diag{{position:absolute;right:90px;top:150px;width:860px;height:800px;display:grid;place-items:center}}
.diag svg{{width:100%;height:100%;font-family:var(--f)}}
.draw{{stroke-dasharray:1;stroke-dashoffset:0}}
.ttl{{position:absolute;left:130px;top:300px;width:900px}}
.eyebrow{{font-size:30px;color:var(--acc);font-weight:700;letter-spacing:.14em;text-transform:uppercase}}
.ttl h1{{font-size:104px;line-height:1;font-weight:800;letter-spacing:-.03em;margin-top:28px}}
.ttl h2{{font-size:48px;color:var(--muted);font-weight:600;margin:26px 0 0}}
.ttl .bar{{width:180px;height:6px;border-radius:3px;background:var(--gold);margin-top:44px}}
.ttlArt{{position:absolute;right:40px;top:120px;width:860px;height:840px;opacity:.9}}
.ttlArt svg{{width:100%;height:100%;font-family:var(--f)}}
.note{{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:1300px;text-align:center}}
.nIcon{{width:110px;height:110px;margin:0 auto 30px;border-radius:50%;border:5px solid var(--gold);color:var(--gold);font-size:70px;font-weight:800;display:grid;place-items:center}}
.note h2{{margin:0 0 26px}}
.note p{{font-size:42px;line-height:1.4;color:#dbe4ea}}
.rules,.refs{{position:absolute;left:160px;top:110px;right:160px}}
.rules h2,.refs h2{{font-size:72px;margin-bottom:50px}}
ol{{list-style:none;display:grid;gap:26px}}
.rules li{{display:flex;align-items:center;gap:30px;font-size:44px;font-weight:700}}
.rules .n{{flex:none;width:74px;height:74px;border-radius:18px;background:var(--gold);color:#0b1117;display:grid;place-items:center;font-size:40px;font-weight:800}}
.refs li{{display:flex;gap:22px;font-size:27px;line-height:1.35;color:#cbd6de}}
.refs .n{{flex:none;color:var(--acc);font-weight:800}}
#progWrap{{position:absolute;left:0;right:0;bottom:0;height:8px;background:#16212a}}
#prog{{height:100%;width:100%;background:linear-gradient(90deg,var(--acc),var(--gold));transform-origin:0 50%}}
#brand{{position:absolute;right:110px;bottom:34px;font-size:22px;color:#5d6e7c;font-weight:600}}
"""

HTML = f"""<!doctype html>
<html lang="pt-BR" data-resolution="landscape">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=1920, height=1080"/>
<script src="assets/gsap.min.js"></script>
<style>{CSS}</style></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{total}" data-width="1920" data-height="1080">
{chr(10).join(secs)}
<div id="progWrap"><div id="prog"></div></div>
<div id="brand">Acesso venoso central · Jugular interna</div>
</div>
<script>
const tl = gsap.timeline({{ paused: true }});
{chr(10).join(x + ";" for x in tl)}
window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body></html>"""

OUT.write_text(HTML, encoding="utf-8")
print("total", total, "s,", len(S), "cenas")
