# INSTALBUD Trzebinia — demonstracje A/B/C/D

Podgląd czterech wersji strony składu budowlanego otwiera się w wariancie A. Na dole każdej wersji znajduje się przełącznik. [Otwórz demo](https://daro0626.github.io/Instalbud-demo/).

Serwis demonstracyjny jest statyczny. Formularz symuluje wysyłkę, a strony HTML mają dyrektywę `noindex`.

## Wydania

| Tag | Gałąź archiwalna | Zawartość |
| --- | --- | --- |
| `demo-v1.0` | `archive/demo-v1.0` | Pierwsze działające wydanie A/B/C/D. |
| `demo-v1.1` | `archive/demo-v1.1` | Fotografie, płynne odsłanianie, wzorniki i tekstury, pasek Funduszy Europejskich. |

Publikacja bieżącego demo korzysta z gałęzi `main` i katalogu `/(root)`. Tag i gałąź archiwalna wskazują ten sam commit danego wydania. Każda zawiera komplet stron, skryptów i zasobów potrzebnych do samodzielnego uruchomienia.

## Przywracanie wydania na GitHub Pages

1. W ustawieniach Pages repozytorium wybierz **Deploy from a branch**. [Otwórz ustawienia](https://github.com/daro0626/Instalbud-demo/settings/pages).
2. Wybierz gałąź archiwalną żądanego wydania, np. `archive/demo-v1.0`, oraz katalog `/(root)`. Zapisz ustawienia.
3. Zaczekaj na udane wdrożenie. Otwórz publiczny adres i sprawdź start A oraz przejścia do B, C i D. [Wdrożenia](https://github.com/daro0626/Instalbud-demo/actions).
4. Aby ponownie udostępnić najnowszy stan, wybierz `main` i `/(root)`, zapisz i ponownie sprawdź publiczny adres.

Zmiana źródła Pages przełącza wyłącznie opublikowane pliki. Historia `main`, kolejne commity i tagi pozostają dostępne. Wydanie z tagu bez gałęzi archiwalnej można udostępnić przez utworzenie nowej gałęzi `archive/<tag>` wskazującej ten tag i opublikowanie jej w identyczny sposób.

## Podgląd lokalny dowolnego wydania

Z katalogu klona repozytorium wykonaj poniższe polecenia. Wybierz potrzebny tag.

```bash
git fetch origin --tags
tag=demo-v1.0
preview=$(mktemp -d)
git archive "$tag" | tar -x -C "$preview"
python3 -m http.server 8173 --directory "$preview"
```

Otwórz [podgląd lokalny](http://127.0.0.1:8173/). Podgląd korzysta z plików w nowym katalogu tymczasowym.

## Źródła materiałów

- Osiem zdjęć przekazanych do demonstracji odpowiada plikom udostępnionym przez INSTALBUD Trzebinia. Zdjęcia materiałów i prac są podpisane jako poglądowe. [Witryna firmy](https://instalbudtrzebinia.pl/).
- Pasek korzysta z oficjalnego zestawienia znaków RGB dla materiałów elektronicznych. [Promocja projektów Funduszy Europejskich dla Małopolski](https://fundusze.malopolska.pl/promocja).
