import { catalogMatch, exactProduct, isTileAdhesive, categoryProducts, families } from './advisor-catalog.mjs?v=2.6';
import { calculate, cost, defaults, PAINTS, FLOORS, decimal, pln, purchaseRow, facadeFinishUse } from './planner-engine.mjs?v=2.6';
import { demoPaint, demoProducts, demoColors, demoFulfillment, demoDelivery, demoPaymentMethods } from './demo-stock.mjs?v=2.6';
import { product, material, purchaseLabel, priceUnit, needLabel, unitPrice } from './material-labels.mjs?v=2.6';

export const examples = [
  'Czy mogę u was zamówić farbę Ceresit? Potrzebuję 20 litrów.',
  'Panele na 24 m² z ogrzewaniem podłogowym',
  'Jak zamówić transport HDS?',
];

const wordsToNumber = {
  jeden:1, jedna:1, jedno:1, dwa:2, dwie:2, trzy:3, cztery:4, piec:5, szesc:6, siedem:7, osiem:8,
  dziewiec:9, dziesiec:10, dwanascie:12, pietnascie:15, dwadziescia:20, trzydziesci:30, czterdziesci:40, piecdziesiat:50,
};
const numberWords = new RegExp(`\\b(${Object.keys(wordsToNumber).join('|')})(?=\\s+(?:l\\b|lit|kg|kilog|m2|met|szt|work|paczk|wiad|ro[lł]|opak|warst))`,'g');
const normalize = text => text.toLocaleLowerCase('pl').normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l').replaceAll('²','2')
  .replace(/(\d)\s*,\s*(\d)/g,'$1.$2').replace(numberWords,(_,word)=>wordsToNumber[word]);
const numeric = '(\\d{1,6}(?:\\.\\d+)?)';
const reading = (text, unit) => {
  const match=[...text.matchAll(new RegExp(`(?:^|[^\\w.])${numeric}\\s*(?:${unit})(?=$|[^a-z0-9])`,'g'))].at(-1);
  return match ? Number(match[1]) : undefined;
};
const dimensions = new RegExp(`${numeric}\\s*(?:m\\s*)?(?:[x×]|na)\\s*${numeric}\\s*(?:m\\s*)?(?:[x×]\\s*${numeric}\\s*(?:m)?\\b)?`,'g');
const range = (n,low,high) => Number.isFinite(n) && n>=low && n<=high;
const oneOff = (word, base) => {
  if(Math.abs(word.length-base.length)>1 || word[0]!==base[0]) return false;
  let i=0, j=0, errors=0;
  while(i<word.length && j<base.length){
    if(word[i]===base[j]){i++;j++;continue;}
    if(++errors>1)return false;
    if(word.length>=base.length)i++;
    if(base.length>=word.length)j++;
  }
  return errors + word.length-i + base.length-j <= 1;
};
const near = (text,bases) => text.split(/[^a-z]+/).some(word=>bases.some(base=>oneOff(word,base)));

export function containsPersonalData(text) {
  return /[\w.%+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?48[ .-]?)?(?:\d[ .-]?){8}\d|\b\d{2}-\d{3}\b|\b(?:ulica|nazywam sie|moje nazwisko|moj adres|moj telefon|moj mail)\b|\bul\.\s+\S/i.test(normalize(text));
}

// Bind a short answer only to the polarity of the question we actually asked.
const polarity = /^(?:(?:jednak|raczej|oczywiscie)\s+)?(nie(?:\s+ma(?:m)?)?|bez|tak|jest|mam)(?=$|[\s,.!?;])/;
function shortAnswer(text) {
  const match=polarity.exec(text);
  if (!match) return;
  const rest=text.slice(match[0].length).trim();
  if (rest && !/^[,.!?;]|^(?:powierzchnia|wymiary|kolor|ilosc|pomieszczenie|[0-9])\b/.test(rest)) return;
  return /^(nie|bez)/.test(match[1]) ? 'no' : 'yes';
}
function optionAnswer(text,subject) {
  const option=new RegExp(subject.source,'g');
  const match=[...text.matchAll(option)].at(-1);
  if(!match) return;
  const before=text.slice(0,match.index);
  const after=text.slice(match.index+match[0].length);
  return /\b(?:bez|brak|nie (?:mam|ma|bedzie|chce|licz|dolicz))\s*$/.test(before) ||
    /^[^\w]*\s*(?:nie ma|nie bedzie|nie potrzeba|nie liczymy)\b/.test(after)?'no':'yes';
}
const named = (text,label) => {
  const match=[...text.matchAll(new RegExp(`\\b(?:${label})\\s*(?:to\\s+|[:=]\\s*)?${numeric}(?=$|[^0-9.])`,'g'))].at(-1);
  return match && Number(match[1]);
};

