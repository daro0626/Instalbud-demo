/* Wersja B — kinetyczny tytuł, bloczki układające się w dom, przechylane karty. */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  /* rotujące słowo w tytule */
  const rot = document.querySelector('[data-rot]');
  if (rot) {
    const words = ['Ściany.', 'Dachy.', 'Elewacje.', 'Okna.', 'Drzwi.', 'Podłogi.', 'Farby.', 'Chemia.', 'Narzędzia.'];
    let i = 0;
    setInterval(() => {
      if (document.hidden || reduce.matches) return;
      const cur = rot.querySelector('.rot-w'); cur.classList.add('out');
      setTimeout(() => { i = (i + 1) % words.length; const n = document.createElement('span'); n.className = 'rot-w'; n.textContent = words[i]; rot.replaceChildren(n); }, 330);
    }, 2200);
  }

  /* bloczki: mur rośnie, spada dach, zapalają się okna — pętla */
  const cv = document.querySelector('[data-blocks]');
  if (cv) {
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, raf = 0, t0 = 0, visible = true;
    const COLS = 7, ROWS = 7, BR = [], easeBack = t => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, easeOut = t => 1 - Math.pow(1 - t, 3);
    const shades = ['#E7EAF0', '#DDE2EA', '#EEF0F4', '#E2E6ED'];
    for (let r = 0; r < ROWS; r++) {
      const off = r % 2 ? .5 : 0;
      for (let c = -off; c < COLS; c += 1) { const x0 = Math.max(0, c), x1 = Math.min(COLS, c + 1); if (x1 - x0 < .2) continue; BR.push({ r, x0, x1, col: (r * 7 + Math.round(c * 2)) % 11 === 3 ? '#D7262F' : shades[(r + Math.round(c * 2)) % 4] }); }
    }
    const WINDOWS = [[1, 2, 2, 4], [4.5, 2, 5.5, 4], [3, 0, 4, 3.2]]; // [x0,yRow0,x1,yRow1] w jednostkach muru
    const T_BRICK = 55, T_FALL = 520, T_ROOF = 750, T_WIN = 500, T_HOLD = 2600, T_FADE = 600;
    const total = BR.length * T_BRICK + T_FALL + 200 + T_ROOF + 300 + T_WIN + T_HOLD + T_FADE;
    const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    const rr = (x, y, w, h, rad) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, rad) : ctx.rect(x, y, w, h); };
    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      const bw = Math.min(W * .72 / COLS, H * .145), bh = bw * .46, X0 = (W - bw * COLS) / 2, GY = H * .9;
      const fade = t > total - T_FADE ? 1 - (t - (total - T_FADE)) / T_FADE : 1;
      ctx.globalAlpha = fade;
      // grunt i cień
      ctx.fillStyle = '#F3F4F7'; ctx.fillRect(0, GY, W, H - GY);
      ctx.fillStyle = 'rgba(14,18,32,.08)'; ctx.beginPath(); ctx.ellipse(W / 2, GY + 6, bw * COLS * .58, 10, 0, 0, Math.PI * 2); ctx.fill();
      // bloczki
      BR.forEach((b, i) => {
        const st = i * T_BRICK, p = Math.min(1, Math.max(0, (t - st) / T_FALL)); if (p <= 0) return;
        const ty = GY - (b.r + 1) * bh, y = -bh * 2 + (ty + bh * 2) * easeBack(p);
        const x = X0 + b.x0 * bw;
        rr(x + 1.5, y + 1.5, (b.x1 - b.x0) * bw - 3, bh - 3, 3); ctx.fillStyle = b.col; ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x + 3, y + 3, (b.x1 - b.x0) * bw - 6, 3);
      });
      // dach
      const tRoof = BR.length * T_BRICK + T_FALL + 200, pr = Math.min(1, Math.max(0, (t - tRoof) / T_ROOF));
      if (pr > 0) {
        const top = GY - ROWS * bh, ov = bw * .45, rh = bw * COLS * .38, dy = (1 - easeOut(pr)) * -H * .6;
        ctx.fillStyle = '#14213D'; ctx.beginPath(); ctx.moveTo(X0 - ov, top + dy); ctx.lineTo(W / 2, top - rh + dy); ctx.lineTo(X0 + bw * COLS + ov, top + dy); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2;
        for (let k = 1; k < 9; k++) { const f = k / 9; ctx.beginPath(); ctx.moveTo(W / 2, top - rh + dy); ctx.lineTo(X0 - ov + (bw * COLS + 2 * ov) * f, top + dy); ctx.stroke(); }
        ctx.fillStyle = '#D7262F'; ctx.fillRect(X0 - ov, top + dy - 2, bw * COLS + 2 * ov, 6);
      }
      // okna i drzwi
      const tWin = tRoof + T_ROOF + 300, pw = Math.min(1, Math.max(0, (t - tWin) / T_WIN));
      if (pw > 0) WINDOWS.forEach(([a, r0, b, r1], k) => {
        const s = easeBack(Math.min(1, Math.max(0, pw * 1.6 - k * .25)));
        const x = X0 + a * bw, w = (b - a) * bw, y1 = GY - r0 * bh, y2 = GY - r1 * bh, h = y1 - y2;
        ctx.save(); ctx.translate(x + w / 2, y2 + h / 2); ctx.scale(s, s);
        ctx.fillStyle = '#14213D'; ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.fillStyle = k === 2 ? '#7E5835' : '#FFD27A'; ctx.fillRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - (k === 2 ? 5 : 10));
        if (k !== 2) { ctx.fillStyle = '#14213D'; ctx.fillRect(-2, -h / 2 + 5, 4, h - 10); }
        ctx.restore();
      });
      ctx.globalAlpha = 1;
    }
    const loop = now => { if (!t0) t0 = now; const t = (now - t0) % total; draw(t); raf = requestAnimationFrame(loop); };
    const start = () => { if (!raf && visible && !document.hidden && !reduce.matches) raf = requestAnimationFrame(loop); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    new ResizeObserver(() => { size(); if (reduce.matches) draw(total - T_FADE - 10); }).observe(cv);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(cv);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    const motionChange = () => {
      if (reduce.matches) { stop(); draw(total - T_FADE - 10); }
      else start();
    };
    if (reduce.addEventListener) reduce.addEventListener('change', motionChange);
    size();
    motionChange();
  }

  /* przechylanie kart kategorii za kursorem */
  if (!reduce.matches && matchMedia('(pointer:fine)').matches) {
    document.querySelectorAll('.cat a').forEach(a => {
      a.addEventListener('pointermove', e => { const r = a.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; a.style.setProperty('--ry', `${x * 8}deg`); a.style.setProperty('--rx', `${-y * 8}deg`); });
      a.addEventListener('pointerleave', () => { a.style.setProperty('--ry', '0deg'); a.style.setProperty('--rx', '0deg'); });
    });
  }
}
