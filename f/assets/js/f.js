// Wariant F — sterowanie sceną przewijaniem strony (bez przechwytywania scrolla).
const PH = [0, 0.10, 0.22, 0.38, 0.52, 0.64, 0.76, 0.88, 1.0];
const TITLES = ['Działka i projekt', 'Bryła w przestrzeni', 'Ściany rosną warstwami', 'Mury i więźba dachowa', 'Pokrycie dachowe', 'Stolarka okienna i drzwiowa', 'Ocieplenie i elewacja', 'Gotowy dom'];
const CATS = [[], [], [], ['dach'], ['dach'], ['okna', 'drzwi'], ['elewacja'], ['okna', 'drzwi', 'dach', 'elewacja']];

const root = document.documentElement;
const film = document.getElementById('film');
const stage = film.querySelector('.stage');
const canvas = stage.querySelector('canvas.scene');
const caps = [...stage.querySelectorAll('.cap')];
const steps = [...stage.querySelectorAll('[data-go]')];
const cats = [...stage.querySelectorAll('[data-cat]')];
const live = stage.querySelector('[data-live]');
const bar = stage.querySelector('.bar span');
const q = new URLSearchParams(location.search);
const forced = q.has('p') ? Math.min(1, Math.max(0, parseFloat(q.get('p')) || 0)) : null;
if (q.get('ui') === '0') root.classList.add('no-ui');

const clamp01 = v => Math.min(1, Math.max(0, v));
const phaseOf = p => { let i = 0; while (i < 7 && p >= PH[i + 1] - 1e-6) i++; return i; };
const state = { mode: 'init', tier: null, p: 0, target: 0, phase: -1, frames: 0, quality: 1, reason: null, scene: null, error: null };
window.__F = state;

function scrollRange() {
  const top = film.getBoundingClientRect().top + scrollY;
  return { top, len: Math.max(1, film.offsetHeight - stage.offsetHeight) };
}
function progressFromScroll() {
  if (forced !== null) return forced;
  const { top, len } = scrollRange();
  return clamp01((scrollY - top) / len);
}

let liveTimer = 0, announced = -1;
function ui(p) {
  root.style.setProperty('--p', p.toFixed(4));
  const i = phaseOf(p);
  if (bar) bar.style.transform = `scaleX(${p})`;
  root.classList.toggle('past-film', film.getBoundingClientRect().bottom < innerHeight * 0.6);
  if (i === state.phase) return;
  state.phase = i;
  root.dataset.phase = i;
  caps.forEach(c => c.classList.toggle('on', +c.dataset.i === i));
  steps.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('done', k < i); });
  cats.forEach(c => c.classList.toggle('on', CATS[i].includes(c.dataset.cat)));
  clearTimeout(liveTimer);
  if (announced !== -1 || i !== 0) liveTimer = setTimeout(() => { live.textContent = `Etap ${i + 1} z 8: ${TITLES[i]}`; announced = i; }, 700);
  else announced = 0;
}

// przyciski etapów: przewinięcie do środka etapu (działa też z klawiatury)
steps.forEach((b, i) => b.addEventListener('click', () => {
  const { top, len } = scrollRange();
  const p = i === 7 ? 0.985 : i === 0 ? 0 : (PH[i] + PH[i + 1]) / 2;
  scrollTo({ top: top + p * len, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}));

/* ------------------------------------------------------------------ wersja statyczna */
function goStatic(reason) {
  state.mode = 'static'; state.reason = reason;
  root.classList.remove('is-film', 'scene-ready'); root.classList.add('is-static');
  root.dataset.phase = 0;
  const pic = stage.querySelector('.poster');
  pic.querySelectorAll('[data-final]').forEach(el => { if (el.tagName === 'IMG') el.src = el.dataset.final; else el.srcset = el.dataset.final; });
  const why = stage.querySelector('[data-why]'), play = stage.querySelector('[data-play]');
  why.textContent = {
    ruch: 'Wyświetlamy kadr statyczny, ponieważ urządzenie ma włączone ograniczenie ruchu.',
    webgl: 'Ta przeglądarka nie obsługuje grafiki 3D (WebGL) — wyświetlamy kadr statyczny.',
    urzadzenie: 'Wyświetlamy kadr statyczny, aby oszczędzić transfer i baterię.',
    blad: 'Nie udało się uruchomić animacji — wyświetlamy kadr statyczny.',
  }[reason] || '';
  play.hidden = !(reason === 'ruch' || reason === 'urzadzenie');
  play.onclick = () => { try { sessionStorage.setItem('f-anim', '1'); } catch {} location.reload(); };
}

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
function pickTier() {
  const t = q.get('tier'); if (t) return t;
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (mem <= 2 || cores <= 2) return 'low';
  if (coarse || mem <= 4 || cores <= 4) return 'mid';
  return 'high';
}

/* ------------------------------------------------------------------ animacja */
async function start() {
  let allow = false; try { allow = sessionStorage.getItem('f-anim') === '1'; } catch {}
  if (q.get('static') === '1') return goStatic('ruch');
  if (!webglOK()) return goStatic('webgl');
  if (!allow && forced === null && matchMedia('(prefers-reduced-motion: reduce)').matches) return goStatic('ruch');
  if (!allow && forced === null && navigator.connection?.saveData) return goStatic('urzadzenie');

  state.tier = pickTier();
  root.classList.add('is-film');
  state.target = state.p = progressFromScroll();
  ui(state.p);
  let mod;
  try { mod = await import('./scena-f.js'); }
  catch (e) { state.error = String(e); return goStatic('blad'); }
  let S;
  try { S = await mod.createScene(canvas, { tier: state.tier }); }
  catch (e) { state.error = String(e); return goStatic('blad'); }
  state.scene = S; state.mode = 'film';
  const dprCap = state.tier === 'high' ? 1.75 : state.tier === 'mid' ? 1.5 : 1;

  let running = false, dirty = true, last = 0, visible = true, slow = 0, slowFrames = 0;
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    const dpr = Math.max(0.6, Math.min(devicePixelRatio || 1, dprCap) * state.quality);
    S.resize(w, h, dpr); dirty = true; kick();
  };
  const frame = t => {
    const dt = last ? Math.min(100, t - last) : 16; last = t;
    if (forced === null) state.target = progressFromScroll();
    const d = state.target - state.p;
    // krótkie wygładzanie; po zatrzymaniu przewijania ruch wygasa w ok. 0,3 s
    state.p = Math.abs(d) < 0.0003 ? state.target : state.p + d * (1 - Math.exp(-dt / 90));
    const moving = state.p !== state.target;
    if (visible) { S.render(state.p); state.frames++; }
    ui(state.p);
    if (state.frames === 1) requestAnimationFrame(() => root.classList.add('scene-ready'));
    // prosty regulator rozdzielczości: długie klatki podczas ruchu → niższa rozdzielczość
    if (moving && dt > 0 && q.get('gov') !== '0') { slow += dt; slowFrames++; if (slowFrames >= 30) { const avg = slow / slowFrames; slow = slowFrames = 0; if (avg > 42 && state.quality > 0.56) { state.quality *= 0.8; size(); } } }
    dirty = false;
    if (moving) requestAnimationFrame(frame); else { running = false; last = 0; }
  };
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
  state.kick = kick;
  state.show = p => { state.p = state.target = p; S.render(p); ui(p); };
  addEventListener('scroll', () => { state.target = progressFromScroll(); kick(); }, { passive: true });
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { dirty = true; kick(); } }).observe(stage);
  canvas.addEventListener('webglcontextlost', ev => { ev.preventDefault(); goStatic('blad'); });
  size();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
