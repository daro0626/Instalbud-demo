import { BOARDS, SYSTEMS, FLOORS, ROOFS, PAINTS, calculate, cost, defaults, decimal, pln, titles } from './planner-engine.mjs?v=2.6';
import { PRICE_DATE } from './catalog-data.mjs?v=2.6';

import { demoProducts } from './demo-stock.mjs?v=2.6';
import { product, material, needLabel, purchaseLabel, priceUnit, unitPrice } from './material-labels.mjs?v=2.6';

const labelOptions = entries => Object.entries(entries).map(([id, value]) => [id, value.label || value.name]);
const select = (id, label, options, when) => ({ id, label, options, when });
const number = (id, label, min, max, step, unit, hint, when) => ({ id, label, min, max, step, unit, hint, when });
const yesNo = [['no','Nie'],['yes','Tak']];
const frame = v => SYSTEMS[v.system].profiles;
const forRoom = v => v.method === 'room';
const floorDimensions = v => v.method !== 'area';
const customPack = v => v.packageMode === 'custom';
const packageMode = select('packageMode','Wielkość opakowania',[['catalog','Według wybranego przykładu'],['custom','Wpiszę dane z etykiety']]);
const packageSize = (max, unit) => number('packageSize','Ilość w opakowaniu',.1,max,unit === 'l' ? .05 : .001,unit,'Przepisz wartość z etykiety. Cenę tego opakowania wpisz w tabeli.',customPack);
const merchandise = row => material(row.code,row.custom);

