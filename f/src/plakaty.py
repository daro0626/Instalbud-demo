# Renderuje plakaty (kadr startowy i finałowy) z tej samej sceny 3D przez Chromium (SwiftShader).
# Użycie: python3 -m http.server 8188 (w katalogu repozytorium), potem: python3 f/src/plakaty.py
import io
from playwright.sync_api import sync_playwright
from PIL import Image
JOBS = [("start-wide", 0.0, 1600, 900), ("final-wide", 0.93, 1600, 900), ("start-tall", 0.0, 720, 1560), ("final-tall", 0.93, 720, 1560)]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    for name, prog, w, h in JOBS:
        pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
        pg.goto(f"http://127.0.0.1:8188/f/index.html?p={prog}&ui=0&tier=high")
        pg.wait_for_function("window.__F && window.__F.frames > 0", timeout=180000)
        pg.wait_for_timeout(2500)
        im = Image.open(io.BytesIO(pg.locator("canvas.scene").screenshot())).convert("RGB")
        im.save(f"f/assets/img/{name}.webp", "WEBP", quality=74, method=6)
        print(name, im.size)
        pg.close()
    b.close()
