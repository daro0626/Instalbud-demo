// Pozycje i parametry testowe. Żaden stan ani termin nie pochodzi z magazynu firmy.
export const demoPaint = {
  code: 'demo-ceresit',
  label: 'Farba Ceresit · pozycja testowa 10 l',
  pack: 10,
  capacity: 10,
  scope: 'Fikcyjna farba wewnętrzna. Przyjęta do symulacji wydajność 10 m²/l',
};

export const demoProducts = {
  [demoPaint.code]: { family:'paint', title:'Farba do ścian i sufitów', name:'Ceresit · fikcyjna pozycja demo', pack:'wiadro 10 l', price:129, vat:23, sku:'DEMO-FARBA-10', offers:[], history:'', technical:null },
  film: { family:'paint', title:'Folia do zabezpieczenia podłogi', pack:'rolka 4 × 5 m', price:12.9, vat:23, sku:'DEMO-FOLIA', reason:'Chroni podłogę i meble przy malowaniu.' },
  maskTape: { family:'paint', title:'Taśma malarska', pack:'rolka 25 m', price:9.5, vat:23, sku:'DEMO-TASMA', reason:'Ułatwia odcięcie krawędzi i zabezpieczenie listew.' },
  roller: { family:'paint', title:'Wałek malarski', pack:'1 szt.', price:22, vat:23, sku:'DEMO-WALEK', reason:'Przyda się, jeśli nie masz wałka do tej faktury ściany.' },
  tray: { family:'paint', title:'Kuweta malarska', pack:'1 szt.', price:11.5, vat:23, sku:'DEMO-KUWETA', reason:'Ułatwia równomierne nabieranie farby.' },
};

export const demoColors = { bialy:'biały', szary:'szary', bezowy:'beżowy', kremowy:'kremowy' };

const location = 'Magazyn pokazowy · Trzebinia';

export const demoPaymentMethods = {
  transfer:'Przelew',
  card:'Karta',
  mobile:'Płatność mobilna',
};

export function demoDelivery(rows, fulfillment) {
  if(fulfillment==='pickup') return { cents:0, label:'Odbiór w składzie' };
  return rows.some(row=>['roof','facade'].includes(row.family))
    ? { cents:14900, label:'Przykładowy transport lokalny' }
    : { cents:2900, label:'Przykładowa dostawa standardowa' };
}

export function sampleStock(code, option) {
  const specialOrder = option === 'kremowy' || option === 'indywidualny';
  const available = specialOrder ? 0 : code === demoPaint.code ? 16 : 60;
  const reserved = available ? 2 : 0;
  return { available, reserved, location, source:'Symulacja demo', deliveryDays:specialOrder ? '3–5' : '1–2' };
}

export function demoFulfillment(rows, method = 'pickup') {
  if (rows.some(row => ['roof','facade'].includes(row.family))) {
    return method === 'delivery' ? 'Transport lokalny lub HDS · termin i przewóz do ustalenia w scenariuszu demo.'
      : 'Odbiór w składzie · termin do ustalenia w scenariuszu demo.';
  }
  const inStock=rows.every(row=>{
    const stock=sampleStock(row.code,row.option);
    return row.quantity <= stock.available-stock.reserved;
  });
  const special=rows.some(row=>row.option==='kremowy' || row.option==='indywidualny');
  const lead=special?'3–5':'2–4';
  if(method==='delivery') return inStock
    ? 'Demo: wysyłka w 1–2 dni robocze, przewóz zwykle 1 dzień roboczy. Dostawa poza sumą.'
    : `Demo: przygotowanie w ${lead} dni robocze, potem przewóz. Dostawa poza sumą.`;
  return inStock ? 'Demo: odbiór dziś w godzinach pracy w Trzebini.' : `Demo: odbiór po przygotowaniu, za ${lead} dni robocze.`;
}
