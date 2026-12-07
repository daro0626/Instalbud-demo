# Wariant F1 po dopracowaniu

Zlecenie 19 rozwija [prototyp Claude’a z PR #2](https://github.com/daro0626/Instalbud-demo/pull/2). Podstawą jest commit `3eece7bada759354266b392e2b1331674a5e7893`. Gałąź `variant-f/codex-polish` obejmuje także etap Astry z commita `21694a6`. Punktem porównania regresji A–E jest `main` demo w commicie `f148302df29b05785cf1ce3af8bb8b22b873a91a`.

## Obraz i ruch

Obejrzano trzy referencje w prywatnym repozytorium i uruchomiono prototyp. Kierunek hero przełożono na granatowe niebo, cieplejsze światło boczne, jasny tynk, ciemne dachówki oraz duże przeszklenie w szczycie. Z planszy budowy zaczerpnięto jasne murowane pustaki, niebieski świetlny obrys oraz rolowany projekt leżący z przodu działki. Inspiracja ruchem wpłynęła na łuk i dojazd kamery. Wszystkie użyte przez stronę zasoby fotograficzne pochodzą z Poly Haven.

W jednej scenie 3D widać różne strony budynku. Ściany, obrys i stolarka korzystają z tych samych współrzędnych. Po pokryciu dachu otwory pozostają puste do fazy stolarki. Na końcu dochodzą drewniany akcent wejścia z daszkiem, stopnie, dojście i rabaty. Kadr pionowy ma własne wysokości i odległości kamery. Nasłonecznienie, odbicia nieba i roślinność podkreślają głębię przy ruchu. Daleki las to fotograficzny pas umieszczony w przestrzeni, a bliższe pnie, rozgałęzienia, liście i trawy mają własną geometrię.

Plakat pojawia się przed modułem sceny. Grafika WebGL ładuje mapy lokalnie po wyborze trybu animowanego. Poziom niski korzysta z mniejszej mapy lasu i pomija mapy normalnych. Pułap rozdzielczości zależy od pola ekranu i poziomu jakości, a regulator obniża ją, jeśli kolejne klatki są wolne. Po uspokojeniu przewijania i poza sceną renderowanie zasypia. Tryb oszczędzania danych, ograniczony ruch i niedostępność WebGL uruchamiają statyczny finał.

## Porównanie i film

Kadry przed i po korzystają z tych samych pozycji osi czasu 0 / 0,215 / 0,335 / 0,742 / 0,93. Film odtwarza tę samą scenę przy krokach postępu 0→1→0, z krótkim zatrzymaniem na końcach. Tempo montażu jest stałe. [Przed i po na komputerze](obrazy/f-codex/porownanie-desktop.jpg) · [Przed i po na telefonie](obrazy/f-codex/porownanie-telefon.jpg)

- [Film komputer](obrazy/f-codex/wynik/przewijanie-komputer.mp4) · [Film telefon](obrazy/f-codex/wynik/przewijanie-telefon.mp4)
- [Kadry prototypu](obrazy/f-codex/baza) · [Kadry wyniku](obrazy/f-codex/wynik) · [Etap pośredni Astry](obrazy/f-codex/iteracja-1)

## Odbiór techniczny

Testy Node obejmują 43 przypadki. Dwa nowe sprawdzają geometrię poszerzonych otworów i lżejsze mapy. Różnica Git względem aktualnego `main` ma pusty zakres dla A–E, katalogu wspólnych zasobów, strony głównej i porównania wariantów. Testy przeglądarkowe są w `f/src/sprawdz_f1.py`, a generowanie materiałów w `f/src/materialy_odbioru.py`.

| Środowisko | Obserwacja |
| --- | --- |
| Chromium 156, SwiftShader, 1440 × 900 | Naturalne kółko, zatrzymanie, cofanie, klawiatura i przejście do oferty. Azymut między dwiema kontrolowanymi fazami wzrósł o 70°, a względny ruch bliskiego i dalekiego planu się różnił. Brak błędów konsoli podczas zwykłego działania. |
| Chromium 156, emulacja 390 × 844 i 360 × 800 | Gesty przód i wstecz, zatrzymanie, zmiana wysokości bez istotnego skoku fazy, powrót z oferty, brak poziomego przewijania i błędów konsoli. |
| Chromium 156, wersja statyczna | Ograniczony ruch i brak WebGL wyświetliły plakat bez pobrania modułu sceny i map. Po wymuszonej utracie kontekstu strona zatrzymała renderer i przeszła do widoku statycznego. |
| WebKit 26.5 na Linuksie | Siedem kontroli zaliczonych. Sprawdzono WebGL, przewijanie, cofanie i przejście do oferty na 1440 × 900 i 390 × 844 oraz ograniczony ruch. |

W pierwszej serii Chromium jedna z 33 kontroli zgłosiła różnicę pikseli po cofnięciu przy włączonym regulatorze rozdzielczości. Powtórzenie przy tej samej rozdzielczości odtworzyło identyczny obraz dla pozycji 0,46 po przejściu przez 0,94. Średnia różnica kanałów RGB wyniosła 0,00 dla tej samej fazy i 32,53 względem pozycji 0,335. Tryb z automatycznym doborem rozdzielczości może zmienić ostrość przy słabym renderowaniu. Zapisano również oddzielne odtworzenie bazowe. Skrypt Claude’a przy rozszerzonym przebiegu przekroczył czas oczekiwania w tym środowisku, więc pełnej serii 34 kontroli bazowych nie powtórzono. [Chromium](obrazy/f-codex/wynik/testy-chromium.json) · [WebKit](obrazy/f-codex/wynik/testy-wk.json) · [Powtórzenie przy stałej rozdzielczości](obrazy/f-codex/wynik/powtorzenie-klatki.json) · [Porównanie parametrów](obrazy/f-codex/wynik/pomiary-baza-f1.json)

| Pomiar | Baza Claude’a | Dopracowane F1 |
| --- | ---: | ---: |
| Katalog F bez źródeł, łącznie z plakatami i obiema wersjami map, MB | 1,09 | 1,54 |
| Transfer pierwszego wejścia lokalnie bez kompresji, poziom niski, MB | 1,04 | 1,24 |
| Pakiet sceny po gzip, kB | 162,6 | 164,1 |
| Użyta sterta JS po serii odczytów, MiB | 5,8 | 6,2 |
| Trójkąty rysowane w finale na poziomie niskim | 115 816 | 92 258 |

Wzrost transferu o około 0,20 MB w porównywalnym pomiarze pochodzi głównie z map lasu, nieba i podłoża. Pomiar wykonano przed końcową podmianą plakatów. Plakat startowy dla szerokiego kadru ma teraz 99 kB. Pakiet dystrybucyjny mieści się w dotychczasowym limicie 1,6 MiB. Sterta JS obejmuje pamięć silnika skryptowego i nie daje miary pełnej pamięci grafiki.

Próby wymuszonego dokończenia renderowania (`gl.finish()`) w SwiftShader wahały się od pojedynczych milisekund do kilku sekund na pierwszym użyciu części materiałów. Wyniki obejmują kompilację i programowy renderer obciążony równoległym generowaniem materiałów. Nie dają podstaw do podania przewidywanej płynności na GPU. Telefon fizyczny i Safari na iOS pozostają do sprawdzenia podczas odbioru.

Podgląd przez port Cloud został odrzucony przez automatyczną kontrolę ze względu na dostęp do plików projektu przez sieć. Lokalny pakiet zawiera pliki demonstracji i instrukcję uruchomienia. Materiały porównawcze oraz MP4 są dołączone do gałęzi na GitHubie.

## Materiały i odtworzenie

Wszystkie obrazy używane przez stronę znajdują się w `f/assets/landscape/`. Poniższe pliki źródłowe obejmuje licencja CC0 dla zasobów Poly Haven. [Warunki licencji](https://polyhaven.com/license)

| Zasób | Autor | Zastosowanie i wejście dla skryptu |
| --- | --- | --- |
| [Niederwihl Forest](https://polyhaven.com/a/niederwihl_forest) | Adrian Kubasa | Panorama JPG tonemapped, `niederwihl_forest.jpg`. Maska nieba, projekcja walcowa i dwa rozmiary pasa drzew. |
| [Sunset Meadow Path](https://polyhaven.com/a/sunset_meadow_path) | Elvis Posa | Panorama JPG tonemapped, `sunset_meadow_path.jpg`. Górna część panoramy chmur. |
| [Grass Ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni | Diffuse i Normal GL, JPG 1K, `grass_ground_diff.jpg`, `grass_ground_nor_gl.jpg`. |
| [Brown Mud Dry](https://polyhaven.com/a/brown_mud_dry) | Rob Tuytel | Diffuse i Normal GL, JPG 1K, `brown_mud_dry_diff.jpg`, `brown_mud_dry_nor_gl.jpg`. |

Z katalogu repozytorium polecenie `python3 f/src/przygotuj-krajobraz.py KATALOG_WEJSCIOWY f/assets/landscape` odtwarza mapy (Pillow i NumPy). Gotowe mapy są w Git. Do uruchomienia wystarczy zwykły lokalny serwer plików i ścieżka `/f/index.html`. Instrukcja budowania pakietu jest w [README F](../f/README.md).

## Granice tego rozwiązania

Scena ma cel lekki i demonstracyjny. Widać przybliżony teren bez pełnego mikroreliefu, uproszczone wyposażenie wnętrza i odległy plan leśny o ograniczonej głębi. Odbicia korzystają z filtrowanej mapy otoczenia. Oświetlenie opiera się na świetle bezpośrednim, wypełnieniu i cieniach kontaktowych. Porównanie najlepiej oceniać w ruchu i na telefonie.

Gdyby odbiór wymagał poziomu ilustracji referencyjnej, sensownym kolejnym eksperymentem jest jedna klatka w Blenderze/Cycles po osobnej decyzji Darka. Cycles dodałby wielokrotne odbicia światła, cienie małych detali, większą głębię roślinności i lepsze przeszklenia. Współrzędne `makeHouse()` oraz transformacje elementów dla wybranych pozycji można wyeksportować z Three.js jako glTF lub JSON. Ścieżki z `cameraAt()` należy próbkować po postępie, zapisać osobno dla obu orientacji i przenieść pozycje, cele oraz pionowe kąty widzenia do Blendera. Odwracalność zachowują klatki renderowane z tego samego modelu. Potrzebne byłyby gęstsze modele roślin i materiały, miejsce na sekwencje oraz pomiar renderu na dostępnym sprzęcie. Lokalny RTX 4060 pozostaje do potwierdzenia. Rozmiar pakietu i czas dostępu do klatki przy przewinięciu trzeba zmierzyć przed wyborem formatu. Obecny PR dotyczy F1.
