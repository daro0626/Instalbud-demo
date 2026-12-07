# Wariant F — filmowa budowa domu sterowana przewijaniem (prototyp)

Samodzielna strona `f/index.html`. Jedna scena 3D (Three.js, WebGL) budowy murowanego domu w lesie o złotej godzinie. Przewijanie strony daje postęp 0–1, a stan sceny jest czystą funkcją postępu. Przewijanie wstecz odtwarza więc dokładnie te same klatki. Warianty A–E, wspólne zasoby i przełącznik A–E nie zostały zmienione.

## Dopracowanie F1

F1 rozwija oryginał z [PR #2](https://github.com/daro0626/Instalbud-demo/pull/2). [Otwórz wersję demonstracyjną](https://daro0626.github.io/Instalbud-demo/f/index.html).

## Struktura

| Plik | Rola |
| --- | --- |
| `index.html` | Strona: sekcja filmowa (sticky), napisy i nawigacja w HTML, oferta, kontakt, stopka z oznaczeniami UE. |
| `assets/js/f.js` | Sterowanie: postęp z przewijania, krótkie wygładzanie, napisy, etapy, wersja statyczna, dobór jakości. |
| `assets/js/scena-f.js` | Zbudowana scena (Three.js + kod sceny), jeden moduł ES ładowany dynamicznie. |
| `assets/img/*.webp` | Plakaty renderowane z tej samej sceny: kadr startowy (przed uruchomieniem WebGL) i finałowy (wersja statyczna). |
| `src/dom.mjs` | Jedna definicja domu: wymiary, ściany, otwory, komin. Z niej powstają rzut na papierze, obrys, mury, dach, stolarka i elewacja. |
| `src/scena.mjs` | Scena: teren, las, niebo, światło, elementy budowy i ich czasy pojawiania się (oś czasu). |
| `src/kamera.mjs` | Ścieżka kamery: osobne ujęcia dla ekranu poziomego i pionowego, mieszane według proporcji ekranu. |
| `src/krajobraz.mjs`, `assets/landscape/` | Lokalny las, niebo, grunt i roślinność 3D. |
| `src/tekstury.mjs` | Tekstury proceduralne rysowane w przeglądarce (pustak, tynk, drewno, trawa, rzut domu). |
| `src/build.mjs` | Budowanie `scena-f.js` (esbuild). |
| `src/plakaty.py`, `src/odbior_f.py`, `src/wideo.py` | Plakaty, testy odbiorcze w Chromium i podgląd wideo. |

## Odtworzenie

Z katalogu repozytorium uruchom poniższe polecenia. Przeglądarkę można wskazać przez `--chromium`.

```bash
npm ci --prefix f/src
node f/src/build.mjs
python3 -m http.server 8188 --bind 127.0.0.1
```

Otwórz `http://127.0.0.1:8188/f/index.html`. W osobnym terminalu można odtworzyć sprawdzenie i materiały odbioru z użyciem Playwright, Pillow i ffmpeg.

```bash
node --test tests/*.test.mjs
python3 f/src/sprawdz_f1.py http://127.0.0.1:8188/f/index.html --output /tmp/instalbud-f1.json
python3 f/src/materialy_odbioru.py http://127.0.0.1:8188/f/index.html --job pictures
python3 f/src/materialy_odbioru.py http://127.0.0.1:8188/f/index.html --job movies
```

Parametry adresu do testów: `?p=0.5` ustawia postęp, `?ui=0` ukrywa interfejs, `?tier=high|mid|low` wymusza poziom jakości, `?static=1` pokazuje wersję statyczną, `?gov=0` wyłącza automatyczne obniżanie rozdzielczości.

## Oś czasu (postęp przewijania)

| Postęp | Etap |
| --- | --- |
| 0,00–0,10 | Działka, papierowy projekt w pierwszym planie znika, kamera rusza. |
| 0,10–0,22 | Świetlny obrys tego samego domu wyrasta z rzutu fundamentów. |
| 0,22–0,38 | Fundament, mury z pustaków warstwami, nadproża, wieniec; część obrysu nadal widoczna. |
| 0,38–0,52 | Murowane szczyty, komin, drewniana więźba (wyłącznie dach). |
| 0,52–0,64 | Membrana, dachówki płaskie na mijankę, obróbki, rynny; otwory nadal puste. |
| 0,64–0,76 | Ramy, szyby, okna dachowe, drzwi; zapala się światło we wnętrzu. |
| 0,76–0,88 | Ocieplenie, tynk, drewniany akcent wejścia, cokół, parapety, ścieżka, krzewy. |
| 0,88–1,00 | Gotowy dom w świetle zachodzącego słońca, lampy, dojazd kamery w stronę wejścia. |

Kamera przechodzi od lewej strony działki do przeszklonego szczytu po prawej. Punkty kamery dla orientacji poziomej i pionowej podaje `src/kamera.mjs`.

## Zasoby i licencje

- three.js 0.187.0 — licencja MIT (nagłówek licencji w `scena-f.js`). esbuild — tylko do budowania (MIT).
- Fonty Source Serif 4 i Inter Tight — SIL OFL 1.1, skopiowane z wariantu D razem z licencjami.
- Znaki Funduszy Europejskich — istniejący plik `../assets/fundusze/znaki-fem-rgb.png`, tylko odwołanie.
- Dom, bliskie drzewa i kępy traw tworzy kod projektu. Fotografowane otoczenie i mapy podłoża są lokalnymi pochodnymi zasobów Poly Haven na licencji CC0. Źródła map i autorzy znajdują się poniżej. [Licencja Poly Haven](https://polyhaven.com/license)


| Zasób | Autor | Lokalna pochodna |
| --- | --- | --- |
| [Niederwihl Forest](https://polyhaven.com/a/niederwihl_forest) | Adrian Kubasa | Pas lasu z panoramy JPG, maska nieba i dwa rozmiary WebP. |
| [Sunset Meadow Path](https://polyhaven.com/a/sunset_meadow_path) | Elvis Posa | Górna część panoramy chmur. |
| [Grass Ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni | Mapy koloru oraz normalna GL trawnika. |
| [Brown Mud Dry](https://polyhaven.com/a/brown_mud_dry) | Rob Tuytel | Mapy koloru oraz normalna GL ziemi. |
