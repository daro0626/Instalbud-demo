# Odbiór demonstracji INSTALBUD `demo-v2.0`

Testy wykonano 30.11.2026. A otwiera się pod adresem projektu. Przełącznik na dole prowadzi do odpowiadającego widoku w A, B, C, D lub E. [Publiczna demonstracja](https://daro0626.github.io/Instalbud-demo/).

| Obszar | Status | Dowód |
| --- | --- | --- |
| 1. Pięć niezależnych koncepcji | Spełniony | D ponownie korzysta z czterech animowanych scen Blendera. Pliki `hero.jpg`, `sklad.jpg`, `budowa.jpg` i `dom.jpg` w publicznym `demo-v1.0` (`72795c45f2209ab1459b6e8f622b1db738af23e7`) są identyczne z renderami pierwotnego prototypu. E rozwija fotografię z `demo-v1.2` (`6004c08d6e9526070898316dd5b1356c2687e507`) przez osobną typografię, kolorystykę, narrację i galerię. W Chromium i WebKit sprawdzono zmianę aktywnego ujęcia każdej sceny oraz ograniczony ruch. |
| 2. Przełącznik i nawigacja | Spełniony | Zweryfikowano 142 dokumenty HTML i 68 odsyłaczy do unikatowych lokalnych zasobów. Sprawdzono URL widoku i filtr katalogu, kotwice, przycisk Wstecz, przewijanie, dotyk i pozycję przełącznika przy 320 px. |
| 3. Zdjęcia, oznaczenia UE i znak | Spełniony w zakresie publikacji. Znak do akceptacji. | Sprawdzono ładowanie zdjęć i scen oraz galerie w A–E. Pod menu jest widoczny od pierwszego ekranu pasek z oficjalnymi znakami RGB i linkiem do opisu projektu. Próbne nałożenie oryginalnego znaku przygotowano do prywatnego wglądu. Publikacja oryginalnego znaku wymaga potwierdzenia zgody. |
| 4. Planery, koszyki i koszty | Spełniony w zakresie estymacji | Sprawdzono pięć planerów w pięciu wariantach w Chromium i WebKit. Zmieniano wymiary, tryby, produkty, ceny i pola warunkowe. Zweryfikowano zapis sesji po odświeżeniu i zmianie wariantu, CSV, zaokrąglenia, koszty oraz walidację. Wybór Caparol Indeko-plus liczy objętość i wiadra 12,5 l. Cenę tego wariantu można wprowadzić ręcznie. |
| 5. Katalog, poradniki, promocje, opinie | Spełniony. Facebook bez potwierdzenia aktualnej liczby. | Katalog zawiera 51 pozycji, wyszukiwarkę, filtry, opakowania i źródła. Są cztery pełne ilustrowane poradniki, dział promocji bez aktywnych rabatów i linki do wizytówki oraz Facebooka. Google 4,5/5 i 232 opinie pochodzi z odczytu z 30.11.2026 i jest zgodne z publiczną kopią. Facebook 90% i 20 opinii oznaczono jako odczyt archiwalny. Zewnętrzny widok Facebooka nie udostępnił aktualnych danych do niezależnego porównania. |
| 6. Interakcje i formularz | Spełniony | Na publicznej wersji 1.2 oraz lokalnej wersji 2.0 zmiana każdego pola wcześniejszych czterech kalkulatorów zwracała oczekiwany wynik. Sprawdzono nieważne dane, blokadę wysyłania nieważnego wyniku, przeniesienie koszyka do jawnej symulacji formularza i treść komunikatu po zatwierdzeniu. Formularz nie przesyła danych. |
| 7. Szeroki ekran i telefon | Spełniony w badanym zakresie | Chromium w 1280, 1440, 1920 i 2560 px, WebKit w 320, 375, 390 i 430 px oraz 844 × 390 px w układzie poziomym. 315 pomiarów układu obejmowało po siedem widoków w każdej koncepcji. Sprawdzono powiększenie, wyśrodkowane menu, brak poziomego przewijania i pozycję oznaczeń. Sprawdzono menu D myszą, klawiaturą i dotykiem, wraz z sekwencją wyłaniania oraz zanikaniem. WebKit uruchomiono w emulacji iPhone’a. Test na urządzeniu fizycznym pozostaje do wykonania. |
| 8. Cofanie, ochrona i publikacja | Spełniony | `demo-v1.0`, `demo-v1.1` i `demo-v1.2` zachowują poprzednie wersje. Lokalnie przywrócono pliki 1.2 i wrócono do 2.0 bez nadpisywania commitów. Każda strona ma `noindex`. Repozytorium publikacji zawiera pliki demonstracji. Oficjalna witryna została wykorzystana jako źródło publiczne. |

## Kontrole obliczeń

| Moduł | Przykład kontrolny |
| --- | --- |
| G-K | Ściana 4,8 × 2,6 m wymaga 4 pełnych pasów na stronę. W111 daje 8 płyt bez zapasu. W112 daje 16. Dwa otwory o sumie 2,22 m² zmniejszają pole netto 12,48 do 10,26 m². W przedściance użyto CD/UD i uchwytów. Otwór drzwiowy w działowej dodaje UA. |
| Podłogi | 5 × 4 m daje 20 m². 17 m listew po odjęciu 1 m przejścia daje osiem odcinków po 2,4 m. W tym samym pomieszczeniu porównano trzy kompletne koszyki. |
| Elewacja | Obwód 22 m × 5 m, otwory 10 m² i ościeża 10 m² dają 100 m² EPS i 110 m² wykończenia. To 50 paczek EPS 15 cm po 2 m² i 11 wiader tynku CT 74 przy 2,5 kg/m², bez zapasu. |
| Dach | Rzut 10 × 8 m przy kącie 36,87° daje 100 m² pokrycia. Sprawdzono odpowiednie biegi, obróbki i rezerwę dla jednej, dwóch oraz czterech połaci. Osobno sprawdzono zmianę kąta z poziomego biegu i wzniosu. |
| Farby | 60 m² × 2 warstwy ÷ 10 m²/l daje 12 l, czyli 2 wiadra po 10 l. Przykład 2 × 99,99 zł + 2 × 20,01 zł daje 240 zł brutto. |

Przyjęte wartości, formaty i źródła widoczne są w katalogu. Zestawienia są użyteczne przy zakupach materiałów w zakresie geometrii uwzględnionej w planerze. Do projektu konstrukcji potrzebna jest właściwa dokumentacja producentów. [Katalog i metoda cen](https://daro0626.github.io/Instalbud-demo/a/katalog.html#metoda).

## Porównanie z publiczną witryną firmy

Sprawdzono stronę startową, produkty, opis firmy, galerię, kontakt i podstronę Funduszy Europejskich w domenie `instalbudtrzebinia.pl`. W demo pozostają dachy wraz z osprzętem oraz oknami dachowymi, stolarka, podłogi, narzędzia, farby i chemia. Rozwinięto materiały budowlane i elewacje. Zachowano historię składu, wycenę z projektu, cięcie blach i informacje o dostawie HDS z warunkami do ustalenia. Kontakt i opis projektu dotyczą Trzebini. [Oficjalna witryna](https://instalbudtrzebinia.pl/).

Sprawdzono publiczny profil Facebooka oraz właściwą wizytówkę dla ul. Kościuszki 57. Dane o mieszalnikach, aktualnej dostępności produktów i usług oraz zgodę na publikację znaku należy potwierdzić ze składem. W demo pozostają przekazane i wcześniej opublikowane fotografie, a wizualizator kolorów nie jest dostępny. [Facebook firmy](https://www.facebook.com/people/PHU-Instalbud-Trzebinia/100057192561023/) · [Oceny firmy i ich publiczna kopia](https://biznes-top.pl/trzebinia/materialy-budowlane/phu-instalbud-trzebinia/).

## Zrzuty przed i po

| Widok | Przed · 1.2 | Po · 2.0 |
| --- | --- | --- |
| D · Chromium, QHD | [Strona startowa](obrazy/qhd-d-przed.jpg) | [Odzyskana scena i oznaczenia pod menu](obrazy/qhd-d-po.jpg) |
| Oferta D · Chromium, QHD | [Wcześniejsza szerokość](obrazy/qhd-oferta-przed.jpg) | [Szersza siatka](obrazy/qhd-oferta-po.jpg) |
| D · WebKit, iPhone pionowo | [Wcześniejsze zdjęcie](obrazy/iphone-d-przed.jpg) | [Scena Blendera i pasek projektu](obrazy/iphone-d-po.jpg) |

[Nowy wariant fotograficzny E na ekranie QHD](obrazy/qhd-e-fotografie.jpg) · [Planer dachu na telefonie](obrazy/iphone-planer-dachu.jpg).
