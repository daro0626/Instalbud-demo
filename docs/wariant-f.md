# Wariant F — raport techniczny prototypu (07.12.2026)

Prototyp demonstracyjny, niepublikowany na GitHub Pages. Strona: `f/index.html`. Opis budowy i odtworzenia: [f/README.md](../f/README.md). Podgląd animacji z przeglądarki: [komputer](obrazy/f/podglad-komputer.mp4) · [telefon](obrazy/f/podglad-telefon.mp4) (przewijanie w przód 0→1, potem wstecz).

## Wybór techniki

Model w Blenderze z renderem ścieżki kamery (Cycles) dałby najwyższy realizm: globalne oświetlenie, prawdziwe materiały i roślinność. Klatki pochodziłyby z jednej animacji, więc byłyby spójne. W tym środowisku nie ma jednak GPU (2 rdzenie CPU). Sekwencja 2 × 150 klatek dla kadru poziomego i pionowego oznaczałaby wiele godzin renderu oraz 10–30 MB obrazów na orientację. Przewijanie wideo na iOS wymaga ponadto kodowania z samymi klatkami kluczowymi. Scena WebGL/Three.js w czasie rzeczywistym ma mniejszy realizm (bez globalnego oświetlenia, roślinność proceduralna), ale daje jedną geometrię i dokładnie odwracalną oś czasu. Kadr pionowy liczy się osobno dla telefonu, a transfer to ok. 0,5 MB. Wybrano Three.js. Definicja domu i oś czasu są oddzielone od renderowania, więc tę samą scenę i ścieżkę kamery można później wyrenderować offline, np. w Blenderze na maszynie z GPU, bez budowania od zera.

## Co powstało

- Jedna geometria: `f/src/dom.mjs` definiuje wymiary (12 × 8,5 m, dach 40°), ściany, otwory i komin. Z tej definicji powstają rzut na papierze, świetlny obrys, mury z pustaków układane warstwami (z nadprożami i wieńcem), murowane szczyty, więźba, pokrycie, stolarka i elewacja. Okna, drzwi, komin i dach nie zmieniają położenia między fazami.
- Osiem faz według zlecenia. Drewno występuje tylko w więźbie dachowej. Etap 5 nie jest nazywany stanem zamkniętym. Ramy, szyby, okna dachowe i drzwi pojawiają się osobno, a potem zapala się światło wnętrza. Elewacja (ocieplenie, tynk, drewniany akcent wejścia, cokół, parapety, ścieżka, krzewy) narasta płynnie.
- Kamera: łuk ok. 80° wokół domu (azymut od −50° do +30°), potem dojazd w stronę wejścia. Las, teren, góry, niebo, cienie i mgła należą do tej samej sceny. Światło przechodzi od złotej godziny do zmierzchu.
- Sterowanie: sekcja 900 vh, scena przypięta (sticky) na 100 dvh. Postęp liczony jest z naturalnego przewijania, bez przechwytywania zdarzeń i bez timerów. Wygładzanie wygasa po ok. 0,3 s, a po zatrzymaniu przewijania scena przestaje się renderować.
- Interfejs w HTML: nagłówek, kategorie Okna · Drzwi · Dach · Elewacja (podświetlane w odpowiednich fazach), napisy faz z przenikaniem, lista ośmiu etapów (przyciski, klawiatura), komunikat dla czytników ekranu, „Pomiń animację · Zobacz ofertę”, link pominięcia jako pierwszy element strony. Za sekcją są oferta z kartami do istniejących stron D, zapytanie o wycenę, kontakt i oznaczenia UE.
- Telefon: osobne ujęcia kamery dla ekranu pionowego. Napisy są na dole, a dom w górnych 62% ekranu. Na starcie tytuł jest u góry, żeby nie zasłaniał projektu.
- Wydajność: trzy poziomy jakości (`high`/`mid`/`low`) według rdzeni, pamięci i typu wskaźnika. Różnią się liczbą drzew i cieni, rozdzielczością i antyaliasingiem. Dalekie drzewa mają uproszczoną geometrię. Gdy klatki są długie, regulator obniża rozdzielczość. Scena ładuje się dynamicznie po plakacie startowym.
- Wersja statyczna (kadr finałowy z tej samej sceny) włącza się przy braku WebGL, utracie kontekstu, błędzie ładowania, ograniczeniu ruchu i trybie oszczędzania danych. W dwóch ostatnich przypadkach jest przycisk „Pokaż animację”.

## Odbiór

Środowisko: Chromium (Playwright) z renderowaniem programowym SwiftShader, Linux, bez GPU. Telefony to **emulacja** (dotyk przez zdarzenia CDP, DPR 2), a nie test prawdziwego urządzenia. Nie sprawdzano WebKit/Safari ani fizycznych telefonów. FPS nie był mierzony, bo w renderowaniu programowym pomiar nie oddaje sprzętu.

