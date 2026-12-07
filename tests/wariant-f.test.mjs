// Testy statyczne wariantu F (prototyp). Testy przeglądarkowe: f/src/odbior_f.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { makeHouse, wallPoint } from '../f/src/dom.mjs';

const root = new URL('..', import.meta.url).pathname;
const read = p => readFileSync(join(root, p), 'utf8');
const html = read('f/index.html');

test('F: strona demonstracyjna nie jest indeksowana i blokuje wysyłkę formularzy', () => {
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /form-action 'none'/);
  assert.match(html, /<html lang="pl">/);
  assert.doesNotMatch(html, /<form/);
});

test('F: wszystkie lokalne odnośniki i zasoby istnieją', () => {
  const refs = [...html.matchAll(/(?:href|src|srcset|data-final)="([^"#?]+)(?:[?#][^"]*)?"/g)].map(m => m[1])
    .filter(u => !/^(https?:|tel:|mailto:|data:)/.test(u));
  assert.ok(refs.length > 30);
  for (const r of refs) assert.ok(existsSync(resolve(join(root, 'f'), r)), `brak pliku: ${r}`);
});

test('F: brak zewnętrznych skryptów, fontów i CDN', () => {
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  assert.doesNotMatch(read('f/assets/css/f.css'), /url\(["']?https?:/);
  assert.doesNotMatch(read('f/assets/js/f.js'), /https?:\/\//);
});

test('F: osiem etapów w nawigacji, napisy jako HTML, przycisk pominięcia', () => {
  assert.equal((html.match(/data-go="\d"/g) || []).length, 8);
  assert.equal((html.match(/class="cap[ "]/g) || []).length, 7);
  assert.match(html, /<h1 id="film-h">Od stanu surowego <em>do efektu końcowego<\/em><\/h1>/);
  assert.match(html, /class="skip" href="#oferta">Pomiń animację/);
  assert.match(html, /class="skipbtn" href="#oferta">Pomiń animację/);
  assert.match(html, /<canvas class="scene" aria-hidden="true">/);
  for (const cat of ['Okna', 'Drzwi', 'Dach', 'Elewacja']) assert.match(html, new RegExp(`data-cat="${cat.toLowerCase()}">${cat}<`));
});

test('F: etap 5 nie jest nazywany stanem zamkniętym; brak cen i obietnic usług', () => {
  assert.doesNotMatch(html, /zamknię/i);
  assert.doesNotMatch(html, /\d+\s?zł|PLN/);
  assert.doesNotMatch(html, /montaż|gwarantujemy|darmow/i);
  assert.match(html, /Wizualizacja poglądowa 3D/);
});

test('F: przejścia do oferty, kontaktu i wyceny prowadzą do istniejących stron', () => {
  for (const p of ['../d/oferta.html', '../d/kontakt.html', '../d/usluga-wycena.html', '../d/oferta-okna-i-drzwi.html', '../d/oferta-dachy.html', '../d/oferta-elewacje.html'])
    assert.ok(html.includes(`href="${p}"`), p);
});

test('F: oznaczenia Funduszy Europejskich i dane firmy', () => {
  assert.match(html, /znaki-fem-rgb\.png/);
  assert.match(html, /FEMP\.08\.07-IP\.01-0069\/23/);
  assert.match(html, /NIP 628-195-00-72/);
  assert.match(html, /ul\. Kościuszki 57/);
});

test('F: osie czasu strony i sceny są zgodne', () => {
  const page = read('f/assets/js/f.js').match(/const PH = \[([^\]]+)\]/)[1];
  const scene = read('f/src/scena.mjs').match(/export const PHASES = \[([^\]]+)\]/)[1];
  assert.equal(page.replace(/\s/g, ''), scene.replace(/\s/g, ''));
});

test('F: wersja statyczna, ograniczony ruch i brak WebGL są obsłużone', () => {
  const js = read('f/assets/js/f.js');
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(js, /getContext\('webgl2'\)/);
  assert.match(js, /webglcontextlost/);
  assert.match(js, /\{ passive: true[, }]/);
  assert.doesNotMatch(js, /preventDefault\(\);?\s*\}\s*,\s*\{\s*passive:\s*false/);
  for (const f of ['start-wide', 'start-tall', 'final-wide', 'final-tall']) assert.ok(existsSync(join(root, `f/assets/img/${f}.webp`)), f);
});

test('F: rozmiar zasobów publikowanych mieści się w budżecie', () => {
  const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === 'src' ? [] : walk(join(d, e.name))) : [join(d, e.name)]);
  const total = walk(join(root, 'f')).reduce((s, f) => s + statSync(f).size, 0);
  assert.ok(total < 1.6 * 1024 * 1024, `f/ bez src: ${(total / 1024).toFixed(0)} KB`);
  assert.ok(statSync(join(root, 'f/assets/js/scena-f.js')).size < 700 * 1024);
});

test('F: źródło sceny i licencje są w repozytorium', () => {
  for (const f of ['f/src/scena.mjs', 'f/src/dom.mjs', 'f/src/kamera.mjs', 'f/src/tekstury.mjs', 'f/src/build.mjs', 'f/src/package.json', 'f/src/package-lock.json', 'f/assets/fonts/OFL-inter-tight.txt', 'f/assets/fonts/OFL-source-serif-4.txt'])
    assert.ok(existsSync(join(root, f)), f);
  assert.match(read('f/assets/js/scena-f.js'), /three\.js authors|MIT License|@license/i);
});

test('F1: wszystkie przełączniki i porównanie prowadzą do F1', () => {
  const pages = ['index.html'];
  for (const variant of ['a', 'b', 'c', 'd', 'e']) {
    pages.push(...readdirSync(join(root, variant))
      .filter(name => name.endsWith('.html')).map(name => `${variant}/${name}`));
  }
  for (const page of pages) {
    const dock = read(page).match(/<nav class="vsw"[^>]*>(.*?)<\/nav>/s)?.[1];
    assert.ok(dock, page);
    const links = [...dock.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([A-F])<\/a>/g)];
    assert.equal(links.map(match => match[2]).join(''), 'ABCDEF', page);
    assert.equal(resolve(root, page, '..', links[5][1]), join(root, 'f/index.html'), page);
    assert.doesNotMatch(links[5][0], /data-variant/, 'link F1 ma otwierać własny adres bez przejmowania stanu A–E');
  }
  const compare = read('porownanie.html');
  assert.match(compare, /href="f\/index\.html"><b>F<\/b>/);
  assert.match(html, /href="index\.html" aria-current="page"[^>]*>F<\/a>/);
  assert.match(html, /href="\.\.\/porownanie\.html"/);
});

