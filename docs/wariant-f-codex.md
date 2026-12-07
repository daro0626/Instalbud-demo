# Wariant F1 · przekazanie prac Solowi

**Stan na 7 grudnia 2026.** Zlecenie 19 jest w toku. Na polecenie Darka zakończono bieżący etap przed końcowym odbiorem. Punktem wyjścia jest `3eece7bada759354266b392e2b1331674a5e7893` z [PR Claude’a #2](https://github.com/daro0626/Instalbud-demo/pull/2). Gałąź robocza to `variant-f/codex-polish`. W chwili rozpoczęcia aktualny `main` demo (`f148302`) był przodkiem prototypu.

## Co działa i co zmieniono

Obejrzano trzy obrazy referencyjne i uruchomiono oryginalną scenę. W bazie mało czytelny ciemny dach i powtarzalne drzewa dominowały nad domem. W rozwinięciu F1 poszerzono otwory w murowanym szczycie i na parterze. Wspólna definicja steruje obrysem, murem i stolarką. Dach ma osobne zachodzące na siebie dachówki, przy wejściu pojawiają się daszek, drewniana podsufitka, stopnie i dojście. Tor kamery prowadzi teraz do przeszklonego szczytu.

Daleki las tworzy fotograficzny pas osadzony w świecie. Bliższe pnie, gałęzie, liście i trawy mają własną geometrię. Niebo służy również do odbić. Grunt i trawa dostały lokalne mapy koloru oraz normalnych. Poziom niski pomija mapy normalnych, poziomy niski i średni wczytują mniejszy las. Ładowanie map zaczyna się po wejściu w tryb animowany. Zachowano osiem faz i sterowanie naturalnym przewijaniem z prototypu.

## Co faktycznie sprawdzono

- Na oryginale i na zapisanej wersji przeszło 41 z 41 dotychczasowych testów Node, w tym regresja A–E. Przebudowano końcowy pakiet sceny. Zakres zmian w kodzie ogranicza się do F.
- Z oryginału zapisano pięć pozycji przy postępie 0 / 0,215 / 0,335 / 0,742 / 0,93 na ekranie 1440 × 900 i w emulacji 390 × 844. [Kadry bazowe](obrazy/f-codex/baza)
- Na pierwszej poprawionej iteracji uruchomiono WebGL w Chromium/SwiftShader i zapisano klatki 960 × 600 oraz 390 × 844. Pokazują poprawę czytelności dachu i szczytu, a także zbyt ciasny prawy margines, słabe odbicia szyb i rozciągnięte tło. Są materiałem roboczym. Od tej próby zmieniono jeszcze fotografie lasu, położenie słońca, kadr finałowy i cieniowanie tynku. [Kadry pierwszej iteracji](obrazy/f-codex/iteracja-1)
- Przed ostatnią przebudową uruchomiono również WebKit 26.5 na Linuksie. Scena, link do oferty i statyczny widok przy ograniczeniu ruchu zadziałały. Próba odczytu postępu po przewinięciu dała niejednoznaczne wyniki. Pełny odbiór przeglądarkowy pozostaje otwarty. Skrypt bazowy w Chromium napotkał limity czasu programowego renderera. Nie uzyskano pełnej serii 34 kontroli.
- Pliki map zwiększają rozmiar dystrybucji. Przed aktualizacją tego README katalog F bez źródeł zajmował 1 538 328 bajtów, baza 1 089 145. Sam pakiet JS zajmuje 624 173 bajty, około 162 kB po gzip. To rozmiary na dysku. Transfer przy zimnym wejściu, pamięć i czas klatki końcowej wersji wymagają pomiaru.

## Materiały i odtworzenie

Wszystkie obrazy używane przez stronę znajdują się w `f/assets/landscape/`. Poniższe pliki źródłowe obejmuje licencja CC0 dla zasobów Poly Haven. [Warunki licencji](https://polyhaven.com/license)

| Zasób | Autor | Zastosowanie i wejście dla skryptu |
| --- | --- | --- |
| [Niederwihl Forest](https://polyhaven.com/a/niederwihl_forest) | Adrian Kubasa | Panorama JPG tonemapped, `niederwihl_forest.jpg`. Maska nieba, projekcja walcowa i dwa rozmiary pasa drzew. |
| [Sunset Meadow Path](https://polyhaven.com/a/sunset_meadow_path) | Elvis Posa | Panorama JPG tonemapped, `sunset_meadow_path.jpg`. Górna część panoramy chmur. |
| [Grass Ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni | Diffuse i Normal GL, JPG 1K, `grass_ground_diff.jpg`, `grass_ground_nor_gl.jpg`. |
| [Brown Mud Dry](https://polyhaven.com/a/brown_mud_dry) | Rob Tuytel | Diffuse i Normal GL, JPG 1K, `brown_mud_dry_diff.jpg`, `brown_mud_dry_nor_gl.jpg`. |

Z katalogu repozytorium polecenie `python3 f/src/przygotuj-krajobraz.py KATALOG_WEJSCIOWY f/assets/landscape` odtwarza mapy (Pillow i NumPy). Gotowe mapy są w Git. Do uruchomienia wystarczy zwykły lokalny serwer plików i ścieżka `/f/index.html`. Instrukcja budowania pakietu jest w [README F](../f/README.md).

## Punkt startu dla Sola

1. Zacząć od obejrzenia **zapisanego commita** w 1440 × 900, 390 × 844 i 360 × 800. Sprawdzić sylwetkę całego domu, krawędź lasu, plan na pierwszym ekranie, czytelność obrysu i odbić, wnętrze za przeszkleniem oraz kontrast napisów. Ostatnia korekta świateł i kadru czeka na ocenę obrazu.
2. Po ustaleniu kadru wygenerować z tego samego commita cztery plakaty WebP, docelowe pary do zachowanych klatek bazowych oraz MP4 z ruchem w przód i wstecz. Obecne plakaty oraz nagrania w pierwotnym katalogu pokazują wersję Claude’a.
3. Dokończyć odbiór interakcji, regresje nowych detali i pomiary. W skryptach Claude’a dostosować ścieżkę przeglądarki do stanowiska. Sprawdzić WebKit, ograniczony ruch, utratę WebGL oraz urządzenie fizyczne, o ile będzie dostępne. W raporcie rozdzielić wyniki emulacji i urządzeń.
4. Przed decyzją o dalszym kierunku opisać faktyczne ograniczenia czasu rzeczywistego. Jeśli nadal potrzebne będzie pełne oświetlenie pośrednie, porównać koszt przeniesienia parametrów domu, faz i dwóch ścieżek kamery do Blendera/Cycles. Dostępność RTX 4060 pozostaje do potwierdzenia. Identyfikację jakości wizualnej i decyzję o publikacji pozostawiono Darkowi.
