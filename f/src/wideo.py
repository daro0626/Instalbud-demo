# Nagrywa podgląd animacji (przód, a potem wstecz) z rzeczywistej strony w Chromium/SwiftShader.
# Użycie: python3 f/src/wideo.py docs/obrazy/f   (serwer jak w odbior_f.py)
import sys, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "docs/obrazy/f"); OUT.mkdir(parents=True, exist_ok=True)
ARGS = ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
seq = [i / 80 for i in range(81)] + [1 - i / 60 * 0.45 for i in range(1, 31)]  # 0→1, potem wstecz do 0,775
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=ARGS)
    for name, w, h, tier in [("podglad-komputer", 960, 540, "high"), ("podglad-telefon", 360, 780, "mid")]:
        pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
        pg.goto(f"http://127.0.0.1:8188/f/index.html?p=0&tier={tier}&gov=0")
        pg.wait_for_function("window.__F && window.__F.frames > 0", timeout=180000); pg.wait_for_timeout(1200)
        tmp = Path(tempfile.mkdtemp())
        for i, p in enumerate(seq):
            pg.evaluate("p => __F.show(p)", p); pg.wait_for_timeout(250)
            pg.screenshot(path=str(tmp / f"{i:04d}.png"))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "14", "-i", str(tmp / "%04d.png"), "-c:v", "libx264", "-preset", "veryfast", "-crf", "27", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(OUT / f"{name}.mp4")], check=True)
        print(name, (OUT / f"{name}.mp4").stat().st_size // 1024, "KB")
        pg.close()
    b.close()
