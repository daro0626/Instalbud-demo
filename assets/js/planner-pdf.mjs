import { decimal, pln } from './planner-engine.mjs?v=2.2';
import { PRICE_DATE } from './catalog-data.mjs';

const palette = {
  a:[139,47,51], b:[181,29,42], c:[137,85,18], d:[40,63,103], e:[131,75,37],
};
const white = [255,255,255], ink = [22,35,54], muted = [76,89,109], rule = [218,225,233], pale = [245,247,250];
const margin = 17, right = 193, bottom = 274, width = right-margin;
const pt = 25.4/72;
const regular = new URL('../vendor/fonts/IB-Sans-Regular.ttf', import.meta.url);
const bold = new URL('../vendor/fonts/IB-Sans-Bold.ttf', import.meta.url);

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
      fontData(regular), fontData(bold),
    ]).catch(error=>{ resources=undefined; throw error; });
  }
  return resources;
}

async function diagramImage(svg, accent) {
  if (!svg) return null;
  const styles = document.createElementNS(svg.namespaceURI,'style');
  styles.textContent = `
    svg{font:600 19px sans-serif;fill:rgb(${ink.join(',')})}
    .diag-box,.diag-layer{fill:#e9edf4;stroke:#626d80;stroke-width:2}
    .diag-hole{fill:#fff;stroke:rgb(${accent.join(',')});stroke-width:2}
    .diag-line,.diag-dash,.diag-stud{stroke:#626d80;stroke-width:2}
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

export async function makeEstimate(data) {
  const accent = palette[data.variant] ?? palette.a;
  const [[, normalFont, boldFont], illustration] = await Promise.all([
    prepare(), diagramImage(data.diagram,accent).catch(()=>null),
  ]);
  const { jsPDF } = globalThis.jspdf;
  const pdf = new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
  for (const [file, face, encoded] of [['regular.ttf','normal',normalFont],['bold.ttf','bold',boldFont]]) {
    pdf.addFileToVFS(file,encoded);
    pdf.addFont(file,'Estimate Sans',face);
  }
  pdf.setProperties({title:`Kosztorys materiałów – ${data.title}`,subject:'Orientacyjne zestawienie materiałów',author:'INSTALBUD Trzebinia'});
  const date = new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw'}).format(new Date());
  let y;

  function setText(size, boldFace = false, color = ink) {
    pdf.setFont('Estimate Sans',boldFace ? 'bold' : 'normal');
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
  }
  const linesFor = (text,w) => pdf.splitTextToSize(String(text),w);
  function stripe(x, top, w, h, color) {
    pdf.setFillColor(...color);
    pdf.rect(x,top,w,h,'F');
  }
  function divider(top) {
    pdf.setDrawColor(...rule);
    pdf.setLineWidth(.3);
    pdf.line(margin,top,right,top);
  }
  function startPage(continuation) {
    if (continuation) pdf.addPage();
    stripe(margin,14,10,1.3,accent);
    setText(17,true);
    pdf.text('INSTAL',margin,23);
    const brandWidth = pdf.getTextWidth('INSTAL');
    pdf.setTextColor(...accent);
    pdf.text('BUD',margin+brandWidth,23);
    setText(8,false,muted);
    pdf.text('TRZEBINIA',margin,28.5);
    pdf.text(date,right,22,{align:'right'});
    pdf.text('DEMONSTRACJA',right,28.5,{align:'right'});
    divider(32);
    y=42;
    if (continuation) {
      setText(12,true);
      pdf.text(data.title,margin,y);
      y+=10;
    }
  }
  function paragraph(text, size=9, color=muted) {
    setText(size,false,color);
    const lines=linesFor(text,width);
    pdf.text(lines,margin,y);
    y+=lines.length*size*pt*1.17+2.2;
  }
  function heading(text) {
    setText(11,true,accent);
    pdf.text(text,margin,y);
    y+=6.5;
  }
  const qty = (n,unit='') => [decimal(n,3),unit].filter(Boolean).join(' ');
  const total = data.summary.items.length > data.summary.missing ? pln(data.summary.total) : 'Do uzupełnienia';
  const totalLabel = data.summary.missing ? 'Suma wycenionych pozycji brutto' : 'Razem materiały brutto';

  startPage(false);
  setText(9,true,accent);
  pdf.text('KOSZTORYS MATERIAŁÓW',margin,y);
  setText(12,true,accent);
  pdf.text(total,right,y,{align:'right'});
  setText(7.5,false,muted);
  pdf.text(totalLabel,right,y+4.2,{align:'right'});
  y+=11;
  setText(25,true);
  const title=linesFor(data.title,width);
  pdf.text(title,margin,y);
  y+=title.length*10.4-3;
  const stripW=width/data.metrics.length;
  stripe(margin,y,width,17.5,pale);
  data.metrics.forEach(([label,value,unit], i)=>{
    const x=margin+i*stripW+3.4;
    setText(7.7,false,muted);
    pdf.text(linesFor(label,stripW-7),x,y+4.5);
    setText(10.3,true);
    pdf.text([decimal(value),unit].filter(Boolean).join(' '),x,y+13.8);
  });
  y+=26;
  heading('Dane planera');
  const half=(width-8)/2;
  for (let i=0; i<data.settings.length; i+=2) {
    const cells=data.settings.slice(i,i+2).map(([label,value])=>{
      setText(7.6,false,muted);
      const captions=linesFor(label,half);
      setText(9.2,true);
      return {captions,values:linesFor(value,half)};
    });
    const rowHeight=Math.max(...cells.map(cell=>cell.captions.length*3.2+cell.values.length*3.85+1.6));
    if (y+rowHeight > bottom) { startPage(true); heading('Dane planera'); }
    cells.forEach(({captions,values},column)=>{
      const x=margin+column*(half+8);
      setText(7.6,false,muted);
      pdf.text(captions,x,y);
      setText(9.2,true);
      pdf.text(values,x,y+captions.length*3.2+1);
    });
    y+=rowHeight;
  }
  if (illustration) {
    if (y+55 > bottom) startPage(true);
    y+=4;
    heading('Schemat');
    pdf.addImage(illustration,'PNG',margin,y-3,100,46.875,'schemat','FAST');
    y+=47;
  }

  const tableX=[margin,87,114,132,161,right];
  function tableHeader() {
    heading('Lista zakupów');
    stripe(margin,y-3.8,width,8.5,ink);
    setText(8,true,white);
    pdf.text('Materiał / opakowanie',margin+3,y+1.5);
    ['Potrzeba','Zakup','Cena brutto','Wartość'].forEach((label,i)=>{
      pdf.text(label,tableX[i+2]-3,y+1.5,{align:'right'});
    });
    y+=4.7;
  }
  if (y+37>bottom) startPage(true);
  tableHeader();
  for (const [i,row] of data.summary.items.entries()) {
    setText(8.7,true);
    const material=linesFor(row.name,64);
    setText(7.6,false,muted);
    const packaging=linesFor(row.pack,64);
    const h=Math.max(14, material.length*3.55+packaging.length*3.2+6);
    if (y+h>bottom-6) { startPage(true); tableHeader(); }
    stripe(margin,y,width,h,i%2?pale:white);
    setText(8.7,true);
    pdf.text(material,margin+3,y+5.2);
    setText(7.6,false,muted);
    pdf.text(packaging,margin+3,y+5.2+material.length*3.55);
    setText(8.2);
    const cells=[qty(row.requirement,row.unit),qty(row.quantity),row.price===null?'—':pln(row.price),row.value===null?'—':pln(row.value)];
    cells.forEach((value,k)=>pdf.text(linesFor(value,tableX[k+2]-tableX[k+1]-5),tableX[k+2]-3,y+5.2,{align:'right'}));
    y+=h;
    divider(y);
  }
  if (y+25>bottom) startPage(true);
  y+=4;
  stripe(margin,y,width,15,pale);
  setText(9,true,ink);
  pdf.text(totalLabel,margin+3,y+6.3);
  setText(13,true,accent);
  pdf.text(total,right-3,y+8.8,{align:'right'});
  if (data.summary.missing) {
    setText(7.5,false,muted);
    pdf.text(`Brak cen przy ${data.summary.missing} poz. w tabeli`,margin+3,y+11.7);
  }
  y+=24;
  if (y+42>bottom) startPage(true);
  heading('Założenia i ceny');
  paragraph(data.note);
  paragraph(`Ceny rynkowe brutto z ${PRICE_DATE} i wartości wprowadzone w planerze. Kwoty są orientacyjne i obejmują materiały. Robocizna i dostawa są wyceniane osobno.`);

  const pages=pdf.getNumberOfPages();
  for(let page=1; page<=pages; page++){
    pdf.setPage(page);
    divider(280);
    setText(7.6,false,muted);
    pdf.text('Instalbud Trzebinia · ul. Kościuszki 57 · tel. 32 612 20 71',margin,285);
    pdf.text(`${page} / ${pages}`,right,285,{align:'right'});
    pdf.text('instalbud.trzebinia@2gb.pl',margin,289.5);
    pdf.link(margin,286.7,51,4,{url:'mailto:instalbud.trzebinia@2gb.pl'});
  }
  return pdf.output('blob');
}
