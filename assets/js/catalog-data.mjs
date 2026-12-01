export const PRICE_DATE = '30.11.2026';
export const facebook = 'https://www.facebook.com/people/PHU-Instalbud-Trzebinia/100057192561023/';
export const maps = 'https://www.google.com/maps/search/?api=1&query=PHU%20INSTALBUD%20Trzebinia&query_place_id=ChIJfyl48-TuFkcR1traBoMjcRI';

const knauf = 'https://knauf.com/pl-PL/systemy/systemy-suchej-zabudowy/systemy-scienne/';
export const docs = {
  glue: knauf + 'systemy-suchych-tynkow',
  lining: knauf + 'systemy-przedscianek-i-okladzin-sciennych',
  partition: knauf + 'systemy-scian-szkieletowych-na-konstrukcji-metalowej',
  aku: 'https://www.isover.pl/documents/karta-produktu-pds/kt-aku-plyta-aku-plat-202507.pdf',
  laminate: 'https://www.castorama.pl/panele-podlogowe-laminowane-kronostep-dab-ester-ac4-2-22-m2/5907555424235_CAPL.prd',
  vinyl: 'https://arbiton.com/pl/panele-winylowe-arbiton-amaron-wood-dab-harlow-5mm-0-55mm',
  wood: 'https://www.leroymerlin.pl/produkty/deska-warstwowa-barlinek-dab-3-lam-lakier-14x207x1092mm-standard-95450699.html',
  eps: 'https://www.austrotherm.pl/produkty/austrotherm-eps/austrotherm-eps-038-fasada-super',
  ct83: 'https://www.ceresit.pl/produkty/ocieplenia/zaprawy-klejowe/produkt.html/ceresit-ct-83-strong-fix/SAP_0201IBC014M4.html',
  ct85: 'https://www.ceresit.pl/produkty/ocieplenia/kleje-do-ocieplen/produkt.html/ceresit-ct-85-flex/SAP_0201IAC014M9.html',
  etics: 'https://www.ceresit.pl/systemy/systems-heat/ceretherm-self-clean.html',
  t18: 'https://www.blachotrapez.eu/pl/produkt/blacha-trapezowa-t-18-plus-dach',
  venecja: 'https://www.kujawy.budmat.com/produkty/dachy-modulowe/blachodachowka-modulowa-venecja/',
  seam: 'https://www.blachotrapez.eu/pl/produkt/panel-retro-25',
  akrylit: 'https://dekoral.pl/produkty/dekoral-akrylit-w',
  indeko: 'https://www.caparol.pl/produkty/farby/farby-do-wnetrz/odpornosc-na-szorowanie-na-mokro-klasa-r1/indeko-plus',
  grunt: 'https://www.kreisel.pl/produkt/gruntolit-w-301-gruntrn-wodny-srodek-gruntujacy',
};
export const families = { gk:'Sucha zabudowa', floor:'Podłogi', facade:'Elewacje', roof:'Dachy', paint:'Farby i grunty', insulation:'Izolacje', tools:'Narzędzia', outdoor:'Otoczenie domu' };

const offer = (price, shop, url) => ({ price, shop, url });
const item = (family, name, pack, details, technical, offers = [], history = '') =>
  ({ family, name, pack, details, technical, offers, history });
