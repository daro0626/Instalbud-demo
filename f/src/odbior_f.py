# Odbiór wariantu F w Chromium (Playwright + SwiftShader, bez GPU).
# Uruchomienie z katalogu repozytorium:
#   python3 -m http.server 8188 --bind 127.0.0.1 &
#   python3 f/src/odbior_f.py [katalog_wyników]
# Zapisuje zrzuty i wyniki.json. Emulacja telefonu nie zastępuje testu na prawdziwym urządzeniu.
import json, sys, time, hashlib, io
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops, ImageStat

BASE = "http://127.0.0.1:8188/f/index.html"
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "docs/obrazy/f")
OUT.mkdir(parents=True, exist_ok=True)
ARGS = ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
R = {"srodowisko": "Chromium (Playwright) z renderowaniem programowym SwiftShader, Linux, bez GPU", "testy": {}}
problems = []

def ok(name, cond, info=None):
    R["testy"][name] = {"wynik": bool(cond), "info": info}
    if not cond: problems.append(name)
    print(("OK  " if cond else "BŁĄD"), name, "" if info is None else json.dumps(info, ensure_ascii=False)[:220])

def wait_ready(pg, timeout=180000):
    pg.wait_for_function("window.__F && (window.__F.mode === 'static' || (window.__F.mode === 'film' && window.__F.frames > 0))", timeout=timeout)

def settle(pg, timeout=20000):
    # czekamy, aż wygładzanie dojdzie do celu (animacja zatrzymana)
    pg.wait_for_function("window.__F.p === window.__F.target", timeout=timeout)
    pg.wait_for_timeout(300)

def p_now(pg):
    return pg.evaluate("({p: __F.p, t: __F.target, ph: __F.phase})")

def scroll_to_p(pg, p):
    pg.evaluate("""p => { const f = document.getElementById('film'); const st = f.querySelector('.stage');
      const top = f.getBoundingClientRect().top + scrollY; scrollTo(0, top + p * (f.offsetHeight - st.offsetHeight)); }""", p)
    settle(pg)

def canvas_img(pg):
    pg.wait_for_timeout(900)  # napisy HTML kończą przenikanie
    return Image.open(io.BytesIO(pg.locator("canvas.scene").screenshot())).convert("RGB")

def diff(a, b):
    return round(sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3, 3)

