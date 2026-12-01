import { demoPaint } from './demo-stock.mjs?v=2.5';

export const SYSTEMS = {
  glue: { name: 'W611 · suchy tynk na kleju', faces: 1, layers: 1, spacings: [], profiles: false },
  lining: { name: 'W623 · przedścianka CD 60/27', faces: 1, layers: 1, spacings: [0.6, 0.4], profiles: true },
  partition: { name: 'W111 · działowa CW 75, 1 warstwa na stronę', faces: 2, layers: 1, spacings: [0.6, 0.4, 0.3], profiles: true },
  double: { name: 'W112 · działowa CW 75, 2 warstwy na stronę', faces: 2, layers: 2, spacings: [0.6, 0.4, 0.3], profiles: true },
};
export const BOARDS = {
  a26: { label: 'Knauf A 12,5 mm · 1,20 × 2,60 m', height: 2.6 },
  a30: { label: 'Knauf A 12,5 mm · 1,20 × 3,00 m', height: 3 },
  h26: { label: 'Knauf H2 12,5 mm · 1,20 × 2,60 m', height: 2.6 },
};
export const FLOORS = {
  laminate: { label: 'Laminat · Kronostep Dąb Ester AC4', pack: 2.22, board: [1.285, 0.192], piecesPerPack: 9, underlay: 'underLam', use: 'Wnętrza suche. Ogrzewanie zgodnie z instrukcją podłogi i podkładu.', taxon: 'Laminat' },
  vinyl: { label: 'SPC · Arbiton Amaron Wood Dąb Harlow', pack: 2.076, board: [1.511, 0.229], piecesPerPack: 6, underlay: 'underSpc', use: 'Klasa 23/33/42. Niski opór cieplny, podkład dobrany do zamka SPC.', taxon: 'Winyl/SPC' },
  wood: { label: 'Drewno · Barlinek Dąb 3-lamelowy', pack: 1.58, board: [1.092, 0.207], piecesPerPack: 7, underlay: 'underLam', use: 'Deska warstwowa. Przy ogrzewaniu i zmiennej wilgotności stosuj instrukcję danego wyrobu.', taxon: 'Drewno' },
};
export const ROOFS = {
  t18: { label: 'Blachotrapez T18 Plus Dach · na wymiar', width: 1.127, orderWidth: 1.173, minAngle: 9, maxLength: 12, module: null },
  venecja: { label: 'Budmat Venecja · moduł 0,805 m²', width: 1.15, orderWidth: 1.15, minAngle: 9, maxLength: Infinity, module: 0.7 },
};
export const PAINTS = {
  akrylit: { label: 'Dekoral Akrylit W · biała 10 l', pack: 10, capacity: 14, scope: 'Wewnętrzna · katalogowo do 14 m²/l na warstwę' },
  indeko: { label: 'Caparol Indeko-plus · biała 12,5 l', pack: 12.5, capacity: 8, scope: 'Wewnętrzna · około 125 ml/m² na warstwę na gładkim podłożu' },
  [demoPaint.code]: demoPaint,
};

export const titles = {
  gk: 'Zaplanuj zabudowę G-K', floor: 'Dobierz podłogę', facade: 'Zaplanuj elewację i ocieplenie',
  roof: 'Zaplanuj dach', paint: 'Oblicz ilość farby',
};
export const defaults = {
  gk: { system: 'partition', board: 'a26', length: 4.8, height: 2.6, spacing: 0.6, reserve: 10, uneven: 12, insulation: 'yes', openings: [] },
  floor: { method: 'dimensions', area: 20, skirting: 0, skirtingMode:'perimeter', packageMode: 'catalog', packageSize: 2.22, product: 'laminate', length: 5, width: 4, direction: 'long', doors: 0.9, reserve: 8, heated: 'no', damp: 'no' },
  facade: { packageMode: 'catalog', packageSize: 2, perimeter: 36, height: 5.2, openings: 22, returns: 3, corners: 14, reserve: 6, eps: 'eps15', fixings: 6 },
  roof: { shape: 'gable', product: 't18', length: 8.4, width: 6.4, overhang: 0.3, vergeMode: 'same', verge: .3, method: 'angle', angle: 30, rise: 1.8, reserve: 8 },
  paint: { packageMode: 'catalog', packageSize: 10, product: 'akrylit', method: 'area', liters: 20, area: 48, length: 5, width: 4, height: 2.6, openings: 4, ceiling: 'no', coats: 2, coverage: 14, reserve: 8, primer: 'yes' },
};

