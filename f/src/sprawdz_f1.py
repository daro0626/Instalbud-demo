"""Porównanie F1 z bazą. Chromium/SwiftShader to emulacja, WebKit uruchamia się opcjonalnie.

Podaj adres wariantu F, opcjonalnie adres bazowy. Wymaga Playwright i Pillow.
"""
import argparse
from io import BytesIO
from base64 import b64decode
import json
from pathlib import Path
from statistics import median

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

FLAGS = ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
READY = "window.__F?.mode === 'static' || window.__F?.frames > 0"

class Results:
    def __init__(self, path):
        self.items = {}
        self.path = path

    def check(self, name, condition, evidence=None):
        self.items[name] = {"ok": bool(condition), "dane": evidence}
        self.path.write_text(json.dumps(self.items,ensure_ascii=False,indent=2)+"\n")
        print(name, "OK" if condition else "BŁĄD", evidence, flush=True)

def progress(page):
    return page.evaluate("({p: __F.p, target: __F.target, phase: __F.phase, y: scrollY, frames: __F.frames})")

def moved(page, test):
    page.wait_for_function(test, timeout=90000)
    page.wait_for_function("__F.p === __F.target", timeout=90000)
    return progress(page)

def scroll(page, progress_value):
    page.evaluate("""p => {const film = document.querySelector('#film');
        scrollTo(0, Math.round(p * (film.offsetHeight - film.firstElementChild.offsetHeight)));}""", progress_value)
    return moved(page, f"Math.abs(__F.p - {progress_value}) < .006")

def scene_image(page):
    raster = page.evaluate("""() => {
      __F.show(__F.p);
      return document.querySelector('canvas.scene').toDataURL().split(',')[1];
    }""")
    return Image.open(BytesIO(b64decode(raster))).convert("RGB")

def changed(first, last):
    return round(sum(ImageStat.Stat(ImageChops.difference(first, last)).mean) / 3, 4)

def swipe(cdp, width, height, direction):
    start, end = (.82,.22) if direction > 0 else (.22,.82)
    def event(kind, points):
        cdp.send("Input.dispatchTouchEvent", {"type":kind,"touchPoints":points})
    def point(y):
        return [{"x":round(width/2),"y":round(y*height)}]
    event("touchStart",point(start))
    for step in range(1,13):
        event("touchMove",point(start+(end-start)*step/12))
    event("touchEnd",[])

def collect(page):
    messages = []
    page.on("pageerror", lambda error: messages.append(str(error)))
    page.on("console", lambda message: messages.append(message.text) if message.type == "error" else None)
    return messages

def chromium_check(browser, url, results, is_base=False):
    for w,h in [(1440,900),(390,844),(360,800)]:
        mobile = w < 500
        name = f"Chromium {w}×{h}"
        # Identyczny budżet do pomiaru porównawczego. Materiały odbioru są na high i mid.
        ctx = browser.new_context(viewport={"width":w,"height":h},device_scale_factor=.72 if not mobile else 1,
                                  is_mobile=mobile,has_touch=mobile)
        page = ctx.new_page()
        page.set_default_timeout(120000)
        messages = collect(page)
        cdp = ctx.new_cdp_session(page)
        cdp.send("Performance.enable")
        page.goto(url+"?tier=low&gov=0")
        page.wait_for_function(READY,timeout=120000)
        results.check(f"{name} WebGL",page.evaluate("__F.mode")=="film")
        if page.evaluate("__F.mode")!="film":
            ctx.close()
            continue
        page.wait_for_timeout(700)
        transfer = page.evaluate("""() => [...performance.getEntriesByType('navigation'),
          ...performance.getEntriesByType('resource')].filter(e => e.transferSize).reduce((n,e)=>n+e.transferSize,0)""")
        results.check(f"{name} transfer z localhost",transfer>0,transfer)
        earlier = progress(page)
        if mobile:
            for _ in range(3):
                swipe(cdp,w,h,1)
                page.wait_for_timeout(200)
        else:
            page.mouse.move(720,460)
            page.mouse.wheel(0,1800)
        forward = moved(page,"__F.p > .045")
        if mobile:
            swipe(cdp,w,h,-1)
        else:
            page.mouse.wheel(0,-620)
        back = moved(page,f"__F.p < {forward['p']-.01}")
        page.wait_for_timeout(650)
        stopped = progress(page)
        results.check(f"{name} naturalny ruch, powrót i zatrzymanie",
                      back["p"]<forward["p"] and forward["p"]>earlier["p"]
                      and back["p"]==stopped["p"] and back["frames"]==stopped["frames"],
                      [round(x["p"],4) for x in (earlier,forward,back,stopped)])

        if not mobile:
            # Jeden skok w każdą stronę, pomiar zrzutów po ustaniu ruchu.
            scroll(page,.46)
            first = scene_image(page)
            scroll(page,.94)
            scroll(page,.46)
            second = scene_image(page)
            scroll(page,.335)
            third = scene_image(page)
            delta = [changed(first,second),changed(first,third)]
            results.check(f"{name} identyczna klatka wstecz",delta[0]<.5 and delta[1]>2,delta)
            projection = page.evaluate("""() => [.22,.76].map(p => {
              const f=__F.scene;
              const house=f.project(0,3,0,p), tree=f.project(5,6,-29,p), far=f.project(-36,8,-75,p);
              const camera=f.camera.position;
              return [Math.atan2(camera.x,camera.z)*180/Math.PI,tree.x-house.x,far.x-house.x];})""")
            changes=[b-a for a,b in zip(*projection)]
            results.check(f"{name} obrót i paralaksa",changes[0]>45 and abs(changes[1]-changes[2])>.06,
                          [round(d,3) for d in changes])
            page.keyboard.press("PageDown")
            moved(page,"__F.p>.39")
            page.keyboard.press("PageUp")
            moved(page,"__F.p<.37")
            results.check(f"{name} PageDown i PageUp",True)
            scroll(page,0)
            page.keyboard.press("Tab")
            focus = page.evaluate("document.activeElement.textContent")
            results.check(f"{name} pierwszy Tab do pominięcia","Pomiń animację" in focus,focus)
            page.keyboard.press("Enter")
        else:
            scroll(page,.5)
            page.set_viewport_size({"width":w,"height":h-72})
            page.wait_for_timeout(700)
            resized = page.evaluate("""() => [document.querySelector('.stage').clientHeight,
              __F.p,document.documentElement.scrollWidth,innerWidth]""")
            results.check(f"{name} zmiana wysokości i brak przepełnienia",
                          resized[0]==h-72 and abs(resized[1]-.5)<.065 and resized[2]<=resized[3],resized)
            page.locator(".skipbtn").click()

        page.wait_for_function("location.hash === '#oferta' && Math.abs(document.querySelector('#oferta').getBoundingClientRect().top)<3")
        results.check(f"{name} przejście do oferty",True)
        scroll(page,.935)
        results.check(f"{name} powrót do finału z oferty",progress(page)["phase"]==7)
        if not is_base:
            stage = page.evaluate("""() => [.58,.743,.935].map(p => {
              __F.show(p);
              const names=['dachowki','ramy','szyby','daszek','rabaty'];
              return names.map(name=>__F.scene.scene.getObjectByName(name).count);})""")
            results.check(f"{name} dach przed stolarką, potem wykończenie",
                          stage[0][0]>0 and stage[0][1:]==[0,0,0,0] and
                          stage[1][1]>0 and stage[1][2]>0 and
                          stage[2][3]>0 and stage[2][4]>0,stage)
        measures = page.evaluate("""() => [0,.335,.743,.93].map(p => {
          const s=__F.scene,gl=s.renderer.getContext(),t=performance.now();
          __F.show(p); gl.finish();
          return {ms:performance.now()-t,...s.info(),buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]};})""")
        heap = next(x["value"] for x in cdp.send("Performance.getMetrics")["metrics"] if x["name"]=="JSHeapUsedSize")
        results.check(f"{name} pomiar SwiftShader i JS heap",heap>0,{"mediana_ms":round(median(x["ms"] for x in measures)), "klatki":measures,"JS_heap_B":heap})
        results.check(f"{name} błędy konsoli",not messages,messages)
        if not is_base and not mobile:
            page.evaluate("__F.scene.renderer.forceContextLoss()")
            page.wait_for_function("__F.mode==='static'")
            results.check(f"{name} utrata kontekstu",page.evaluate("__F.scene===null && document.documentElement.classList.contains('is-static')"))
        ctx.close()