def collect(pg, bucket):
    pg.on("console", lambda m: m.type in ("error", "warning") and "GPU stall" not in m.text and bucket.append(f"{m.type}: {m.text[:200]}"))
    pg.on("pageerror", lambda e: bucket.append(f"pageerror: {str(e)[:200]}"))

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=ARGS)

    # ------------------------------------------------------------------ komputer 1440 × 900
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    pg = ctx.new_page(); logs = []; collect(pg, logs)
    cdp = ctx.new_cdp_session(pg); cdp.send("Network.enable")
    sizes = {}
    cdp.on("Network.responseReceived", lambda e: sizes.__setitem__(e["requestId"], {"url": e["response"]["url"], "bytes": 0}))
    cdp.on("Network.loadingFinished", lambda e: e["requestId"] in sizes and sizes[e["requestId"]].__setitem__("bytes", e["encodedDataLength"]))
    t0 = time.time()
    pg.goto(BASE + "?tier=high&gov=0"); wait_ready(pg); pg.wait_for_timeout(1500)
    R["czas_do_pierwszej_klatki_s"] = round(time.time() - t0, 1)
    st = pg.evaluate("({mode: __F.mode, tier: __F.tier, info: __F.scene.info(), dpr: devicePixelRatio, canvas: [document.querySelector('canvas.scene').width, document.querySelector('canvas.scene').height]})")
    ok("desktop: tryb filmowy uruchomiony", st["mode"] == "film", st)
    tot = sum(v["bytes"] for v in sizes.values())
    R["transfer_start_desktop"] = {"suma_kB": round(tot / 1024), "pliki": sorted([(v["url"].replace("http://127.0.0.1:8188/", ""), round(v["bytes"] / 1024, 1)) for v in sizes.values()], key=lambda x: -x[1])[:12]}
    pg.screenshot(path=str(OUT / "desktop-1-start.jpg"), type="jpeg", quality=82)
    start_img = canvas_img(pg)

    # kółko myszy: postęp rośnie, po zatrzymaniu ruch ustaje
    pg.mouse.move(700, 450)
    for _ in range(6): pg.mouse.wheel(0, 500); pg.wait_for_timeout(60)
    mid_scroll = p_now(pg)
    settle(pg)
    a = p_now(pg); pg.wait_for_timeout(600); b = p_now(pg)
    ok("desktop: kółko przesuwa animację do przodu", a["p"] > 0.05, {"w_trakcie": mid_scroll, "po": a})
    ok("desktop: zatrzymanie przewijania zatrzymuje ruch", a["p"] == b["p"], {"t0": a["p"], "t+600ms": b["p"]})

    # start, środek, finał — zrzuty
    shots = {}
    for name, p in [("2-zarys", 0.16), ("3-mury", 0.30), ("4-wiezba", 0.46), ("5-dach", 0.58), ("6-okna", 0.72), ("7-elewacja", 0.83), ("8-final", 0.93), ("9-wejscie", 1.0)]:
        scroll_to_p(pg, p); pg.wait_for_timeout(700)
        pg.screenshot(path=str(OUT / f"desktop-{name}.jpg"), type="jpeg", quality=82)
        shots[name] = p_now(pg)
    ok("desktop: fazy zgodne z postępem", [v["ph"] for v in shots.values()] == [1, 2, 3, 4, 5, 6, 7, 7], shots)

    # przewinięcie wstecz: ta sama pozycja → ta sama klatka
    scroll_to_p(pg, 0.46); fwd = canvas_img(pg)
    scroll_to_p(pg, 0.95); scroll_to_p(pg, 0.46); back = canvas_img(pg)
    d_same = diff(fwd, back)
    scroll_to_p(pg, 0.30); d_other = diff(fwd, canvas_img(pg))
    ok("desktop: przewinięcie wstecz odtwarza tę samą klatkę", d_same < 0.5 and d_other > 3, {"różnica_ta_sama_pozycja": d_same, "różnica_inna_faza": d_other})
    back.save(OUT / "desktop-wstecz-0.46.jpg", quality=80)

    # obrót kamery i paralaksa: rzut punktów na ekran przy różnych p
    pts = {"środek domu": [0, 3, 0], "świerk bliski (r≈27 m)": [-27, 5, -1.5], "świerk tylny (r≈27 m)": [5, 6, -27], "las daleki (r≈150 m)": [-40, 12, -145]}
    par = {}
    for p in (0.22, 0.52, 0.76):
        par[p] = {k: pg.evaluate("([v,p]) => __F.scene.project(v[0], v[1], v[2], p)", [v, p]) for k, v in pts.items()}
    scroll_to_p(pg, 0.30)
    cam = {p: pg.evaluate("p => { __F.scene.project(0,0,0,p); const c = __F.scene.camera.position; return [c.x, c.y, c.z].map(v => +v.toFixed(2)); }", p) for p in (0.22, 0.52, 0.76)}
    shift = {k: round(par[0.76][k]["x"] - par[0.22][k]["x"], 3) for k in pts}
    rel = {k: round(shift[k] - shift["środek domu"], 3) for k in pts}
    import math
    az = {p: round(math.degrees(math.atan2(c[0], c[2])), 1) for p, c in cam.items()}
    ok("desktop: kamera obraca się wokół domu (azymut)", az[0.76] - az[0.22] > 45, {"azymut_kamery_°": az, "pozycja": cam})
    ok("desktop: tło przesuwa się względem domu (paralaksa)", abs(rel["świerk tylny (r≈27 m)"]) > 0.05 and abs(rel["las daleki (r≈150 m)"]) != abs(rel["świerk tylny (r≈27 m)"]),
       {"przesunięcie_poziome_ekranu_0.22→0.76": shift, "względem_domu": rel})
    R["paralaksa"] = {"rzuty": {str(k): v for k, v in par.items()}, "azymut": az}
    for p in (0.22, 0.52, 0.76):
        scroll_to_p(pg, p); canvas_img(pg).resize((720, 405)).save(OUT / f"obrot-{p:.2f}.jpg", quality=80)

    # klawiatura: PageDown/strzałki, przyciski etapów, link pominięcia
    scroll_to_p(pg, 0.0)
    pg.keyboard.press("PageDown"); pg.keyboard.press("PageDown"); pg.wait_for_timeout(1500); settle(pg)
    kp = p_now(pg)
    ok("klawiatura: PageDown przesuwa animację", kp["p"] > 0.03, kp)
    pg.keyboard.press("PageUp"); pg.keyboard.press("PageUp"); pg.wait_for_timeout(1500); settle(pg)
    ok("klawiatura: PageUp cofa animację", p_now(pg)["p"] < kp["p"], p_now(pg))
    pg.evaluate("document.activeElement && document.activeElement.blur(); scrollTo(0,0)"); settle(pg)
    pg.keyboard.press("Tab")
    first = pg.evaluate("document.activeElement.textContent.trim()")
    ok("klawiatura: pierwszy Tab = link pominięcia animacji", "Pomiń animację" in first, first)
    pg.keyboard.press("Enter"); pg.wait_for_timeout(800)
    off = pg.evaluate("Math.round(document.getElementById('oferta').getBoundingClientRect().top)")
    ok("klawiatura: Enter na linku pominięcia przenosi do oferty", abs(off) < 5 and pg.evaluate("location.hash") == "#oferta", {"top_oferty": off})
    pg.evaluate("scrollTo(0,0)"); settle(pg)
    pg.focus("[data-go='5']"); pg.keyboard.press("Enter")
    pg.wait_for_timeout(2500); settle(pg)
    ok("klawiatura: przycisk etapu 6 przewija do okien i drzwi", p_now(pg)["ph"] == 5, p_now(pg))
    focus_vis = pg.evaluate("getComputedStyle(document.activeElement).outlineStyle")
    ok("klawiatura: widoczny fokus", focus_vis not in ("none", ""), focus_vis)

    # przycisk „Pomiń animację” (myszą) i powrót z końca sekcji
    pg.evaluate("scrollTo(0,0)"); settle(pg)
    pg.click(".skipbtn"); pg.wait_for_timeout(900)
    ok("przycisk pominięcia: oferta na ekranie", abs(pg.evaluate("document.getElementById('oferta').getBoundingClientRect().top")) < 5)
    pg.screenshot(path=str(OUT / "desktop-oferta.jpg"), type="jpeg", quality=82)
    ok("po sekcji: widoczny przełącznik wersji", pg.evaluate("getComputedStyle(document.querySelector('.vsw')).opacity") == "1")
    settle(pg); end_p = p_now(pg)
    pg.mouse.wheel(0, -1400); pg.wait_for_timeout(200); pg.mouse.wheel(0, -1400); settle(pg)
    bp = p_now(pg)
    ok("powrót z końca sekcji: animacja cofa się", end_p["p"] == 1 and bp["p"] < 1 and bp["ph"] <= 7, {"na_ofercie": end_p, "po_powrocie": bp})
    pg.screenshot(path=str(OUT / "desktop-powrot.jpg"), type="jpeg", quality=82)
    R["konsola_desktop"] = logs[:20]
    ok("desktop: brak błędów konsoli", not [l for l in logs if l.startswith(("error", "pageerror"))], logs[:6])
    ctx.close()

    # ------------------------------------------------------------------ telefony (emulacja dotyku)
    for (w, h) in [(390, 844), (360, 800)]:
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=True, has_touch=True,
                                  user_agent="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36")
        pg = ctx.new_page(); logs = []; collect(pg, logs)
        pg.goto(BASE + "?tier=mid&gov=0"); wait_ready(pg); pg.wait_for_timeout(1500)
        info = pg.evaluate("({mode: __F.mode, tier: __F.tier, canvas: [document.querySelector('canvas.scene').width, document.querySelector('canvas.scene').height]})")
        ok(f"{w}×{h}: tryb filmowy, poziom jakości", info["mode"] == "film", info)
        pg.screenshot(path=str(OUT / f"tel-{w}-1-start.jpg"), type="jpeg", quality=80)
        cdp = ctx.new_cdp_session(pg)
        def swipe(y0, y1, steps=12):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": w // 2, "y": y0}]})
            for i in range(1, steps + 1):
                cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": w // 2, "y": y0 + (y1 - y0) * i / steps}]}); pg.wait_for_timeout(16)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        # palec w górę → animacja do przodu; palec w dół → wstecz
        for _ in range(3): swipe(int(h * 0.82), int(h * 0.18))
        pg.wait_for_timeout(1200); settle(pg); fw = p_now(pg)
        swipe(int(h * 0.25), int(h * 0.75)); pg.wait_for_timeout(1200); settle(pg); bw = p_now(pg)
        ok(f"{w}×{h}: gest palca do przodu i wstecz", fw["p"] > 0.08 and bw["p"] < fw["p"], {"po_gestach_w_górę": fw, "po_geście_w_dół": bw})
        a1 = p_now(pg); pg.wait_for_timeout(600); a2 = p_now(pg)
        ok(f"{w}×{h}: po zatrzymaniu palca ruch ustaje", a1["p"] == a2["p"], {"t0": a1["p"], "t+600ms": a2["p"]})
        for name, p in [("2-mury", 0.30), ("3-dach", 0.58), ("4-okna", 0.72), ("5-final", 0.93)]:
            scroll_to_p(pg, p); pg.wait_for_timeout(600)
            pg.screenshot(path=str(OUT / f"tel-{w}-{name}.jpg"), type="jpeg", quality=80)
        # dom w kadrze w każdej fazie (rzut środka i narożników na ekran)
        inframe = {}
        for p in (0.16, 0.3, 0.46, 0.58, 0.72, 0.83, 0.93):
            pr = [pg.evaluate("([v,p]) => __F.scene.project(v[0], v[1], v[2], p)", [v, p]) for v in ([0, 3, 0], [-6.15, 0.3, 4.4], [6.15, 0.3, 4.4], [-6.45, 7.4, 0], [6.45, 7.4, 0])]
            inframe[p] = all(0 <= q["x"] <= 1 and 0 <= q["y"] <= 0.62 for q in pr) if p < 0.96 else (0 <= pr[0]["x"] <= 1)
        scroll_to_p(pg, 0.5)
        ok(f"{w}×{h}: cały dom nad napisami (górne 62% ekranu) w fazach 2–8", all(inframe.values()), inframe)
        # zmiana wysokości widoku (pasek adresu Safari/Chrome)
        before = pg.evaluate("document.querySelector('canvas.scene').height")
        pg.set_viewport_size({"width": w, "height": h - 84}); pg.wait_for_timeout(800)
        after = pg.evaluate("({c: document.querySelector('canvas.scene').height, s: document.querySelector('.stage').clientHeight, p: __F.p})")
        ok(f"{w}×{h}: zmiana wysokości widoku przelicza scenę", after["c"] != before and abs(after["p"] - 0.5) < 0.08, {"przed": before, "po": after})
        pg.set_viewport_size({"width": w, "height": h}); pg.wait_for_timeout(500)
        ok(f"{w}×{h}: brak poziomego przewijania", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        ok(f"{w}×{h}: brak błędów konsoli", not [l for l in logs if l.startswith(("error", "pageerror"))], logs[:6])
        ctx.close()

    # automatyczny dobór jakości w tym środowisku (2 rdzenie CPU)
    ctx = browser.new_context(viewport={"width": 1280, "height": 720}); pg = ctx.new_page()
    pg.goto(BASE); wait_ready(pg)
    R["automatyczny_poziom_w_srodowisku_testowym"] = pg.evaluate("({tier: __F.tier, rdzenie: navigator.hardwareConcurrency, pamiec_GB: navigator.deviceMemory})")
    ctx.close()

    # ------------------------------------------------------------------ wersja statyczna
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    pg = ctx.new_page(); logs = []; collect(pg, logs)
    pg.goto(BASE); wait_ready(pg); pg.wait_for_timeout(800)
    s = pg.evaluate("({mode: __F.mode, reason: __F.reason, film: document.getElementById('film').offsetHeight, play: !document.querySelector('[data-play]').hidden, poster: document.querySelector('.poster img').currentSrc})")
    ok("ograniczony ruch: kadr statyczny bez długiego przewijania", s["mode"] == "static" and s["film"] < 1000 and s["play"] and "final" in s["poster"], s)
    pg.screenshot(path=str(OUT / "statyczna-ograniczony-ruch.jpg"), type="jpeg", quality=80)
    ctx.close()
    nb = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--disable-3d-apis", "--disable-webgl"])
    pg = nb.new_page(viewport={"width": 390, "height": 844}); logs = []; collect(pg, logs)
    pg.goto(BASE); wait_ready(pg); pg.wait_for_timeout(800)
    s = pg.evaluate("({mode: __F.mode, reason: __F.reason, play: !document.querySelector('[data-play]').hidden, poster: document.querySelector('.poster img').currentSrc})")
    ok("brak WebGL: kadr statyczny", s["mode"] == "static" and s["reason"] == "webgl" and not s["play"] and "final" in s["poster"], s)
    pg.screenshot(path=str(OUT / "statyczna-bez-webgl-390.jpg"), type="jpeg", quality=80)
    ok("brak WebGL: brak błędów konsoli", not [l for l in logs if l.startswith(("error", "pageerror"))], logs[:6])
    nb.close()
    browser.close()

R["problemy"] = problems
(OUT / "wyniki.json").write_text(json.dumps(R, ensure_ascii=False, indent=1))
print("\nPROBLEMY:", problems or "brak")