const fields = {
  gk: [
    select('system','System i liczba warstw',labelOptions(SYSTEMS)),
    select('board','Rodzaj i format płyty',labelOptions(BOARDS)),
    number('length','Długość ściany',1,25,.01,'m','Zmierz poziomo między ścianami bocznymi.'),
    number('height','Wysokość ściany',1.8,3,.01,'m','Od gotowej podłogi do stropu.'),
    select('spacing','Rozstaw osiowy profili',[],frame),
    number('uneven','Nierówność podłoża',0,20,1,'mm','Zmierz odchyłkę łatą. Większe nierówności wymagają innego rozwiązania.',v=>!frame(v)),
    select('insulation','Wypełnienie z wełny',yesNo,frame),
  ],
  floor: [
    select('product','Rodzaj podłogi i produkt',labelOptions(FLOORS)),
    select('method','Dane o pomieszczeniu',[['dimensions','Mam długość i szerokość'],['area','Znam łączną powierzchnię']]),
    number('length','Długość pomieszczenia',1,30,.01,'m','',floorDimensions), number('width','Szerokość pomieszczenia',1,30,.01,'m','',floorDimensions),
    number('area','Powierzchnia podłogi',.1,900,.01,'m²','Wpisz pole z pomiaru lub projektu.',v=>!floorDimensions(v)),
    select('direction','Kierunek układania',[['long','Wzdłuż długości'],['cross','W poprzek']],floorDimensions),
    select('skirtingMode','Listwy',[['perimeter','Oblicz z obwodu pomieszczenia'],['manual','Podam długość lub pomijam listwy']],floorDimensions),
    number('doors','Suma odcinków bez listew',0,20,.01,'m','Dodaj szerokości otworów drzwiowych i odcinki za zabudową.',v=>floorDimensions(v) && v.skirtingMode!=='manual'),
    number('skirting','Długość listew do montażu',0,120,.01,'m','Podaj długość po odjęciu przejść. Zostaw 0, jeśli liczysz samą podłogę.',v=>!floorDimensions(v) || v.skirtingMode==='manual'),
    packageMode, packageSize(10,'m²'),
    select('heated','Ogrzewanie podłogowe',yesNo), select('damp','Podwyższona wilgotność',yesNo),
  ],
  facade: [
    select('eps','Grubość płyt EPS',[['eps10','10 cm · 3 m²/paczka'],['eps15','15 cm · 2 m²/paczka'],['eps20','20 cm · 1,5 m²/paczka']]),
    packageMode, packageSize(10,'m²'),
    number('perimeter','Obwód ocieplanych ścian',4,200,.1,'m','Zsumuj długości kolejnych ścian.'),
    number('height','Średnia wysokość',1,15,.01,'m','Szczyt trójkątny możesz przeliczyć na równoważne pole.'),
    number('openings','Suma pól okien i drzwi',0,600,.1,'m²','Dla prostokąta pomnóż szerokość przez wysokość.'),
    number('returns','Powierzchnia wykończenia ościeży',0,80,.1,'m²'),
    number('corners','Długość narożników',0,150,.1,'m'),
    number('fixings','Łączniki według projektu',4,12,1,'szt./m²'),
  ],
  roof: [
    select('shape','Kształt dachu',[['single','Jednospadowy'],['gable','Dwuspadowy'],['hip','Czterospadowy · równy kąt połaci']]),
    select('product','Rodzaj pokrycia',labelOptions(ROOFS)),
    number('length','Długość budynku',2,30,.01,'m','W kopertowym podaj dłuższą stronę.'),
    number('width','Szerokość budynku',2,20,.01,'m'),
    number('overhang','Wysięg okapu',0,1,.01,'m','Wymiar poziomy od ściany do dolnej krawędzi połaci.'),
    select('vergeMode','Wysięg przy szczycie',[['same','Taki jak przy okapie'],['custom','Inny wymiar']],v=>v.shape!=='hip'),
    number('verge','Wysięg przy szczycie',0,1,.01,'m','Wymiar poziomy poza ścianą szczytową, liczony po obu stronach.',v=>v.shape!=='hip' && v.vergeMode==='custom'),
    select('method','Jak znasz nachylenie?',[['angle','Mam kąt z projektu'],['rise','Mam wysokość i szerokość']]),
    number('angle','Kąt nachylenia',9,60,.1,'°','Kąt względem poziomu.',v=>v.method==='angle'),
    number('rise','Pionowy wznios połaci',.1,12,.01,'m','Wysokość od poziomu okapu do górnej krawędzi połaci.',v=>v.method==='rise'),
  ],
  paint: [
    select('product','Farba',labelOptions(PAINTS)),
    select('method','Pomiar powierzchni',[['area','Znam łączną powierzchnię'],['room','Oblicz z wymiarów pokoju'],['liters','Znam potrzebną liczbę litrów']]),
    number('area','Powierzchnia do malowania',.5,2000,.1,'m²','Po odjęciu okien i drzwi.',v=>v.method==='area'),
    number('liters','Potrzebna ilość farby',.1,2000,.1,'l','Podaj ilość przed zapasem.',v=>v.method==='liters'),
    number('length','Długość pokoju',1,40,.01,'m','',forRoom), number('width','Szerokość pokoju',1,40,.01,'m','',forRoom),
    number('height','Wysokość pokoju',1.8,10,.01,'m','',forRoom),
    number('openings','Suma pól okien i drzwi',0,200,.1,'m²','',forRoom),
    select('ceiling','Uwzględnij sufit',yesNo,forRoom),
    number('coats','Liczba warstw',1,4,1,'warstwy','',v=>v.method!=='liters'),
    number('coverage','Wydajność na warstwę',3,18,.1,'m²/l','Domyślnie według danych producenta. Wpisz wynik próby na swoim podłożu.',v=>v.method!=='liters'),
    packageMode, packageSize(25,'l'),
    select('primer','Dodaj grunt',yesNo,v=>v.method!=='liters'),
  ],
};
const reserveField = number('reserve','Zapas materiału',0,30,1,'%','Uwzględnij docinki, odpad i warunki montażu.');
const openingFields = [
  number('width','Szerokość',.2,1.8,.01,'m'), number('height','Wysokość',.2,2.5,.01,'m'),
  number('x','Od lewej krawędzi',.1,25,.01,'m'), number('y','Od podłogi',0,3,.01,'m','Zero dla drzwi.'),
];
const html = value => String(value).replace(/[&<>"']/g,char=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[char]));
const attr = (name,value) => value === undefined ? '' : ` ${name}="${html(value)}"`;
const load = key => { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } };
const save = (key, value) => { try { sessionStorage.setItem(key,JSON.stringify(value)); } catch { /* Optional. */ } };
const parse = str => str.trim() ? Number(str.replace(',','.')) : NaN;

function mount(owner) {
  const type = owner.dataset.planner;
  const form = owner.querySelector('.planner-controls');
  const output = owner.querySelector('.planner-result');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let resultFade;
  const status = owner.querySelector('.planner-live');
  const key = 'ib-v2-plan-' + type;
  const handoff = new URLSearchParams(location.search).has('doradca') ? load('ib-v23-handoff-'+type) : null;
  let values = { ...defaults[type], ...(type === 'gk' ? { openings: [] } : {}), ...(handoff?.values ?? load(key)) };
  if (handoff) {
    values.advisorColor=handoff.color ?? null;
    values.advisorSource=true;
    try{sessionStorage.removeItem('ib-v23-handoff-'+type);}catch { /* Optional. */ }
  }
  let paintColor = values.advisorColor ?? null;
  let advisorPreset = Boolean(values.advisorSource);
  let prices = load('ib-v2-prices') || {};
  let plan, pdfUrl;
  let pdfRevision = 0;
  const valueFor = code => unitPrice(code,prices);

  function control(field, inputValue, suffix = '') {
    const id = 'p-' + field.id + suffix;
    const hint = field.hint ? `<small id="${id}-hint">${html(field.hint)}</small>` : '';
    if (field.options) {
      const options = field.id === 'spacing' ? SYSTEMS[values.system].spacings.map(n=>[n,decimal(n*1000)+' mm']) : field.options;
      return `<div class="parameter"><label for="${id}">${html(field.label)}</label><select id="${id}" data-param="${field.id}">${options.map(([value,name])=>`<option value="${html(value)}"${String(value)===String(inputValue) ? ' selected' : ''}>${html(name)}</option>`).join('')}</select></div>`;
    }
    const bounded = Math.min(field.max,Math.max(field.min,Number(inputValue) || field.min));
    const fill = (bounded-field.min)*100/(field.max-field.min);
    const group = suffix ? ` data-opening="${suffix.slice(1)}"` : '';
    const description = field.hint ? attr('aria-describedby',id+'-hint') : '';
    return `<div class="parameter parameter-slider">
      <label id="${id}-label" for="${id}">${html(field.label)}</label>
      <span class="exact"><input id="${id}" data-param="${field.id}"${group} type="number" inputmode="decimal" min="${field.min}" max="${field.max}" step="${field.step}" value="${Number.isFinite(inputValue)?inputValue:''}"${description}><span>${html(field.unit)}</span></span>
      <input type="range" min="${field.min}" max="${field.max}" step="${field.step}" value="${bounded}" style="--fill:${fill}%" aria-labelledby="${id}-label" aria-valuetext="${decimal(bounded)} ${html(field.unit)}" data-param="${field.id}"${group}${description}>
      <div class="bounds" aria-hidden="true"><span>${decimal(field.min)} ${html(field.unit)}</span><span>${decimal(field.max)} ${html(field.unit)}</span></div>${hint}
    </div>`;
  }

  function buildControls(focusId) {
    const currentFields = [...fields[type],reserveField].filter(field=>!field.when || field.when(values));
    const openingList = type === 'gk' ? `<fieldset class="opening-list"><legend>Otwory w ścianie</legend>${values.openings.map((item,index)=>`<div class="opening"><div class="opening-title"><h3>Otwór ${index+1}</h3><button type="button" class="link-btn" data-remove="${index}" aria-label="Usuń otwór ${index+1}">Usuń</button></div>${openingFields.map(field=>control(field,item[field.id],'-'+index)).join('')}</div>`).join('')}<button class="btn btn-line btn-sm" type="button" data-add${values.openings.length >=5?' disabled':''}>Dodaj otwór</button></fieldset>` : '';
    form.innerHTML = currentFields.map(field=>control(field,values[field.id])).join('') + openingList + '<button type="button" class="link-btn" data-reset>Przywróć dane przykładowe</button>';
    if (focusId) form.querySelector('#'+CSS.escape(focusId))?.focus();
  }

  function syncRange(input,value,unit) {
    if (Number.isFinite(value)) input.value=value;
    const rangeValue=input.valueAsNumber;
    input.style.setProperty('--fill',`${(rangeValue-Number(input.min))*100/(Number(input.max)-Number(input.min))}%`);
    input.setAttribute('aria-valuetext',`${decimal(rangeValue)} ${unit}`);
  }
  form.addEventListener('submit', event=>event.preventDefault());
  form.addEventListener('input', event=>{
    const input=event.target;
    const id=input.dataset.param;
    if (!id) return;
    if (input.tagName === 'SELECT') {
      values[id]=id==='spacing'?Number(input.value):input.value;
      if (id==='system') {
        const choices=SYSTEMS[values.system].spacings;
        if (!choices.includes(values.spacing)) values.spacing=choices[0] || .6;
        buildControls(input.id);
      }
      if (['method','shape','packageMode','vergeMode','skirtingMode'].includes(id)) buildControls(input.id);
      if (id==='product' && type==='paint') {
        values.coverage=PAINTS[values.product].capacity;
        paintColor=null;
        values.advisorColor=null;
        buildControls(input.id);
      }
    } else {
      const value=parse(input.value);
      const group=input.closest('.parameter');
      const parent=input.dataset.opening===undefined?values:values.openings[Number(input.dataset.opening)];
      parent[id]=value;
      if (input.type==='range') group.querySelector('input[type="number"]').value=input.value;
      syncRange(group.querySelector('[type="range"]'),value,group.querySelector('.exact span').textContent);
    }
    update(input.tagName === 'SELECT');
  });
  form.addEventListener('click', event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const index=button.dataset.remove;
    if (index!==undefined) values.openings.splice(Number(index),1);
    else if (button.hasAttribute('data-add')) {
      values.openings.push({width: .9,height:Math.min(2.05,values.height-.1),x: Math.min(values.length-.2,.6+values.openings.length*1.1),y:0});
    } else if (button.hasAttribute('data-reset')) {
      values={...defaults[type],...(type==='gk'?{openings:[]}: {})};
      paintColor=null;
      advisorPreset=false;
    } else return;
    buildControls(index!==undefined || button.hasAttribute('data-add') ? 'p-width-'+(values.openings.length-1) : 'p-'+fields[type][0].id);
    update(true);
  });

  function costTable(rows) {
    const { items }=cost(rows,valueFor);
    return `<table class="basket"><caption>Lista zakupów · ceny brutto w PLN</caption><thead><tr><th scope="col">Materiał i opakowanie</th><th scope="col">Potrzeba</th><th scope="col">Kup</th><th scope="col">Cena jednostkowa brutto</th><th scope="col">Wartość</th></tr></thead><tbody>${items.map(row=>{
      const item=merchandise(row);
      const name=product(row.code) && !demoProducts[row.code] ? `<a href="katalog.html#${row.code}">${html(item.title)}</a>` : html(item.title);
      const unit=priceUnit(item.units);
      const color=paintColor && row.code===values.product && type==='paint' ? ' · '+paintColor : '';
      return `<tr data-row="${row.code}"><th scope="row">${name}<small>${html(item.detail+color)}</small></th><td data-label="Potrzeba">${needLabel(row)}</td><td data-label="Kup"><strong>${purchaseLabel(row.quantity,item.units)}</strong></td><td data-label="Cena jednostkowa"><input type="number" inputmode="decimal" min="0" max="100000" step=".01" data-price="${html(row.priceKey ?? row.code)}" aria-label="Cena ${unit} brutto · ${html(item.title)}" value="${row.price??''}" placeholder="—"><small class="price-unit">${unit}${demoProducts[row.code]?' · demo':''}</small></td><td data-label="Wartość" class="row-total">${row.value===null?'—':pln(row.value)}</td></tr>`;
    }).join('')}</tbody></table>`;
  }

  function refreshTotals() {
    const summary=cost(plan.rows,valueFor);
    for(const item of summary.items) {
      output.querySelector(`[data-row="${item.code}"] .row-total`).textContent=item.value===null?'—':pln(item.value);
    }
    output.querySelector('.sum-value').textContent=summary.missing===summary.items.length?'—':pln(summary.total);
    output.querySelector('.sum-label').textContent=summary.missing ? `Suma częściowa · brak cen: ${summary.missing}` : 'Razem brutto';
    for (const [i,variant] of (plan.comparisons||[]).entries()) {
      const compare=cost(variant.rows,valueFor);
      output.querySelector(`[data-compare="${i}"] .comparison-cost`).textContent=compare.missing ? pln(compare.total)+' · częściowo' : pln(compare.total);
    }
    status.textContent=`${plan.rows.length} pozycji. ${summary.missing ? `Suma częściowa ${pln(summary.total)}. Brak cen: ${summary.missing}.` : `Razem ${pln(summary.total)}.`}`;
    return summary;
  }

  function resetPdf() {
    pdfRevision++;
    if (pdfUrl) {
      const stale = pdfUrl;
      pdfUrl=undefined;
      setTimeout(()=>URL.revokeObjectURL(stale), 1600);
    }
    const button=output.querySelector('[data-pdf]');
    if (button) button.disabled=false;
    const link=output.querySelector('[data-pdf-open]');
    if (link) {
      link.hidden=true;
      link.removeAttribute('href');
    }
    const message=output.querySelector('[data-pdf-status]');
    if (message) message.textContent='';
  }

  function update(fade=false) {
    resultFade?.cancel();
    if(fade && !reduceMotion.matches)resultFade=output.animate([{opacity:.55},{opacity:1}],{duration:180,easing:'ease-out'});
    resetPdf();
    save(key,values);
    try { plan=calculate(type,values); }
    catch (error) {
      if (!(error instanceof RangeError)) throw error;
      plan=null;
      output.innerHTML=`<p class="planner-error" role="alert">${html(error.message)}</p>`;
      status.textContent='Sprawdź dane w formularzu.';
      return;
    }
    const compare=plan.comparisons ? `<div class="comparison"><h3>Porównanie podłóg w tym samym pomieszczeniu</h3><ul>${plan.comparisons.map((v,i)=>`<li data-compare="${i}"${v.selected?' class="chosen"':''}><span>${html(v.name)}${v.selected?' · wybrano':''}</span><strong class="comparison-cost"></strong></li>`).join('')}</ul></div>` : '';
    output.innerHTML=`${advisorPreset?'<p class="planner-prefill">Dane uzupełnione przez Doradcę INSTALBUD.</p>':''}<div class="planner-metrics">${plan.metrics.map(([label,value,unit])=>`<div><span>${html(label)}</span><strong>${decimal(value)} ${unit}</strong></div>`).join('')}</div>
      <figure class="scheme">${draw(plan.diagram)}<figcaption>Schemat wymiarów i układu materiału. ${html(plan.note)}</figcaption></figure>
      ${costTable(plan.rows)}<div class="planner-total"><div><span class="sum-label"></span><strong class="sum-value"></strong></div><div class="row"><button class="btn btn-main btn-sm" type="button" data-pdf>Pobierz kosztorys PDF</button><a class="btn btn-line btn-sm" href="kontakt.html#zapytanie" data-share>Dołącz do zapytania demo</a></div></div>
      <div class="planner-export"><button class="link-btn" type="button" data-csv>Eksportuj dane CSV</button><a href="#" data-pdf-open target="_blank" rel="noopener" hidden>Otwórz PDF</a><p class="fine" data-pdf-status role="status"></p></div>
      <p class="fine">${type==='paint' && values.product==='demo-ceresit'?'Fikcyjna cena demo za wiadro farby Ceresit. Pozostałe ceny są orientacyjne.':'Orientacyjne ceny brutto · '+PRICE_DATE+'. O wycenę zamówienia zapytaj skład.'} Robocizna i dostawa są wyceniane osobno. Puste pole uzupełnij wybraną ceną. <a href="katalog.html#metoda">Źródła cen i jednostki</a></p>${compare}`;
    refreshTotals();
  }

  output.addEventListener('input',event=>{
    const input=event.target;
    if (!input.dataset.price || !plan) return;
    const value=parse(input.value);
    prices[input.dataset.price]=Number.isFinite(value) && value>=0 && value<=100000 ? value : null;
    save('ib-v2-prices',prices);
    resetPdf();
    refreshTotals();
  });
  function settingsForPdf() {
    const relevant = field => (!field.when || field.when(values)) &&
      !(field.id==='vergeMode' && values.vergeMode==='custom');
    const settings = [...fields[type],reserveField].filter(relevant).map(field=>{
      const value=values[field.id];
      const label=field.id==='spacing' ? decimal(value*1000)+' mm'
        : field.options ? field.options.find(([id])=>id===value)?.[1]
        : `${decimal(value,3)} ${field.unit}`;
      return [field.label,label??String(value)];
    });
    if (type==='gk') values.openings.forEach((item,index)=>{
      settings.push([`Otwór ${index+1}`,`${decimal(item.width)} × ${decimal(item.height)} m · od lewej ${decimal(item.x)} m · od podłogi ${decimal(item.y)} m`]);
    });
    if (type==='paint' && paintColor) settings.push(['Kolor z rozmowy',paintColor+' · demo']);
    return settings;
  }

  async function downloadPdf(button) {
    const message=output.querySelector('[data-pdf-status]');
    const link=output.querySelector('[data-pdf-open]');
    const filename=`instalbud-kosztorys-${type}.pdf`;
    if (pdfUrl) {
      saveFile(pdfUrl, filename);
      return;
    }
    const revision=++pdfRevision;
    const snapshot={
      type, title:titles[type], variant:document.body.className.match(/\bv-([a-e])\b/)?.[1],
      summary:cost(plan.rows,valueFor), settings:settingsForPdf(), metrics:plan.metrics, note:plan.note, hasDemo:plan.rows.some(row=>demoProducts[row.code]),
      diagram:output.querySelector('.scheme svg')?.cloneNode(true),
    };
    snapshot.summary.items=snapshot.summary.items.map(row=>({...row,...merchandise(row)}));
    button.disabled=true;
    message.textContent='Przygotowuję kosztorys…';
    try {
      const { makeEstimate }=await import('./planner-pdf.mjs?v=2.6');
      const file=await makeEstimate(snapshot);
      if (revision!==pdfRevision) return;
      pdfUrl=URL.createObjectURL(file);
      link.href=pdfUrl;
      link.hidden=false;
      message.textContent='Kosztorys jest gotowy.';
      saveFile(pdfUrl,filename);
    } catch (error) {
      if (revision===pdfRevision) message.textContent='Nie udało się przygotować PDF. Spróbuj ponownie.';
      console.error(error);
    } finally { if (revision===pdfRevision) button.disabled=false; }
  }

  output.addEventListener('click',event=>{
    if (!plan) return;
    const pdfButton=event.target.closest('[data-pdf]');
    if (pdfButton) { void downloadPdf(pdfButton); return; }
    if (event.target.closest('[data-share]')) {
      const summary=cost(plan.rows,valueFor);
      const text=plan.metrics.map(([label,value,unit])=>`${label}: ${decimal(value)} ${unit}`).join(', ');
      try {
        sessionStorage.setItem('ib-kat', owner.dataset.category);
        sessionStorage.setItem('ib-calc', `${titles[type]} · ${text} · ${summary.missing?'suma częściowa':'szacunkowy koszt'} ${pln(summary.total)}`);
      } catch { /* Optional. */ }
    }
    if (!event.target.closest('[data-csv]')) return;
    const lines=[['Materiał','Produkt i opakowanie','Ilość do zakupu','Cena jednostkowa brutto PLN','Wartość PLN']];
    for (const row of cost(plan.rows,valueFor).items) {
      const p=merchandise(row);
      lines.push([p.title,p.detail,decimal(row.quantity),row.price===null?'':decimal(row.price),row.value===null?'':decimal(row.value)]);
    }
    const csv=lines.map(line=>line.map(field=>`"${String(field).replaceAll('"','""')}"`).join(';')).join('\r\n');
    const href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
    saveFile(href,`instalbud-${type}-demo.csv`);
    setTimeout(()=>URL.revokeObjectURL(href),1500);
  });
  buildControls();
  update();
}

