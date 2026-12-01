# Odbiór wydania demonstracyjnego 2.4

[Otwórz demo na GitHub Pages](https://daro0626.github.io/Instalbud-demo/).

- Dymek „Doradca INSTALBUD” ma widoczny podpis. Na telefonie zajmuje wolne miejsce obok lub nad przełącznikiem wersji. Okna rozmowy i „O asystencie” mają dostępny przycisk zamykania, obsługę Escape i animowane przejścia. Po ponownym otwarciu rozmowa jest dostępna do chwili wybrania „Nowa rozmowa”.
- Po „Nie ma. Powierzchnia to 5×4” doradca pamięta brak ogrzewania, 20 m² oraz podane wcześniej 40 paneli. Dla przykładowego laminatu 40 sztuk to ok. 9,87 m² przed docinkami. Pięć pełnych paczek zawiera 45 sztuk. Klient może wybrać podaną ilość lub zestaw na całą podłogę, a potem skorygować np. ogrzewanie lub listwy. [Laminat Kronostep](https://www.castorama.pl/panele-podlogowe-kronostep-dab-ester-ac4-2-22-m2/5907555424235_CAPL.prd) · [Winyl Arbiton](https://arbiton.com/pl/panele-winylowe-arbiton-amaron-wood-dab-harlow-5mm-0-55mm) · [Deska Barlinek](https://www.castorama.pl/deska-podlogowa-trojwarstwowa-barlinek-dab-standard-3-lamelowa-1-58-m2/5906737927397_CAPL.prd).
- Porównano v2.0, v2.2 i v2.3. Ujęcia Blender D działały w trzech wydaniach. W v2.4 przywrócono płynne wygaszanie powrotu z podmenu mobilnego i naprawiono reakcję gwiazd C na zmianę preferencji ruchu. Przy ograniczonym ruchu sekcje mają statyczny widok od razu. Sprawdzono rzeczywiste zmiany obrazu w bloczkach B, gwiazdach C i ujęciach D/E oraz przezroczystość zdjęć i okien.
- Główne nagłówki A używają rzeczywistych wag zmiennego kroju Fraunces. Sprawdzono zawijanie przy 320, 390 i 1440 px oraz typografię pozostałych wariantów.

## Zakres odbioru

21 testów automatycznych obejmuje m.in. pytania uzupełniające, odmiany jednostek, korekty projektu, wysyłkę, przykładową farbę i koszyk. Testy przeglądarkowe wykonano w Chromium oraz WebKit z emulacją iPhone’a. W pięciu planerach sprawdzono generowanie PDF, w tym ceny i parametry wprowadzone ręcznie. Testy fizycznych urządzeń oraz osadzonych przeglądarek WhatsAppa i Messengera wymagają osobnego sprawdzenia.

Wzorzec podłogi Claude’a w D sprawdzono na osobnej kopii integracyjnej. W Chromium i WebKit sprawdzono zmianę kadru, pasek etapów i przejście od doradcy do planera oraz PDF. WebKit obsłużył również statyczną klatkę i awarię pobierania klatek. Wzorzec czeka na ocenę wizualną. [Raport wzorca na osobnej gałęzi](https://github.com/daro0626/Instalbud-demo/blob/claude/animacje-planerow-d/docs/animacja-planera-podlogi-d.md).

Punkty przywracania wcześniejszych wydań są dostępne według [instrukcji GitHub Pages](../README.md#przywracanie-wydania-na-github-pages).