const EPS = 1e-8;
export const ceil = quantity => Math.ceil(Math.max(0, quantity - EPS));
export const decimal = (n, digits = 2) => new Intl.NumberFormat('pl-PL', { maximumFractionDigits: digits }).format(n);
const money = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', useGrouping:false });
export const pln = n => money.format(n).replace(/\d+(?=,)/, integer => integer.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'));
const required = (v, min, max, label) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new RangeError(`${label}: wpisz wartość od ${decimal(min)} do ${decimal(max)}.`);
  return v;
};
const pack = (code, requirement, cap = 1, unit = 'szt.') => ({ code, requirement, quantity: ceil(requirement / cap), capacity: cap, unit });
const exact = (code, requirement, unit) => ({ code, requirement, quantity: Math.ceil(requirement * 100 - EPS) / 100, capacity: 1, unit });
export const purchaseRow = (code, requirement, capacity = 1, unit = 'szt.') =>
  unit === 'm²' && capacity === 0 ? exact(code, requirement, unit) : pack(code, requirement, capacity, unit);
export const facadeFinishUse = { ct16:.35, ct74:2.5 };

const materialPack = (v, code, requirement, cap, unit, label, min, max) => {
  if (v.packageMode !== 'custom') return pack(code, requirement, cap, unit);
  const capacity = required(v.packageSize, min, max, 'Wielkość opakowania');
  return {
    ...pack(code, requirement, capacity, unit),
    custom: { name: label, pack: `opak. ${decimal(capacity, 3)} ${unit}` },
    priceKey: `${code}:${capacity}`,
  };
};
const withReserve = (v, n) => n * (1 + required(v.reserve, 0, 30, 'Zapas') / 100);
const result = (rows, metrics, note, diagram) => ({ rows: rows.filter(row => row.quantity > 0), metrics, note, diagram });

function wallOpenings(data, width, height, partition) {
  if (!Array.isArray(data) || data.length > 5) throw new RangeError('Możesz dodać do 5 otworów.');
  const boxes = data.map((box, index) => {
    const prefix = `Otwór ${index + 1}`;
    const x = required(box.x, .1, width - .1, `${prefix} · od lewej`);
    const y = required(box.y, 0, height - .1, `${prefix} · od podłogi`);
    const w = required(box.width, .2, 1.8, `${prefix} · szerokość`);
    const h = required(box.height, .2, 2.5, `${prefix} · wysokość`);
    if (x + w > width - .1 + EPS || y + h > height - .1 + EPS) throw new RangeError(`${prefix} musi zmieścić się w ścianie z marginesem 10 cm.`);
    if (partition && y === 0 && w > 1 + EPS) throw new RangeError(`${prefix}: demo obejmuje drzwi w ściance działowej do 1 m szerokości.`);
    return { x, y, w, h };
  });
  for (let i = 0; i < boxes.length; i++) {
    for (const previous of boxes.slice(0, i)) {
      const current = boxes[i];
      if (current.x < previous.x + previous.w - EPS && current.x + current.w > previous.x + EPS &&
          current.y < previous.y + previous.h - EPS && current.y + current.h > previous.y + EPS) {
        throw new RangeError('Otwory nachodzą na siebie. Przesuń jeden z nich.');
      }
    }
  }
  return boxes;
}

