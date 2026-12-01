/*
  Animowane tło planera — osobny moduł (wzorzec: podłoga w wariancie D).
  Scena to sekwencja klatek renderowanych w Blenderze, przewijana jak film:
  postęp wynika z przewijania sekcji planera oraz z etapu pracy z formularzem
  (wymiary → panele, listwy → listwy, wynik → gotowe wnętrze). Postęp z formularza
  tylko rośnie, więc ruch suwaka nie odtwarza całej animacji od początku.
  Moduł nie zmienia formularza, obliczeń ani PDF — jedynie nasłuchuje zdarzeń.
  Wersje uproszczone: prefers-reduced-motion → jedna statyczna klatka;
  oszczędzanie danych / słabe urządzenie → cztery klatki etapów z przenikaniem;
  błąd ładowania → warstwa znika i strona wygląda jak bez sceny.
*/
const SCENES = {
  'podloga-d': {
    base: '../assets/sceny/podloga-d/',
    frames: 48,
    formats: { wide: { w: 1280, h: 720 }, tall: { w: 608, h: 1080 } },
    still: 47,
    lite: [4, 18, 33, 47],
    // etapy: próg postępu, od którego etap jest aktywny
    stages: [
      { at: 0.0, label: 'Podkład' },
      { at: 0.1, label: 'Układanie paneli' },
      { at: 0.56, label: 'Listwy' },
      { at: 0.7, label: 'Gotowe wnętrze' },
    ],
    // minimalny postęp po pracy z danym polem formularza (data-param)
    params: { heated: 0.1, damp: 0.1, product: 0.42, method: 0.42, length: 0.42, width: 0.42, area: 0.42, direction: 0.42, packageMode: 0.5, doors: 0.68, skirting: 0.68 },
    done: 1.0,
  },
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const RM = matchMedia('(prefers-reduced-motion: reduce)');

function lowPower() {
  const c = navigator.connection;
  return Boolean((c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) || (navigator.deviceMemory && navigator.deviceMemory <= 2));
}

function mount(layer) {
  const cfg = SCENES[layer.dataset.plannerScene];
  const host = layer.closest('section');
  if (!cfg || !host) return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  layer.prepend(canvas);
  host.classList.add('pscene-host');

  // pasek etapów (dekoracyjny opis tego, co pokazuje tło)
  const steps = document.createElement('div');
  steps.className = 'pscene-steps'; steps.setAttribute('aria-hidden', 'true');
  steps.innerHTML = `<span class="pscene-tag">Wizualizacja poglądowa</span><ol>${cfg.stages.map((s, i) => `<li data-step="${i}"><span>${String(i + 1).padStart(2, '0')}</span>${s.label}</li>`).join('')}</ol><i class="pscene-bar"><b></b></i>`;
  const wrap = host.querySelector('.wrap');
  wrap && wrap.prepend(steps);
  const bar = steps.querySelector('.pscene-bar b');
  const items = [...steps.querySelectorAll('li')];

  let mode = 'full', fmt = null, imgs = [], list = [], failed = 0;
  let cur = 0, target = 0, floor = 0, raf = 0, visible = false, drawn = -1, lastT = 0;

  const frameList = () => mode === 'still' ? [cfg.still] : mode === 'lite' ? cfg.lite : [...Array(cfg.frames).keys()];
  const src = i => `${cfg.base}${fmt}-${String(i).padStart(2, '0')}.webp`;

  function pickMode() {
    mode = RM.matches ? 'still' : lowPower() ? 'lite' : 'full';
    layer.dataset.mode = mode;
  }

  function load() {
    const r = layer.getBoundingClientRect();
    const want = (r.width / Math.max(1, r.height)) < 0.9 ? 'tall' : 'wide';
    if (want === fmt && list.length) return;
    fmt = want; list = frameList(); imgs = new Array(list.length).fill(null); failed = 0; drawn = -1;
    // kolejność: klatka startowa, etapy, potem reszta co 4 i wypełnienie
    const order = [...new Set([0, ...[0, 4, 8].flatMap(s => list.map((_, i) => i).filter(i => i % 12 === s)), ...list.map((_, i) => i)])];
    let active = 0;
    const next = () => {
      if (!order.length) return;
      const i = order.shift(); active++;
      const im = new Image(); im.decoding = 'async'; im.src = src(list[i]);
      im.decode().then(() => { imgs[i] = im; if (list[i] === list[0] || drawn < 0) layer.classList.add('is-ready'); request(true); })
        .catch(() => { failed++; if (failed > list.length / 3) layer.classList.add('is-off'); })
        .finally(() => { active--; next(); });
    };
    for (let k = 0; k < 3; k++) next();
  }

  function resize() {
    const r = layer.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
    drawn = -1; load(); request(true);
  }

  function nearest(i, dir) { for (let k = i; k >= 0 && k < imgs.length; k += dir) if (imgs[k]) return k; return -1; }

  function cover(im, alpha) {
    const cw = canvas.width, ch = canvas.height, s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.globalAlpha = alpha; ctx.drawImage(im, (cw - w) / 2, (ch - h) * 0.55, w, h);
  }

  function draw(p) {
    const pos = mode === 'still' ? 0 : p * (list.length - 1);
    let a = Math.floor(pos), f = pos - a;
    let ia = nearest(a, -1), ib = nearest(Math.min(a + 1, list.length - 1), 1);
    if (ia < 0) ia = ib; if (ib < 0) { ib = ia; f = 0; }
    if (ia < 0) return;
    const key = ia * 1000 + ib + Math.round(f * 64) / 64;
    if (key === drawn) return; drawn = key;
    if (ib !== ia) f = clamp((pos - ia) / (ib - ia));
    cover(imgs[ia], 1); if (ib !== ia && f > 0.004) cover(imgs[ib], f);
    ctx.globalAlpha = 1;
  }

  function scrollProgress() {
    const r = host.getBoundingClientRect(), vh = innerHeight;
    return clamp((vh * 0.75 - r.top) / Math.max(1, r.height - vh * 0.35));
  }

  function ui(p) {
    let s = 0; cfg.stages.forEach((st, i) => { if (p >= st.at) s = i; });
    items.forEach((li, i) => { li.classList.toggle('on', i === s); li.classList.toggle('done', i < s); });
    bar.style.transform = `scaleX(${p.toFixed(3)})`;
  }

  function tick(t) {
    raf = 0;
    const dt = Math.min(0.1, lastT ? (t - lastT) / 1000 : 0.016); lastT = t;
    target = Math.max(scrollProgress(), floor);
    if (mode === 'still') cur = target;
    else cur += (target - cur) * (1 - Math.exp(-dt * 5));
    if (Math.abs(target - cur) < 0.0008) cur = target;
    draw(mode === 'still' ? 0 : cur); ui(cur);
    if (visible && cur !== target) request();
    else lastT = 0;
  }
  function request(force) { if (force) drawn = -1; if (!raf && visible) raf = requestAnimationFrame(tick); }

  // etapy pracy z formularzem
  const form = host.querySelector('.planner');
  const bump = v => { if (v > floor) { floor = v; request(); } };
  form && form.addEventListener('input', e => { const k = e.target.closest('[data-param]')?.dataset.param; if (k && cfg.params[k] != null) bump(cfg.params[k]); }, { passive: true });
  form && form.addEventListener('change', e => { const k = e.target.closest('[data-param]')?.dataset.param; if (k && cfg.params[k] != null) bump(cfg.params[k]); }, { passive: true });
  form && form.addEventListener('click', e => { if (e.target.closest('.planner-total .btn, .planner-export')) bump(cfg.done); }, { passive: true });
  const total = () => host.querySelector('.planner-total');
  const seenTotal = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > 0.6) bump(0.9); }), { threshold: [0, 0.6, 1] });
  const watchTotal = () => { const t = total(); if (t) { seenTotal.disconnect(); seenTotal.observe(t); } };
  form && new MutationObserver(watchTotal).observe(form, { childList: true, subtree: true });
  watchTotal();

  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; if (visible) { load(); request(true); } }), { rootMargin: '600px 0px' }).observe(host);
  addEventListener('scroll', () => request(), { passive: true });
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
  RM.addEventListener?.('change', () => { pickMode(); list = []; resize(); });
  pickMode(); resize();
}

document.querySelectorAll('[data-planner-scene]').forEach(mount);
