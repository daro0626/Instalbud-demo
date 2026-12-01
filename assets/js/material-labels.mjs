import { PRODUCTS, marketPrice } from './catalog-data.mjs?v=2.5';
import { demoProducts } from './demo-stock.mjs?v=2.5';
import { decimal, ceil } from './planner-engine.mjs?v=2.5';

const types = {
  a26:'Płyta gipsowo-kartonowa do suchych wnętrz',
  a30:'Długa płyta gipsowo-kartonowa do suchych wnętrz',
  h26:'Płyta gipsowo-kartonowa impregnowana',
  perlfix:'Klej gipsowy do płyt G-K', joint:'Masa do spoinowania płyt G-K', tape:'Taśma zbrojąca do spoin płyt G-K',
  cd:'Profil nośny do przedścianki', ud:'Profil obwodowy do przedścianki',
  cw:'Profil słupkowy do ścian działowych', uw:'Profil prowadzący do ścian działowych',
  ua:'Profil wzmacniający przy drzwiach', 'ua-angle':'Kątownik do mocowania profilu przy drzwiach',
  es:'Uchwyt montażowy do przedścianki', seal:'Taśma uszczelniająca pod profile',
  anchor:'Łączniki do mocowania prowadnic', tn25:'Wkręty do płyt G-K 25 mm', tn35:'Wkręty do płyt G-K 35 mm',
  wool50:'Wełna szklana do ścian 50 mm', wool75:'Wełna szklana do ścian 75 mm',
  laminate:'Panele laminowane 8 mm', vinyl:'Panele winylowe SPC 5 mm', wood:'Deska podłogowa warstwowa 14 mm',
  underLam:'Podkład korkowy pod podłogę 2 mm', underSpc:'Podkład pod panele winylowe na klik', skirt:'Listwa przypodłogowa',
  eps10:'Styropian fasadowy 10 cm', eps15:'Styropian fasadowy 15 cm', eps20:'Styropian fasadowy 20 cm',
  ct83:'Klej do przyklejania styropianu', ct85:'Zaprawa do przyklejania styropianu i wykonywania warstwy zbrojonej',
  mesh:'Siatka zbrojąca do elewacji', ct16:'Grunt kwarcowy pod tynk', ct74:'Tynk silikonowy 1,5 mm',
  facadepin:'Łącznik mechaniczny do styropianu', starter:'Listwa startowa do ocieplenia', corner:'Narożnik z siatką',
  t18:'Blacha trapezowa cięta na wymiar', venecja:'Blachodachówka modułowa', membrane:'Membrana dachowa',
  roofScrew:'Wkręty dachowe z uszczelką EPDM', topFlash:'Obróbka górnej krawędzi dachu jednospadowego',
  eaveFlash:'Pas nadrynnowy', ridgeFlash:'Gąsior do kalenicy i naroży', vergeFlash:'Wiatrownica',
  akrylit:'Biała farba do ścian i sufitów', indeko:'Biała farba do ścian i sufitów', grunt:'Wodny preparat gruntujący',
  unimata:'Wełna szklana do ocieplenia poddaszy', supermata:'Wełna szklana do ocieplenia poddaszy',
  motive:'Narzędzia do prac wykończeniowych', bruk:'Palisady i obrzeża do nawierzchni',
};
const shortModels = {
  tape:'Knauf Kurt', ua:'Knauf UA 75', 'ua-angle':'Knauf · do profili UA', es:'Knauf ES 60/120 do CD',
  skirt:'', starter:'', corner:'', membrane:'Strotex Basic', wool50:'ISOVER Aku-Płyta', wool75:'ISOVER Aku-Płyta',
  eps10:'Austrotherm EPS 038 Fasada Super', eps15:'Austrotherm EPS 038 Fasada Super', eps20:'Austrotherm EPS 038 Fasada Super',
  facadepin:'', ct74:'Ceresit CT 74 · baranek', unimata:'ISOVER Uni-Mata', supermata:'ISOVER Super-Mata', motive:'Motive (INTER-S)', bruk:'BRUK',
};
const units = {
  paczka:['paczka','paczki','paczek','paczkę'],
  worek:['worek','worki','worków','worek'],
  rolka:['rolka','rolki','rolek','rolkę'],
  karton:['karton','kartony','kartonów','karton'],
  opakowanie:['opakowanie','opakowania','opakowań','opakowanie'],
  wiadro:['wiadro','wiadra','wiader','wiadro'],
  kanister:['kanister','kanistry','kanistrów','kanister'],
  odcinek:['odcinek','odcinki','odcinków','odcinek'],
  moduł:['moduł','moduły','modułów','moduł'],
  'szt.':['szt.','szt.','szt.','sztukę'],
  'm²':['m²','m²','m²','m²'],
};

export const product = code => PRODUCTS[code] ?? demoProducts[code];
export const unitPrice = (code,overrides={}) => Object.hasOwn(overrides,code) ? overrides[code] : demoProducts[code]?.price ?? marketPrice(code);

export function material(code, custom) {
  const item=product(code);
  const title=types[code] ?? item.title ?? item.name;
  const model=Object.hasOwn(shortModels,code) ? shortModels[code] : item.name;
  const pack=custom ? custom.pack.replace(/^opak\./,'opakowanie') : item.pack;
  const detail=[model && model!==title ? model : '',pack].filter(Boolean).join(' · ');
  const unit=pack.replace(/^1 /,'').split(' ')[0];
  return {title, detail, pack, units:units[unit] ?? units['szt.']};
}

export function purchaseLabel(quantity, labels) {
  const tens=quantity%100, last=quantity%10;
  const index=quantity===1 ? 0 : last>=2 && last<=4 && !(tens>=12 && tens<=14) ? 1 : 2;
  return `${decimal(quantity)} ${labels[index]}`;
}

export function needLabel(row) {
  return `${decimal(row.unit==='szt.' ? ceil(row.requirement) : row.requirement)} ${row.unit}`;
}

export function priceUnit(labels) { return 'za ' + labels[3]; }
