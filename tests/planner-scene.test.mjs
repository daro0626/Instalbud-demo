import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const exists = path => access(new URL('../' + path, import.meta.url)).then(() => true, () => false);

test('Scena podłogi jest osadzona wyłącznie w planerze podłogi wariantu D', async () => {
  const page = await read('d/planer-floor.html');
  assert.match(page, /<div class="pscene" data-planner-scene="podloga-d" aria-hidden="true"><\/div>/);
  assert.match(page, /<link rel="stylesheet" href="\.\.\/assets\/css\/planner-scene\.css\?v=[\w.]+">/);
  assert.match(page, /<script type="module" src="\.\.\/assets\/js\/planner-scene\.mjs\?v=[\w.]+"><\/script>/);
  for (const variant of ['a', 'b', 'c', 'e']) assert.doesNotMatch(await read(`${variant}/planer-floor.html`), /planner-scene/);
  for (const planner of ['facade', 'gk', 'paint', 'roof']) assert.doesNotMatch(await read(`d/planer-${planner}.html`), /planner-scene/);
});

test('Moduł sceny działa niezależnie od obliczeń, doradcy i PDF', async () => {
  const module = await read('assets/js/planner-scene.mjs');
  assert.doesNotMatch(module, /^\s*import\s/m);
  assert.match(module, /prefers-reduced-motion/);
});

test('Komplet klatek sceny podłogi istnieje w obu formatach', async () => {
  const module = await read('assets/js/planner-scene.mjs');
  const frames = Number(module.match(/frames:\s*(\d+)/)[1]);
  for (const format of ['wide', 'tall']) {
    for (let i = 0; i < frames; i++) {
      const file = `assets/sceny/podloga-d/${format}-${String(i).padStart(2, '0')}.webp`;
      assert.ok(await exists(file), file);
    }
  }
});
