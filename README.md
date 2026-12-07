# INSTALBUD Trzebinia — demonstracje A–F

Demo otwiera się w wariancie A. Przełącznik na dole strony prowadzi do pozostałych wersji. Wariant F1 pokazuje budowę domu 3D sterowaną przewijaniem. [Otwórz demo](https://daro0626.github.io/Instalbud-demo/) · [Otwórz F1](https://daro0626.github.io/Instalbud-demo/f/index.html).

Serwis demonstracyjny jest statyczny. Formularz symuluje wysyłkę, a strony HTML mają dyrektywę `noindex`.

## Wydania

| Tag | Gałąź archiwalna | Zawartość |
| --- | --- | --- |
| `demo-v1.0` | `archive/demo-v1.0` | Pierwsze działające wydanie A/B/C/D. |
| `demo-v1.1` | `archive/demo-v1.1` | Fotografie, płynne odsłanianie, wzorniki i tekstury, pasek Funduszy Europejskich. |
| `demo-v1.2` | `archive/demo-v1.2` | Fotograficzne D z tekstowym menu i przyciemnianym tłem. |
| `demo-v2.0` | `archive/demo-v2.0` | Kino Blender w D, fotografia w E, planery, katalog, poradniki i opinie. |
| `demo-v2.1` | `archive/demo-v2.1` | Jedna sekcja narzędzi z pięcioma planerami i obsługą wcześniejszych adresów. |
| `demo-v2.2` | `archive/demo-v2.2` | Pierwsze ekrany na telefonie, menu tekstowe A–E, poradniki, podstrony usług i kosztorysy PDF. |
| `demo-v2.3` | `archive/demo-v2.3` | Doradca i koszyk demonstracyjny, pionowe menu na telefonie, wspólne nazwy i jednostki materiałów oraz poprawione kosztorysy PDF. |
| `demo-v2.4` | `archive/demo-v2.4` | Pływający doradca, obsługa kontekstu, poprawki animacji i czytelniejsze nagłówki A. |
| `demo-v2.5` | `archive/demo-v2.5` | Zamykany dymek po 15 sekundach, symulacja dostawy i płatności oraz podgląd animacji podłogi w D. |
| `demo-v2.6` | `archive/demo-v2.6` | Przenikanie całych stron A–E, poprawione menu desktopowe A i B oraz odpowiedzi o cenach katalogowych. |

Publikacja bieżącego demo korzysta z gałęzi `main` i katalogu `/(root)`. Tag i gałąź archiwalna wskazują ten sam commit danego wydania. Każda zawiera komplet stron, skryptów i zasobów potrzebnych do samodzielnego uruchomienia.

## Przywracanie wydania na GitHub Pages

GitHub Pages publikuje z gałęzi `main`. Publikację starszego wydania wykonaj przez dodanie nowego commita z plikami wybranego tagu. Historia wszystkich wydań i bieżąca dokumentacja pozostają dostępne. Zacznij w klonie z czystym katalogiem roboczym i wybierz potrzebny tag.

```bash
git switch main
git pull --ff-only origin main
git fetch origin --tags
tag=demo-v1.1
git restore --source="$tag" --staged --worktree -- . ':(exclude)README.md' ':(exclude)docs'
git diff --cached --stat
git commit -m "Przywróć demo z $tag"
git push origin main
```

Po udanym wdrożeniu otwórz publiczny adres i sprawdź start A oraz przejścia do wariantów dostępnych w danym wydaniu. Tag `demo-v1.1` przywraca menu D sprzed przebudowy. Tag `demo-v1.2` przywraca fotograficzne D z przebudowanym menu. Wybierz `demo-v2.1`, aby przywrócić wygląd sprzed zmian w menu i poradnikach. Wybierz `demo-v2.2`, aby wrócić do wydania z kosztorysami PDF, lub `demo-v2.4`, aby przywrócić doradcę i planer D sprzed publikacji wzorca animacji. [Wdrożenia](https://github.com/daro0626/Instalbud-demo/actions).

### Przełączenie bez commita

Administrator może też przełączyć źródło Pages na gałąź archiwalną. W **Settings → Environments → github-pages** dodaj wybraną gałąź do **Deployment branches and tags**. Następnie w **Settings → Pages** wybierz **Deploy from a branch**, gałąź archiwalną i `/(root)`. Do najnowszego stanu wrócisz po ponownym wybraniu `main` i `/(root)`. Wydanie z tagu bez gałęzi archiwalnej można udostępnić przez utworzenie gałęzi `archive/<tag>` wskazującej ten tag. [Ustawienia Pages](https://github.com/daro0626/Instalbud-demo/settings/pages).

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

## Testy i odbiór

`node --test tests/*.test.mjs` uruchamia testy planerów, doradcy, koszyka i nawigacji A–E. Dane katalogowe i testowe są dostępne w `assets/js/catalog-data.mjs` oraz `assets/js/demo-stock.mjs`. [Raport odbiorczy 2.6](docs/odbior-demo-v2.6.md) · [Raport odbiorczy 2.5](docs/odbior-demo-v2.5.md) · [Raport odbiorczy 2.4](docs/odbior-demo-v2.4.md) · [Raport odbiorczy 2.3](docs/odbior-demo-v2.3.md) · [Raport odbiorczy 2.2](docs/odbior-demo-v2.2.md) · [Raport odbiorczy 2.1](docs/odbior-demo-v2.1.md) · [Raport odbiorczy 2.0](docs/odbior-demo-v2.0.md).

## Źródła materiałów

- Osiem zdjęć przekazanych do demonstracji odpowiada plikom udostępnionym przez INSTALBUD Trzebinia. Zdjęcia materiałów i prac są podpisane jako poglądowe. [Witryna firmy](https://instalbudtrzebinia.pl/).
- Pasek korzysta z oficjalnego zestawienia znaków RGB dla materiałów elektronicznych. [Promocja projektów Funduszy Europejskich dla Małopolski](https://fundusze.malopolska.pl/promocja).
