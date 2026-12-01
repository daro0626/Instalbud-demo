import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { calculate, cost, defaults, titles } from '../assets/js/planner-engine.mjs';
import { PRODUCTS, marketPrice } from '../assets/js/catalog-data.mjs';

const plan = (type, changes = {}) => calculate(type, { ...defaults[type], ...changes });
const quantity = (p, code) => p.rows.find(row => row.code === code)?.quantity;
const metric = (p, index) => p.metrics[index][1];
const near = (a,b) => assert.ok(Math.abs(a-b) < .001, `${a} vs ${b}`);

test('Suchy tynk, stelaż CD/UD i ścianka CW/UW tworzą właściwe koszyki', () => {
  const values = { length:4.8,height:2.6,reserve:0,openings:[],uneven:12 };
  const glue = plan('gk',{...values,system:'glue'});
  assert.equal(quantity(glue,'a26'),4);
  assert.equal(quantity(glue,'perlfix'),3);
  assert.equal(quantity(glue,'cd'),undefined);
  assert.equal(quantity(glue,'cw'),undefined);
  const lining = plan('gk',{...values,system:'lining'});
  assert.equal(quantity(lining,'cd'),9);
  assert.equal(quantity(lining,'ud'),5);
  assert.equal(quantity(lining,'es'),1);
  assert.equal(quantity(lining,'wool50'),1);
  const wall = plan('gk',{...values,system:'partition'});
  assert.equal(quantity(wall,'a26'),8);
  assert.equal(quantity(wall,'cw'),9);
  assert.equal(quantity(wall,'uw'),4);
  assert.equal(quantity(wall,'wool75'),2);
  assert.equal(quantity(plan('gk',{...values,spacing:.4}),'cw'),13);
  assert.equal(quantity(plan('gk',{...values,spacing:.3}),'cw'),17);
  assert.equal(quantity(plan('gk',{...values,insulation:'no'}),'wool75'),undefined);
  const two = plan('gk',{...values,system:'double'});
  assert.equal(quantity(two,'a26'),16);
  assert.equal(quantity(two,'tn35'),3);
});

test('Otwory zmieniają pole, dodają UA i podlegają kontroli wymiarów', () => {
  const door = { x:1.2,y:0,width:.9,height:2.0 };
  const box = { x:3.1,y:.8,width:.6,height:.7 };
  const withDoor=plan('gk',{openings:[door,box],reserve:0});
  near(metric(withDoor,0),12.48-1.8-.42);
  assert.equal(quantity(withDoor,'ua'),2);
  assert.equal(quantity(withDoor,'ua-angle'),1);
  assert.equal(quantity(withDoor,'a26'),8);
  assert.equal(withDoor.diagram.openings.length,2);
  assert.throws(()=>plan('gk',{openings:[door,door]}),/nachodzą/);
  assert.throws(()=>plan('gk',{openings:[{...door,x:4.4}]}),/zmieścić/);
  assert.throws(()=>plan('gk',{openings:[{...door,width:1.1}]}),/1 m/);
  assert.throws(()=>plan('gk',{system:'glue',uneven:21}),/Nierówność/);
  assert.throws(()=>plan('gk',{system:'lining',spacing:.3}),/Rozstaw/);
  assert.throws(()=>plan('gk',{height:2.75}),/wysoką/);
  assert.equal(quantity(plan('gk',{height:2.75,board:'a30',reserve:0}),'a30'),8);
});

test('Podłoga uwzględnia powierzchnię, kierunek, paczki, listwy i trzy materiały', () => {
  const input={length:5,width:4,doors:1,reserve:0};
  const normal=plan('floor',input);
  near(metric(normal,0),20);
  near(metric(normal,2),17);
  near(metric(normal,1),20.16);
  assert.equal(quantity(normal,'laminate'),10);
  assert.equal(quantity(normal,'skirt'),8);
  assert.equal(quantity(normal,'underLam'),2);
  assert.equal(normal.comparisons.length,3);
  assert.notEqual(metric(plan('floor',{...input,direction:'cross'}),1),metric(normal,1));
  assert.equal(quantity(plan('floor',{...input,product:'vinyl'}),'vinyl'),10);
  assert.equal(quantity(plan('floor',{...input,product:'wood'}),'wood'),14);
  assert.match(plan('floor',{...input,heated:'yes',damp:'yes'}).note,/opór.*ogrzewania/);
  assert.throws(()=>plan('floor',{length:1,width:1,doors:5}),/listew/);
});

