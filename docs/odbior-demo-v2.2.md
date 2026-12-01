# Odbiór wydania demonstracyjnego 2.2

[Otwórz demo na GitHub Pages](https://daro0626.github.io/Instalbud-demo/).

## Zmiany w pięciu wariantach

- W przetestowanym widoku 320 × 568 px nagłówek, pasek UE i główne działania mieszczą się na pierwszym ekranie. W B pokazują się też układane bloczki. A wykorzystuje zdjęcie budynku, C zachowuje interaktywną makietę, D zachowuje ujęcia z Blendera, a E prowadzi przez fotografie. [B przed i po zmianie](obrazy/v2.2/b-iphone.jpg).
- Menu tekstowe używa 360 ms na odsłonięcie pozycji, a następna pozycja zaczyna 78 ms później. Tekst zanika przez 220 ms. Tło przyciemnia się przez 320 ms. Rozmiar i pozycja listy są stałe podczas animacji. Linki działają od otwarcia. Fokus klawiatury od razu pokazuje wybraną pozycję. W ustawieniu ograniczonego ruchu tekst pojawia się od razu.
- W Inspiracjach cztery pełne poradniki są pierwszą treścią. Kliknięcie zdjęcia, tytułu lub „Przeczytaj poradnik” otwiera tę samą podstronę. Z artykułów można przejść do odpowiedniej oferty i planera. Dawne kotwice nadal działają.
- Wycena z projektu, blacha cięta na wymiar, pomiar i transport z rozładunkiem HDS mają własne podstrony. Opisują, co przygotować i jak poprosić o wycenę. Przy blasze podano przykładowe grubości, powłoki i ceny z odnośnikami do kart produktów i ofert detalicznych.
- Sekcja „O firmie” opisuje wieloletnie doświadczenie składu i wykorzystuje autentyczne zdjęcie budynku. Przy ocenach podano liczbę opinii, datę odczytu i link do profilu.
- Pięć istniejących planerów pobiera dwustronicowy lub dłuższy kosztorys A4. PDF zawiera wymiary, schemat, zestawienie materiałów z opakowaniami i cenami brutto, uwagi i dane kontaktowe. Uwzględnia aktualny koszyk oraz ręcznie wpisane ceny. PDF i CSV powstają lokalnie w przeglądarce. CSV pozostał dodatkową opcją. Formularz demonstruje działanie bez wysyłania zapytania.

## Klatki animacji menu

Klatki z przeglądarek pokazują pozycje w trakcie rzeczywistych przejść CSS. Czasy dotyczą przebiegu otwierania i zamykania, z pominięciem krótkiego czasu na przesunięcie kursora między zakładką a linkami. W wąskim widoku lista jest przewijana. Ostatnie pozycje mogą znajdować się pod dolną krawędzią widoku. Trzy wartości pod klatką oznaczają widoczność pierwszej, czwartej i jedenastej pozycji.

| Wariant | Komputer, Chromium | Telefon, WebKit |
| --- | --- | --- |
| C | [Klatki otwierania i zamykania](obrazy/v2.2/menu-c-desktop.jpg) | [Klatki otwierania i zamykania](obrazy/v2.2/menu-c-iphone.jpg) |
| E | [Klatki otwierania i zamykania](obrazy/v2.2/menu-e-desktop.jpg) | [Klatki otwierania i zamykania](obrazy/v2.2/menu-e-iphone.jpg) |

## Sprawdzone scenariusze

- 13 testów obliczeń, jednostek, katalogu, odnośników do poradników i usług oraz zgodności menu z wymaganiami.
- 240 widoków A–E, po sześć stron na wariant przy czterech szerokościach 320–430 px w WebKit i czterech szerokościach 1280–2560 px w Chromium. Sprawdzono szerokość treści, położenie paska UE, położenie przycisków względem przełącznika, scenę B i widoczność pierwszego poradnika. Odbiór ujawnił przepełnienie w opinii przy szerokości 320 px oraz zasłonięcie przycisków w B i C. Po poprawkach wszystkie widoki zaliczyły test.
- Scenariusz klienta we wszystkich wariantach w emulacji iPhone’a 13 oraz Pixela 7. Wejście do oferty, poradnika i osobnej usługi, planer, eksport PDF i zapytanie demonstracyjne. Sprawdzono klikalność zdjęć, tytułów i CTA.
- Animacje menu w każdym wariancie sprawdzono w Chromium i WebKit. Zmierzono czasy przejść i przezroczystość kolejnych pozycji. W WebKit sprawdzono też otwarcie, fokus klawiatury, Escape i nawigację przy ograniczonym ruchu w widoku poziomym 844 × 390 px.
- 15 pobrań PDF w Chromium na komputerze, Chromium z emulacją Androida i WebKit z emulacją iPhone’a. Sprawdzono liczbę i format stron, polskie znaki, schematy, wiele pozycji koszyka i aktualizację cen. Odczytano i obejrzano kosztorys dachu i kosztorys suchej zabudowy.
- 162 strony HTML z `noindex, nofollow` i sprawdzone wewnętrzne odnośniki. Start otwiera A, dolny przełącznik prowadzi do A–E. Przejścia do starszych planerów i kotwice zachowano.

Testy mobilne wykonano w emulacji. Dokładny rok rozpoczęcia działalności oraz fotografie HDS wymagają potwierdzenia przez firmę. Opis transportu jest dostępny bez zdjęć. Wydanie `demo-v2.1` i starsze można przywrócić według [instrukcji GitHub Pages](../README.md#przywracanie-wydania-na-github-pages).
