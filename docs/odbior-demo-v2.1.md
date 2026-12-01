# Odbiór demonstracji INSTALBUD `demo-v2.1`

Odbiór wykonano 01.12.2026. Narzędzia we wszystkich pięciu wariantach prowadzą do jednego zestawu planerów materiałowych. [Otwórz planery](https://daro0626.github.io/Instalbud-demo/a/planery.html).

| Obszar | Wynik odbioru | Dowód |
| --- | --- | --- |
| Jedna sekcja narzędzi | Spełniony | Menu, strony główne, stopki, kategorie i poradniki prowadzą do pięciu planerów. Sprawdzono nazwy i odnośniki we wszystkich dokumentach HTML. Usunięto dawne formularze, ich kod, osobną sekcję i stare etykiety, także przy wyniku przeniesionym do zapytania. |
| Dawne adresy i kotwice | Spełniony | W Chromium i WebKit sprawdzono 25 wejść w A–E. `narzedzia.html` otwiera planery, a `#dach`, `#elewacja`, `#farba` i `#panele` prowadzą w obrębie wariantu do właściwego planera. Bez JavaScript dostępne są zwykłe odnośniki. Dawna kotwica `#dach` na stronie głównej wskazuje pozycję planera dachu. |
| Zakres obliczeń | Spełniony | Zachowano obliczenia dachu z osobnymi wysięgami okapu i szczytu, podłogi z podanej powierzchni oraz liczbę opakowań według etykiety dla podłóg, EPS i farby. Własne opakowanie ma osobną cenę przypisaną do jego wielkości. Dziesięć testów obliczeń porównuje wyniki z obliczeniami kontrolnymi. |
| Planery w pięciu wariantach | Spełniony | Przetestowano 25 widoków planerów w każdym z dwóch silników przeglądarki. Sprawdzono zmianę wartości, produkty, walidację, ceny, koszyki, CSV, zachowanie danych po zmianie wariantu i formularz. Dane z planera otwierają formularz z właściwą kategorią. |
| A–E, animacje i nawigacja | Spełniony | Zachowano sceny Blendera D, fotograficzny E i odrębne układy A–C. Sprawdzono przełącznik, Wstecz, menu D, sceny podczas przewijania i ograniczony ruch. Podczas odbioru skrócono opisy narzędzi w menu i zwiększono kontrast nazw usług oraz czytelność nagłówka D/E podczas przewijania na telefonie. |
| Fotografie i oznaczenia projektu | Spełniony w zakresie publikacji. Znak do akceptacji. | Sprawdzono zdjęcia i galerię w A–E. Pasek UE pozostaje zaraz pod menu, bez popupu. Próbny znak z poprzedniego odbioru pozostaje dostępny prywatnie, a jego publikacja czeka na zgodę. |
| Oferta, źródła i wiarygodność | Spełniony w zakresie demo | Porównano właściwą stronę startową, ofertę, historię, galerię, kontakt i Fundusze Europejskie z demonstracją. Sprawdzono 51 kart i zachowano datowane przykłady cen, poradniki, promocje bez aktywnych rabatów i odnośniki do właściwych profili. Aktualna liczba ocen FB oraz bieżąca dostępność produktów i usług wymagają potwierdzenia. Cena Caparol Indeko-plus pozostaje do wpisania. |
| Przeglądarki i rozmiary | Spełniony w badanym zakresie | Chromium w szerokościach 1280, 1440, 1920 i 2560 px. WebKit w 320, 375, 390 i 430 px oraz w układzie poziomym 844 × 390 px. Przeprowadzono 360 kontroli układu. Testowano powiększenie, dotyk, klawiaturę, przewijanie i dopasowanie treści. WebKit działał w emulacji iPhone’a. |
| Prywatność, publikacja i cofanie | Spełniony | 142 dokumenty HTML i 69 lokalnych zasobów przeszły kontrolę odnośników. Każdy dokument ma `noindex`. Publikacja znajduje się w osobnym repozytorium. Tag i gałąź archiwalna `demo-v2.0` wskazują `2d10e39d62cb7e227f8120e7a9114d184936013c`. Sprawdzono lokalny powrót plików do 2.0 i ponowne przywrócenie bieżącego wydania z zachowaniem historii. |

## Przykłady z dawnej ścieżki

- Dach dwuspadowy 12 × 9 m, spadek 38°, wysięg przy okapie 0,6 m i przy szczycie 0,4 m daje około 165,68 m² połaci.
- Podłoga 45 m² z zapasem 7% to 48,15 m² do pokrycia, czyli 22 paczki po 2,2 m².
- Elewacja o obwodzie 42 m i wysokości 6 m, z 24 m² otworów, ma 228 m² netto. Z zapasem 5% potrzeba 80 paczek po 3 m².
- Dwie warstwy na 120 m² przy wydajności 10 m²/l to 24 l, czyli trzy pojemniki po 8 l bez zapasu.

Źródła techniczne i przykładowe ceny są dostępne przy odpowiednich materiałach. [Katalog produktów](https://daro0626.github.io/Instalbud-demo/a/katalog.html#metoda) · [Oryginalna witryna firmy](https://instalbudtrzebinia.pl/).

## Porównanie D przed i po

| Widok | Przed · 2.0 | Po · 2.1 |
| --- | --- | --- |
| Chromium QHD | [Dawne narzędzia](obrazy/v2.1/qhd-d-przed.jpg) | [Jedna lista planerów](obrazy/v2.1/qhd-d-po.jpg) |
| WebKit iPhone | [Dawne narzędzia](obrazy/v2.1/iphone-d-przed.jpg) | [Jedna lista planerów](obrazy/v2.1/iphone-d-po.jpg) |

[Planery na komputerze](obrazy/v2.1/qhd-planery.jpg) · [Planery na telefonie](obrazy/v2.1/iphone-planery.jpg) · [Odbiór wariantów A–E w wydaniu 2.0](odbior-demo-v2.0.md).
