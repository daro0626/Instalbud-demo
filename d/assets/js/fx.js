/* Wersja D — przewijanie jako ruch kamery między ujęciami (skład → oferta → budowa → efekt). */
(() => {
  const cam = document.querySelector('[data-cam]');
  if (!cam) return;
  const shots = [...cam.querySelectorAll('[data-shot]')];
  const imgs = shots.map(s => s.querySelector('img'));
  const scns = [...document.querySelectorAll('[data-scn]')];
  const chaps = [...document.querySelectorAll('[data-chap]')];
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const SH = [0.05, 0.76, 0.62, 0.5];           // przyciemnienie tła pod treścią każdej sceny
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = t => t * t * (3 - 2 * t);
  let queued = false, active = -1;

  // obrazy kolejnych ujęć ładujemy zawczasu, żeby obrót nie trafił na pusty kadr
  addEventListener('load', () => imgs.forEach(i => { if (i && i.loading === 'lazy') i.loading = 'eager'; }), { once: true });

  function frame() {
    queued = false;
    const vh = innerHeight, narrow = innerWidth < 640, still = RM.matches;
    let pos = 0;
    for (let i = 1; i < scns.length; i++) {
      const top = scns[i].getBoundingClientRect().top;
      pos += smooth(clamp((vh * 0.96 - top) / (vh * 0.8)));
    }
    const k = Math.min(Math.floor(pos), scns.length - 1), f = pos - k;
    const ANG = narrow ? 16 : 32, SHIFT = narrow ? 14 : 24, DEPTH = narrow ? 120 : 280;
    shots.forEach((el, i) => {
      const o = i - pos, a = Math.abs(o);
      if (a >= 1) { el.style.visibility = 'hidden'; return; }
      el.style.visibility = 'visible';
      el.style.zIndex = o > 0 ? 2 : 1;
      if (still) { el.style.transform = 'none'; el.style.opacity = String(1 - a); el.style.setProperty('--dk', '0'); return; }
      // obrót jak kamera skręcająca w stronę kolejnego miejsca
      el.style.transform = `translate3d(${(o * SHIFT).toFixed(2)}%,0,${(-a * DEPTH).toFixed(1)}px) rotateY(${(-o * ANG).toFixed(2)}deg) scale(${(1 + a * 0.1).toFixed(3)})`;
      el.style.opacity = o > 0 ? String(clamp(1 - (a - 0.15) / 0.6)) : String(clamp(1 - (a - 0.45) / 0.55));
      el.style.setProperty('--dk', (a * 0.8).toFixed(3));
    });
    // powolny najazd w obrębie aktywnej sceny
    if (!still && imgs[k]) {
      const r = scns[k].getBoundingClientRect();
      const q = clamp(-r.top / Math.max(1, r.height - vh));
      imgs[k].style.transform = `scale(${(1 + q * 0.06).toFixed(4)}) translateY(${(-q * 1.5).toFixed(3)}%)`;
    }
    const sh = SH[k] + (SH[Math.min(k + 1, SH.length - 1)] - SH[k]) * f;
    cam.style.setProperty('--sh', sh.toFixed(3));
    cam.style.setProperty('--seam', f.toFixed(3));
    cam.style.setProperty('--seam-o', still ? '0' : Math.sin(Math.PI * f).toFixed(3));
    const now = Math.min(Math.round(pos), scns.length - 1);
    if (now !== active) { active = now; chaps.forEach((c, i) => c.classList.toggle('on', i === now)); }
  }
  const req = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);
  const motionChange = () => {
    if (RM.matches) imgs.forEach(img => { img.style.transform = ''; });
    req();
  };
  if (RM.addEventListener) RM.addEventListener('change', motionChange);
  else RM.addListener(motionChange);
  frame();
})();