function gk(v) {
  const width = required(v.length, 1, 25, 'Długość ściany');
  const height = required(v.height, 1.8, 3, 'Wysokość ściany');
  const system = SYSTEMS[v.system], board = BOARDS[v.board];
  if (!system || !board) throw new RangeError('Wybierz system i format płyty.');
  if (height > board.height + EPS) throw new RangeError('Wybierz płytę co najmniej tak wysoką jak ściana. Ten zakres zakłada montaż bez poziomego styku.');
  if (!system.profiles) required(v.uneven, 0, 20, 'Nierówność podłoża');
  if (system.profiles && !system.spacings.includes(v.spacing)) throw new RangeError('Rozstaw poza zakresem wybranego systemu.');
  const lining = v.system === 'lining', partition = system.faces === 2;
  const openings = wallOpenings(v.openings, width, height, partition);
  const gross = width * height;
  const net = gross - openings.reduce((sum, o) => sum + o.w * o.h, 0);
  const liningArea = net * system.faces * system.layers;
  const perimeterOpenings = openings.reduce((sum, o) => sum + 2 * o.h + (o.y === 0 ? o.w : 2 * o.w), 0);
  const baseSheets = ceil(width / 1.2) * system.faces * system.layers;
  const rows = [pack(v.board, withReserve(v, baseSheets))];
  const studs = system.profiles ? Array.from({ length: ceil(width / v.spacing) + 1 }, (_, i) => Math.min(width, i * v.spacing)) : [];
  const doors = openings.filter(o => o.y === 0);
  const sillCut = doors.reduce((sum, o) => sum + o.w, 0);
  const boardSeams = Math.max(0, ceil(width / 1.2) - 1) * height * system.faces * system.layers;
  rows.push(pack('joint', withReserve(v, liningArea * .3), 5, 'kg'), pack('tape', withReserve(v, boardSeams + perimeterOpenings * system.faces), 25, 'm'));
  if (!system.profiles) {
    rows.push(pack('perlfix', withReserve(v, net * (v.uneven < 4 ? 4 : 5)), 25, 'kg'));
    rows.push(pack('grunt', withReserve(v, net * .1), 5, 'l'));
  } else {
    const regular = studs.filter(x => !doors.some(o => x > o.x + EPS && x < o.x + o.w - EPS) && !(partition && doors.some(o => Math.abs(x-o.x)<EPS || Math.abs(x-o.x-o.w)<EPS)));
    const fullProfiles = regular.length + (lining ? 2 * openings.length : 2 * (openings.length - doors.length));
    const extraLength = openings.reduce((sum, o) => sum + 2 * o.w, 0);
    const patchProfiles = ceil(extraLength / 3);
    rows.push(pack(lining ? 'cd' : 'cw', withReserve(v, fullProfiles + patchProfiles)));
    const trackLength = 2 * width - sillCut + (lining ? 2 * height : 0) + extraLength;
    rows.push(pack(lining ? 'ud' : 'uw', withReserve(v, trackLength), 3, 'm'));
    rows.push(pack('seal', withReserve(v, 2 * width + 2 * height - sillCut), 30, 'm'));
    rows.push(pack('anchor', withReserve(v, ceil(trackLength / .6) + (lining ? fullProfiles * ceil(height / 1.2) * 2 : 0)), 50));
    rows.push(pack('tn25', withReserve(v, net * system.faces * (system.layers === 1 ? 17 : 8)), 200));
    if (system.layers === 2) rows.push(pack('tn35', withReserve(v, net * system.faces * 17), 200));
    if (lining) rows.push(pack('es', withReserve(v, fullProfiles * ceil(height / 1.2)), 100));
    if (partition && doors.length) {
      rows.push(pack('ua', withReserve(v, doors.length * 2)), pack('ua-angle', doors.length * 4, 24));
    }
    if (v.insulation === 'yes') rows.push(pack(lining ? 'wool50' : 'wool75', withReserve(v, net), lining ? 14.4 : 8.64, 'm²'));
  }
  return result(rows, [['Ściana netto', net, 'm²'], ['Okładzina ze wszystkich stron', liningArea, 'm²'], ['Otwory', openings.length, '']],
    'Płyty liczone jako pełne pionowe pasy dla każdej warstwy. Otwory zmniejszają zużycie materiałów powierzchniowych. Odpad z otworów pozostaje w przewidzianej liczbie płyt. Profile pionowe są liczone bez łączenia na wysokości. Przy ościeżach zweryfikuj mocowania i układ styków z dokumentacją systemu.',
    { kind: 'wall', width, height, openings, studs, boards: Array.from({ length: ceil(width / 1.2) - 1 }, (_, i) => (i + 1) * 1.2) });
}

