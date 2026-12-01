# Odbiór demonstracji 2.6

[Publiczne demo A–E](https://daro0626.github.io/Instalbud-demo/) · [Planer podłogi w D](https://daro0626.github.io/Instalbud-demo/d/planer-floor.html)

## Przenikanie całego widoku

Przejścia między stronami używają View Transitions przeglądarki. Przez 225 ms nowy widok płynnie pojawia się nad poprzednim. Obie warstwy obejmują cały ekran z nagłówkiem, zdjęciami i tłem. Odnośniki nadal nawigują bezpośrednio. W przeglądarce bez tej obsługi nowa strona łagodnie się pojawia na tle swojego wariantu. Preferencja ograniczonego ruchu wyłącza efekt. W razie błędu pobierania górnego zdjęcia podstrona utrzymuje kolor i nakładkę swojego wariantu. Otwarcia i zamknięcia okien oraz zmiany filtrów i opcji planera mają krótkie przejścia. Wpisywanie liczb i wyszukiwanie tekstowe aktualizują wyniki od razu.

Sekwencje przedstawiają początek, połowę i koniec natywnego przejścia z „Oferty” A do „Oferty” E. Klatki z Chromium i WebKit pokazują jednocześnie oba tła w połowie przejścia. Potwierdza to również porównanie pikseli po prawej stronie kadru. [Komputer](obrazy/v2.6/przenikanie-desktop.jpg) · [Emulacja iPhone’a](obrazy/v2.6/przenikanie-iphone.jpg).

## Menu i doradca

- W A i B rozwijana lista desktopowa zaczyna się poniżej zmierzonej krawędzi nagłówka. Sprawdzono najeżdżanie, zamykanie, obsługę klawiaturą i dostęp do pierwszej oraz ostatniej pozycji w „Ofercie”, „Usługach” i „Narzędziach”. Testy objęły szerokości od 660 do 1440 px, powiększenie układu do 125% i przewijanie nagłówka.
- Doradca rozpoznaje nazwy, potoczne zapytania i sprawdzone literówki we wszystkich ośmiu grupach katalogu. Przy pytaniu o cenę podaje wartość brutto i opakowanie. Po podaniu ilości wylicza koszt według tej samej ceny. Przy kleju do płytek wyjaśnia brak ceny w katalogu, pyta o zastosowanie i udostępnia odnośnik do wyceny.

## Weryfikacja

- 29 testów automatycznych obejmuje m.in. odpowiedzi dla 51 pozycji katalogu, brak ceny, doprecyzowanie i zachowanie dotychczasowych obliczeń. 162 strony HTML przeszły kontrolę odnośników i oznaczenia `noindex`.
- W Chromium i WebKit z emulacją iPhone’a sprawdzono przejścia A–E w ofercie, usługach, inspiracjach, planerze, sekcji „O firmie”, kontakcie i katalogu. Sprawdzono też historię, szybkie przełączanie, wejście bez JavaScriptu, awarię zdjęcia i ograniczenie ruchu.
- W każdym wariancie sprawdzono koszyk z dostawą i symulacją płatności oraz animacje strony głównej. W planerze podłogi D sprawdzono działanie sceny, zmianę wymiarów i eksport PDF. Testy mobilne odbyły się w emulacji.

Wydania od `demo-v1.0` do `demo-v2.6` mają osobne tagi i gałęzie archiwalne. [Instrukcja przywracania na GitHub Pages](../README.md#przywracanie-wydania-na-github-pages).
