# Odbiór wydania demonstracyjnego 2.5

[Demo A–E na GitHub Pages](https://daro0626.github.io/Instalbud-demo/) · [Planer podłogi D z animacją](https://daro0626.github.io/Instalbud-demo/d/planer-floor.html)

## Doradca i koszyk

- Dymek wyłania się po 15 sekundach. Osobny przycisk ukrywa go na resztę sesji w bieżącej karcie, także po zmianie wariantu. Ikona w nagłówku otwiera tę samą rozmowę przed upływem 15 sekund i po ukryciu dymka.
- Koszyk pozwala zmieniać ilości, usuwać pozycje i dodawać materiały opcjonalne. W kroku „Dostawa i płatność” można wybrać odbiór lub dostawę oraz przykładową metodę płatności. Kwota łączy ceny z koszyka i koszt dostawy demo. Powrót zachowuje pozycje, ceny, sposób dostawy i metodę płatności. Kopiowanie podsumowania pozostaje dodatkową opcją w koszyku.
- Opłaty są przykładowe. Odbiór kosztuje 0 zł, standardowa dostawa 29 zł, a transport lokalny materiałów dachowych lub elewacyjnych 149 zł. Przy pozycjach bez ceny symulacja pokazuje sumę częściową i wstrzymuje potwierdzenie. „Symuluj płatność” wyświetla potwierdzenie na stronie, bez połączenia z systemem płatniczym, danych osobowych lub wysyłania zamówienia.

## Scena Blendera w planerze podłogi D

Wersja do oceny wizualnej używa oryginalnych 48 klatek Claude’a w jednym z dwóch formatów. Klatki WebP zajmują 589 kB w układzie pionowym i 727 kB w układzie poziomym. Strona rozpoczyna wczytywanie w pobliżu planera. Bufor przechowuje klatki wokół aktualnego i docelowego miejsca animacji oraz stałe punkty pośrednie. Maksymalnie dwa obrazy są jednocześnie dekodowane. Pętla odświeżania zatrzymuje się po ustabilizowaniu obrazu lub oddaleniu od sekcji. Dwie gotowe klatki przenikają się podczas przewijania. Cztery klatki wystarczają do trybu oszczędzania danych, a ograniczenie ruchu wyświetla jeden kadr.

W teście lokalnym na WebKit z emulacją iPhone’a 95. percentyl odstępów między wywołaniami `requestAnimationFrame` podczas takiego samego szybkiego przewinięcia zmalał ze 145 ms w kopii integracyjnej do 31 ms. Pomiar opisuje tę sesję przeglądarki. Płynność oryginalnej sekwencji przy ręcznym przewijaniu nadal wymaga oceny na fizycznym iPhonie. Wydanie zachowuje oryginalną sekwencję i gałąź autora. [Źródło animacji Claude’a](https://github.com/daro0626/Instalbud-demo/tree/claude/animacje-planerow-d).

## Testy i przywracanie

- 26 testów automatycznych sprawdza m.in. planery, odpowiedzi doradcy, ceny, kwoty dostawy, blokadę niekompletnej płatności oraz zasoby animacji. Sprawdzono adresy i dyrektywę `noindex` wszystkich 162 stron HTML.
- W Chromium na komputerze i WebKit z emulacją iPhone’a sprawdzono we wszystkich wariantach dymek, dostęp z nagłówka, ścieżkę od rozmowy przez koszyk i dostawę do potwierdzenia oraz powrót do edycji. W teście płatności żaden etap nie wysłał żądania transakcji.
- Sprawdzono rozmieszczenie nagłówka i nawigacji A–E na 16 szerokościach od 320 do 1920 px, płynne wejścia i odsłanianie zdjęć oraz czytelność nagłówków A.
- W obu silnikach sprawdzono animację podłogi D oraz przejście od rozmowy do planera ze wstępnie wypełnionymi wymiarami, korektą obliczeń i eksportem PDF. WebKit przeszedł także próbę trybu czterech klatek, ograniczenia ruchu oraz awarii pobierania obrazów.

Przywrócenie `demo-v2.4` wycofuje te zmiany, zachowując historię i późniejsze wydania. [Instrukcja przywracania na GitHub Pages](../README.md#przywracanie-wydania-na-github-pages).
