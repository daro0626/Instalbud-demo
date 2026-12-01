# Odbiór wydania demonstracyjnego 2.3

[Otwórz demo na GitHub Pages](https://daro0626.github.io/Instalbud-demo/).

## Menu i nawigacja

W hamburgerze sześć głównych pozycji tworzy jedną kolumnę z osią około 56% szerokości ekranu. Po wyborze kategorii pojawia się pionowa lista oraz przycisk powrotu do menu głównego. Napisy wyłaniają się kolejno bez przesuwania całej listy. Na małym ekranie podmenu można przewijać do ostatniej pozycji. Układ na komputerze zachowuje poziomy pasek i listę tekstową pod aktywną pozycją. [Menu na telefonie](obrazy/v2.3/menu-iphone.jpg).

## Materiały i kosztorysy

Katalog, listy zakupów, doradca i PDF podają najpierw rodzaj materiału, a poniżej produkt i opakowanie. Lista odróżnia „Potrzeba” od „Kup” i wskazuje jednostkę ceny, np. „za worek”. Całe sztuki w zapotrzebowaniu są prezentowane bez ułamków. Obliczenia ilości i cen korzystają z pełnej precyzji. Źródła produktów i ceny pozostają dostępne przy kartach katalogowych. Ceresit CT 83 służy do przyklejania styropianu, a CT 85 także do wykonywania warstwy zbrojonej. [Karta CT 83](https://www.ceresit.pl/produkty/ocieplenia/zaprawy-klejowe/produkt.html/ceresit-ct-83-strong-fix/SAP_0201IBC014M4.html) · [Karta CT 85](https://www.ceresit.pl/produkty/ocieplenia/kleje-do-ocieplen/produkt.html/ceresit-ct-85-flex/SAP_0201IAC014M9.html).

Wydruk A4 ma osadzony krój szeryfowy w nagłówkach, złotobeżowe linie i jasną tabelę. Suma jest widoczna od pierwszej strony. Krótsze zestawienie mieści się na jednej stronie. Dłuższe powtarza nagłówek tabeli i utrzymuje sumę oraz założenia przy końcu listy. Jest to bieżąca poprawka kosztorysu. Ostateczny wzorzec graficzny to osobna decyzja.

## Doradca i koszyk

Doradca obsługuje po polsku przykładowe rozmowy o materiałach i usługach. Zachowuje temat i parametry, przelicza zmianę ilości oraz podpowiada, czego brakuje do oszacowania. Rozpoznaje m.in. litry, metry kwadratowe i bieżące, kilogramy, sztuki oraz pełne opakowania. Używa silnika planerów i wspólnych jednostek oraz cen, również po zmianie ceny w bieżącej sesji. Można przejść z rozmowy do planera z wpisanymi parametrami i pobrać PDF. [Przykładowa rozmowa](obrazy/v2.3/doradca-iphone.jpg).

W scenariuszu Ceresit 20 l oznacza dwa testowe wiadra po 129,00 zł. Zmiana na 30 l daje 387,00 zł. Kolory, przykładowy magazyn, dostępność i terminy pochodzą z danych symulacji. W koszyku można zmienić ilość, usunąć pozycję, dodać osobno zaznaczone akcesoria, wybrać odbiór lub dostawę i skopiować podsumowanie z oznaczeniem demo. [Koszyk na telefonie](obrazy/v2.3/koszyk-iphone.jpg).

Rozmowa i koszyk działają lokalnie w przeglądarce. Podsumowanie kończy się skopiowaniem listy materiałów. Formularz służy wyłącznie do opisu materiału i projektu. Rozpoznane adresy e-mail i numery telefonów są odrzucane. Tymczasowe przekazanie do planera obejmuje wyłącznie parametry materiału.

## Testy odbiorcze

- 18 testów obliczeń, cen, nazw, odnośników, rozpoznawania pytań, kontekstu i danych demonstracyjnych.
- Pięć wariantów w Chromium na komputerze, w emulacji Androida i iPhone’a z WebKit. Sprawdzono rozmowę, zmiany ilości i koloru, opcjonalne dodatki, usuwanie pozycji, dostawę, kopiowanie oznaczonego podsumowania i przekazanie danych do planera. Sprawdzono działanie okna po zmniejszeniu wysokości widoku.
- Menu A–E na komputerze oraz w WebKit przy szerokościach 390 i 320 px. Sprawdzono ułożenie pozycji, sekwencję odsłaniania, przewijanie, dotyk, fokus, Escape oraz ustawienie ograniczonego ruchu.
- Wszystkie pięć planerów pobrało poprawny PDF na komputerze i w obu emulacjach mobilnych. Sprawdzono polskie znaki, ceny wpisane ręcznie, brakujące ceny, osadzony schemat i podział stron. Przykład farby z rozmowy mieści się na jednej stronie, a G-K z pięcioma otworami na dwóch.
- Sprawdzono 240 widoków w szerokościach 320–2560 px, animacje i grafiki A–E oraz 162 strony HTML i ich lokalne odnośniki. Witryna zachowuje oznaczenie demonstracji i `noindex, nofollow`.

Testy mobilne wykonano w emulacji. Punkty przywracania od `demo-v1.0` do `demo-v2.3` są dostępne według [instrukcji GitHub Pages](../README.md#przywracanie-wydania-na-github-pages).