function parse(text) {
  const liters=reading(text,'l|lit(?:er(?:y|ow)?|r(?:a|y|ow|uw)?)?');
  const area=reading(text,'m2|m\\s*kw\\.?|metr(?:y|ow)?\\s+kwadratow(?:e|ych)|kwadrat(?:y|ow)');
  const weight=reading(text,'kg|kilo|kilogram(?:y|ow)?');
  const linear=reading(text,'mb|metr(?:y|ow)?\\s+biezac(?:e|ych)|m');
  const pieces=reading(text,'szt\\.?|sztuk(?:a|i|e)?');
  const packs=reading(text,'wiadr(?:a|o|o?w)|pacz(?:ka|ki|ek|ke)|work(?:i|ow|a)|worek|rol(?:ka|ki|ek|ke)|opakowan(?:ie|ia)?|karton(?:y|ow)?|kanistr(?:y|ow)|modul(?:y|ow)?|odcink(?:i|ow)');
  const reserve=reading(text,'%|procent(?:y|ow)?');
  const coats=reading(text,'warstw(?:a|y|e)?');
  const degrees=reading(text,'°|stop(?:ien|nie|ni)');
  const depth=reading(text,'cm');
  const dim=[...text.matchAll(dimensions)].at(-1)?.slice(1).map(token=>token===undefined?undefined:Number(token));
  const color=/\bszar\w*|\bpopiel\w*/.test(text)?'szary':/\bbezow\w*/.test(text)?'bezowy':
    /\bkremow\w*/.test(text)?'kremowy':/\bbial\w*/.test(text)?'bialy':
    /\b(inny|dodatkowy|wlasny) kolor\b|\b(ral|ncs)\s*\d|\b(niebiesk|zielon|zolt|czerwon|rozow|fioletow|czarn)\w*/.test(text)?'indywidualny':undefined;
  const room=[[/salon\w*/,'salon'],[/sypialn\w*/,'sypialnia'],[/kuchn\w*/,'kuchnia'],
    [/lazien\w*/,'łazienka'],[/korytarz\w*/,'korytarz'],[/garaz\w*/,'garaż'],[/pokoj\w*/,'pokój']]
    .find(([pattern])=>pattern.test(text))?.[1];
  const heated=optionAnswer(text,/\bogrzew\w*|\bpodlogowk\w*/);
  const insulation=optionAnswer(text,/\bwel(?:n|e)\w*|\bizolacj\w*/);
  const ceiling=optionAnswer(text,/\bsufit\w*/);
  const movement=[...text.matchAll(/\b(?:bez\s+)?(dostaw|wysyl|dowoz|dowiez|kurier|odbio?r|odebr|odbiore)\w*/g)].at(-1);
  const transport=movement?(/^(odb|odebr)/.test(movement[1])!==movement[0].startsWith('bez ')?'pickup':'delivery'):undefined;
  const sku=[
    [/ct\s*[- ]?83\b/,'ct83'],[/ct\s*[- ]?85\b/,'ct85'],[/ct\s*[- ]?74\b|\bsilikonow\w* tynk|tynk\w* silikonow/,'ct74'],[/ct\s*[- ]?16\b/,'ct16'],
    [/\beps\b|\baustrotherm\b|styropian\w*/,'eps15'],[/akrylit\w*|dekoral\w*/,'akrylit'],[/indeko\w*|caparol\w*/,'indeko'],
    [/ceresit\w*|\bceresyt\b/,demoPaint.code],[/t18\b|blachotrapez\w*|trapez\w*/,'t18'],[/venecj\w*|budmat\w*|blachodachow\w*/,'venecja'],
    [/\bwinyl\w*|\bspc\b|arbiton\w*/,'vinyl'],[/\blaminat\w*|kronostep\w*/,'laminate'],[/\bbarlinek\w*|des(?:ka|ki|ek) warstwow\w*/,'wood'],
    [/perlfix\w*/,'perlfix'],[/uniflott\w*/,'joint'],[/gruntolit\w*|kreisel\w*/,'grunt'],[/aku[ -]?plyt\w*/,'wool75'],
  ].find(([pattern])=>pattern.test(text))?.[1];
  const system=/such(?:y|ego|ym) tynk|plyt\w* na klej/.test(text)?'glue':
    /przedsciank\w*|\bcd\s*\/\s*ud/.test(text)?'lining':/podwojn\w*|dwie warstw\w* plyt/.test(text)?'double':
    /dzialow\w*|\bcw\s*\/\s*uw/.test(text)?'partition':undefined;
  let topic;
  if(sku && sku!==demoPaint.code) topic=product(sku).family;
  else if(/farb\w*|malow\w*|pomal\w*/.test(text)||near(text,['farba','farby','farbe'])) topic='paint';
  else if(system || /g[- ]?k\b|karton[- ]?gips|gipsowo|knauf\w*|zabudow\w*/.test(text)) topic='gk';
  else if(/\bpanel\w*|\bpodlog(?:a|e|i|ach|ami|om)?\b|\bparkiet\w*/.test(text)||near(text,['panele','podloga'])) topic='floor';
  else if(/dach\w*|blach\w*|kaleni\w*/.test(text)||near(text,['dachu','blacha'])) topic='roof';
  else if(/tynk\w*|elewac\w*|ociepl\w*|styrop\w*/.test(text)||near(text,['elewacja','tynk'])) topic='facade';
  const exterior=/\bna zewnatrz|\bna elewac\w*|\bdo elewac\w*|\bfasadow\w*|\bdo dachu/.test(text);
  const floorPieces=reading(text,'panel(?:i|ow|e)?|des(?:ek|ki)');
  const geometry={length:named(text,'dlugosc'), width:named(text,'szerokosc'), height:named(text,'wysokosc'), perimeter:named(text,'obwod')};
  return { liters,area,weight,linear,pieces,packs,reserve,coats,degrees,depth,dim,color,room,heated,transport,sku,topic,system,exterior,insulation,ceiling,floorPieces,geometry };
}