function floor(v) {
  const withDimensions = v.method !== 'area';
  const length = withDimensions ? required(v.length, 1, 30, 'Długość pomieszczenia') : 0;
  const width = withDimensions ? required(v.width, 1, 30, 'Szerokość pomieszczenia') : 0;
  const chosen = FLOORS[v.product];
  if (!chosen) throw new RangeError('Wybierz podłogę.');
  const area = withDimensions ? length * width : required(v.area, .1, 900, 'Powierzchnia podłogi');
  const perimeter = 2 * (length + width);
  const skirting = withDimensions && v.skirtingMode!=='manual'
    ? perimeter - required(v.doors, 0, Math.min(20, perimeter), 'Długość bez listew')
    : required(v.skirting, 0, 120, 'Długość listew');
  const across = v.direction === 'cross';
  const buildBasket = (product, variant) => {
    const rowLength = across ? width : length;
    const numberOfRows = ceil((across ? length : width) / product.board[1]);
    const covered = withReserve(v, Math.max(area, rowLength * numberOfRows * product.board[1]));
    return [
      materialPack(variant === v.product ? v : {}, variant, covered, product.pack, 'm²', product.taxon + ' · opakowanie z etykiety', .1, 10),
      pack(product.underlay, withReserve(v, area), product.underlay === 'underSpc' ? 8.5 : 10, 'm²'),
      pack('skirt', withReserve(v, skirting), 2.4, 'm'),
    ].filter(row => row.quantity > 0);
  };
  const rows = buildBasket(chosen, v.product);
  const ownPack = v.packageMode === 'custom';
  const scope = ownPack ? 'Parametry własnej podłogi sprawdź w karcie producenta.' : chosen.use;
  const caution = v.damp === 'yes' && v.product !== 'vinyl' ? ' Wilgoć wymaga wyrobu z odpowiednią deklaracją producenta.' : '';
  const heating = v.heated === 'yes' ? ' Sprawdź łączny opór podłogi i podkładu w instrukcji ogrzewania.' : '';
  const layoutNote = withDimensions
    ? ' Szacunek przyjmuje ponowne użycie docinek o dopuszczalnej długości oraz szerokość deski z wybranego przykładu.'
    : ' Planer liczy zapas od wpisanej powierzchni. Układ rzędów można oszacować w trybie wymiarów.';
  const diagram = withDimensions
    ? { kind: 'floor', width: length, height: width, across, row: chosen.board[1] }
    : { kind: 'floorArea', area, covered: rows[0].requirement };
  return {
    ...result(rows, [['Powierzchnia', area, 'm²'], ['Podłoga z zapasem', rows[0].requirement, 'm²'], ['Listwy netto', skirting, 'm']],
      scope + caution + heating + layoutNote, diagram),
    comparisons: Object.entries(FLOORS).map(([id, product]) => ({
      name: product.taxon, selected: id === v.product, rows: id === v.product ? rows : buildBasket(product, id),
    })),
  };
}

function facade(v) {
  const perimeter = required(v.perimeter, 4, 200, 'Obwód');
  const height = required(v.height, 1, 15, 'Średnia wysokość');
  const gross = perimeter * height;
  const openings = required(v.openings, 0, Math.min(600, gross - .5), 'Pole otworów');
  const returns = required(v.returns, 0, 80, 'Pole ościeży');
  const corners = required(v.corners, 0, 150, 'Długość narożników');
  const fixings = required(v.fixings, 4, 12, 'Łączniki na metr kwadratowy');
  if (!Number.isInteger(fixings)) throw new RangeError('Liczba łączników na metr kwadratowy musi być całkowita.');
  const capacity = { eps10: 3, eps15: 2, eps20: 1.5 }[v.eps];
  if (!capacity) throw new RangeError('Wybierz płytę elewacyjną.');
  const net = gross - openings;
  const finishing = net + returns;
  const rows = [
    materialPack(v, v.eps, withReserve(v, net), capacity, 'm²', 'Płyty EPS · opakowanie z etykiety', .1, 10), pack('ct83', withReserve(v, net * 5), 25, 'kg'),
    pack('ct85', withReserve(v, finishing * 4), 25, 'kg'), pack('mesh', withReserve(v, finishing * 1.1), 55, 'm²'),
    pack('ct16', withReserve(v, finishing * facadeFinishUse.ct16), 15, 'kg'), pack('ct74', withReserve(v, finishing * facadeFinishUse.ct74), 25, 'kg'),
    pack('facadepin', withReserve(v, net * fixings), 100), pack('starter', withReserve(v, perimeter), 2, 'm'),
    pack('corner', withReserve(v, corners), 2.5, 'm'),
  ];
  return result(rows, [['Elewacja brutto', gross, 'm²'], ['Pole ocieplenia', net, 'm²'], ['Warstwy z ościeżami', finishing, 'm²']],
    'Orientacyjne zużycie na typowym podłożu. Długość i rozmieszczenie łączników, profil cokołowy, detale ościeży i zgodność elementów z wybranym ETICS zatwierdza projekt. Ościeża są w warstwach wykończenia, izolację ościeżową dobiera się osobno.',
    { kind: 'facade', width: perimeter, height, openings, net });
}

