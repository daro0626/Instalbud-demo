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
  pic.querySelectorAll('[data-final]').forEach(el => {
    if (el instanceof HTMLImageElement) {
      el.alt = el.dataset.finalAlt;
      el.src = el.dataset.final;
    } else {
      el.srcset = el.dataset.final;
    }
  });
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
  try {
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) return false;
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
function pickTier() {
  const t = q.get('tier'); if (['low', 'mid', 'high'].includes(t)) return t;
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
  if (!allow && forced === null && matchMedia('(prefers-reduced-motion: reduce)').matches) return goStatic('ruch');
  if (!allow && forced === null && navigator.connection?.saveData) return goStatic('urzadzenie');

  if (!webglOK()) return goStatic('webgl');

  state.tier = pickTier();
  root.classList.add('is-film');
  state.target = state.p = progressFromScroll();
  ui(state.p);
  let mod;
  try { mod = await import('./scena-f.js?v=1.2'); }
  catch (e) { state.error = String(e); return goStatic('blad'); }
  let S;
  try { S = await mod.createScene(canvas, { tier: state.tier }); }
  catch (e) { state.error = String(e); return goStatic('blad'); }
  state.scene = S; state.mode = 'film';
  const dprCap = state.tier === 'high' ? 1.75 : state.tier === 'mid' ? 1.5 : 1;

  const controller = new AbortController();
  let pending = 0, dirty = true, last = 0, visible = true, slow = 0, slowFrames = 0;
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    const pixels = state.tier === 'high' ? 3200000 : state.tier === 'mid' ? 1050000 : 680000;
    const cap = Math.sqrt(pixels / Math.max(1, w * h));
    const dpr = Math.max(0.5, Math.min(devicePixelRatio || 1, dprCap, cap) * state.quality);
    S.resize(w, h, dpr); dirty = true; kick();
  };
  const frame = time => {
    pending = 0;
    const elapsed = last ? Math.max(1, time - last) : 16;
    last = time;
    state.target = progressFromScroll();
    const previous = state.p;
    const distance = state.target - previous;
    state.p = !visible || Math.abs(distance) < 0.0003
      ? state.target : previous + distance * (1 - Math.exp(-elapsed / 90));
    const moving = state.p !== state.target;

    if (visible && (dirty || previous !== state.p || state.frames === 0)) {
      dirty = false;
      S.render(state.p);
      if (++state.frames === 1) root.classList.add('scene-ready');
      if (moving && q.get('gov') !== '0') {
        slow += elapsed;
        if (++slowFrames === 12) {
          const average = slow / slowFrames;
          slow = slowFrames = 0;
          if (average > 42 && state.quality > .57) {
            state.quality *= .8;
            size();
          }
        }
      }
    }
    ui(state.p);
    if (moving) kick();
    else last = 0;
  };
  function kick() {
    if (!pending) pending = requestAnimationFrame(frame);
  }
  state.kick = kick;
  state.show = p => { state.p = state.target = clamp01(p); S.render(state.p); ui(state.p); };
  addEventListener('scroll', kick, { passive: true, signal: controller.signal });
  const resizeObserver = new ResizeObserver(size);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    dirty = visible;
    kick();
  });
  resizeObserver.observe(stage);
  visibilityObserver.observe(stage);
  canvas.addEventListener('webglcontextlost', () => {
    controller.abort();
    resizeObserver.disconnect();
    visibilityObserver.disconnect();
    cancelAnimationFrame(pending);
    S.dispose();
    state.scene = null;
    goStatic('blad');
  }, { once: true });
  size();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