const info = {
  hours: { text:'Godziny podane na stronie składu: pon.–pt. 7:00–17:00, sob. 7:00–13:00. W święta najlepiej wcześniej zadzwonić.', links:[['Godziny i dojazd','kontakt.html']] },
  contact: { text:'INSTALBUD, ul. Kościuszki 57 w Trzebini. Telefon 32 612 20 71. Na stronie kontaktu znajdziesz dojazd i dane do rozmowy ze składem.', links:[['Dane kontaktowe','kontakt.html']] },
  hds: { text:'Transport HDS łączy dowóz z rozładunkiem żurawiem. Do rozmowy ze składem przygotuj liczbę palet lub długość arkuszy oraz informacje o wjeździe i miejscu rozładunku. Szczegóły trasy, ceny i terminu ustala skład.', links:[['Transport HDS','usluga-transport.html']] },
  quote: { text:'Dobrze zacząć od wymiarów albo projektu. W planerach policzysz podstawową listę materiałów i pobierzesz orientacyjny PDF. Do wyceny w składzie warto przygotować także termin i sposób odbioru.', links:[['Wycena z projektu','usluga-wycena.html'],['Planery','planery.html']] },
  promos: { text:'Promocje i outlet mają osobną stronę. Daty akcji i przykładowe warunki są opisane przy materiałach; bieżącą dostępność potwierdza skład.', links:[['Promocje i outlet','promocje.html']] },
  fulfillment: { text:'Odbiór jest przy ul. Kościuszki 57 w Trzebini. Dostawa zależy od towaru i sposobu rozładunku. Wybierz materiał i ilość, a pokażę przykład odbioru lub dostawy w demo.', links:[['Dostawa i rozładunek','usluga-transport.html'],['Jak dojechać','kontakt.html']] },
};
const articles = { floor:'poradnik-podlogi.html', facade:'poradnik-elewacja.html', roof:'poradnik-dach.html', gk:'poradnik-gk.html', paint:'inspiracje.html#farby' };
const groups = { floor:'podłoga', roof:'dach', facade:'elewacja', gk:'sucha zabudowa', paint:'farby' };
const prompt = (state,text,suggestions=[],awaiting)=>({state:{...state,awaiting},text,suggestions,links:state.topic&&articles[state.topic]?[['Poradnik',articles[state.topic]]]:[]});

function catalogRows(code,p) {
  const item=product(code);
  const pkg=item.pack;
  const orderUnit=material(code).units[0];
  const purchasePacks=p.packs ?? (orderUnit==='szt.' || orderUnit==='moduł' ? p.pieces : undefined);
  if(purchasePacks!==undefined) {
    if(!Number.isInteger(purchasePacks) || !range(purchasePacks,1,10000)) throw new RangeError('Podaj liczbę pełnych opakowań od 1 do 10 000.');
    return [purchaseRow(code,purchasePacks)];
  }
  if(code==='t18' && p.area!==undefined) return [purchaseRow(code,p.area,0,'m²')];
  const measures={l:p.liters,kg:p.weight,'szt.':p.pieces,'m²':p.area,m:p.linear};
  if(code==='ct74' && p.area!==undefined) measures.kg=p.area*facadeFinishUse.ct74;
  if(code==='ct16' && p.area!==undefined) measures.kg=p.area*facadeFinishUse.ct16;
  const dimension=[...pkg.matchAll(/([\d.,]+)\s*(kg|m²|szt\.|l\b|m\b)/g)].find(match=>range(measures[match[2]],.01,100000));
  if(dimension && range(measures[dimension[2]],.01,100000)) {
    return [purchaseRow(code,measures[dimension[2]],Number(dimension[1].replace(',','.')),dimension[2])];
  }
  return [];
}

function estimate(getPrice,state,rows,settings,detail,question,suggestions=[]) {
  const summary=cost(rows,getPrice);
  const offerRows=summary.items.map(row=>({ ...row,...material(row.code),family:product(row.code).family, option:row.code===demoPaint.code?state.color:undefined }));
  const main=offerRows[0], links=[];
  if (settings) links.push(['Otwórz planer i pobierz PDF',`planer-${state.topic}.html?doradca=1`,settings]);
  if (main && !demoProducts[main.code]) links.push(['Produkt w katalogu',`katalog.html#${main.code}`]);
  if (articles[state.topic]) links.push(['Poradnik',articles[state.topic]]);
  const line=main ? `${main.title} — ${purchaseLabel(main.quantity,main.units)}${main.price===null?'':` × ${pln(main.price)} ${priceUnit(main.units)}`}.` : '';
  const total=summary.missing===offerRows.length?'Cenę można uzupełnić w planerze.':
    `${summary.missing?'Suma pozycji z ceną':'Materiały razem'}: ${pln(summary.total)} brutto.`;
  const terms=state.fulfillment ? demoFulfillment(offerRows,state.fulfillment) :
    `${demoFulfillment(offerRows)} ${demoFulfillment(offerRows,'delivery')}`;
  return {state, text:[detail,line,total,terms,question].filter(Boolean).join('\n'), links, suggestions,
    quote:{ rows:offerRows, optional:state.topic==='paint'?['film','maskTape','roller','tray']:[], fulfillment:state.fulfillment??'pickup' }};
}

