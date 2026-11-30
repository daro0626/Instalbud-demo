const form = document.querySelector('.catalog-filter');
const entries = [...document.querySelectorAll('.catalog-grid > li')];
if (form) {
  const count = document.querySelector('.catalog-count');
  const empty = document.querySelector('.catalog-empty');
  const { query, family, history } = form.elements;
  const normalize = text => text.toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l');
  const search = entries.map(entry => normalize(entry.querySelector('article').textContent));
  const options = new URLSearchParams(location.search);
  if ([...family.options].some(option=>option.value===options.get('kategoria'))) family.value=options.get('kategoria');
  function filter() {
    const words = normalize(query.value).trim().split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const [index,entry] of entries.entries()) {
      entry.hidden = Boolean((family.value && family.value !== entry.dataset.family) ||
        (history.checked && entry.dataset.history !== 'true') || !words.every(word=>search[index].includes(word)));
      if (!entry.hidden) visible++;
    }
    count.textContent = 'Wyniki: ' + visible + ' z ' + entries.length;
    empty.hidden = visible > 0;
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
