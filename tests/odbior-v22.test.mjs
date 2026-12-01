import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const variants = ['a', 'b', 'c', 'd', 'e'];
const guides = ['podlogi', 'gk', 'elewacja', 'dach'];
const services = ['wycena', 'blacha', 'pomiar', 'transport'];
const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('Poradniki i usługi są widocznymi odnośnikami w każdym wariancie', async () => {
  for (const variant of variants) {
    const sites = ['index', 'inspiracje', 'uslugi'];
    const [home, inspiration, serviceList] = await Promise.all(sites.map(site => read(variant + '/' + site + '.html')));
    for (const type of guides) {
      const entry = new RegExp(`<a href="poradnik-${type}\\.html"[^>]*>\\s*<figure[^>]*>\\s*<img[^>]*>[^]*?Przeczytaj poradnik`);
      assert.match(home, entry);
      assert.match(inspiration, entry);
      assert.match(await read(`${variant}/poradnik-${type}.html`), /href="planer-[a-z]+\.html"/);
    }
    for (const service of services) {
      const link = new RegExp(`href="usluga-${service}\\.html"`);
      assert.match(home, link);
      assert.match(serviceList, link);
      assert.match(await read(`${variant}/usluga-${service}.html`), new RegExp(`href="kontakt\\.html\\?usluga=${service}#zapytanie"`));
    }
  }
});

test('Menu ofertowe zawiera jedynie tekstowe linki wraz z katalogiem i promocjami', async () => {
  for (const variant of variants) {
    const home = await read(variant + '/index.html');
    const menu = home.match(/<div[^>]*id="mm-oferta"[^>]*>[\s\S]*?<\/div>/)?.[0];
    assert.ok(menu, variant);
    assert.doesNotMatch(menu, /<(?:img|svg|p)\b|class="mm-(?:in|grid|ico|d)\b/);
    assert.equal(menu.match(/<li\b/g)?.length, 11);
    assert.match(menu, /href="katalog\.html"/);
    assert.match(menu, /href="promocje\.html"/);
  }
  const home = await read('index.html');
  assert.match(home, /<body class="v-a home"/);
});
