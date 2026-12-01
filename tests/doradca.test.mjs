import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { respond, basketSummary, basketRecap, checkoutSummary } from '../assets/js/advisor-engine.mjs';
import { calculate, cost, defaults, pln } from '../assets/js/planner-engine.mjs';
import { PRODUCTS, marketPrice } from '../assets/js/catalog-data.mjs';
import { material, needLabel, purchaseLabel, priceUnit } from '../assets/js/material-labels.mjs';

test('Zakup testowej farby zachowuje ilość, kolor i formę dostawy', ()=>{
  const first=respond(null,'Czy mogę u was zamówić farbę Ceresit? Potrzebuję 20 litrów.');
  assert.match(first.text,/fikcyjna pozycja testowa.*biały, szary i beżowy/i);
  assert.match(first.text,/odbiór dziś.*1–2 dni robocze/);
  assert.equal(first.quote.rows[0].quantity,2);
  assert.equal(first.quote.rows[0].value,258);
  const grey=respond(first.state,'A szara do salonu?');
  assert.match(grey.text,/Wybrany kolor: szary/);
  assert.equal(grey.state.room,'salon');
  const more=respond(grey.state,'a trzydzieści litrów?');
  assert.equal(more.quote.rows[0].quantity,3);
  assert.equal(more.quote.rows[0].option,'szary');
  const delivery=respond(more.state,'Z dostawą?');
  assert.equal(delivery.quote.fulfillment,'delivery');
  assert.match(delivery.text,/przewóz zwykle 1 dzień/);
  const other=respond(delivery.state,'a dodatkowy kolor?');
  assert.match(other.text,/3–5 dni robocze/);
  const preset=delivery.links.find(item=>item[2])[2];
  const order=calculate('paint',preset.values);
  assert.equal(preset.color,'szary');
  assert.equal(order.rows[0].quantity,3);
  assert.equal(order.rows[0].requirement,30);
});

test('Doradca toleruje literówki i używa silnika planera do podłóg', ()=>{
  const a=respond(null,'Potrzebuję panle na 24 metry kwadratowe.');
  assert.match(a.text,/24 m².*ogrzewanie/);
  const b=respond(a.state,'Jest podłogówka, zapas 10%.');
  assert.equal(b.quote.rows[0].code,'vinyl');
  assert.equal(b.quote.rows[0].quantity,13);
  assert.match(b.text,/10% zapasu/);
  const c=respond(b.state,'A 12 mb listew?');
  assert.equal(c.quote.rows.find(row=>row.code==='skirt').quantity,6);
  const preset=c.links.find(item=>item[2])[2];
  assert.equal(preset.values.heated,'yes');
  const model=cost(calculate('floor',preset.values).rows,marketPrice);
  assert.equal(c.quote.rows.reduce((total,row)=>Math.round((total+row.value)*100)/100,0),model.total);
});

test('Nazwy, jednostki i końcowy koszt pochodzą ze wspólnych danych', async ()=>{
  assert.equal(material('eps15').title,'Styropian fasadowy 15 cm');
  assert.equal(material('eps15').detail,'Austrotherm EPS 038 Fasada Super · paczka 2 m²');
  assert.equal(purchaseLabel(88,material('eps15').units),'88 paczek');
  assert.equal(priceUnit(material('ct83').units),'za worek');
  assert.equal(needLabel({requirement:40.7,unit:'szt.'}),'41 szt.');
  assert.equal(needLabel({requirement:1079.364,unit:'szt.'}),'1080 szt.');
  assert.equal(pln(3051.21),'3\u00a0051,21\u00a0zł');
  for(const [code,{name,pack}] of Object.entries(PRODUCTS)){
    assert(material(code).detail?.includes(pack),name);
    assert(material(code).title);
  }
  for(const variant of 'abcde'){
    const catalog=await readFile(new URL(`../${variant}/katalog.html`,import.meta.url),'utf8');
    assert.match(catalog,/Styropian fasadowy 15 cm<\/h2><p[^>]+>Austrotherm EPS 038 Fasada Super · paczka 2 m²/);
    assert.match(catalog,/Brutto za paczkę · przykład/);
  }
});