test('Elewacja odejmuje otwory, wykańcza ościeża i zaokrągla do pełnych jednostek', () => {
  const values={ perimeter:22,height:5,openings:10,returns:10,corners:12,fixings:6,reserve:0 };
  const p=plan('facade',values);
  assert.deepEqual(p.metrics.map(metric=>metric[1]),[110,100,110]);
  assert.equal(quantity(p,'eps15'),50);
  assert.equal(quantity(p,'ct83'),20);
  assert.equal(quantity(p,'ct85'),18);
  assert.equal(quantity(p,'mesh'),3);
  assert.equal(quantity(p,'ct16'),3);
  assert.equal(quantity(p,'ct74'),11);
  assert.equal(quantity(p,'facadepin'),6);
  assert.equal(quantity(p,'starter'),11);
  assert.equal(quantity(p,'corner'),5);
  assert.equal(quantity(plan('facade',{...values,eps:'eps10'}),'eps10'),34);
  assert.equal(quantity(plan('facade',{...values,eps:'eps20'}),'eps20'),67);
  assert.throws(()=>plan('facade',{...values,openings:110}),/otworów/);
});

test('Dach jedno-, dwu- i czterospadowy, kąt z rzutu i prawidłowe obróbki', () => {
  const v={product:'venecja',length:10,width:8,overhang:0,method:'rise',reserve:0};
  const a=plan('roof',{...v,shape:'single',rise:6});
  const b=plan('roof',{...v,shape:'gable',rise:3});
  const c=plan('roof',{...v,shape:'hip',rise:3});
  for (const p of [a,b,c]) {
    near(metric(p,0),100);
    near(metric(p,1),36.86989765);
    assert.equal(quantity(p,'membrane'),2);
    assert.equal(quantity(p,'roofScrew'),8);
  }
  assert.equal(quantity(a,'venecja'),135);
  assert.equal(quantity(b,'venecja'),144);
  assert.equal(quantity(a,'ridgeFlash'),undefined);
  assert.equal(quantity(b,'ridgeFlash'),6);
  assert.equal(quantity(c,'ridgeFlash'),15);
  assert.equal(quantity(c,'eaveFlash'),19);
  assert.equal(quantity(c,'vergeFlash'),undefined);
  assert.equal(quantity(c,'venecja'),176);
  assert.equal(quantity(a,'topFlash'),6);
  near(metric(plan('roof',{...v,shape:'hip',length:8,rise:3}),0),80);
  const sheets=plan('roof',{...v,product:'t18',shape:'gable',rise:3});
  assert.equal(quantity(sheets,'t18'),105.57);
  assert.throws(()=>plan('roof',{...v,shape:'hip',length:7,rise:3}),/dłuższą/);
  assert.throws(()=>plan('roof',{...v,shape:'gable',rise:.1}),/nachylenie/);
});

test('Farby, wydajność, sufit, grunt i gotowy koszt', () => {
  const p=plan('paint',{area:60,coats:2,coverage:10,reserve:0});
  near(metric(p,1),12);
  assert.equal(quantity(p,'akrylit'),2);
  assert.equal(quantity(p,'grunt'),2);
  const indeko=plan('paint',{product:'indeko',area:60,coats:2,coverage:8,reserve:0,primer:'no'});
  assert.equal(quantity(indeko,'indeko'),2);
  assert.equal(quantity(indeko,'grunt'),undefined);
  const room=plan('paint',{method:'room',ceiling:'yes',length:5,width:4,height:2.6,openings:4});
  near(metric(room,0),62.8);
  assert.equal(cost(p.rows,code=>({akrylit:99.99,grunt:20.01}[code])).total,240);
  assert.equal(cost(p.rows,code=>code==='akrylit'?99.99:null).missing,1);
  assert.throws(()=>plan('paint',{coverage:0}),/Wydajność/);
  assert.throws(()=>plan('paint',{coats:1.5}),/całkowitą/);
});