function planReply(state,getPrice) {
  const {topic,sku,p,room,exterior,color}=state;
  const preset={...defaults[topic]};
  if (p.reserve!==undefined) preset.reserve=p.reserve;
  if(p.coats!==undefined && topic==='paint') preset.coats=p.coats;
  if(topic==='paint'){
    if(exterior) return {state,text:'Na zewnątrz dobiera się farbę elewacyjną do podłoża i systemu. Przykład Ceresit 10 l w tej rozmowie dotyczy wnętrz. Przy elewacji podaj istniejący tynk i powierzchnię, aby składowi łatwiej było dobrać produkt.',
      links:[['Farby i lakiery','oferta-farby.html'],['Poradnik elewacyjny',articles.facade]]};
    const productCode=sku ?? 'akrylit';
    if (!PAINTS[productCode]) return prompt(state,'Podaj nazwę farby, powierzchnię albo potrzebną ilość w litrach.', ['20 litrów','Farba do salonu na 45 m²']);
    if (p.liters===undefined && p.area===undefined && !p.dim && p.packs===undefined) return prompt(state,
      room?`Do malowania pomieszczenia (${room}) podaj metry kwadratowe ścian lub potrzebne litry.`:'Podaj ilość w litrach albo powierzchnię ścian i liczbę warstw.',
      ['20 litrów','45 m², dwie warstwy']);
    preset.product=productCode;
    preset.packageMode='catalog';
    preset.coverage=PAINTS[productCode].capacity;
    preset.primer='no';
    if (p.liters!==undefined || p.packs!==undefined) {
      preset.method='liters';
      preset.liters=p.liters??p.packs*PAINTS[productCode].pack;
      preset.reserve=p.reserve??0;
    } else if (p.dim) {
      if (!(p.dim[2]??p.height)) return prompt(state,'Podaj jeszcze wysokość pomieszczenia, np. 2,6 m.', ['Wysokość 2,6 m'],'height');
      preset.method='room';
      [preset.length,preset.width]=p.dim;
      preset.height=p.dim[2]??p.height;
      preset.ceiling=p.ceiling??'no';
      preset.openings=p.openings??0;
    } else {
      preset.method='area';
      preset.area=p.area;
    }
    const label=color==='indywidualny'?'kolor indywidualny':demoColors[color];
    if (productCode!==demoPaint.code && color && color!=='bialy') return prompt(state,
      'Cena w katalogu dotyczy białego wariantu tego produktu. Kolor spoza przykładu wyceni skład po podaniu kodu wzornika. Mogę pokazać kalkulację białej farby albo fikcyjny wariant kolorystyczny w demo.',
      ['Biała', 'Przykładowa farba Ceresit']);
    const assumptions=preset.method==='liters'?'':` Przyjęte warstwy: ${preset.coats}. Zapas: ${preset.reserve}%.`;
    let detail='Przeliczenie z przykładowej jednostki katalogowej. Jeśli malujesz chropowatą ścianę, w planerze dopasuj wydajność z etykiety.';
    const demo=productCode===demoPaint.code;
    if(demo){
      detail=state.paintShown?'Ceresit · demo.':'Ceresit to fikcyjna pozycja testowa, wiadro 10 l.';
      if(label)detail+=` Wybrany kolor: ${label}.`;
      if(!state.paintShown)detail+=' Przykładowe kolory: biały, szary i beżowy. Dodatkowy kolor można zasymulować z dłuższym terminem.';
    }
    const askCeiling=preset.method==='room'&&!p.ceiling;
    const question=askCeiling?'Doliczyć również sufit?':!room&&!color?'Do jakiego pomieszczenia i jaki kolor wybrać?':!color?'Jaki kolor wybrać?':'Chcesz zmienić ilość albo porównać odbiór i dostawę?';
    const rows=calculate('paint',preset).rows;
    return estimate(getPrice,{...state,paintShown:demo,awaiting:askCeiling?'ceiling':undefined},rows,{values:preset,color:label},detail+assumptions,question,['A szary?','A 30 litrów?','Z dostawą?']);
  }
  if(topic==='floor'){
    const area=p.dim?p.dim[0]*p.dim[1]:p.area;
    const code=Object.hasOwn(FLOORS,sku)?sku:p.heated==='yes'?'vinyl':'laminate';
    const model=FLOORS[code];
    const { pieces, packs }=p;
    const quantity=pieces??packs;
    if(quantity!==undefined && (!Number.isInteger(quantity)||!range(quantity,1,10000))) throw new RangeError('Podaj całkowitą liczbę sztuk lub paczek od 1 do 10 000.');
    const coverage=pieces!==undefined ? pieces*model.board[0]*model.board[1] : packs*model.pack;
    const row=pieces!==undefined && model.piecesPerPack ? purchaseRow(code,pieces,model.piecesPerPack) :
      packs!==undefined ? purchaseRow(code,packs) : null;
    const productName=product(code).name;
    const orderText=pieces!==undefined ? `${pieces} szt. daje około ${decimal(coverage)} m² przed docinkami${row?`; to co najmniej ${purchaseLabel(row.quantity,material(code).units)} (${row.quantity*model.piecesPerPack} szt.)`:''}.` :
      packs!==undefined ? `${purchaseLabel(packs,material(code).units)} daje około ${decimal(coverage)} m² przed docinkami.`:'';
    if(quantity!==undefined && area!==undefined && !p.floorChoice){
      return prompt(state,`Zapisane: ${pieces!==undefined?`${pieces} szt.`:purchaseLabel(packs,material(code).units)} oraz ${decimal(area)} m² podłogi.${p.heated?` Ogrzewanie podłogowe: ${p.heated==='no'?'brak':'tak'}.`:''} Dla ${productName}: ${orderText} Liczyć podaną ilość czy komplet materiałów na całą podłogę?`,
        [pieces!==undefined?`Policz tylko ${pieces} sztuk`:`Policz tylko ${packs} paczek`,'Kompletna podłoga'],'floorChoice');
    }
    const direct=quantity!==undefined && (p.floorChoice==='count' || packs!==undefined || (area===undefined && Boolean(sku)));
    if(direct && p.floorChoice!=='project') {
      if(!row)return prompt(state,`Dla ${productName} z wymiarów wynika około ${decimal(coverage)} m². Liczbę sztuk w paczce potwierdzi skład. Mogę wycenić podaną liczbę paczek albo komplet na metraż.`,['Kompletna podłoga']);
      return estimate(getPrice,state,[row],null,`Przykład katalogowy: ${productName}. ${orderText}`,
        'Jeśli chodzi o komplet materiałów, podaj powierzchnię i informację o ogrzewaniu podłogowym.');
    }
    if(area===undefined || !p.heated){
      const recorded=quantity===undefined?'':`Zapisuję ${pieces!==undefined?`${pieces} sztuk`:purchaseLabel(packs,material(code).units)}. `;
      const sizing=area===undefined?'Podaj powierzchnię w m² albo długość i szerokość. ':`Powierzchnia ${decimal(area)} m². `;
      const heat=p.heated?'':'Czy jest ogrzewanie podłogowe?';
      return prompt(state,recorded+sizing+heat,area===undefined?['5 × 4 m, bez podłogówki','24 m², jest podłogówka']:['Z ogrzewaniem podłogowym','Bez podłogówki'],p.heated?undefined:'heated');
    }
    preset.product=code;
    preset.heated=p.heated;
    preset.damp=room==='łazienka'?'yes':'no';
    preset.skirting=p.linear??0;
    if(p.dim){preset.method='dimensions'; [preset.length,preset.width]=p.dim; preset.skirtingMode='manual';}
    else {preset.method='area';preset.area=area;}
    const rows=calculate(topic,preset).rows;
    return estimate(getPrice,state,rows,{values:preset},`Podłoga na ${decimal(area)} m² i ${decimal(preset.reserve)}% zapasu. ${preset.heated==='yes'?'Sprawdź dopuszczenie do ogrzewania i łączny opór paneli z podkładem.':'Podkład jest uwzględniony w zestawieniu.'}`,
      p.linear===undefined?'Jeśli chcesz doliczyć listwy, podaj ich długość w metrach bieżących.':'Możesz porównać laminat, winyl SPC i deskę warstwową.',
      ['A laminat?','12 mb listew','Z dostawą?']);
  }
  if(sku && sku!==demoPaint.code && ['ct83','ct85','ct16','ct74','perlfix','joint','grunt','wool75'].includes(sku)){
    const rows=catalogRows(sku,p);
    if(rows.length) return estimate(getPrice,state,rows,null,product(sku).details,'Możesz zmienić ilość albo otworzyć dane produktu.');
    if(p.area===undefined || ['ct83','ct85'].includes(sku)) return { ...prompt(state,`${material(sku).title} — ${material(sku).detail}. ${product(sku).details} Podaj ilość do zakupu albo zużycie do przeliczenia.`),links:[['Produkt w katalogu',`katalog.html#${sku}`]] };
  }
  if(topic==='facade'){
    if(!p.dim) return prompt(state,`Do pełnego zestawienia podaj ${p.perimeter!==undefined?'średnią wysokość ścian':p.height!==undefined?'łączny obwód ścian':'obwód ścian i średnią wysokość'}.`,['Obwód 42 m, wysokość 5 m, EPS 15 cm','Tynk silikonowy na 120 m²'],p.perimeter!==undefined?'height':p.height!==undefined?'perimeter':undefined);
    [preset.perimeter,preset.height]=p.dim;
    preset.openings=p.openings??0;
    preset.corners=0;
    preset.returns=0;
    preset.eps=({10:'eps10',15:'eps15',20:'eps20'})[p.depth]??'eps15';
  } else if(topic==='roof'){
    if(!p.dim || p.degrees===undefined) {
      const size=!p.dim?(p.length!==undefined?'szerokość budynku':p.width!==undefined?'długość budynku':'długość i szerokość budynku'):null;
      return prompt(state,'Podaj '+[size,p.degrees===undefined?'kąt nachylenia połaci':null].filter(Boolean).join(' oraz ')+'.',
        ['Dach dwuspadowy 10 × 8 m, 30°','Blacha T18 na 60 m²'],p.dim?'degrees':p.length!==undefined?'width':p.width!==undefined?'length':undefined);
    }
    [preset.length,preset.width]=p.dim;
    preset.angle=p.degrees;
    preset.shape=p.shape??'gable';
    preset.product=sku==='venecja'?'venecja':'t18';
  } else if(topic==='gk'){
    if(!p.dim) return prompt(state,`Podaj ${p.length!==undefined?'wysokość ściany':p.height!==undefined?'długość ściany':'długość i wysokość ściany, np. 5 × 2,6 m'}.`, ['Ścianka działowa 5 × 2,6 m','Suchy tynk 4 × 2,5 m'],p.length!==undefined?'height':p.height!==undefined?'length':undefined);
    [preset.length,preset.height]=p.dim;
    if(p.system) preset.system=p.system;
    preset.insulation=p.insulation??'yes';
    if(preset.height>2.6)preset.board='a30';
  }
  const askInsulation=topic==='gk' && preset.system!=='glue' && !p.insulation;
  return estimate(getPrice,{...state,awaiting:askInsulation?'insulation':undefined},calculate(topic,preset).rows,{values:preset},`Zestawienie dla projektu: ${groups[topic]}. W planerze zobaczysz wymiary, założenia i pełną listę.`,
    askInsulation?'W przykładzie uwzględniłem wełnę. Czy ma zostać w zestawieniu?':'Chcesz zmienić zapas albo skorzystać z planera?', ['Zapas 10%','Z dostawą?']);
}