test('Jednostki, kategorie, zmiany tematu i pytania informacyjne', ()=>{
  for(const [text,code] of [
    ['Tynk silikonowy CT74 na 120 m²','ct74'], ['dwa worki ceresit ct-83','ct83'],['40 kilogramów CT 85','ct85'],
    ['54 metry kwadratowe blachy T18','t18'],['Ścianka G-K 5 x 2,6 m','a26'],['80 m² blachy, dach 10 x 7 m, 30 stopni','t18'],
    ['Farpe Dekoral dwadzieścia litrów','akrylit'],['Obwód 42 m, wysokość 5 m, EPS 15 cm','eps15'],
  ]) assert.equal(respond(null,text).quote?.rows[0].code,code,text);
  for(const [text,route] of [
    ['jaki adres?','kontakt.html'],['o której otwieracie?','kontakt.html'],['potrzebuję HDS','usluga-transport.html'],
    ['czy dowozicie do domu?','usluga-transport.html'],['promocje','promocje.html'],['wycena z projektu','usluga-wycena.html'],
  ]) assert.equal(respond(null,text).links?.[0][1],route,text);
  assert.match(respond(null,'Jaka jutro pogoda?').text,/Jakiego materiału szukasz/);
  const edited=respond(null,'farba Dekoral 20 litrów',{akrylit:94});
  assert.equal(edited.quote.rows[0].value,188);
  assert.equal(basketSummary(edited.quote.rows,'pickup').total,188);
  const row=calculate('facade',defaults.facade).rows.find(item=>item.code==='ct85');
  assert(row.quantity>0);
});

test('Koszyk używa tej samej ceny, dodatki wymagają wyboru, dane osobowe są odrzucane', ()=>{
  const reply=respond(null,'farba ceresit 20 l');
  const rows=reply.quote.rows.map(row=>({...row,quantity:4}));
  assert.deepEqual(reply.quote.optional,['film','maskTape','roller','tray']);
  assert.equal(basketSummary(rows,'pickup').total,516);
  const item={code:'film',quantity:1,...material('film')};
  const basket=basketSummary([...rows,item],'delivery');
  assert.equal(basket.total,528.90);
  assert.match(basketRecap(basket,'delivery'),/koszyk demonstracyjny.*528,90.*Dostawa pokazowa.*Żadne zamówienie/s);
  for(const raw of ['mój adres: ul. Testowa 4','123 456 789','test@example.org']){
    const blocked=respond(reply.state,raw);
    assert.match(blocked.text,/nie podawaj/);
    assert.equal(blocked.state,reply.state);
  }
});

test('Scenariusz 40 paneli zachowuje ilość, powierzchnię i odpowiedź o ogrzewaniu', ()=>{
  const inquiry=respond(null,'Chciałbym kupić 40 paneli podłogowych.');
  assert.equal(inquiry.state.p.pieces,40);
  assert.equal(inquiry.state.awaiting,'heated');
  const measurements=respond(inquiry.state,'Nie ma. Powierzchnia to 5×4');
  assert.equal(measurements.state.p.heated,'no');
  assert.match(measurements.text,/40 szt\. oraz 20 m².*9,87 m².*5 paczek \(45 szt\.\)/);
  assert.doesNotMatch(measurements.text,/Czy jest ogrzewanie/);
  const reminder=respond(measurements.state,'Napisałem że nie ma ogrzewania');
  assert.equal(reminder.state.awaiting,'floorChoice');
  const pieces=respond(reminder.state,'Tylko 40 sztuk');
  assert.equal(pieces.quote.rows[0].quantity,5);
  assert.equal(pieces.quote.rows[0].requirement,40);
  assert.equal(pieces.quote.rows.length,1);
  const project=respond(reminder.state,'Kompletna podłoga');
  assert.equal(project.quote.rows[0].quantity,10);
  assert(project.quote.rows.some(row=>row.code==='underLam'));
  assert(!project.quote.rows.some(row=>row.code==='skirt'));
  const correction=respond(project.state,'Jednak mam ogrzewanie');
  assert.equal(correction.quote.rows[0].code,'vinyl');
  assert(correction.quote.rows.some(row=>row.code==='underSpc'));
  const listwy=respond(correction.state,'Dolicz 12 mb listew');
  const preset=listwy.links.find(item=>item[2])[2].values;
  assert.equal(preset.skirting,12);
  assert.deepEqual(calculate('floor',preset).rows.map(row=>row.quantity),listwy.quote.rows.map(row=>row.quantity));
});

