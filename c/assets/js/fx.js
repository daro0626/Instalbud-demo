/* Wersja C — gwiazdy, światło za kursorem, interaktywna scena kategorii, poświata kart. */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer:fine)');

  /* gwiazdy */
  const cv = document.querySelector('[data-stars]');
  if (cv) {
    const ctx = cv.getContext('2d'); let W, H, S = [], raf = 0, px = 0, py = 0, visible = false;
    const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); S = Array.from({ length: Math.round(W * H / 5200) }, () => ({ x: Math.random() * W, y: Math.random() * H * .75, r: Math.random() * 1.3 + .2, p: Math.random() * 6.28, s: .4 + Math.random() * 1.4, z: Math.random() })); draw(0); };
    const draw = t => { ctx.clearRect(0, 0, W, H); for (const s of S) { const a = .35 + .65 * Math.abs(Math.sin(s.p + t * .001 * s.s)); ctx.globalAlpha = a; ctx.fillStyle = s.z > .85 ? '#FFE3A8' : '#DCE6FF'; ctx.beginPath(); ctx.arc(s.x + px * s.z * 14, s.y + py * s.z * 10, s.r, 0, 6.29); ctx.fill(); } ctx.globalAlpha = 1; };
    const loop = t => {
      raf=0;
      if(reduce.matches || !visible)return;
      draw(t);
      raf=requestAnimationFrame(loop);
    };
    new ResizeObserver(size).observe(cv);
    const syncStars=()=>{
      if(visible && !reduce.matches){
        if(!raf)raf=requestAnimationFrame(loop);
      }else{
        cancelAnimationFrame(raf);
        raf=0;
        if(reduce.matches && W)draw(0);
      }
    };
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;syncStars();}).observe(cv);
    reduce.addEventListener('change',syncStars);
    addEventListener('pointermove', e => { if(reduce.matches)return; px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; }, { passive: true });
  }

  /* światło podążające za kursorem w hero */
  const hero = document.querySelector('[data-scene-wrap]');
  if (hero && fine.matches) hero.addEventListener('pointermove', e => { if(reduce.matches)return; const r = hero.getBoundingClientRect(); hero.style.setProperty('--sx', `${e.clientX - r.left}px`); hero.style.setProperty('--sy', `${e.clientY - r.top}px`); });

  /* scena: kategoria ↔ element domu lub materiał na działce */
  const fig = document.querySelector('[data-scene]');
  if (fig) {
    const links = [...document.querySelectorAll('[data-sc-list] a')], parts = [...fig.querySelectorAll('.part')], tip = fig.querySelector('[data-tip]');
    const info = Object.fromEntries(links.map(a => [a.dataset.hl, { name: a.textContent.replace('→', '').trim(), href: a.getAttribute('href') }]));
    const DESC = { 'materialy-budowlane': 'Na działce: paleta materiałów ściennych.', dachy: 'Pokrycie, okno dachowe i osprzęt.', elewacje: 'Ocieplenie i tynk na ścianach.', 'okna-i-drzwi': 'Okna i drzwi wejściowe.', panele: 'Paczki paneli czekają na wykończenie.', farby: 'Farby i lakiery do wnętrz i na zewnątrz.', chemia: 'Zaprawy, kleje i masy w workach i wiadrach.', 'narzedzia-budowlane': 'Poziomica, kielnia i inne narzędzia.' };
    let auto = 0, idx = 0, user = false, inView = false;
    const hl = id => {
      if (!id) { fig.removeAttribute('data-hl'); parts.forEach(p => p.classList.remove('on')); links.forEach(a => a.classList.remove('on')); tip.classList.remove('on'); return; }
      fig.dataset.hl = id; parts.forEach(p => p.classList.toggle('on', p.dataset.part === id)); links.forEach(a => a.classList.toggle('on', a.dataset.hl === id));
      tip.innerHTML = `<b>${info[id].name}</b>${DESC[id] || ''}`; tip.classList.add('on');
    };
    const pauseAuto = () => { clearInterval(auto); auto = 0; };
    const stopAuto = () => { user = true; pauseAuto(); };
    links.forEach(a => { a.addEventListener('pointerenter', () => { stopAuto(); hl(a.dataset.hl); }); a.addEventListener('focus', () => { stopAuto(); hl(a.dataset.hl); }); });
    document.querySelector('[data-sc-list]').addEventListener('pointerleave', () => hl(null));
    parts.forEach(p => {
      p.addEventListener('pointerenter', () => { stopAuto(); hl(p.dataset.part); });
      p.addEventListener('pointerleave', () => hl(null));
      p.addEventListener('click', () => { const i = info[p.dataset.part]; if (i) location.href = i.href; });
    });
    const updateAuto = () => {
      if (!inView || reduce.matches || user) {
        pauseAuto();
        if (!user) hl(null);
        return;
      }
      if (!auto) auto = setInterval(() => {
        if (document.hidden) return;
        hl(links[idx % links.length].dataset.hl);
        idx++;
      }, 2200);
    };
    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; updateAuto(); }).observe(fig);
    if (reduce.addEventListener) reduce.addEventListener('change', updateAuto);
  }

  /* poświata kart za kursorem */
  if (fine.matches && !reduce.matches) document.querySelectorAll('.cat a,.svc a,.form,.card-cta').forEach(el => el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`); }));
}