function saveFile(href,filename) {
  const link=document.createElement('a');
  link.href=href;
  link.download=filename;
  document.body.append(link);
  link.click();
  link.remove();
}

const line=(x,y,x2,y2,cls='diag-line')=>`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
const text=(x,y,content,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${html(content)}</text>`;
const box=(x,y,w,h,cls='diag-box')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}"/>`;
function draw(data) {
  let picture='';
  const label={ wall:'Schemat ściany z otworami',floor:'Schemat kierunku układu podłogi',floorArea:'Powierzchnia podłogi i zapas',roof:'Przekrój i rzut dachu',facade:'Pomiar powierzchni elewacji',paint:'Powierzchnia malowania i warstwy','paint-volume':'Podział ilości farby na pełne opakowania' }[data.kind];
  if (data.kind==='wall') {
    picture=box(64,42,512,190);
    for(const x of data.studs) picture+=line(64+x/data.width*512,42,64+x/data.width*512,232,'diag-stud');
    for(const x of data.boards) picture+=line(64+x/data.width*512,42,64+x/data.width*512,232,'diag-dash');
    data.openings.forEach(o=>{picture+=box(64+o.x/data.width*512,232-(o.y+o.h)/data.height*190,o.w/data.width*512,o.h/data.height*190,'diag-hole');});
    picture+=text(320,270,decimal(data.width)+' m')+text(10,142,decimal(data.height)+' m','start');
  } else if (data.kind==='floor') {
    picture=box(64,40,512,200);
    const span=data.across?data.width:data.height;
    const n=Math.min(35,Math.ceil(span/data.row));
    for(let i=1;i<n;i++) picture+=data.across?line(64+i/n*512,40,64+i/n*512,240,'diag-stud'):line(64,40+i/n*200,576,40+i/n*200,'diag-stud');
    picture+=text(320,277,`${decimal(data.width)} × ${decimal(data.height)} m · ${data.across?'w poprzek':'wzdłuż'}`);
  } else if (data.kind==='floorArea') {
    picture=box(64,58,512,155)+box(90,80,460,111,'diag-dash');
    picture+=text(320,132,`${decimal(data.area)} m² podłogi`);
    picture+=text(320,252,`${decimal(data.covered)} m² z zapasem`);
  } else if(data.kind==='roof') {
    const bottom=206, rise=128*Math.sin(data.angle*Math.PI/180), run=190;
    picture=`<path d="M56 ${bottom}h${run}v-${rise}z" class="diag-box"/>`;
    picture+=text(145,241,decimal(data.run)+' m · rzut')+text(255,bottom-rise+8,decimal(data.rise)+' m','start')+text(95,bottom-12,decimal(data.angle,1)+'°','start')+text(119,52,decimal(data.slope,2)+' m na spadku');
    picture+=box(366,79,220,128);
    if(data.shape==='gable') picture+=line(366,143,586,143,'diag-stud');
    if(data.shape==='hip') {
      const edge=110*(1-data.ridge/data.length);
      picture+=line(366,79,366+edge,143,'diag-stud')+line(366,207,366+edge,143,'diag-stud')+
        line(586,79,586-edge,143,'diag-stud')+line(586,207,586-edge,143,'diag-stud')+line(366+edge,143,586-edge,143,'diag-stud');
    }
    picture+=text(476,241,`Rzut ${decimal(data.length,1)} × ${decimal(data.width,1)} m`);
  } else if(data.kind==='facade') {
    picture=box(64,52,512,180)+box(245,109,130,80,'diag-hole')+text(310,158,decimal(data.openings,1)+' m²');
    picture+=text(320,274,`Obwód ${decimal(data.width)} m · wysokość ${decimal(data.height)} m`);
  } else if(data.kind==='paint-volume') {
    picture=box(72,73,230,151)+box(338,73,230,151,'diag-hole');
    picture+=text(187,121,'Potrzeba')+text(187,170,`${decimal(data.liters)} l`);
    picture+=text(453,121,'Pełne opakowania')+text(453,170,`${data.packs} × ${decimal(data.capacity)} l`);
  } else {
    for(let i=0;i<data.coats;i++) picture+=box(80+i*35,70+i*22,300,125,'diag-layer');
    picture+=text(442,91,decimal(data.area)+' m²','start')+text(442,134,data.coats+' warstwy','start')+text(442,176,decimal(data.liters,1)+' l','start');
  }
  return `<svg viewBox="0 0 640 300" role="img" aria-label="${label}">${picture}</svg>`;
}

const root = document.querySelector('[data-planner]');
if (root) mount(root);