test('Sztuki, paczki i powierzchnia są osobnymi jednostkami', ()=>{
  const packs=respond(null,'Potrzebuję 40 paczek paneli Arbiton');
  assert.equal(packs.quote.rows[0].quantity,40);
  assert.match(packs.text,/83,04 m²/);
  const pieces=respond(null,'Potrzebuję 40 szt. paneli Arbiton');
  assert.equal(pieces.quote.rows[0].quantity,7);
  const floor=respond(null,'Panele na 40 m²');
  const update=respond(floor.state,'Mam, jednak 5,5 na 4');
  assert.equal(update.state.p.heated,'yes');
  assert.match(update.text,/22 m²/);
  const no=respond(floor.state,'5x4 i bez');
  assert.equal(no.state.p.heated,'no');
  assert.match(no.text,/20 m²/);
});

test('Doprecyzowanie i korekty działają w różnych kategoriach', ()=>{
  const paint=respond(null,'Farba Ceresyt na 4x3x2,6 m');
  assert.equal(paint.state.awaiting,'ceiling');
  const add=respond(paint.state,'Tak, i szary');
  assert.equal(add.links.find(item=>item[2])[2].values.ceiling,'yes');
  assert.match(add.text,/Wybrany kolor: szary/);

  const facade=respond(null,'Elewacja, obwód 42 m');
  assert.equal(facade.state.awaiting,'height');
  const e=respond(facade.state,'5 m');
  assert.equal(e.links.find(item=>item[2])[2].values.perimeter,42);
  assert.equal(respond(e.state,'Jednak wysokość 4,5 m').links.find(item=>item[2])[2].values.height,4.5);

  const roof=respond(null,'Dach dwuspadowy 10 na 8');
  assert.equal(roof.state.awaiting,'degrees');
  assert.equal(respond(roof.state,'32').links.find(item=>item[2])[2].values.angle,32);
  const room=respond(null,'Ścianka G-K 5 na 2,6');
  assert.equal(room.state.awaiting,'insulation');
  const no=respond(room.state,'Nie ma, długość 6 m');
  assert.equal(no.links.find(item=>item[2])[2].values.insulation,'no');
  assert.equal(no.links.find(item=>item[2])[2].values.length,6);
  assert(!no.quote.rows.some(row=>row.code==='wool75'));

  const shipping=respond(e.state,'z dostawą HDS');
  assert.equal(shipping.state.p.perimeter,42);
  assert.equal(shipping.state.fulfillment,'delivery');
  const changed=respond(shipping.state,'jednak odbiór');
  assert.equal(changed.quote.fulfillment,'pickup');
  const newTopic=respond(changed.state,'Farba Ceresit 20 l');
  assert.equal(newTopic.state.fulfillment,undefined);
  assert.equal(newTopic.quote.rows[0].quantity,2);
});

test('Symulacja płatności dolicza demonstracyjną dostawę do aktualnych cen i ilości', () => {
  const {rows}=respond(null,'farba ceresit 20 l').quote;
  const pickup=checkoutSummary(rows,'pickup','transfer');
  assert.equal(pickup.total,258);
  assert.equal(pickup.delivery.cents,0);
  assert.equal(pickup.paymentLabel,'Przelew');
  assert.equal(pickup.ready,true);
  const updated=[{...rows[0], price:119.99, quantity:3},{code:'film',quantity:1,...material('film')}];
  const delivery=checkoutSummary(updated,'delivery','mobile');
  assert.equal(delivery.materials,372.87);
  assert.equal(delivery.delivery.cents,2900);
  assert.equal(delivery.total,401.87);
  assert.equal(delivery.paymentLabel,'Płatność mobilna');
  const roof=respond(null,'54 metry kwadratowe blachy T18').quote.rows;
  assert.equal(checkoutSummary(roof,'delivery','card').delivery.cents,14900);
});

