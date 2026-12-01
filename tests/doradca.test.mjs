import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { respond, basketSummary, basketRecap } from '../assets/js/advisor-engine.mjs';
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
  assert.match(respond(null,'Jaka jutro pogoda?').text,/20 litrów farby/);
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
