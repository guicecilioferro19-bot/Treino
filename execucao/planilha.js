// Gera um .xlsx de verdade, sem biblioteca externa. Cada aba: {nome, larguras, linhas:[[{v,s}|valor]]}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
export const S={normal:0,titulo:1,cab:2,bom:3,atencao:4,corrigir:5,num:6,nota:7};
const col=i=>{let s='';i++;while(i){s=String.fromCharCode(65+(i-1)%26)+s;i=Math.floor((i-1)/26)}return s};
const X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',NS='http://schemas.openxmlformats.org/';
const estilos=()=>{
  const fill=c=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`;
  const xf=(n,f,fi,h='left')=>`<xf numFmtId="${n}" fontId="${f}" fillId="${fi}" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${h}" vertical="top" wrapText="1"/></xf>`;
  const b=['left','right','top','bottom'].map(l=>`<${l} style="thin"><color rgb="FFD0D7D2"/></${l}>`).join('');
  return X+`<styleSheet xmlns="${NS}spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0"/></numFmts>
<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="15"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font></fonts>
<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('14532D')}${fill('DCFCE7')}${fill('FEF3C7')}${fill('FEE2E2')}</fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${b}<diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="8">${xf(0,0,0)}<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>${xf(0,2,2)}${xf(0,0,3)}${xf(0,0,4)}${xf(0,0,5)}${xf(164,0,0,'center')}${xf(0,3,0,'center')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
};
function aba(a){
  const linhas=a.linhas.map((l,r)=>{
    let alt=1;
    const cs=l.map((c,i)=>{const o=c!==null&&typeof c==='object'?c:{v:c};if(o.v===null||o.v===undefined||o.v==='')return `<c r="${col(i)}${r+1}" s="${o.s??0}"/>`;
      if(o.s!==S.titulo)alt=Math.max(alt,String(o.v).split('\n').reduce((n,p)=>n+Math.max(1,Math.ceil(p.length*1.12/(a.larguras[i]||12))),0));
      return typeof o.v==='number'?`<c r="${col(i)}${r+1}" s="${o.s??0}"><v>${o.v}</v></c>`:`<c r="${col(i)}${r+1}" s="${o.s??0}" t="inlineStr"><is><t xml:space="preserve">${esc(o.v)}</t></is></c>`}).join('');
    return `<row r="${r+1}" ht="${Math.min(400,alt*15+4)}" customHeight="1">${cs}</row>`}).join('');
  const cab=a.cabecalho;
  return X+`<worksheet xmlns="${NS}spreadsheetml/2006/main"><sheetViews><sheetView showGridLines="0" workbookViewId="0">${cab?`<pane ySplit="${cab}" topLeftCell="A${cab+1}" activePane="bottomLeft" state="frozen"/>`:''}</sheetView></sheetViews><cols>${a.larguras.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${linhas}</sheetData>${cab&&a.linhas.length>cab?`<autoFilter ref="A${cab}:${col(a.larguras.length-1)}${a.linhas.length}"/>`:''}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape"/></worksheet>`;
}
const TAB=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc=b=>{let c=~0;for(const x of b)c=TAB[(c^x)&255]^(c>>>8);return ~c>>>0};
function zip(arqs){
  const enc=new TextEncoder(),partes=[],dir=[];let pos=0;
  const num=(v,n)=>{const b=new Uint8Array(n);for(let i=0;i<n;i++)b[i]=(v>>>(8*i))&255;return b};
  const junta=l=>{const o=new Uint8Array(l.reduce((a,x)=>a+x.length,0));let p=0;for(const x of l){o.set(x,p);p+=x.length}return o};
  for(const [nome,txt] of arqs){
    const n=enc.encode(nome),d=enc.encode(txt),c=crc(d),meta=[num(20,2),num(0x800,2),num(0,2),num(0,2),num(0x21,2),num(c,4),num(d.length,4),num(d.length,4),num(n.length,2),num(0,2)];
    const loc=junta([num(0x04034b50,4),...meta,n,d]);
    dir.push(junta([num(0x02014b50,4),num(20,2),...meta,num(0,2),num(0,2),num(0,2),num(0,4),num(pos,4),n]));partes.push(loc);pos+=loc.length;
  }
  const d=junta(dir);return junta([...partes,d,num(0x06054b50,4),num(0,4),num(dir.length,2),num(dir.length,2),num(d.length,4),num(pos,4),num(0,2)]);
}
export function gerarXlsx(abas){
  const R=NS+'officeDocument/2006/relationships',PR=NS+'package/2006/relationships',T='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  return zip([
    ['[Content_Types].xml',X+`<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/>${abas.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${T}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels',X+`<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',X+`<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${abas.map((a,i)=>`<sheet name="${esc(a.nome)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',X+`<Relationships xmlns="${PR}">${abas.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${R}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rIdS" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',estilos()],
    ...abas.map((a,i)=>[`xl/worksheets/sheet${i+1}.xml`,aba(a)])]);
}
