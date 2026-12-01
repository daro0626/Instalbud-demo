import { decimal, pln } from './planner-engine.mjs?v=2.5';
import { PRICE_DATE } from './catalog-data.mjs?v=2.5';

import { needLabel, purchaseLabel, priceUnit } from './material-labels.mjs?v=2.5';

const palette = {
  a:[139,47,51], b:[181,29,42], c:[137,85,18], d:[40,63,103], e:[131,75,37],
};
const ink = [38,35,33], muted = [87,80,74], rule = [194,175,145], lightRule = [226,216,199], pale = [249,246,239];
const margin = 17, right = 193, bottom = 274, width = right-margin;
const pt = 25.4/72;
const regular = new URL('../vendor/fonts/IB-Sans-Regular.ttf', import.meta.url);
const bold = new URL('../vendor/fonts/IB-Sans-Bold.ttf', import.meta.url);
const serif = new URL('../vendor/fonts/IB-Serif-Regular.ttf', import.meta.url);

async function fontData(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Nie udało się wczytać kroju do PDF.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = '';
  for (let i=0; i<bytes.length; i+=8192) binary += String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
}

let resources;
function prepare() {
  if (!resources) {
    resources = Promise.all([
      import('../vendor/jspdf/jspdf-4.2.1.umd.min.js'),
      fontData(regular), fontData(bold), fontData(serif),
    ]).catch(error=>{ resources=undefined; throw error; });
  }
  return resources;
}