const priceQuestion = /\b(?:cen\w*|kosztuj\w*|koszt|cennik\w*|ile (?:za|placi\w*|to koszt\w*)|w jakiej cenie)\b/;
const unitQuestion = /\b(?:cen[ayę] jednostkow\w*|za\s+(?:(?:1|jedn\w*)\s+)?(?:sztuk\w*|pacz\w*|worek|wor[ek]\w*|rolk\w*|wiadr\w*|opakowan\w*|m2|modul\w*|kanistr\w*|karton\w*))\b/;
const purchaseMeasures = ['liters','area','weight','linear','pieces','packs','floorPieces','dim'];
const plannerProducts = new Set(['a26','a30','h26','eps10','eps15','eps20','laminate','vinyl','wood','t18','venecja','akrylit','indeko',demoPaint.code]);

function showPrices(previous, codes, getPrice, q) {
  const productFamilies=[...new Set(codes.map(code=>product(code).family))];
  const topic=productFamilies.length===1 ? productFamilies[0] : undefined;
  const sku=codes.length===1 ? codes[0] : undefined;
  const state={
    ...(previous?.topic===topic ? previous : {topic,p:{}}),
    sku, catalog:codes, tileAdhesive:false,
    fulfillment:q.transport??previous?.fulfillment, color:q.color??previous?.color, room:q.room??previous?.room,
  };
  const names=codes.map(code=>code===demoPaint.code ? 'Farba Ceresit · fikcyjna pozycja demo' : product(code).name);
  const items=codes.map((code,index)=>{
    const price=getPrice(code);
    const item=material(code);
    return `• ${names[index]} · ${item.pack} · ${price==null?'brak ceny w demo':pln(price)+' '+priceUnit(item.units)}`;
  });
  const links=codes.filter(code=>Object.hasOwn(families,product(code).family) && code!==demoPaint.code)
    .map(code=>[codes.length===1?'Produkt w katalogu':material(code).title,`katalog.html#${code}`]);
  const hasMissing=codes.some(code=>getPrice(code)==null);
  if(hasMissing)links.push(['Zapytaj skład o wycenę','kontakt.html#zapytanie']);
  const advice=sku ? getPrice(sku)==null ? 'Skład potwierdzi wariant, opakowanie i aktualną cenę.' :
    'Podaj liczbę opakowań lub potrzebną ilość, a obliczę koszt.' : 'Który produkt lub rozmiar chcesz sprawdzić?';
  return {state, text:['Przykładowe ceny brutto w demo',...items,advice].join('\n'),links};
}

