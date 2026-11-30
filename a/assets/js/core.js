/* Wspólne zachowania trzech wersji. Bez bibliotek; treść i linki działają także bez JS. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* */ } }, del: k => { try { sessionStorage.removeItem(k); } catch { /* */ } } };
  const fmt = (v, d = 0) => v.toLocaleString('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d });
  document.documentElement.classList.add('js');

  /* ---------- nagłówek ---------- */
  const hd = $('[data-hd]');
  const solid = () => hd.classList.toggle('is-solid', scrollY > 8 || document.body.classList.contains('menu-open'));
  addEventListener('scroll', solid, { passive: true }); solid();

  /* ---------- menu rozwijane: najechanie, kliknięcie, klawiatura ---------- */
  const fine = matchMedia('(hover:hover) and (pointer:fine) and (min-width:640px)');
  const lis = $$('[data-dd-li]');
  const setOpen = (li, open) => {
    li.classList.toggle('open', open);
    $('[data-dd]', li).setAttribute('aria-expanded', open);
    const anyOpen = lis.some(item => item.classList.contains('open'));
    hd.classList.toggle('dd-on', anyOpen);
    document.body.classList.toggle('dd-open', anyOpen && fine.matches);
  };
  let pinned;
  const closeAll = except => {
    if (pinned !== except) pinned = undefined;
    lis.forEach(li => { if (li !== except) setOpen(li, false); });
  };
  lis.forEach(li => {
    const btn = $('[data-dd]', li);
    let timer;
    btn.addEventListener('click', () => {
      clearTimeout(timer);
      if (pinned === li) { closeAll(); return; }
      closeAll(li);
      pinned = li;
      setOpen(li, true);
    });
    li.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' || !fine.matches) return;
      clearTimeout(timer);
      closeAll(li);
      setOpen(li, true);
    });
    li.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse' || !fine.matches) return;
      timer = setTimeout(() => {
        if (pinned !== li && !li.contains(document.activeElement)) setOpen(li, false);
      }, 240);
    });
    li.addEventListener('focusout', e => {
      if (fine.matches && !li.contains(e.relatedTarget)) {
        if (pinned === li) pinned = undefined;
        setOpen(li, false);
      }
    });
    li.addEventListener('keydown', e => {
      if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
      const links = $$('.mm a', li);
      if (!links.length) return;
      e.preventDefault();
      clearTimeout(timer);
      closeAll(li);
      setOpen(li, true);
      const current = links.indexOf(document.activeElement);
      const direction = e.key === 'ArrowDown' ? 1 : -1;
      const next = current < 0 && direction < 0 ? links.length - 1 : (current + direction + links.length) % links.length;
      links[next].focus();
    });
  });
  document.addEventListener('click', e => { if (!e.target.closest('[data-dd-li]')) closeAll(); });
  const burger = $('[data-burger]'), nav = $('#menu');
  const mobile = matchMedia('(max-width:639px)');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', open);
    nav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    if (!open) closeAll();
    solid();
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  const resetMenu = () => setMenu(false);
  if (mobile.addEventListener) mobile.addEventListener('change', resetMenu);
  else mobile.addListener(resetMenu);
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const o = lis.find(l => l.classList.contains('open'));
    if (o) { closeAll(); $('[data-dd]', o).focus(); } else if (burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); }
  });

  /* ---------- status otwarcia (czas w Trzebini) ---------- */
  const openStatus = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), m = +p.hour * 60 + +p.minute;
    const close = d >= 1 && d <= 5 ? 1020 : d === 6 ? 780 : 0, open = close && m >= 420 && m < close;
    const next = (d === 6 && m >= 780) || d === 0 ? 'w poniedziałek' : m < 420 && close ? 'dziś' : d === 5 ? 'w sobotę' : 'jutro';
    $$('[data-open]').forEach(el => { el.textContent = open ? `Otwarte teraz · do ${close / 60}:00` : `Zamknięte · otwieramy ${next} o 7:00`; el.classList.toggle('is-open', !!open); });
  };
  openStatus(); setInterval(openStatus, 60000);

  /* ---------- wejścia elementów przy przewijaniu ---------- */
  const io = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  if (io) $$('.sec-h,.cat,.step,.trust>*,.end,.svc,.ins,.tools-wrap,.firma>*,.kontakt>*,.two>*,.calc,.studio,.tool-l li,.pts li,.ticks li,.eu-page,.note').forEach(el => { el.classList.add('rv'); io.observe(el); });

  /* ---------- płynne odsłanianie załadowanych zdjęć ---------- */
  if (!reduce.matches && 'IntersectionObserver' in window) {
    const visible = new WeakSet();
    const reveal = img => {
      if (!visible.has(img) || !img.complete || !img.naturalWidth) return;
      img.classList.add('photo-visible');
      observer.unobserve(img);
    };
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) { visible.add(target); reveal(target); }
        else visible.delete(target);
      });
    }, { threshold: 0.06 });
    $$('[data-photo-reveal]').forEach(img => {
      if (img.complete && !img.naturalWidth && !img.loading) return;
      img.classList.add('photo-pending');
      img.addEventListener('load', () => reveal(img), { once: true });
      img.addEventListener('error', () => {
        img.classList.remove('photo-pending');
        observer.unobserve(img);
      }, { once: true });
      observer.observe(img);
    });
  }

  /* ---------- kalkulatory ---------- */
  const packages = quantity => {
    const rounded = Math.round(quantity);
    // Decimal arithmetic can put an exact multiple just above the whole number.
    return rounded > 0 && Math.abs(rounded - quantity) <= Number.EPSILON * quantity
      ? rounded
      : Math.ceil(quantity);
  };
  const CALC = {
    dach: v => { const r = v.A * Math.PI / 180; if (!(v.L > 0 && v.B > 0 && v.A > 0 && v.A < 80)) return null; const sl = (v.B / 2 + (v.O || 0)) / Math.cos(r), len = v.L + 2 * (v.G || 0), a = 2 * sl * len; if (!Number.isFinite(a)) return null; return { r: fmt(a), s: `2 połacie × ${fmt(sl, 2)} m × ${fmt(len, 1)} m`, t: `dach dwuspadowy ok. ${fmt(a)} m²` }; },
    elewacja: v => { if (!(v.P > 0 && v.H > 0 && v.K > 0)) return null; const n = v.P * v.H - (v.O || 0); if (n <= 0) return null; const p = packages(n * (1 + (v.Z || 0) / 100) / v.K); if (!Number.isFinite(p)) return null; return { r: fmt(n), s: `ok. ${p} paczek płyt (${fmt(v.K, 2)} m² w paczce, zapas ${fmt(v.Z || 0)}%)`, t: `elewacja ok. ${fmt(n)} m² netto, ok. ${p} paczek płyt` }; },
    farba: v => { if (!(v.M > 0 && v.N > 0 && Number.isInteger(v.N) && v.W > 0 && v.V > 0)) return null; const l = v.M * v.N / v.W, p = packages(l / v.V); if (!Number.isFinite(p)) return null; return { r: fmt(l, 1), s: `${p} ${p === 1 ? 'opakowanie' : p < 5 ? 'opakowania' : 'opakowań'} po ${fmt(v.V, 1)} l`, t: `farba ok. ${fmt(l, 1)} l (${fmt(v.M)} m², warstwy: ${v.N})` }; },
    panele: v => { if (!(v.M > 0 && v.K > 0)) return null; const a = v.M * (1 + (v.Z || 0) / 100), p = packages(a / v.K); if (!Number.isFinite(p)) return null; return { r: fmt(p), s: `${fmt(a, 1)} m² z zapasem ${fmt(v.Z || 0)}%`, t: `panele: ${p} paczek na ${fmt(v.M, 1)} m²` }; },
  };
  $$('[data-calc]').forEach(box => {
    const form = $('form', box), fn = CALC[box.dataset.calc];
    const fields = [...form.elements].filter(field => field.name);
    const send = $('[data-calc-send]', box);
    const href = send.getAttribute('href');
    let last = '';
    const run = () => {
      const values = Object.fromEntries(fields.map(field => [field.name, Number(field.value)]));
      const valid = fields.every(field => !field.validity.badInput && !field.validity.rangeUnderflow && Number.isFinite(values[field.name]));
      const result = valid ? fn(values) : null;
      $('[data-r]', box).textContent = result ? result.r : '—';
      $('[data-s]', box).textContent = result ? result.s : 'Sprawdź dane, aby zobaczyć wynik.';
      last = result ? result.t : '';
      send.setAttribute('aria-disabled', !result);
      if (result) send.setAttribute('href', href);
      else send.removeAttribute('href');
      box.classList.remove('bump');
      void box.offsetWidth;
      box.classList.add('bump');
    };
    form.addEventListener('input', run);
    form.addEventListener('submit', e => e.preventDefault());
    run();
    box.classList.remove('bump');
    send.addEventListener('click', () => { if (last) ss.set('ib-calc', last); });
  });

  /* ---------- wizualizator kolorów ---------- */
  $$('[data-studio]').forEach(st => {
    const pick = b => { const g = b.closest('[role=radiogroup]'); $$('[role=radio]', g).forEach(x => { const on = x === b; x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; }); st.style.setProperty(b.dataset.var, b.dataset.val); const n = $(`[data-name="${b.dataset.var}"]`, st); if (n && b.dataset.label) n.textContent = b.dataset.label; };
    st.addEventListener('click', e => { const b = e.target.closest('[role=radio]'); if (b) pick(b); });
    st.addEventListener('keydown', e => { const b = e.target.closest('[role=radio]'); const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!b || !d) return; e.preventDefault(); const all = $$('[role=radio]', b.closest('[role=radiogroup]')); const n = all[(all.indexOf(b) + d + all.length) % all.length]; n.focus(); pick(n); });
  });

  /* ---------- formularz zapytania (demo) ---------- */
  $$('[data-kat]').forEach(a => a.addEventListener('click', () => ss.set('ib-kat', a.dataset.kat)));
  $$('[data-form]').forEach(form => {
    const msg = $('.form-msg', form);
    form.addEventListener('submit', e => { e.preventDefault(); if (!form.checkValidity()) { form.reportValidity(); return; } msg.textContent = 'Wersja demonstracyjna: zapytanie nie zostało wysłane ani zapisane. Docelowo trafi do biura handlowego składu.'; });
    $('button[type=submit]', form).disabled = false;
    const fi = $('.file-in', form), fl = $('[data-files]', form);
    fi && fi.addEventListener('change', () => { fl.textContent = fi.files.length ? [...fi.files].map(f => f.name).join(', ') : 'PDF, JPG, PNG lub HEIC — nie wybrano plików'; });
    const k = ss.get('ib-kat'), category = form.elements.namedItem('kat');
    if (k && category) { category.value = k; ss.del('ib-kat'); }
    const carry = $('[data-carry]', form), c = ss.get('ib-calc');
    if (carry && c) { carry.hidden = false; $('[data-carry-t]', carry).textContent = c; }
    const x = $('[data-carry-x]', form); x && x.addEventListener('click', () => { ss.del('ib-calc'); carry.hidden = true; });
  });

  /* ---------- przełącznik wersji zachowuje kotwicę ---------- */
  const versions = $$('.vsw [data-variant]').map(link => [link, link.getAttribute('href')]);
  const syncVersions = () => {
    const hash = location.hash;
    const anchored = hash && document.getElementById(hash.slice(1));
    versions.forEach(([link, href]) => {
      link.href = anchored && hash !== '#menu' ? href + hash : href;
      if (anchored && hash === '#inspiracje' && document.body.classList.contains('home') && link.dataset.variant === 'd') {
        link.href = new URL('inspiracje.html', link.href);
      }
    });
  };
  syncVersions();
  addEventListener('hashchange', syncVersions);
  window.IB = { $, $$, reduce };
}