async function diagramImage(svg, accent) {
  if (!svg) return null;
  const styles = document.createElementNS(svg.namespaceURI,'style');
  styles.textContent = `
    svg{font:600 19px sans-serif;fill:rgb(${ink.join(',')})}
    .diag-box,.diag-layer{fill:#f4eee3;stroke:#675d52;stroke-width:2}
    .diag-hole{fill:#fff;stroke:rgb(${accent.join(',')});stroke-width:2}
    .diag-line,.diag-dash,.diag-stud{stroke:#675d52;stroke-width:2}
    .diag-dash{fill:none;stroke-dasharray:6 5}
    .diag-stud{stroke:rgb(${accent.join(',')})}`;
  svg.setAttribute('width','640');
  svg.setAttribute('height','300');
  svg.prepend(styles);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'}));
  try {
    const image = new Image();
    await new Promise((resolve,reject)=>{
      image.onload=resolve;
      image.onerror=reject;
      image.src=url;
    });
    const canvas = document.createElement('canvas');
    canvas.width=1280;
    canvas.height=600;
    const context=canvas.getContext('2d');
    context.fillStyle='#FFFFFF';
    context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(image,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}

const diagrams = {
  gk:'Wymiary ściany, otwory i układ okładziny. Linie przedstawiają podziały płyt i położenie profili, jeśli przewiduje je system.',
  floor:'Powierzchnia podłogi i kierunek układania, jeżeli podano wymiary, albo pole z dodanym zapasem.',
  facade:'Pola ścian i łączna powierzchnia otworów do odjęcia. Otwór na rysunku symbolizuje sumę podanych pól.',
  roof:'Przekrój połaci i rzut. Wymiary oraz kąt opisują przyjętą geometrię.',
  paint:'Przeliczenie powierzchni i warstw lub podział podanej ilości farby na pełne opakowania.',
};

export async function makeEstimate(data) {
  const accent = palette[data.variant] ?? palette.a;
  const [[, normalFont, boldFont, serifFont], illustration] = await Promise.all([
    prepare(), diagramImage(data.diagram,accent).catch(()=>null),
  ]);
  const { jsPDF } = globalThis.jspdf;
  const pdf = new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
  for (const [file, family, face, encoded] of [
    ['regular.ttf','Estimate Sans','normal',normalFont], ['bold.ttf','Estimate Sans','bold',boldFont],
    ['serif.ttf','Estimate Serif','normal',serifFont],
  ]) {
    pdf.addFileToVFS(file,encoded);
    pdf.addFont(file,family,face);
  }
  pdf.setProperties({title:`Kosztorys materiałów – ${data.title}`,subject:'Orientacyjne zestawienie materiałów',author:'INSTALBUD Trzebinia'});
  pdf.setLineHeightFactor(1.16);
  const date = new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date());
  let y;

  const label={ size:8.45, color:muted };
  const small={ size:9.1, color:muted };
  const body={ size:9.6 };
  const strong={ size:10, face:'bold' };
  const section={ size:15, face:'serif', color:accent };

  function style({size,face='normal',color=ink}) {
    pdf.setFont(face==='serif'?'Estimate Serif':'Estimate Sans',face==='serif'?'normal':face);
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
  }
  function text(value,x,baseline,format,options){
    style(format);
    pdf.text(value,x,baseline,options);
  }
  function wrap(value,span,format){
    style(format);
    return pdf.splitTextToSize(String(value),span);
  }
  const height = (lines,format) => lines.length*format.size*pt*1.16;
  function stripe(x,top,w,h,color){
    pdf.setFillColor(...color);
    pdf.rect(x,top,w,h,'F');
  }
  function line(top,color=rule,thickness=.25){
    pdf.setDrawColor(...color);
    pdf.setLineWidth(thickness);
    pdf.line(margin,top,right,top);
  }
  function startPage(continuation=false) {
    if(continuation) pdf.addPage();
    text('INSTAL',margin,23,{size:17,face:'bold'});
    const brandWidth=pdf.getTextWidth('INSTAL');
    text('BUD',margin+brandWidth,23,{size:17,face:'bold',color:accent});
    text('TRZEBINIA',margin,28,{size:8.1,color:muted},{charSpace:.55});
    text(date,right,22,body,{align:'right'});
    text('DEMONSTRACJA',right,28,{size:8.4,face:'bold',color:accent},{align:'right',charSpace:.38});
    line(32);
    y=39;
    if(continuation){
      text(data.title,margin,y,{size:17,face:'serif'});
      text('KOSZTORYS  /  CIĄG DALSZY',right,y,label,{align:'right'});
      y+=10;
    }
  }
  function heading(title){
    text(title,margin,y,section);
    y+=6.6;
  }

  const total=data.summary.items.length>data.summary.missing?pln(data.summary.total):'Do uzupełnienia';
  const totalLabel=data.summary.missing?'Suma pozycji z ceną brutto':'Razem materiały brutto';
  startPage();
  text('KOSZTORYS MATERIAŁÓW',margin,y,{size:9,face:'bold',color:accent},{charSpace:.32});
  y+=9;
  const headline={size:27,face:'serif'};
  const title=wrap(data.title,width-61,headline);
  text(title,margin,y,headline);
  text(total,right,y,{size:22,face:'serif',color:accent},{align:'right'});
  text(totalLabel,right,y+5.25,label,{align:'right'});
  y+=Math.max(12,height(title,headline)+1.5);
  const metricWidth=width/data.metrics.length;
  line(y);
  stripe(margin,y+.25,width,15.4,pale);
  for(const [i,[name,value,unit]] of data.metrics.entries()){
    const x=margin+i*metricWidth+3;
    text(wrap(name,metricWidth-5,label),x,y+4.4,label);
    text([decimal(value),unit].filter(Boolean).join(' '),x,y+13.3,{size:11.2,face:'bold'});
  }
  line(y+15.6,lightRule);
  y+=24.5;

  heading('Dane planera');
  const gap=6;
  const compactFigure=Boolean(illustration) && data.type!=='gk' && data.summary.items.length<=7;
  const settingsTop=y;
  const settingsWidth=compactFigure?94:width;
  const columns=!compactFigure && data.settings.length>6?3:2;
  const colWidth=(settingsWidth-(columns-1)*gap)/columns;
  for(let i=0;i<data.settings.length;i+=columns){
    const row=data.settings.slice(i,i+columns).map(([name,value])=>{
      const captions=wrap(name,colWidth,label);
      const values=wrap(value,colWidth,body);
      return {captions,values,h:height(captions,label)+height(values,body)+1.55};
    });
    const rowHeight=Math.max(...row.map(cell=>cell.h));
    if(y+rowHeight > bottom){startPage(true);heading('Dane planera');}
    for(const [column,{captions,values}] of row.entries()){
      const x=margin+column*(colWidth+gap);
      text(captions,x,y,label);
      text(values,x,y+height(captions,label)+.45,body);
    }
    y+=rowHeight;
  }

  if(compactFigure){
    const x=margin+settingsWidth+gap;
    const figureW=right-x;
    const figureH=figureW*300/640;
    text('Schemat',x,settingsTop-6.6,section);
    pdf.addImage(illustration,'PNG',x,settingsTop-2,figureW,figureH,'schemat','FAST');
    const caption=wrap(diagrams[data.type]??'Schemat poglądowy planera.',figureW,small);
    text(caption,x,settingsTop+figureH,small);
    y=Math.max(y,settingsTop+figureH+height(caption,small)+1.5);
  } else if(illustration){
    const figureW=data.type==='roof'?106:98;
    const figureH=figureW*300/640;
    if(y+figureH+10>bottom)startPage(true);
    y+=1.3;
    heading('Schemat');
    const left=margin+figureW+6;
    pdf.addImage(illustration,'PNG',margin,y-3,figureW,figureH,'schemat','FAST');
    text(wrap(diagrams[data.type]??'Schemat poglądowy planera.',right-left-3,small),left,y+11,small);
    y+=figureH-1.6;
  }

  const widths=[68,24,24,28,width-144];
  const addresses=widths.map((_,i)=>margin+widths.slice(0,i).reduce((a,b)=>a+b,0));
  const tableY=15;
  function tableHeader(){
    heading('Lista zakupów');
    stripe(margin,y-3.5,width,8.5,pale);
    line(y-3.5);
    line(y+5,lightRule);
    const header=['Rodzaj i produkt','Potrzeba','Kup','Cena za jedn.','Wartość'];
    for(const [i,name] of header.entries()){
      const isName=i===0;
      text(name,addresses[i]+(isName?2:widths[i]-2),y+1.6,{size:8.55,face:'bold'},isName?{}:{align:'right'});
    }
    y+=5.2;
  }
  const tableRows=data.summary.items.map(row=>{
    const rowText=[
      [[row.title,strong],[row.detail,small]],
      [[needLabel(row),body]],
      [[purchaseLabel(row.quantity,row.units),{size:9.5,face:'bold'}]],
      [[row.price===null?'—':pln(row.price),body],[priceUnit(row.units),label]],
      [[row.value===null?'—':pln(row.value),strong]],
    ];
    const cells=rowText.map((cell,index)=>cell.filter(([value])=>value).map(([value,format])=>({lines:wrap(value,widths[index]-4,format),format})));
    const blockHeight=Math.max(...cells.map(cell=>cell.reduce((h,part)=>h+height(part.lines,part.format),0)));
    return {cells,h:Math.max(9.8,blockHeight+3.1)};
  });
  const prices=data.hasDemo
    ? 'Zestawienie zawiera fikcyjną pozycję demo. Kwoty dotyczą materiałów, bez robocizny i dostawy.'
    : `Orientacyjne ceny brutto z ${PRICE_DATE} i wartości wpisane w planerze. Kwoty obejmują materiały, bez robocizny i dostawy.`;
  const notes=[wrap(data.note,width,small),wrap(prices,width,small)];
  const notesH=notes.reduce((h,b)=>h+height(b,small)+1.6,0);
  const sumRows=rows=>rows.reduce((h,row)=>h+row.h,0);
  const afterTable=y+tableY+sumRows(tableRows);
  const compactEnding=pdf.getNumberOfPages()===1 && !data.summary.missing &&
    afterTable+32+notesH>bottom && afterTable+15+notesH<=bottom;
  const closingH=(compactEnding?15:32)+notesH;
  let pageStart=0;
  while(pageStart<tableRows.length){
    const remaining=tableRows.slice(pageStart);
    const firstHeight=sumRows(remaining.slice(0,Math.min(3,remaining.length)));
    if(y+tableY+firstHeight>bottom) startPage(true);
    const fitsAll=y+tableY+sumRows(remaining)+closingH<=bottom;
    const available=bottom-y-tableY;
    let count=remaining.length;
    if(!fitsAll){
      count=0;
      let used=0;
      while(count<remaining.length && used+remaining[count].h<=available){
        used+=remaining[count].h;
        count++;
      }
      const left=remaining.length-count;
      if(left<3 && count>=6)count-=3-left;
      // A short list fits intact on the next page together with the total.
      if(pageStart===0 && remaining.length<=5 && remaining.length+1>count &&
          tableY+sumRows(remaining)+closingH<=bottom-52 && y>95){
        startPage(true);
        count=remaining.length;
      }
    }
    tableHeader();
    for(const row of remaining.slice(0,count)){
      for(const [i,cell] of row.cells.entries()){
        const isName=i===0;
        let baseline=y+4.1;
        for(const part of cell){
          text(part.lines,addresses[i]+(isName?2:widths[i]-2),baseline,part.format,isName?{}:{align:'right'});
          baseline+=height(part.lines,part.format);
        }
      }
      y+=row.h;
      line(y,lightRule,.18);
    }
    pageStart+=count;
    if(pageStart<tableRows.length)startPage(true);
  }

  if(y+closingH>bottom)startPage(true);
  if(compactEnding)y+=8;
  else {
    y+=3.8;
    stripe(margin,y,width,13.4,pale);
    line(y);
    text(totalLabel,margin+3,y+5.8,strong);
    text(total,right-3,y+9.1,{size:16,face:'serif',color:accent},{align:'right'});
    if(data.summary.missing) text(`Brak ceny w ${data.summary.missing} poz.`,margin+3,y+10.3,label);
    y+=21.3;
  }
  heading('Założenia i ceny');
  for(const paragraph of notes){
    text(paragraph,margin,y,small);
    y+=height(paragraph,small)+1.6;
  }

  const pages=pdf.getNumberOfPages();
  for(let page=1;page<=pages;page++){
    pdf.setPage(page);
    line(279.5);
    text('Instalbud Trzebinia · ul. Kościuszki 57 · tel. 32 612 20 71',margin,284.5,label);
    text(`${page} / ${pages}`,right,284.5,label,{align:'right'});
    text('instalbud.trzebinia@2gb.pl',margin,289,label);
    pdf.link(margin,285.5,50,4,{url:'mailto:instalbud.trzebinia@2gb.pl'});
  }
  return pdf.output('blob');
}