function roof(v) {
  const length = required(v.length, 2, 30, 'Długość budynku');
  const width = required(v.width, 2, 20, 'Szerokość budynku');
  const overhang = required(v.overhang, 0, 1, 'Wysięg okapu');
  const product = ROOFS[v.product];
  if (!product || !['single', 'gable', 'hip'].includes(v.shape)) throw new RangeError('Wybierz typ dachu i pokrycie.');
  if (v.shape === 'hip' && length < width) throw new RangeError('Dla dachu kopertowego podaj dłuższą stronę jako długość.');
  const span = (width + 2 * overhang) / (v.shape === 'single' ? 1 : 2);
  const rise = v.method === 'angle'
    ? span * Math.tan(required(v.angle, 9, 60, 'Kąt połaci') * Math.PI / 180)
    : required(v.rise, .1, 12, 'Wysokość połaci');
  const angle = Math.atan2(rise, span) * 180 / Math.PI;
  if (angle + EPS < product.minAngle || angle > 60 + EPS) throw new RangeError(`Dla wybranego pokrycia planer obejmuje nachylenie od ${product.minAngle}° do 60°.`);
  const slope = Math.hypot(span, rise);
  if (slope > product.maxLength + EPS) throw new RangeError('Połać przekracza zakres estymacji arkusza na wymiar. Wybierz pokrycie modułowe albo skonsultuj podział arkuszy.');
  const verge = v.shape !== 'hip' && v.vergeMode === 'custom' ? required(v.verge, 0, 1, 'Wysięg przy szczycie') : overhang;
  const long = length + 2 * verge, short = width + 2 * overhang;
  const ridge = v.shape === 'gable' ? long : v.shape === 'hip' ? long - short : 0;
  const eaves = v.shape === 'single' ? long : v.shape === 'gable' ? 2 * long : 2 * (long + short);
  const hip = v.shape === 'hip' ? 4 * Math.hypot(span, span, rise) : 0;
  const flatArea = long * short;
  const area = flatArea / Math.cos(angle * Math.PI / 180);
  const planes = v.shape === 'single' ? [[long, long]]
    : v.shape === 'gable' ? [[long, long], [long, long]]
      : [[long, ridge], [long, ridge], [short, 0], [short, 0]];
  let units = 0, orderedArea = 0;
  for (const [eave, tip] of planes) {
    const edge = (eave - tip) / 2;
    for (let i = 0; i < ceil(eave / product.width); i++) {
      const left = i * product.width, right = Math.min(eave, left + product.width);
      const nearRidge = Math.max(0, edge - right, left - (eave - edge));
      const cut = edge ? slope * (1 - nearRidge / edge) : slope;
      units += product.module ? ceil(cut / product.module) : 1;
      orderedArea += cut * product.orderWidth;
    }
  }
  const covering = product.module ? pack(v.product, withReserve(v, units)) : exact(v.product, withReserve(v, orderedArea), 'm²');
  const rows = [
    covering, pack('membrane', withReserve(v, area * 1.12), 75, 'm²'),
    pack('roofScrew', withReserve(v, area * 8), 100),
    pack('eaveFlash', withReserve(v, eaves), 1.9, 'm'),
    pack('ridgeFlash', withReserve(v, ridge + hip), 1.9, 'm'),
    pack('topFlash', withReserve(v, v.shape === 'single' ? long : 0), 1.9, 'm'),
    pack('vergeFlash', withReserve(v, (v.shape === 'single' ? 2 : v.shape === 'gable' ? 4 : 0) * slope), 1.9, 'm'),
  ];
  return result(rows, [['Pole połaci', area, 'm²'], ['Nachylenie', angle, '°'], ['Długość na spadku', slope, 'm'], [product.module ? 'Moduły przed zapasem' : 'Arkusze przed zapasem', units, 'szt.']],
    'Powierzchnia jest liczona dla prostokątnego rzutu bez lukarn i koszy. Arkusze liczone pasami według szerokości krycia, z docinkami od krawędzi. Wycena wymiarowa uwzględnia szerokość całkowitą blachy. Długość zakładów, podparcie, mocowania i obróbki należy sprawdzić w instrukcji oraz projekcie.',
    { kind: 'roof', shape: v.shape, length: long, width: short, rise, run: span, slope, angle, ridge });
}