test('Koszyk pusty, brak ceny i nieznana płatność blokują potwierdzenie', () => {
  const {rows}=respond(null,'farba ceresit 20 l').quote;
  assert.equal(checkoutSummary([],'pickup','card').total,null);
  assert.equal(checkoutSummary([],'pickup','card').ready,false);
  const incomplete=checkoutSummary([...rows,{code:'film',quantity:1,...material('film'),price:null}],'delivery','card');
  assert.equal(incomplete.materials,258);
  assert.equal(incomplete.missing,1);
  assert.equal(incomplete.total,null);
  assert.equal(incomplete.ready,false);
  for(const other of [undefined,'unknown','constructor']){
    const checkout=checkoutSummary(rows,'pickup',other);
    assert.equal(checkout.total,258);
    assert.equal(checkout.paymentLabel,null);
    assert.equal(checkout.ready,false);
  }
});

test('Wszystkie produkty katalogu mają odpowiedź z właściwą jednostką i ceną lub informacją o braku ceny', () => {
  for(const [code,item] of Object.entries(PRODUCTS)){
    const answer=respond(null,`Ile kosztuje ${item.name}?`);
    assert.equal(answer.state.sku,code,item.name);
    assert(answer.text.includes(item.pack),item.name);
    const price=marketPrice(code);
    assert(answer.text.includes(price==null?'brak ceny w demo':pln(price)),item.name);
    assert(answer.links.some(([,href])=>href===`katalog.html#${code}`));
    assert.equal(answer.quote,undefined);
  }
});

test('Doradca rozumie odmiany w ośmiu grupach katalogu i zachowuje wybór między pytaniami', () => {
  for(const [question,expected] of [
    ['Potrzebuję taśmy do spoin płyt G-K','tape'],
    ['Ile kosztuje metr kwadratowy blachy trapezowej?','t18'],
    ['Jaka cena mebrany dachowej?','membrane'],
    ['Macie styropianu na fasadę, 10 cm?','eps10'],
    ['Jaka jest cena podkładu pod winyle?','underSpc'],
    ['Czy macie grunt kwarcowy?','ct16'],
    ['Potrzebuję wełny na poddasze','unimata'],
    ['Ile za pacę?','motive'],
    ['Szukam obrzeży do kostki','bruk'],
  ]){
    const answer=respond(null,question);
    assert(answer.state.catalog?.includes(expected),question+' → '+answer.text);
  }
  const starter=respond(null,'Ile za rolkę membrany dachowej?');
  const more=respond(starter.state,'A dwie rolki?');
  assert.equal(more.quote.rows[0].code,'membrane');
  assert.equal(more.quote.rows[0].quantity,2);
  assert.equal(more.quote.rows[0].value,marketPrice('membrane')*2);
  const unit=respond(more.state,'A cena za 1 rolkę?');
  assert.equal(unit.quote,undefined);
  assert(unit.text.includes(pln(marketPrice('membrane'))));
  const other=respond(unit.state,'A CT 325?');
  assert.equal(other.state.sku,'mesh');
  assert(other.text.includes(pln(marketPrice('mesh'))));
});

test('Klej do płytek nie dziedziczy ceny z innej kategorii. Odpowiedź prowadzi do wyceny', () => {
  const unrelated=respond(null,'Potrzebuję farby Ceresit na 20 l');
  for(const question of ['Chciałbym klej do płytek','Ile kosztuje klej do płytek ?', 'Ile za zaprawę do gresu?','Macie klaj do kafelków?']){
    const answer=respond(unrelated.state,question);
    assert.match(answer.text,/nie mam potwierdzonej ceny/);
    assert.equal(answer.quote,undefined);
    assert.deepEqual(answer.links,[['Zapytaj skład o wycenę','kontakt.html#zapytanie']]);
    assert.match(respond(answer.state,'Na zewnątrz').text,/rodzaj i format płytek/);
  }
  assert.equal(respond(null,'Ile kosztuje klej do płyt G-K?').state.sku,'perlfix');
});