test('Każdy koszyk ma pozycje w katalogu, a ceny mają porównywalną jednostkę i źródło', () => {
  for (const t of Object.keys(defaults)) {
    const p=plan(t);
    const all=[p,...p.comparisons??[]].flatMap(basket=>basket.rows);
    for(const row of all) assert.ok(PRODUCTS[row.code]?.pack,row.code);
  }
  for(const [code,product] of Object.entries(PRODUCTS)){
    for(const quote of product.offers) assert.match(quote.url,/^https:\/\//);
    if(product.offers.length) assert.ok(marketPrice(code)>0);
  }
  assert.equal(marketPrice('akrylit'),108.50);
  assert.equal(marketPrice('motive'),null);
});

test('Powierzchnia podłogi i własne opakowanie zachowują poprzedni sposób szacowania', () => {
  const values = { method:'area', area:45, reserve:7, packageMode:'custom', packageSize:2.2 };
  const p = plan('floor', values);
  near(metric(p,1),48.15);
  assert.equal(quantity(p,'laminate'),22);
  assert.equal(quantity(p,'skirt'),undefined);
  assert.equal(quantity(plan('floor',{...values,skirting:5}),'skirt'),3);
  assert.equal(p.diagram.kind,'floorArea');
  assert.equal(p.comparisons.find(item=>item.selected).rows[0].quantity,22);
  assert.equal(p.comparisons.find(item=>!item.selected).rows[0].custom,undefined);
});

test('Koszt izolacji i farby korzysta z ceny odpowiedniej wielkości opakowania', () => {
  const facade=plan('facade',{packageMode:'custom', packageSize:3, perimeter:42, height:6, openings:24, reserve:5});
  near(metric(facade,1),228);
  assert.equal(quantity(facade,'eps15'),80);
  const own=plan('paint',{area:120, coats:2, coverage:10, reserve:0, primer:'no', packageMode:'custom', packageSize:8});
  near(metric(own,1),24);
  assert.equal(quantity(own,'akrylit'),3);
  assert.equal(cost(own.rows,marketPrice).missing,1);
  assert.equal(cost(own.rows,key=>key==='akrylit:8'?50:null).total,150);
  assert.throws(()=>plan('paint',{packageMode:'custom',packageSize:0}),/Wielkość opakowania/);
});

test('Niezależne wysięgi dachu zachowują wynik i domyślną geometrię', () => {
  const basic={length:12,width:9,angle:38,overhang:.6,reserve:0};
  const p=plan('roof',{...basic,vergeMode:'custom',verge:.4});
  near(metric(p,0),12.8*10.2/Math.cos(38*Math.PI/180));
  near(p.diagram.length,12.8);
  near(p.diagram.run,5.1);
  near(plan('roof',basic).diagram.length,13.2);
  near(plan('roof',{...basic,vergeMode:'custom',verge:.4,shape:'hip'}).diagram.length,13.2);
});


test('Każdy wariant pokazuje pięć planerów i zachowuje dawne kotwice bez starych formularzy', () => {
  const legacy = { dach:'roof', elewacja:'facade', farba:'paint', panele:'floor' };
  const oldTools = /data-calc|szybkie kalkulatory|kalkulator (?:dachu|elewacji|farby|paneli)|wynik z kalkulatora|href="[^"]*narzedzia\.html/i;
  const root = new URL('../', import.meta.url);
  assert.doesNotMatch(readFileSync(new URL('index.html',root),'utf8'), oldTools);
  for (const variant of ['a','b','c','d','e']) {
    const dir = new URL(variant+'/',root);
    for (const file of readdirSync(dir).filter(name=>name.endsWith('.html'))) {
      assert.doesNotMatch(readFileSync(new URL(file,dir),'utf8'),oldTools,variant+'/'+file);
    }
    const hub = readFileSync(new URL('planery.html',dir),'utf8');
    assert.deepEqual([...hub.matchAll(/<h3 class="h3">([^<]+)<\/h3>/g)].map(match=>match[1]),Object.values(titles));
    const alias = readFileSync(new URL('narzedzia.html',dir),'utf8');
    assert.ok(alias.includes('planner-links.mjs'),variant);
    for (const [anchor,type] of Object.entries(legacy)) {
      assert.match(alias,new RegExp(`<li id="${anchor}"[^>]*><a href="planer-${type}\\.html">`),variant+'/'+anchor);
    }
  }
});
