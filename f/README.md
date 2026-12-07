# Wariant F — filmowa budowa domu sterowana przewijaniem (prototyp)

Samodzielna strona `f/index.html`. Jedna scena 3D (Three.js, WebGL) budowy murowanego domu w lesie o złotej godzinie. Przewijanie strony daje postęp 0–1, a stan sceny jest czystą funkcją postępu. Przewijanie wstecz odtwarza więc dokładnie te same klatki. Warianty A–E, wspólne zasoby i przełącznik A–E nie zostały zmienione.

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
| `src/tekstury.mjs` | Tekstury proceduralne rysowane w przeglądarce (pustak, tynk, drewno, trawa, rzut domu). |
| `src/build.mjs` | Budowanie `scena-f.js` (esbuild). |
| `src/plakaty.py`, `src/odbior_f.py`, `src/wideo.py` | Plakaty, testy odbiorcze w Chromium i podgląd wideo. |

## Odtworzenie

```bash
cd f/src && npm ci && node build.mjs          # scena-f.js
cd ../.. && python3 -m http.server 8188 --bind 127.0.0.1
python3 f/src/plakaty.py                       # plakaty WebP z tej samej sceny
python3 f/src/odbior_f.py docs/obrazy/f        # odbiór w Chromium (Playwright)
node --test tests/*.test.mjs                   # testy A–E i statyczne testy F
```

Parametry adresu do testów: `?p=0.5` ustawia postęp, `?ui=0` ukrywa interfejs, `?tier=high|mid|low` wymusza poziom jakości, `?static=1` pokazuje wersję statyczną, `?gov=0` wyłącza automatyczne obniżanie rozdzielczości.

## Oś czasu (postęp przewijania)

| Postęp | Etap |
| --- | --- |
| 0,00–0,10 | Działka, papierowy projekt w pierwszym planie znika, kamera rusza. |
| 0,10–0,22 | Świetlny obrys tego samego domu wyrasta z rzutu fundamentów. |
| 0,22–0,38 | Fundament, mury z pustaków warstwami, nadproża, wieniec; część obrysu nadal widoczna. |
| 0,38–0,52 | Murowane szczyty, komin, drewniana więźba (wyłącznie dach). |
| 0,52–0,64 | Membrana, blacha na rąbek, obróbki, rynny; otwory nadal puste. |
| 0,64–0,76 | Ramy, szyby, okna dachowe, drzwi; zapala się światło we wnętrzu. |
| 0,76–0,88 | Ocieplenie, tynk, drewniany akcent wejścia, cokół, parapety, ścieżka, krzewy. |
| 0,88–1,00 | Gotowy dom o zmierzchu, lampy, dojazd kamery w stronę wejścia. |

Kamera przesuwa się po łuku ok. 80° wokół domu (azymut od −50° do +30°), potem podjeżdża do wejścia. Las, teren, niebo i cienie są częścią tej samej sceny, dlatego paralaksa wynika z geometrii, a nie z przesuwania warstw.

## Zasoby i licencje

- three.js 0.187.0 — licencja MIT (nagłówek licencji w `scena-f.js`). esbuild — tylko do budowania (MIT).
- Fonty Source Serif 4 i Inter Tight — SIL OFL 1.1, skopiowane z wariantu D razem z licencjami.
- Znaki Funduszy Europejskich — istniejący plik `../assets/fundusze/znaki-fem-rgb.png`, tylko odwołanie.
- Tekstury, drzewa, dom i teren są generowane kodem tego projektu. Brak obcych obrazów, modeli i usług zewnętrznych.