const cast = 'https://www.castorama.pl/';
const leroy = 'https://www.leroymerlin.pl/produkty/';
const obi = 'https://www.obi.pl/p/';
const budohurt = 'https://budohurt.pl/';
const ct74 = 'https://farbyitynki.pl/produkt/tynki/tynki-silikonowe/tynk-silikonowy-ceresit-ct-74-baranek-15mm-baza-biala-25kg/';
const profiles = cast + 'sucha-zabudowa/profile-aluminiowe-i-stalowe/profile-scienne.cat';
const epsOffers = [
  offer(85,'Adamex, opakowanie 15 cm','https://eadamex.pl/styropian-elewacyjny-15cm/20011-styropian-fasada-super-eps-038-15cm-austrotherm-2m2.html'),
  offer(84.87,'The Partners, opakowanie 15 cm','https://sklep.thepartners.pl/produkt/styropian-na-elewacje-austrotherm-eps-038-fasada-super-15cm/'),
];
const approxEps = 'Przeliczenie z porównywalnego opakowania 15 cm o tej samej objętości 0,30 m³.';
export const PRODUCTS = {
  a26:item('gk','Płyta Knauf A 12,5 mm','1 szt. · 1200 × 2600 mm','Okładzina do typowych suchych wnętrz.',docs.partition,[
    offer(29.99,'OBI',obi+'4002267/knauf-plyta-gipsowo-kartonowa-12-5-x-1200-x-2600-mm-gkb'),
    offer(30.90,'Bednarek','https://bednarek.sklep.pl/plyta-gipsowa/1848-plyta-knauf-gkb-1200-2600-125-biala.html')]),
  a30:item('gk','Płyta Knauf A 12,5 mm · długa','1 szt. · 1200 × 3000 mm','Jedna płyta na pełną wysokość do 3 m.',docs.partition,[offer(39.90,'Adamex','https://eadamex.pl/1824-plyty-g-k-zwykle')]),
  h26:item('gk','Płyta Knauf H2 12,5 mm','1 szt. · 1200 × 2600 mm','Płyta impregnowana. Strefy mokre wymagają odrębnej ochrony zgodnej z projektem.',docs.partition,[offer(46.58,'Maldrew','https://www.maldrew.com.pl/product/plyta-impregnowana-gkb-i-knauf26m')]),
  perlfix:item('gk','Knauf Perlfix T','worek 25 kg','Klej do suchego tynku na odpowiednio przygotowanym podłożu.',docs.glue,[
    offer(32.66,'Buduj24','https://buduj24.pl/produkt/13280%2Cklej-gipsowy-knauf-perlfix-t-25kg-opak'),
    offer(27.90,'Szneki','https://szneki.pl/tynki-gladzie-szpachle-klej-do-plyt-perlfix-t-25kg-knauf%2Cc88%2Cp1093%2Cpl.html')]),
  joint:item('gk','Knauf Uniflott','worek 5 kg','Masa spoinowa. Sposób zbrojenia zależy od krawędzi i systemu.',docs.partition,[
    offer(36.99,'Leroy Merlin',leroy+'masa-szpachlowa-uniflott-5-kg-knauf-43360653.html'),
    offer(29.90,'OBI',obi+'1448117/knauf-masa-szpachlowa-uniflott-5-kg')]),
  tape:item('gk','Taśma spoinowa Knauf Kurt','rolka 25 m','Zbrojenie spoin zgodnie z rozwiązaniem producenta.',docs.partition,[offer(89.99,'OBI',obi+'6538268/knauf-tasma-wzmacniajaca-kurt-25-mb')]),
  cd:item('gk','Profil Knauf CD 60/27','1 szt. · 3 m','Pionowy profil przedścianki W623.',docs.lining,[offer(15.19,'BMB Technologie','https://bmbtechnologie.pl/profile-do-plyt-gipsowych-knauf/profil-cd-60-27-x-3m-knauf.html')]),
  ud:item('gk','Profil Knauf UD 28/27','1 szt. · 3 m','Obwód przedścianki CD/UD.',docs.lining,[offer(11.29,'BMB Technologie','https://bmbtechnologie.pl/produkt/profil-ud-28-x-25-x-3m-knauf.html')]),
  cw:item('gk','Profil CW 75 · 0,6 mm','1 szt. · 3 m','Pionowy profil ściany. Próbka ceny porównywalnego formatu Norgips.',docs.partition,[offer(41.48,'Castorama · Norgips',profiles)]),
  uw:item('gk','Profil UW 75 · 0,6 mm','1 szt. · 3 m','Prowadnica dolna i górna. Próbka ceny porównywalnego formatu Norgips.',docs.partition,[offer(41.98,'Castorama · Norgips',profiles)]),
  ua:item('gk','Profil ościeżnicowy Knauf UA 75','1 szt. · 3 m','Wzmocnienie przy otworach drzwiowych w ścianie działowej.',docs.partition,[offer(100.10,'ABUD','https://www.abud.pl/product-pol-55491-Profil-oscieznicowy-UA-75-3m-2mm-Knauf.html')]),
  'ua-angle':item('gk','Kątownik do profili Knauf UA','karton 24 szt.','Mocowanie profili ościeżnicowych.',docs.partition,[offer(95.45,'PSB','https://www.marketpsb.pl/katalog/produkt/katownik-knauf-do-profili-ua50-ua75-ua100-do-wzmocnionego-ua/profile-oscieznicowe?_Sort=Date-')]),
  es:item('gk','Uchwyt Knauf ES 60/120 do CD','karton 100 szt.','Mocowanie przedścianki. Sprawdź wymagany odsuw.',docs.lining,[offer(147,'Sufity Podwieszane · 1,47 zł × 100','https://sufitypodwieszane.com.pl/pl/c/AKCESORIA-DO-PLYT-G-K/174/1/default/3')]),
  seal:item('gk','Taśma uszczelniająca pod profile','rolka 30 m','Dobierz szerokość do prowadnicy CD/UD albo CW/UW. Próbki cen dla rolek 50 mm.',docs.partition,[offer(56.49,'OBI · 50 mm',obi+'2817658/knauf-tasma-akustyczna-50-mm-30-m'),offer(37.60,'Realbud · 50 mm','https://realbud.com/pl/p/Tasma-akustyczna-50mm-30m-Knauf/67903386')]),
  anchor:item('gk','Łączniki do mocowania prowadnic','opakowanie 50 szt.','Dobierz typ i długość do podłoża, np. kołek do szybkiego montażu 6 × 40 mm do odpowiedniego muru.',docs.partition,[offer(31,'Standers · karta produktu z ceną','https://tupo.pl/upload/files/product/kolek-do-szybkiego-montazu-2-6-x-40-mm-50-szt-standers-282966.pdf')]),
  tn25:item('gk','Wkręty do płyt G-K TN 25','opakowanie 200 szt.','Długość do odpowiedniej warstwy okładziny i profilu.',docs.partition,[offer(11.41,'Strefa Budowlana','https://strefabudowlana.com/produkt/3432,knauf-wkret-tn-do-szybkiego-montazu-plyt-gk-3-5x25-200-szt')]),
  tn35:item('gk','Wkręty do płyt G-K TN 35','opakowanie 200 szt.','Wierzchnia warstwa płyt przy podwójnym poszyciu.',docs.partition,[offer(10.89,'BMB Technologie','https://bmbtechnologie.pl/produkt/knauf-wkret-do-szybkiego-montazu-tn-35x35-op-200-szt.html')]),
  wool50:item('gk','ISOVER Aku-Płyta 50 mm','paczka 14,40 m²','Wełna szklana do wypełnienia konstrukcji.',docs.aku,[offer(162,'Allegro · oferta paczki 14,40 m²','https://allegro.pl/produkt/welna-mineralna-szklana-isover-aku-plyta-grubosc-50-mm-14-40-m2-paczka-54131865-9041-49a4-b18c-2c1242336ff5?fromVariant=17335999665')]),
  wool75:item('gk','ISOVER Aku-Płyta 75 mm','paczka 8,64 m²','Wełna szklana do wypełnienia konstrukcji.',docs.aku,[offer(132.41,'Marco','https://marco-sklep.pl/produkt/isover-aku-plyta-75-mm-0037-120-x-60-cm-864-m%C2%B2-opak/'),offer(114.39,'Sklep Budowlany Online · 13,24 zł/m² × 8,64','https://sklepbudowlanyonline.pl/Aku-Plyta-75mm-welna-mineralna-lambda-0-037-opak-8-64-m2-ISOVER-p282')]),
  laminate:item('floor','Kronostep Dąb Ester K396 AC4','paczka 2,22 m²','Laminat 8 mm do pomieszczeń suchych. Parametry ogrzewania sprawdź z instrukcją.',docs.laminate,[offer(88.76,'Castorama',docs.laminate),offer(110.98,'Kronosfera','https://kronosfera.pl/k/panel-podlogowy-dab-easter-k396%2C2740')]),
  vinyl:item('floor','Arbiton Amaron Wood Dąb Harlow CA 158','paczka 2,076 m²','Winyl SPC 5 mm, warstwa 0,55 mm, klasa 23/33/42. Wodoodporność panelu nie zastępuje hydroizolacji pomieszczenia.',docs.vinyl,[offer(269.40,'Melagu','https://melagu.pl/podlogi/podlogi-vinylowe/arbiton/dab-harlow-ca-158-arbiton-amaron-wood.html')]),
  wood:item('floor','Barlinek Dąb 3-lamelowy Standard','paczka 1,58 m²','Lakierowana deska warstwowa 14 × 207 × 1092 mm. Dobierz warunki wilgotności, układ i podkład.',docs.wood,[offer(251.95,'Komfort · 159,97 zł/m² × 1,575','https://komfort.pl/p/dab-standard-deska-barlinecka-100079627')]),
  underLam:item('floor','Barlinek Mata korkowa 2 mm','rolka 10 m²','Podkład do zgodnych podłóg pływających. Opór cieplny dobierz do ogrzewania.','https://www.barlinek.com.pl/produkt/pielegnacja-montaz/mata-korkowa-2-mm-10-m2/',[offer(171.90,'OBI · 17,19 zł/m² × 10',obi+'5690920/barlinek-mata-podkladowa-korkowa-grubosc-2-mm-opak-10-m2'),offer(164.21,'NOVA','https://sklep.wykladzina.net/mata-korkowa-barlinek-2-mm-10-m2')]),
  underSpc:item('floor','Arbiton Multiprotec Vinyl Click','rolka 8,5 m²','Podkład do kompatybilnych paneli winylowych na klik.',docs.vinyl,[offer(288.15,'TopBoden','https://topboden.pl/podklad-pod-panele/arbiton-multiprotec-vinyl-click-podklady-pod-panele-winylowe'),offer(271.15,'Kaufland · 31,90 zł/m² × 8,5','https://www.kaufland.pl/product/543756989/')]),
  skirt:item('floor','Listwa przypodłogowa · format 2,4 m','1 szt. · 2,4 m','Profile narożne i zakończenia dobierz do konkretnej listwy.',cast+'plytki-i-podlogi/akcesoria-do-podlog/listwyprzypodlogowe.cat',[offer(10.48,'Castorama · przykładowa listwa 2,4 m',cast+'plytki-i-podlogi/akcesoria-do-podlog/listwyprzypodlogowe.cat')]),
  eps10:item('facade','Austrotherm EPS 038 Fasada Super 100 mm','paczka 3 m²','EPS fasadowy, λD 0,038 W/(m·K). '+approxEps,docs.eps,epsOffers),
  eps15:item('facade','Austrotherm EPS 038 Fasada Super 150 mm','paczka 2 m²','EPS fasadowy, λD 0,038 W/(m·K).',docs.eps,epsOffers),
  eps20:item('facade','Austrotherm EPS 038 Fasada Super 200 mm','paczka 1,5 m²','EPS fasadowy, λD 0,038 W/(m·K). '+approxEps,docs.eps,epsOffers),
  ct83:item('facade','Ceresit CT 83','worek 25 kg','Klej do mocowania płyt EPS.',docs.ct83,[offer(29.27,'Budohurt',budohurt+'CT83-klej-do-styropianu-EPS-25kg-')]),
  ct85:item('facade','Ceresit CT 85','worek 25 kg','Zaprawa do mocowania płyt EPS i wykonywania na nich warstwy zbrojonej siatką.',docs.ct85,[offer(39.99,'Remontomaniak','https://remontomaniak.pl/pl/p/Ceresit-CT-85-zaprawa-klejaca-do-siatki-i-styropianu-z-wloknami-25-kg/391')]),
  mesh:item('facade','Ceresit CT 325','rolka 55 m²','Siatka z włókna szklanego do warstwy zbrojonej.',docs.etics,[offer(260.28,'Budohurt',budohurt+'System-na-styropianie')]),
  ct16:item('facade','Ceresit CT 16','wiadro 15 kg','Grunt kwarcowy pod tynk cienkowarstwowy.',docs.etics,[offer(115,'Farby i Tynki',ct74),offer(124,'Termix','https://termix24.pl/ceresit-grunt-kwarcowy-ct-16-p-43974.html')]),
  ct74:item('facade','Ceresit CT 74 · 1,5 mm','wiadro 25 kg','Tynk silikonowy o fakturze baranka. Przykład ceny białej bazy.',docs.etics,[offer(180,'Farby i Tynki',ct74),offer(210.45,'Budohurt · 171,10 zł netto × 1,23',budohurt+'pl/c/CERESIT-Tynk-CT-74/868')]),
  facadepin:item('facade','Łącznik mechaniczny do EPS','karton 100 szt.','Typ, długość, rozstaw i podłoże zgodne z projektem ETICS. Przykład wyceny 180 mm.',docs.etics,[offer(41.10,'Aras · 10 × 180 mm','https://aras2.pl/kolki-do-styropianu-10x180mm-100-sztuk-p-34.html')]),
  starter:item('facade','Listwa startowa · format 2 m','1 szt. · 2 m','Szerokość listwy dobierz do grubości EPS.',docs.etics,[offer(59.79,'Styro24 · EJOT 2 m','https://styro24.pl/system-ocieplen-akcesoria-c-6/narozniki-listwy-c-17/')]),
  corner:item('facade','Narożnik z siatką · format 2,5 m','1 szt. · 2,5 m','Wzmocnienie naroży i krawędzi otworów.',docs.etics,[offer(7.75,'Styro24','https://styro24.pl/system-ocieplen-akcesoria-c-6/narozniki-listwy-c-17/')]),
  t18:item('roof','Blachotrapez T18 Plus Dach','m² powierzchni całkowitej arkusza','Blacha trapezowa cięta na wymiar. Szerokość robocza 1127 mm.',docs.t18,[offer(54.63,'ExpressDach · połysk 0,7 mm','https://expressdach.pl/blacha-trapezowa-t-18-plus-powloka-polysk-0-7mm-firmy-blachotrapez-p-793.html')]),
  venecja:item('roof','Budmat Venecja','1 moduł · 0,805 m² krycia','Blachodachówka modułowa. Szerokość krycia 1150 mm.',docs.venecja,[offer(42.69,'DachMarket · D-MATT PLUS','https://dachmarket.pl/p/blachodachwka-moduowa-budmat-venecja-variant_01KMMQKQGQDH50P949S9G9D82M')]),
  membrane:item('roof','Strotex Basic · membrana dachowa','rolka 75 m²','Rolka 1,5 × 50 m. W obliczeniu uwzględniono zakłady.',cast+'izolacja/dachu/membrany-dachowe.cat',[offer(228,'Castorama',cast+'izolacja/dachu/membrany-dachowe.cat')]),
  roofScrew:item('roof','Wkręty dachowe z uszczelką EPDM','opakowanie 100 szt.','Materiał podłoża i geometrię wkrętu dobierz do systemu.',docs.t18,[offer(68,'Castorama · Etanco',cast+'dach-i-rynny/pokrycia-dachowe.cat?p=7&page=11')]),
  topFlash:item('roof','Obróbka górnej krawędzi dachu jednospadowego','odcinek 2 m','Dobierz do wybranego systemu zamknięcia połaci. Próbka ceny obróbki 2 m.',docs.t18,[offer(39.98,'Castorama · obróbka przyścienna Foroof 2 m',cast+'dach-i-rynny/pokrycia-dachowe.cat')]),
  eaveFlash:item('roof','Pas nadrynnowy','odcinek 2 m','Planer liczy 1,90 m krycia po zakładzie.',docs.t18,[offer(29.98,'Castorama · pas ocynkowany 2 m',cast+'pas-nadrynnowy-ocynkowany-2-m/5902431501987_CAPL.prd')]),
  ridgeFlash:item('roof','Gąsior do kalenicy i naroży','odcinek 2 m','Planer liczy 1,90 m krycia po zakładzie.',docs.t18,[offer(51.98,'Castorama · kalenica ocynkowana 2 m',cast+'s/opierzenia')]),
  vergeFlash:item('roof','Wiatrownica','odcinek 2 m','Wymiary i kształt zależą od pokrycia i krawędzi dachu. Próbka ceny innego systemu.',docs.t18,[offer(53.98,'Castorama · Onduline Panorama 2 m',cast+'dach-i-rynny/gasiory-i-kalenice.cat?limit=29&typ_elementu_1=486005')]),
  akrylit:item('paint','Dekoral Akrylit W · biała','wiadro 10 l','Do wnętrz. Wydajność katalogowa do 14 m²/l na warstwę.',docs.akrylit,[offer(109,'Leroy Merlin',leroy+'farba-do-scian-i-sufitow-biala-dekoral-akrylit-w-10l-40038124.html'),offer(108,'Castorama',cast+'farba-dekoral-akrylit-w-snieznobiala-10-l/5904000810698_CAPL.prd')]),
  indeko:item('paint','Caparol Indeko-plus · biała','wiadro 12,5 l','Do wnętrz. Zużycie ok. 125 ml/m² na warstwę na gładkim podłożu.',docs.indeko,[],'24.11.2023 · profil udostępnił post producenta. Dostępność niepotwierdzona.'),
  grunt:item('paint','Kreisel Gruntolit-W 301','kanister 5 l','Wodny preparat gruntujący. Dobierz metodę do podłoża.',docs.grunt,[offer(18.79,'Leroy Merlin',leroy+'srodek-gruntujacy-wodny-gruntolit-w-301-5-l-kreisel-41704726.html')],'15.02.2023 · produkt pokazany na profilu składu.'),
  unimata:item('insulation','ISOVER Uni-Mata','100 lub 150 mm w archiwalnym poście','Wełna do izolacji połaci i poddaszy.', 'https://www.isover.pl/welna-szklana/uni-mata',[],'24.11.2023 · archiwalna akcja Black Week.'),
  supermata:item('insulation','ISOVER Super-Mata','100 lub 150 mm w archiwalnym poście','Wełna do izolacji termicznej poddaszy.', 'https://www.isover.pl/welna-szklana/super-mata',[],'24.11.2023 · archiwalna akcja Black Week.'),
  motive:item('tools','Narzędzia Motive (INTER-S)','dobór wg rodzaju pracy','Archiwalne zdjęcia ekspozycji. Konkretne modele wymagają sprawdzenia.',null,[],'13.11.2023 · archiwalny wpis o ekspozycji.'),
  bruk:item('outdoor','Palisady i obrzeża BRUK','dobór wg konkretnego modelu','Materiały do wykończenia nawierzchni. Model do potwierdzenia.',null,[],'12.09.2023 · archiwalne zdjęcia elementów uzupełniających.'),
};

export function marketPrice(code) {
  const values = PRODUCTS[code]?.offers.map(quote => quote.price).sort((a,b) => a-b) ?? [];
  if (!values.length) return null;
  const middle = Math.floor(values.length/2);
  return values.length % 2 ? values[middle] : Math.round((values[middle-1]+values[middle])*50)/100;
}