| Kontrola | Wynik |
| --- | --- |
| Start, środek, finał (desktop 1440 × 900) | ✓ [start](obrazy/f/desktop-1-start.jpg) · [mury](obrazy/f/desktop-3-mury.jpg) · [więźba](obrazy/f/desktop-4-wiezba.jpg) · [dach](obrazy/f/desktop-5-dach.jpg) · [okna](obrazy/f/desktop-6-okna.jpg) · [elewacja](obrazy/f/desktop-7-elewacja.jpg) · [finał](obrazy/f/desktop-8-final.jpg) |
| Kółko myszy: w przód; zatrzymanie = brak ruchu | ✓ postęp 0 → 0,42; po 600 ms bez zmian |
| Przewinięcie wstecz | ✓ ta sama pozycja daje identyczną klatkę (średnia różnica pikseli 0,0; inna faza: 25,4) |
| Obrót kamery | ✓ azymut −35° → −6° → +21° w fazach 3–7 ([klatki obrotu](obrazy/f/obrot-0.22.jpg), [2](obrazy/f/obrot-0.52.jpg), [3](obrazy/f/obrot-0.76.jpg)) |
| Paralaksa (przesunięcie na ekranie względem domu, faza 3 → 7) | ✓ bliski świerk 1,60 szer. ekranu, świerk za domem 0,49, las w odległości ok. 150 m 0,94 |
| Klawiatura | ✓ PageDown/PageUp, pierwszy Tab = „Pomiń animację”, Enter → oferta, przycisk etapu 6 → okna i drzwi, widoczny fokus |
| Przycisk pominięcia, powrót z końca sekcji | ✓ oferta na ekranie; przewinięcie w górę cofa animację z 1,00 do 0,74 |
| 390 × 844 i 360 × 800 (emulacja) | ✓ gest palca w górę i w dół; po puszczeniu palca ruch ustaje; dom nad napisami w fazach 2–8; zmiana wysokości widoku przelicza scenę; brak poziomego przewijania ([390](obrazy/f/tel-390-2-mury.jpg) · [finał 390](obrazy/f/tel-390-5-final.jpg) · [finał 360](obrazy/f/tel-360-5-final.jpg)) |
| Wersja statyczna | ✓ ograniczony ruch ([zrzut](obrazy/f/statyczna-ograniczony-ruch.jpg)) i brak WebGL ([zrzut](obrazy/f/statyczna-bez-webgl-390.jpg)) |
| Konsola | ✓ brak błędów i ostrzeżeń aplikacji na desktopie, telefonach i w wersjach statycznych |
| Testy A–E i F | ✓ `node --test tests/*.test.mjs`: 41/41 (29 istniejących bez zmian + 12 nowych dla F) |

Pełne wyniki: [wyniki.json](obrazy/f/wyniki.json). Automatyczny dobór w tym środowisku (2 rdzenie) wybiera poziom `low`, dlatego zrzuty wykonano z wymuszonym `high` (desktop) i `mid` (telefony) oraz z wyłączonym regulatorem rozdzielczości.

## Rozmiar i zasoby

- Pierwsze wejście (desktop, bez kompresji serwera): ok. 1,0 MB. W tym `scena-f.js` 609 KB, a po gzip, który stosuje GitHub Pages, 160 KB, więc szacunkowo ok. 0,55 MB transferu. Fonty to 223 KB, plakat startowy 77 KB, znaki UE 68 KB.
- Scena działa bez pobierania tekstur i modeli: tekstury są rysowane w przeglądarce, a dom, drzewa i teren generuje kod.
- Licencje: three.js 0.187.0 (MIT), esbuild (MIT, tylko budowanie), Source Serif 4 i Inter Tight (OFL 1.1, kopie z D). Znaki UE to istniejący wspólny plik, tylko odwołanie. Bez zakupów, płatnych API i zasobów zewnętrznych.
- Czas pracy: ok. 1 h 15 min (analiza, scena, strona, testy, raport).

## Ograniczenia

- Realizm ograniczony renderowaniem w czasie rzeczywistym, nie fotograficzny: brak globalnego oświetlenia i okluzji otoczenia. Korony sosen są stylizowane, trawa to tekstura bez źdźbeł, a wnętrze jest uproszczone (tynk, podłoga, kanapa).
- Przebieg budowy jest poglądowy: bez szalunków, rusztowań i ocieplenia dachu. Nie jest instrukcją budowy, o czym informuje strona.
- Obrazy storyboardu i kierunku wizualnego nie zostały obejrzane: narzędzie Dysku udostępniło tylko metadane i tekst rozpoznany z obrazów. Kompozycję oparto na pisemnej specyfikacji zlecenia i rozpoznanych napisach.
- Brak testu w Safari/WebKit i na prawdziwych telefonach, brak pomiaru FPS. Zachowanie `100dvh` przy chowaniu paska adresu wymaga sprawdzenia na iPhonie.
- Podgląd publiczny nie istnieje, bo GitHub Pages publikuje tylko `main`. F nie jest podpięty do przełącznika A–E ani do strony porównania.

## Trzy priorytety dalszej poprawy

1. **Testy na prawdziwych urządzeniach i płynność.** Pomiar FPS na iPhonie (Safari), Androidzie i słabszym laptopie, kalibracja progów jakości i rozdzielczości, sprawdzenie dotyku z bezwładnością i zmiany wysokości widoku.
2. **Realizm materiałów i roślinności przy tym samym budżecie transferu.** Okluzja otoczenia (SAO/N8AO), modele drzew lub impostory na licencji CC0 z zapisem pochodzenia, tekstury PBR w KTX2, trawa przy domu. Opcjonalnie render offline tej samej sceny jako plakat.
3. **Dopracowanie reżyserii z Darkiem na podstawie storyboardu.** Tempo faz, szerokość łuku kamery (parametr 60–100°), kadr finałowy i zbliżenie do drzwi, ewentualnie wnętrze. Dopiero potem decyzja o włączeniu F do przełącznika wersji.
