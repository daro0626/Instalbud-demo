# Sceny tła planerów

Źródło klatek animowanego tła planera podłogi w wariancie D (`assets/sceny/podloga-d/`). Sceny są proceduralne: nie korzystają z pobieranych modeli ani tekstur. Oświetlenie pochodzi z map HDRI dołączonych do Blendera (CC0, Poly Haven). Klatki są poglądowe i nie przedstawiają konkretnego produktu ani realizacji.

```bash
python3 -m venv bl && bl/bin/pip install bpy==5.2.5
bl/bin/python tools/sceny/podloga.py -- final wide     # 48 klatek 1280×720
bl/bin/python tools/sceny/podloga.py -- final tall     # 48 klatek 608×1080 (telefon)
python3 tools/sceny/klatki.py assets/sceny/podloga-d   # PNG → WebP
```

Tryb `prev` lub `mid` renderuje szybki podgląd. Trzeci argument wybiera klatki, np. `0,24,47`. PNG trafiają do `tools/sceny/out-podloga/` (pomijane przez git).
