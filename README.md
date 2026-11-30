# INSTALBUD Trzebinia — demonstracje A/B/C/D

Podgląd czterech wersji strony składu budowlanego otwiera się w wariancie A. Na dole każdej wersji znajduje się przełącznik. [Otwórz demo](https://daro0626.github.io/Instalbud-demo/).

Serwis demonstracyjny jest statyczny. Formularz symuluje wysyłkę, a strony HTML mają dyrektywę `noindex`.

## Wydania

| Tag | Gałąź archiwalna | Zawartość |
| --- | --- | --- |
| `demo-v1.0` | `archive/demo-v1.0` | Pierwsze działające wydanie A/B/C/D. |
| `demo-v1.1` | `archive/demo-v1.1` | Fotografie, płynne odsłanianie, wzorniki i tekstury, pasek Funduszy Europejskich. |
| `demo-v1.2` | `archive/demo-v1.2` | Tekstowe menu wariantu D z przyciemnianym tłem. |

Publikacja bieżącego demo korzysta z gałęzi `main` i katalogu `/(root)`. Tag i gałąź archiwalna wskazują ten sam commit danego wydania. Każda zawiera komplet stron, skryptów i zasobów potrzebnych do samodzielnego uruchomienia.

## Przywracanie wydania na GitHub Pages

GitHub Pages publikuje z gałęzi `main`. Publikację starszego wydania wykonaj przez dodanie nowego commita z plikami wybranego tagu. Historia wszystkich wydań i bieżąca dokumentacja pozostają dostępne. Zacznij w klonie z czystym katalogiem roboczym i wybierz potrzebny tag.

```bash
git switch main
git pull --ff-only origin main
git fetch origin --tags
tag=demo-v1.1
git restore --source="$tag" --staged --worktree -- . ':(exclude)README.md'
git diff --cached --stat
git commit -m "Przywróć demo z $tag"
git push origin main
```

Po udanym wdrożeniu otwórz publiczny adres i sprawdź start A oraz przejścia do B, C i D. Tag `demo-v1.1` przywraca menu D sprzed przebudowy. Powtórzenie procedury z tagiem `demo-v1.2` ponownie publikuje przebudowane menu. Każdy kolejny tag można opublikować w ten sam sposób. [Wdrożenia](https://github.com/daro0626/Instalbud-demo/actions).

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

## Źródła materiałów

- Osiem zdjęć przekazanych do demonstracji odpowiada plikom udostępnionym przez INSTALBUD Trzebinia. Zdjęcia materiałów i prac są podpisane jako poglądowe. [Witryna firmy](https://instalbudtrzebinia.pl/).
- Pasek korzysta z oficjalnego zestawienia znaków RGB dla materiałów elektronicznych. [Promocja projektów Funduszy Europejskich dla Małopolski](https://fundusze.malopolska.pl/promocja).
