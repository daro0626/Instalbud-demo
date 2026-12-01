/* Wspólne zachowania pięciu wersji. Bez bibliotek; treść i linki działają także bez JS. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* */ } }, del: k => { try { sessionStorage.removeItem(k); } catch { /* */ } } };
  document.documentElement.classList.add('js');

  /* ---------- nagłówek ---------- */
  const hd = $('[data-hd]');
  const solid = () => hd.classList.toggle('is-solid', scrollY > 8 || document.body.classList.contains('menu-open'));
  addEventListener('scroll', solid, { passive: true }); solid();

  /* ---------- menu rozwijane: najechanie, kliknięcie, klawiatura ---------- */
  const fine = matchMedia('(hover:hover) and (pointer:fine) and (min-width:640px)');
  const lis = $$('[data-dd-li]');
  const mobile = matchMedia('(max-width:639px)');
  const burger = $('[data-burger]'), nav = $('#menu');
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'nav-back';
  back.textContent = 'Wróć do menu głównego';
  nav.prepend(back);
  $$('.nav-l > li', nav).forEach((item,index)=>item.style.setProperty('--nav-i',index));
  let pinned, returnTimer;
  const alignTextMenu = li => {
    const button = $('[data-dd]', li);
    const menu = $('[data-text-menu]', li);
    if (!menu) return;
    const box = button.getBoundingClientRect();
    const clearance = Math.max(8, hd.getBoundingClientRect().bottom - li.getBoundingClientRect().bottom + 8);
    li.style.setProperty('--menu-clearance', `${clearance}px`);
    const center = box.left + box.width / 2;
    const minCenter = menu.offsetWidth / 2 + 14;
    const maxCenter = document.documentElement.clientWidth - minCenter;
    menu.style.setProperty('--menu-edge-offset', `${Math.min(maxCenter, Math.max(minCenter, center)) - center}px`);
  };
  const setOpen = (li, open) => {
    li.classList.toggle('open', open);
    $('[data-dd]', li).setAttribute('aria-expanded', open);
    const menu = $('[data-text-menu]', li);
    if (menu) {
      if (open) menu.removeAttribute('aria-hidden');
      else menu.setAttribute('aria-hidden', 'true');
      for (const link of $$('a', menu)) {
        if (open) link.removeAttribute('tabindex');
        else link.tabIndex = -1;
      }
    }
    if (open && !mobile.matches) alignTextMenu(li);
    if (open && mobile.matches && menu) menu.scrollTop = 0;
    const anyOpen = lis.some(item => item.classList.contains('open'));
    const wasSubmenu=nav.classList.contains('submenu-open');
    nav.classList.toggle('submenu-open', anyOpen && mobile.matches);
    if(wasSubmenu && !anyOpen && nav.classList.contains('open') && !reduce.matches){
      clearTimeout(returnTimer);
      nav.classList.add('submenu-return');
      returnTimer=setTimeout(()=>nav.classList.remove('submenu-return'),240);
    }
    hd.classList.toggle('dd-on', anyOpen);
    document.body.classList.toggle('dd-open', anyOpen && !mobile.matches);
  };
  const realignOpenMenus = () => {
    if (!mobile.matches) lis.filter(li => li.classList.contains('open')).forEach(alignTextMenu);
  };
  addEventListener('resize', realignOpenMenus);
  if ('ResizeObserver' in window) new ResizeObserver(realignOpenMenus).observe(hd);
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
      if (mobile.matches) {
        nav.scrollTop=0;
        back.focus({preventScroll:true});
      }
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
      const target = links[next];
      if (getComputedStyle(target).visibility === 'visible') target.focus();
      if (document.activeElement !== target) requestAnimationFrame(() => requestAnimationFrame(() => {
        if (li.classList.contains('open')) target.focus();
      }));
    });
  });
  document.addEventListener('click', e => { if (!e.target.closest('[data-dd-li]')) closeAll(); });
  back.addEventListener('click', () => {
    const trigger = pinned && $('[data-dd]',pinned);
    closeAll();
    trigger?.focus({preventScroll:true});
  });
  nav.toggleAttribute('inert', mobile.matches);
  const setMenu = open => {
    nav.toggleAttribute('inert', mobile.matches && !open);
    burger.setAttribute('aria-expanded', open);
    nav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    if (!open) closeAll();
    for (const section of ['main','.eu','.ft','.vsw']) $(section)?.toggleAttribute('inert', open && mobile.matches);
    if (open) nav.scrollTop = 0;
    solid();
  };
  burger.addEventListener('click', event => {
    const open = burger.getAttribute('aria-expanded') !== 'true';
    setMenu(open);
    if (open && event.detail === 0) $('.nav-l button', nav)?.focus();
  });
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', e => {
    if (mobile.matches && nav.classList.contains('open') && !hd.contains(e.target)) setMenu(false);
  });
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
  if (io) $$('.sec-h,.cat,.step,.trust>*,.end,.svc,.ins,.firma>*,.kontakt>*,.two>*,.tool-l li,.pts li,.ticks li,.eu-page,.note').forEach(el => { el.classList.add('rv'); io.observe(el); });

  /* ---------- płynne odsłanianie załadowanych zdjęć ---------- */
  if ('IntersectionObserver' in window) {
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

  /* ---------- formularz zapytania (demo) ---------- */
  $$('[data-kat]').forEach(a => a.addEventListener('click', () => ss.set('ib-kat', a.dataset.kat)));
  $$('[data-form]').forEach(form => {
    const requestedService = new URLSearchParams(location.search).get('usluga');
    const serviceLabels = new Map([
      ['wycena','Wycena z projektu'],['blacha','Blacha cięta na wymiar'],
      ['pomiar','Pomiar na budowie'],['transport','Transport z rozładunkiem HDS'],
    ]);
    const topic = $('[data-service-topic]', form);
    if (topic && serviceLabels.has(requestedService)) {
      topic.textContent=serviceLabels.get(requestedService);
      topic.hidden=false;
    }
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
    const query = /\/(katalog|kontakt)\.html$/.test(location.pathname) ? location.search : '';
    versions.forEach(([link, href]) => {
      link.href = href + query + (anchored && hash !== '#menu' ? hash : '');
    });
  };
  syncVersions();
  addEventListener('hashchange', syncVersions);
  window.IB = { $, $$, reduce };
}
