const form = document.querySelector('.catalog-filter');
const entries = [...document.querySelectorAll('.catalog-grid > li')];
if (form) {
  const count = document.querySelector('.catalog-count');
  const grid = document.querySelector('.catalog-grid');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let filterFade;
  const empty = document.querySelector('.catalog-empty');
  const { query, family, history } = form.elements;
  const normalize = text => text.toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l');
  const search = entries.map(entry => normalize(entry.querySelector('article').textContent));
  const options = new URLSearchParams(location.search);
  if ([...family.options].some(option=>option.value===options.get('kategoria'))) family.value=options.get('kategoria');
  function filter(event) {
    filterFade?.cancel();
    const words = normalize(query.value).trim().split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const [index,entry] of entries.entries()) {
      entry.hidden = Boolean((family.value && family.value !== entry.dataset.family) ||
        (history.checked && entry.dataset.history !== 'true') || !words.every(word=>search[index].includes(word)));
      if (!entry.hidden) visible++;
    }
    count.textContent = 'Wyniki: ' + visible + ' z ' + entries.length;
    empty.hidden = visible > 0;
    if(event && event.target!==query && !reduceMotion.matches){
      filterFade=(visible ? grid : empty).animate([{opacity:.55},{opacity:1}],{duration:180,easing:'ease-out'});
    }
  }
  function showTarget() {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches('.catalog-grid > li') && target.hidden) {
      query.value = '';
      family.value = '';
      history.checked = false;
      filter();
      target.scrollIntoView();
    }
  }
  form.addEventListener('input', filter);
  form.addEventListener('submit', event=>event.preventDefault());
  window.addEventListener('hashchange', showTarget);
  form.hidden = false;
  filter();
  showTarget();
}
