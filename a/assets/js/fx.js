/* Wersja A — delikatna paralaksa unoszących się materiałów. */
{
  const st = document.querySelector('[data-float]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (st && !reduce.matches && matchMedia('(pointer:fine)').matches) {
    let raf = 0, x = 0, y = 0;
    addEventListener('pointermove', e => {
      x = (e.clientX / innerWidth - .5) * 2; y = (e.clientY / innerHeight - .5) * 2;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; st.style.setProperty('--px', x.toFixed(3)); st.style.setProperty('--py', y.toFixed(3)); });
    }, { passive: true });
  }
}