function tileAdhesiveReply(previous, text) {
  const application=/zewnatrz|taras|balkon|zewnetrz/.test(text) ? 'zewnątrz' :
    /wewnatrz|wnetrz|lazienk|kuchn/.test(text) ? 'wnętrza' : undefined;
  return {
    state:{topic:undefined,p:{},fulfillment:previous?.fulfillment,tileAdhesive:true},
    text:'Katalog demo nie zawiera kleju do płytek, więc nie mam potwierdzonej ceny. ' +
      (application ? `Do zapytania o klej do zastosowania ${application==='zewnątrz'?'na zewnątrz':'we wnętrzu'} przygotuj rodzaj i format płytek oraz opis podłoża.` :
        'Czy klej ma być do wnętrza czy na zewnątrz? Do wyceny przyda się również rodzaj i format płytek.'),
    links:[['Zapytaj skład o wycenę','kontakt.html#zapytanie']],
    suggestions:application?[]:['Do wnętrza','Na zewnątrz'],
  };
}

export function respond(previous,raw,prices={}) {
  const getPrice=code=>unitPrice(code,prices);
  if (containsPersonalData(raw)) return {state:previous,text:'Wpisz tylko materiał i wymiary. W demo nie podawaj adresu, telefonu, e-maila ani nazwiska.'};
  const text=normalize(raw);
  const exact=exactProduct(text,normalize);
  const q=parse(exact ? text.replace(normalize(product(exact).name),' ') : text);
  let informational;
  if(/\bgodzin\w*|\botwart\w*|otwier\w*|\bczynne\b|o ktorej zamyk|w sobote|kiedy otw/.test(text)) informational='hours';
  else if(/\bh\s*d\s*s\b|transport\s+.*rozladun/.test(text)) informational='hds';
  else if(/promoc\w*|outlet|rabat\w*|wyprzedaz/.test(text)) informational='promos';
  else if(/kontakt\w*|numer telefonu|gdzie (?:was |sie )?znajd|dojazd|\badres\b/.test(text)) informational='contact';
  else if(/wycen\w*.*projekt|poprosze o wycene|zrobicie wycene|jak.*wycen/.test(text)) informational='quote';
  if(informational) return {state:informational==='hds' && previous && q.transport ? {...previous,fulfillment:q.transport}:previous,...info[informational]};

  const priced=priceQuestion.test(text)||unitQuestion.test(text);
  const measured=purchaseMeasures.some(key=>q[key]!==undefined)||Object.values(q.geometry).some(value=>value!==undefined);
  const matches=exact?[exact]:catalogMatch(text);
  const knownPaint=q.sku===demoPaint.code && (q.topic==='paint' || (!q.topic && previous?.topic==='paint'));
  const recognized=matches??(q.sku && (q.sku!==demoPaint.code || knownPaint)?[q.sku]:undefined);
  if(knownPaint && !matches)q.topic='paint';
  if(isTileAdhesive(text) || (previous?.tileAdhesive && !recognized && !q.topic &&
    (priced || /wewnatrz|wnetrz|zewnatrz|gres|glazur|ceramik|taras|balkon|lazienk/.test(text))))return tileAdhesiveReply(previous,text);
  if(q.sku===demoPaint.code && !q.topic && !recognized){
    return {state:previous,text:'Ceresit to różne produkty. Chodzi o farbę, tynk czy zaprawę do styropianu?',suggestions:['Farba Ceresit 20 l','Tynk Ceresit CT 74','Klej Ceresit CT 83']};
  }
  if(matches?.length===1 && matches[0]!==q.sku) {
    q.sku=matches[0];
    q.topic=product(q.sku).family;
  }
  const topic=q.topic ?? previous?.topic;
  const contextual=Boolean(previous?.topic===topic && !previous?.catalog &&
    Object.values(previous?.p??{}).some(value=>value!==undefined) &&
    (q.system || /^(?:a |bez |brak |nie |tylko |kompletn|cal[aey] |zestaw na)/.test(text)));
  const candidates=recognized??(q.topic?categoryProducts[q.topic]:undefined)??(priced?
    previous?.catalog??(previous?.sku?[previous.sku]:categoryProducts[topic]):undefined);
  if(candidates && (unitQuestion.test(text) || (!measured && (priced || !contextual)))){
    return showPrices(previous,candidates,getPrice,q);
  }
  if(!recognized && !q.topic && previous?.catalog?.length>1 && measured &&
    !(previous.catalog===categoryProducts[topic] && (q.area!==undefined || q.dim || q.liters!==undefined))){
    return {state:previous,text:'Który produkt z listy mam policzyć? Podaj jego nazwę i tę samą ilość.',
      suggestions:previous.catalog.map(code=>product(code).name)};
  }
  if (!topic) {
    if(q.transport) return {state:previous,...info.fulfillment};
    if(/wycen\w*|kosztorys/.test(text)) return {state:previous,...info.quote};
    return {state:previous,text:'Jakiego materiału szukasz? Podaj nazwę lub zastosowanie, np. farba do salonu albo wkręty do płyt G-K. Możesz też podać wymiary, jeśli potrzebujesz kosztorysu.',suggestions:examples};
  }
  const continuing=previous?.topic===topic;
  const state={topic,p:{...(continuing?previous.p:{})},sku:continuing?previous.sku:undefined,color:continuing?previous.color:undefined,
    room:continuing?previous.room:undefined,paintShown:continuing&&previous.paintShown,exterior:continuing&&previous.exterior,fulfillment:q.transport??(continuing?previous.fulfillment:undefined)};
  if(q.sku && product(q.sku)?.family===topic){
    if(q.sku!==state.sku) state.paintShown=false;
    state.sku=q.sku;
  }
  if(q.color) state.color=q.color;
  if(q.room) {state.room=q.room;if(!q.exterior)state.exterior=false;}
  if(q.exterior) state.exterior=true;
  const p=state.p;
  const awaiting=continuing?previous.awaiting:undefined;
  const yesNo=text.split(/[,;!?]|\s+\bi\s+/).map(shortAnswer).filter(Boolean).at(-1);
  for (const k of ['liters','area','weight','linear','pieces','packs','reserve','coats','degrees','depth','heated','system','ceiling','insulation']) {
    if(q[k]!==undefined && (k!=='linear' || topic!=='floor' || /\bmb\b|biezac|listw/.test(text)))p[k]=q[k];
  }
  if(yesNo && ['heated','ceiling','insulation'].includes(awaiting) && q[awaiting]===undefined)p[awaiting]=yesNo;
  if(topic==='floor'){
    if(q.floorPieces!==undefined)p.pieces=q.floorPieces;
    if(q.packs!==undefined)delete p.pieces;
    else if(q.pieces!==undefined || q.floorPieces!==undefined)delete p.packs;
    if(/kompletn\w* podlog|cal\w* podlog|na cal\w* (?:pokoj|pomieszczen)|komplet (?:na|material)|zestaw na/.test(text))p.floorChoice='project';
    if(/tylko|dokladnie|sam[ey] panel/.test(text) && (p.pieces!==undefined || p.packs!==undefined))p.floorChoice='count';
  }
  const suppliedDimensions=Object.values(q.geometry).some(value=>value!==undefined);
  if(q.dim){
    if(q.area===undefined)delete p.area;
    p.dim=q.dim;
  } else if(q.area!==undefined && ['floor','paint'].includes(topic)) delete p.dim;
  const dimensionKeys=topic==='facade'?['perimeter','height']:topic==='gk'?['length','height']:['length','width'];
  const bareLength=/^\s*\d+(?:\.\d+)?\s*(?:m)?[.!?]?\s*$/.test(text)?Number.parseFloat(text):undefined;
  for(const [key,value] of Object.entries(q.geometry))if(value!==undefined)p[key]=value;
  if(['length','width','height','perimeter','degrees'].includes(awaiting) && bareLength!==undefined)p[awaiting]=bareLength;
  if(q.dim){
    dimensionKeys.forEach((key,i)=>{p[key]=q.geometry[key]??q.dim[i];});
    if(topic==='paint')p.height=q.dim[2]??q.geometry.height;
  }
  if((suppliedDimensions || (bareLength!==undefined && awaiting!=='degrees')) && dimensionKeys.every(key=>p[key]!==undefined)){
    p.dim=dimensionKeys.map(key=>p[key]);
    if(topic==='paint')p.dim.push(p.height);
    if(!(topic==='paint' && awaiting==='height'))delete p.area;
  }
  const openings=text.match(new RegExp(`(?:okien|otworow|okna|otwory)\\s*${numeric}\\s*m2`));
  if(openings){p.openings=+openings[1];if(continuing && q.area===p.openings && previous.p.dim)p.dim=previous.p.dim;}
  if(q.liters!==undefined)delete p.packs;
  if(q.packs!==undefined)delete p.liters;
  if(topic==='paint' && q.liters===undefined && q.packs===undefined && (q.area!==undefined || q.dim || suppliedDimensions)){
    delete p.liters;
    delete p.packs;
  }
  if(/jednospadow/.test(text))p.shape='single';
  if(/dwuspadow/.test(text))p.shape='gable';
  if(/czterospadow|kopertow/.test(text))p.shape='hip';

  const useful=q.topic || Object.entries(q).some(([key,value])=>key!=='geometry' && value!==undefined && value!==false) ||
    suppliedDimensions || bareLength!==undefined || (yesNo && awaiting) || p.floorChoice!==previous?.p?.floorChoice || /cena|ile koszt|jakie opak|porownaj|zapas/.test(text);
  if(!useful) {
    const subject=state.sku ? material(state.sku).title : families[topic];
    return prompt(state,`Czy chodzi nadal o temat „${subject}”, czy mam sprawdzić inny materiał? Podaj nazwę, potrzebną ilość lub zastosowanie.`,[],awaiting);
  }
  try{
    if(state.sku && !plannerProducts.has(state.sku) && !['ct16','ct74'].includes(state.sku)) {
      const item=product(state.sku);
      if(getPrice(state.sku)==null)return showPrices(state,[state.sku],getPrice,q);
      const rows=catalogRows(state.sku,p);
      if(rows.length)return estimate(getPrice,state,rows,null,item.details,'Możesz zmienić ilość albo otworzyć dane produktu.');
      if(!['ct83','ct85','perlfix','joint','grunt','wool75'].includes(state.sku)){
        return showPrices(state,[state.sku],getPrice,q);
      }
    }
    if(state.sku==='t18' && q.area!==undefined && !p.dim) {
      const rows=catalogRows(state.sku,p);
      return estimate(getPrice,state,rows,null,'Blachę T18 rozlicza się za m² całkowitej powierzchni arkusza.','Do pełnego zestawienia podaj wymiary i kąt dachu.');
    }
    if(state.sku==='grunt'){
      const rows=catalogRows('grunt',p);
      if(rows.length) return estimate(getPrice,state,rows,null,product('grunt').details);
      return {...prompt(state,'Gruntolit-W 301 jest gruntem wodnym w kanistrze 5 l. Podaj litry albo liczbę kanistrów.'),links:[['Grunt w katalogu','katalog.html#grunt']]};
    }
    if (topic==='roof' && state.sku && p.packs!==undefined) {
      return estimate(getPrice,state,catalogRows(state.sku,p),null,'Policzyłem podaną liczbę pełnych jednostek zakupowych.');
    }
    return planReply(state,getPrice);
  }catch(error){
    if(!(error instanceof RangeError))throw error;
    return prompt(state,error.message);
  }
}