test('F1: wysokie przeszklenia szczytu mieszczą się między posadzką a połacią', () => {
  const house = makeHouse();
  const east = house.walls.find(({ name }) => name === 'E');
  const gable = house.gables.find(({ name }) => name === 'GE');
  const [terrace] = east.openings;
  const [attic] = gable.openings;
  assert.equal(terrace.y0, 0);
  assert.ok(terrace.u1 - terrace.u0 >= 3.5);
  assert.ok(attic.u1 - attic.u0 > 2);
  assert.ok(house.y0 + attic.y0 >= house.yE);
  for (const edge of [attic.u0, attic.u1]) {
    const [x, y, z] = wallPoint(gable, edge, house.y0 + attic.y1, gable.t / 2);
    assert.equal(x, house.X);
    assert.ok(y < house.roofY(z));
  }
});

test('F1: wariant o małym transferze wybiera mniejszy las i pomija mapy normalnych', () => {
  const scene = read('f/src/krajobraz.mjs');
  const labels = ['las', 'las-maly', 'niebo', 'trawa', 'grunt', 'trawa-normal', 'grunt-normal'];
  const file = (label) => join(root, 'f/assets/landscape', label + '.webp');
  for (const label of labels) assert.ok(statSync(file(label)).size > 0);
  assert.ok(statSync(file('las-maly')).size < statSync(file('las')).size * .6);
  assert.match(scene, /load\(tier === 'high' \? 'las' : 'las-maly'\)/);
  assert.match(scene, /low \? null : load\('trawa-normal'/);
  assert.match(scene, /low \? null : load\('grunt-normal'/);
});
