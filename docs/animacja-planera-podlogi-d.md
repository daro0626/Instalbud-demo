# Wzorzec animowanego tła planera — podłoga, wariant D

Gałąź `claude/animacje-planerow-d` od tagu `demo-v2.3`. Do oceny przed integracją; nie scalać bez akceptacji.

## Co pokazuje scena

Pomieszczenie 5 × 4 m, czyli domyślne wymiary planera. Kolejne etapy:

1. **Podkład:** na wylewce rozwijają się pasy podkładu.
2. **Układanie paneli:** deski 1285 × 193 mm opadają i dosuwają się na zamek, rząd po rzędzie, z przesuniętymi stykami.
3. **Listwy:** listwy przypodłogowe wsuwają się wzdłuż ścian.
4. **Gotowe wnętrze:** ściany zmieniają się z surowego tynku w pomalowane, pojawia się wyposażenie i zapala się lampa.

Kamera przez cały czas przechodzi od zbliżenia na posadzkę do szerokiego ujęcia pokoju, więc ściany i wnętrze wyłaniają się wraz z odjazdem.

Nad planerem jest pasek „Wizualizacja poglądowa · 01 Podkład · 02 Układanie paneli · 03 Listwy · 04 Gotowe wnętrze” z linią postępu. Scena jest poglądowa: nie przedstawia konkretnego produktu ani realizacji. Rysunek techniczny i obliczenia planera pozostają bez zmian.

## Sterowanie

- Przewijanie sekcji planera przesuwa animację w przód i w tył.
- Praca z formularzem ustawia minimalny etap:
  - ogrzewanie lub wilgotność → podkład;
  - produkt, wymiary, metoda lub kierunek → panele;
  - odcinki bez listew lub długość listew → listwy;
  - widoczna suma kosztorysu albo kliknięcie PDF lub zapytania → gotowe wnętrze.
- Etap z formularza tylko rośnie, więc ruch suwaka nie odtwarza animacji od początku.
- Przejścia między klatkami są przenikaniem na `<canvas>` z łagodnym dociąganiem do celu.
- Rysowanie odbywa się tylko wtedy, gdy postęp się zmienia i sekcja jest blisko ekranu.

## Technologia

Wybrano 48 klatek renderowanych w Blenderze (Cycles) z WebP, przewijanych jak film. Porównanie z alternatywami:

- **Warstwowe SVG i CSS:** lekkie, ale stylizowane. Nie daje realistycznego światła i materiałów, na których zależy w D.
- **WebGL:** wymaga biblioteki albo dużego własnego renderera. Ryzykowny dla jakości na słabych telefonach.
- **Wideo przewijane przez `currentTime`:** mniejsze, ale przewijanie w Safari bywa nierówne. Do przewijania potrzebne są klatki kluczowe, co i tak zwiększa rozmiar.
- **Klatki WebP:** wyglądają jak w kinie D, działają przewidywalnie w każdej przeglądarce i są małe.

Transfer:

- `wide` (1280 × 720, komputer) i `tall` (608 × 1080, telefon) to łącznie ok. 1540 kB: ok. 844 kB na komputerze i ok. 696 kB na telefonie.
- Wczytywany jest tylko format pasujący do proporcji ekranu.
- Ładowanie zaczyna się, gdy sekcja planera jest w odległości 600 px od ekranu. Najpierw ładuje się klatka startowa i klatki co 12, potem reszta.

Źródło scen: `tools/sceny/` (proceduralne, bez pobieranych modeli ani tekstur; HDRI CC0 dołączone do Blendera).

## Wersje uproszczone

- `prefers-reduced-motion`: jedna statyczna klatka gotowego wnętrza bez przenikań. Pasek etapów nadal pokazuje etap.
- Oszczędzanie danych, sieć 2G lub `deviceMemory ≤ 2`: cztery klatki etapów z przenikaniem.
- Błąd ładowania więcej niż 1/3 klatek: warstwa znika i strona wygląda jak `demo-v2.3`. Pasek etapów zostaje jako opis.
- `forced-colors` i druk: scena ukryta.

## Czytelność

Scena jest przyciemniona gradientem i winietą. Formularz, wynik i sekcja „Sprawdź przed zakupem” dostają ciemny półprzezroczysty podkład z rozmyciem (`rgba(9,15,28,.86)`, na telefonie `.8`). Na telefonie okno sceny nad formularzem ma 26 % wysokości ekranu, więc efekt widać od razu po wejściu do planera.

## Zakres zmian integracyjnych

- `d/planer-floor.html`: trzy wiersze (arkusz `planner-scene.css`, warstwa `<div class="pscene" data-planner-scene="podloga-d" aria-hidden="true">`, moduł `planner-scene.mjs`).
- Nowe pliki:
  - `assets/js/planner-scene.mjs`: wspólny mechanizm z konfiguracją scen; kolejne sceny dopisuje się jako wpisy w `SCENES`;
  - `assets/css/planner-scene.css`;
  - `assets/sceny/podloga-d/*.webp`;
  - `tools/sceny/`;
  - `tests/planner-scene.test.mjs`;
  - ten raport.
- Bez zmian: doradca, PDF, menu, `planner-engine.mjs`, `planner-ui.mjs`, katalog, pozostałe warianty, pozostałe planery i istniejące animacje.

## Testy

- `node --test tests/*.test.mjs`: wszystkie testy wydania 2.3 oraz 3 nowe przechodzą. Nowe sprawdzają, że scena jest osadzona tylko w D i tylko w planerze podłogi, że moduł nie importuje obliczeń i że istnieje komplet klatek.
- Chromium (Playwright), 1440 × 900 i 390 × 844:
  - 0 błędów JS, 0 żądań 4xx, brak poziomego przepełnienia;
  - obliczenia nadal działają (długość 6 m daje 24 m²);
  - etapy zmieniają się po wpisaniu wymiarów i listew;
  - tryb ograniczonego ruchu daje statyczną klatkę.
- axe na stronie planera daje te same uwagi co `demo-v2.3`; scena nie dodaje nowych. Uwagi istniejące wcześniej:
  - `label-content-name-mismatch` na `.advisor-launch` (desktop);
  - `region` na `.eu`;
  - `heading-order` na `h3`.
- Nie testowano fizycznego telefonu ani WebKit; to zostaje do odbioru.

## Dalsze kroki po akceptacji

1. Uwagi użytkownika do wzorca: tempo, jasność, kadr na telefonie, styl wnętrza, ewentualnie wariant kolorystyczny podłogi zależny od wybranego produktu.
2. Integracja przez Codexa z aktualnym wydaniem po §25: trzy wiersze w `d/planer-floor.html` plus nowe pliki; konflikty są mało prawdopodobne. Do sprawdzenia razem z doradcą (dymek nie może zasłaniać paska etapów) i regresjami animacji.
3. Kolejne sceny (malowanie, G-K, elewacja, dach) oraz wygląd A–E jako nowe wpisy w `SCENES`, dopiero po akceptacji wzorca.