function paint(v) {
  const chosen = PAINTS[v.product];
  if (!chosen) throw new RangeError('Wybierz farbę.');
  if (v.method === 'liters') {
    const liters = required(v.liters, .1, 2000, 'Ilość farby');
    const row = materialPack(v, v.product, withReserve(v, liters), chosen.pack, 'l', 'Farba · opakowanie z etykiety', .1, 25);
    return result([row], [['Potrzebna ilość', liters, 'l'], ['Litry z zapasem', row.requirement, 'l'], ['Do zakupu', row.quantity, 'opak.']],
      'Ilość podano bezpośrednio w litrach. Opakowania zaokrąglono w górę. ' + chosen.scope + '.',
      { kind:'paint-volume', liters, packs:row.quantity, capacity:row.capacity });
  }
  let area = v.area;
  if (v.method === 'room') {
    const length = required(v.length, 1, 40, 'Długość');
    const width = required(v.width, 1, 40, 'Szerokość');
    const height = required(v.height, 1.8, 10, 'Wysokość');
    const walls = 2 * (length + width) * height;
    area = walls - required(v.openings, 0, Math.min(200, walls - .5), 'Pole otworów') + (v.ceiling === 'yes' ? length * width : 0);
  }
  required(area, .5, 2000, 'Powierzchnia');
  const coats = required(v.coats, 1, 4, 'Warstwy');
  if (!Number.isInteger(coats)) throw new RangeError('Podaj całkowitą liczbę warstw.');
  const capacity = required(v.coverage, 3, 18, 'Wydajność');
  const liters = area * coats / capacity;
  const rows = [materialPack(v, v.product, withReserve(v, liters), chosen.pack, 'l', 'Farba · opakowanie z etykiety', .1, 25)];
  if (v.primer === 'yes') rows.push(pack('grunt', withReserve(v, area * .1), 5, 'l'));
  return result(rows, [['Powierzchnia', area, 'm²'], ['Litry przed zapasem', liters, 'l'], ['Litry z zapasem', rows[0].requirement, 'l']],
    (v.packageMode === 'custom' ? 'Wydajność własnej farby odczytaj z etykiety.' : chosen.scope + '.') + ' Przy chłonnym lub chropowatym podłożu wpisz wydajność z próby na ścianie. Grunt i farbę dobierz do zaleceń producenta.',
    { kind: 'paint', area, coats, liters });
}

const ENGINES = { gk, floor, facade, roof, paint };
export function calculate(type, values) {
  if (!Object.hasOwn(ENGINES, type)) throw new RangeError('Nieznany planer.');
  return ENGINES[type](values);
}

export function cost(rows, getPrice) {
  let total = 0;
  let missing = 0;
  const items = rows.map(row => {
    const price = getPrice(row.priceKey ?? row.code);
    const cents = typeof price === 'number' && Number.isFinite(price) && price >= 0 ? Math.round(price * 100) : null;
    const value = cents === null ? null : Math.round(row.quantity * cents);
    if (value === null) missing++;
    else total += value;
    return { ...row, price: cents === null ? null : cents / 100, value: value === null ? null : value / 100 };
  });
  return { items, total: total / 100, missing };
}