export function basketSummary(rows,fulfillment) {
  const prices=new Map(rows.map(row=>[row.code,Object.hasOwn(row,'price')?row.price:unitPrice(row.code)]));
  const summary=cost(rows,code=>prices.get(code));
  return { ...summary, terms:demoFulfillment(rows,fulfillment) };
}

export function checkoutSummary(rows, fulfillment, payment) {
  const { total:materials, missing } = basketSummary(rows, fulfillment);
  const delivery = demoDelivery(rows, fulfillment);
  const total = rows.length && !missing ? (Math.round(materials * 100) + delivery.cents) / 100 : null;
  const paymentLabel = Object.hasOwn(demoPaymentMethods,payment) ? demoPaymentMethods[payment] : null;
  return { materials, missing, delivery, total, paymentLabel, ready:total!==null && paymentLabel!==null };
}

export function basketRecap(summary, fulfillment) {
  const rows=summary.items.map(row=>`${row.title} — ${purchaseLabel(row.quantity,row.units)}${row.value===null?' · brak ceny':` · ${pln(row.value)}`}`);
  const method=fulfillment==='delivery'?'Dostawa pokazowa':'Odbiór pokazowy';
  const total=summary.missing===summary.items.length?'Brak cen':`${summary.missing?'Suma częściowa':'Razem brutto'}: ${pln(summary.total)}`;
  return ['INSTALBUD · koszyk demonstracyjny',...rows,total,method,summary.terms,'Symulacja. Żadne zamówienie nie zostało złożone.'].join('\n');
}