def static_check(browser,url,results,reason, reduced=False):
    page=browser.new_page(viewport={"width":390,"height":844},reduced_motion="reduce" if reduced else "no-preference")
    requests=[]
    page.on("request",lambda request: requests.append(request.url))
    errors=collect(page)
    page.goto(url)
    page.wait_for_function(READY)
    page.wait_for_function("document.querySelector('.poster img').complete && document.querySelector('.poster img').currentSrc.includes('final-')")
    results.check(f"Chromium statyczny {reason}",page.evaluate("__F.reason") == reason
                  and not any("scena-f.js" in request or "/landscape/" in request for request in requests)
                  and not errors,errors)
    page.context.close()

def webkit_check(browser,url,results):
    for w,h in [(1440,900),(390,844)]:
        name=f"WebKit {w}×{h}"
        page=browser.new_page(viewport={"width":w,"height":h},has_touch=w<500,is_mobile=w<500)
        errors=collect(page)
        page.goto(url+"?tier=low&gov=0")
        page.wait_for_function(READY,timeout=120000)
        mode=page.evaluate("__F.mode")
        results.check(f"{name} WebGL",mode=="film",page.evaluate("__F.reason"))
        if mode=="film":
            forward=scroll(page,.42)
            back=scroll(page,.20)
            results.check(f"{name} przewijanie i cofanie",forward["p"]>back["p"],[forward,back])
        page.eval_on_selector(".skip","e=>e.click()")
        page.wait_for_function("location.hash==='#oferta'")
        results.check(f"{name} oferta i konsola",not errors,errors)
        page.context.close()
    page=browser.new_page(reduced_motion="reduce")
    page.goto(url)
    page.wait_for_function(READY)
    results.check("WebKit ograniczony ruch",page.evaluate("__F.reason")== "ruch")
    page.context.close()

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    parser.add_argument("--chromium",default="/usr/bin/chromium")
    parser.add_argument("--engine",choices=("chromium","webkit"),default="chromium")
    parser.add_argument("--baseline",action="store_true")
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args()
    results=Results(args.output)
    with sync_playwright() as pw:
        if args.engine=="webkit":
            browser=pw.webkit.launch()
            webkit_check(browser,args.url,results)
        else:
            browser=pw.chromium.launch(executable_path=args.chromium,args=FLAGS)
            chromium_check(browser,args.url,results,args.baseline)
            static_check(browser,args.url,results,"ruch",reduced=True)
            browser.close()
            browser=pw.chromium.launch(executable_path=args.chromium,args=["--no-sandbox","--disable-webgl","--disable-3d-apis"])
            static_check(browser,args.url,results,"webgl")
        browser.close()
    raise SystemExit(any(not row["ok"] for row in results.items.values()))
