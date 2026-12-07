"""Kadry porównawcze, plakaty i film z jednej osi czasu F1.

Uruchom serwer statyczny w katalogu repozytorium i podaj adres /f/index.html.
Wymagania: Playwright, Chromium, Pillow i ffmpeg.
"""
import argparse
from base64 import b64decode
from io import BytesIO
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image
from playwright.sync_api import sync_playwright

PHASES = [("start", 0), ("zarys", .215), ("mury", .335), ("stolarka", .742), ("final", .93)]
FLAGS = ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]

def open_scene(browser, url, width, height, tier, *, bare=False, dpr=1):
    page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=dpr,
                            is_mobile=width < 500, has_touch=width < 500,
                            reduced_motion="reduce")
    page.goto(f"{url}?p=0&gov=0&tier={tier}&ui={0 if bare else 1}", timeout=90000)
    page.wait_for_function("window.__F?.frames > 0", timeout=120000)
    page.evaluate("document.fonts.ready")
    return page

def frame(page, progress):
    page.evaluate("p => __F.show(p)", progress)
    return page.screenshot(type="jpeg", quality=88, scale="css", timeout=90000)

def pictures(browser, url, out, poster_dir):
    for name, width, height, tier in [("desktop",1440,900,"high"), ("telefon",390,844,"mid"),
                                     ("telefon-360",360,800,"mid")]:
        page = open_scene(browser,url,width,height,tier,dpr=2 if width == 390 else 1)
        for tag, progress in PHASES:
            (out / f"{name}-{tag}.jpg").write_bytes(frame(page,progress))
        page.context.close()
        print(name, flush=True)
    for name, width, height, tier in [("wide",1440,900,"high"), ("tall",500,1082,"mid")]:
        page = open_scene(browser,url,width,height,tier,bare=True)
        for tag, progress in [("start",0),("final",.93)]:
            with Image.open(BytesIO(frame(page,progress))) as image:
                image.thumbnail((980,850) if name=="wide" else (430,932),Image.Resampling.LANCZOS)
                image.save(poster_dir / f"{tag}-{name}.webp","WEBP",quality=65,method=6)
        page.context.close()
        print("plakat",name,flush=True)

def movies(browser, url, out):
    forward = [n / 80 for n in range(81)]
    order = list(range(81)) + [80]*8 + list(range(79,-1,-1)) + [0]*8
    for use, w, h, tier in [("komputer",704,440,"high"),("telefon",352,762,"mid")]:
        page = open_scene(browser,url,w,h,tier,bare=True)
        with TemporaryDirectory() as tmp:
            directory = Path(tmp)
            for start in range(0,len(forward),8):
                captures = page.evaluate("""values => values.map(progress => {
                  __F.show(progress);
                  return document.querySelector('canvas.scene').toDataURL('image/jpeg',.91).split(',')[1];
                })""",forward[start:start+8])
                for index, data in enumerate(captures,start):
                    (directory / f"source-{index:04d}.jpg").write_bytes(b64decode(data))
                print(use,start,flush=True)
            for index, source in enumerate(order):
                (directory / f"{index:04d}.jpg").symlink_to(f"source-{source:04d}.jpg")
            subprocess.run(["ffmpeg","-y","-loglevel","error","-framerate","16","-i",
                            str(Path(tmp) / "%04d.jpg"),"-c:v","libx264","-preset","fast",
                            "-crf","25","-pix_fmt","yuv420p","-movflags","+faststart",
                            str(out / f"przewijanie-{use}.mp4")],check=True)
        page.context.close()

if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    parser.add_argument("--chromium", default="/usr/bin/chromium")
    parser.add_argument("--job", choices=("pictures","movies"), required=True)
    parser.add_argument("--output", type=Path, default=root / "docs/obrazy/f-codex/wynik")
    args = parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium,args=FLAGS)
        if args.job == "pictures":
            pictures(browser,args.url,args.output,root / "f/assets/img")
        else:
            movies(browser,args.url,args.output)
        browser.close()
