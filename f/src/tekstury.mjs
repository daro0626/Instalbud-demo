// Proceduralne tekstury rysowane w przeglądarce (canvas) — zero pobierania obrazów.
import * as THREE from 'three';

export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Szum wartości 2D (deterministyczny), używany też dla terenu.
export function makeNoise(seed = 7) {
  const r = rng(seed);
  const P = new Uint8Array(512);
  const perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) P[i] = perm[i & 255];
  const V = new Float32Array(256).map(() => r());
  const fade = t => t * t * (3 - 2 * t);
  const n2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const a = V[P[(xi & 255) + P[yi & 255]]], b = V[P[((xi + 1) & 255) + P[yi & 255]]];
    const c = V[P[(xi & 255) + P[(yi + 1) & 255]]], d = V[P[((xi + 1) & 255) + P[(yi + 1) & 255]]];
    const u = fade(xf), v = fade(yf);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  };
  n2.fbm = (x, y, oct = 4) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * n2(x * f, y * f); n += a; a *= 0.5; f *= 2; } return s / n; };
  return n2;
}

function canvas(w, h = w) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c, { repeat = [1, 1], srgb = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function speckle(ctx, w, h, r, n, alpha, light = false) {
  for (let i = 0; i < n; i++) {
    const v = light ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${r() * alpha})`;
    const s = 1 + r() * 2;
    ctx.fillRect(r() * w, r() * h, s, s);
  }
}

// Pustak ceramiczny: szarości (kolor nadaje instanceColor), pionowe bruzdy i ciemniejsze krawędzie.
export function blockTexture() {
  const [c, x] = canvas(256); const r = rng(11);
  x.fillStyle = '#d9d9d9'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 16) {
    x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(i + 9, 0, 4, 256);
    x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(i + 3, 0, 3, 256);
  }
  speckle(x, 256, 256, r, 2200, 0.18);
  speckle(x, 256, 256, r, 900, 0.12, true);
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(0,0,0,0.28)'); g.addColorStop(0.07, 'rgba(0,0,0,0)'); g.addColorStop(0.93, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return tex(c);
}

export function concreteTexture() {
  const [c, x] = canvas(256); const r = rng(5);
  x.fillStyle = '#9c9a95'; x.fillRect(0, 0, 256, 256);
  speckle(x, 256, 256, r, 5000, 0.22);
  speckle(x, 256, 256, r, 2500, 0.18, true);
  return tex(c, { repeat: [0.6, 0.6] });
}

// Tynk cienkowarstwowy — 1 powtórzenie na metr (UV ExtrudeGeometry są w metrach).
export function plasterTexture() {
  const [c, x] = canvas(256); const r = rng(21);
  x.fillStyle = '#ece8e1'; x.fillRect(0, 0, 256, 256);
  speckle(x, 256, 256, r, 9000, 0.06);
  speckle(x, 256, 256, r, 4000, 0.08, true);
  return tex(c, { repeat: [0.8, 0.8] });
}

// Płyty styropianowe 1 × 0,5 m z przesunięciem spoin.
export function epsTexture() {
  const [c, x] = canvas(256); const r = rng(3);
  x.fillStyle = '#f2f1ec'; x.fillRect(0, 0, 256, 256);
  speckle(x, 256, 256, r, 3000, 0.07);
  x.strokeStyle = 'rgba(120,120,110,0.55)'; x.lineWidth = 2;
  x.beginPath(); x.moveTo(0, 1); x.lineTo(256, 1); x.moveTo(0, 128); x.lineTo(256, 128);
  x.moveTo(1, 0); x.lineTo(1, 128); x.moveTo(128, 128); x.lineTo(128, 256); x.stroke();
  return tex(c, { repeat: [1, 1] });
}

// Deski elewacyjne pionowe (ok. 14 cm), ciepły dąb.
export function woodTexture({ dark = false } = {}) {
  const [c, x] = canvas(512); const r = rng(dark ? 41 : 17);
  const boards = 7, bw = 512 / boards;
  for (let i = 0; i < boards; i++) {
    const l = (dark ? 32 : 52) + r() * 10;
    x.fillStyle = `hsl(${dark ? 24 : 28}, ${dark ? 30 : 48}%, ${l}%)`;
    x.fillRect(i * bw, 0, bw, 512);
    for (let k = 0; k < 26; k++) {
      x.strokeStyle = `rgba(${dark ? '20,10,5' : '70,35,10'},${0.08 + r() * 0.18})`;
      x.lineWidth = 0.6 + r() * 1.4;
      const x0 = i * bw + r() * bw; x.beginPath(); x.moveTo(x0, 0);
      for (let y = 0; y <= 512; y += 32) x.lineTo(x0 + Math.sin(y * 0.02 + k) * 2 + (r() - 0.5) * 2, y);
      x.stroke();
    }
    x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(i * bw, 0, 3, 512);
  }
  return tex(c, { repeat: [1, 1] });
}

// Drewno konstrukcyjne (więźba) — jasna sosna, włókna wzdłuż V.
export function timberTexture() {
  const [c, x] = canvas(128, 512); const r = rng(9);
  x.fillStyle = '#c99b62'; x.fillRect(0, 0, 128, 512);
  for (let k = 0; k < 40; k++) {
    x.strokeStyle = `rgba(110,62,20,${0.06 + r() * 0.16})`; x.lineWidth = 0.5 + r() * 1.5;
    const x0 = r() * 128; x.beginPath(); x.moveTo(x0, 0);
    for (let y = 0; y <= 512; y += 32) x.lineTo(x0 + Math.sin(y * 0.03 + k) * 3, y);
    x.stroke();
  }
  return tex(c);
}

export function brickTexture() {
  const [c, x] = canvas(256); const r = rng(13);
  x.fillStyle = '#8a8178'; x.fillRect(0, 0, 256, 256);
  const bh = 256 / 8, bw = 256 / 2;
  for (let row = 0; row < 8; row++) for (let i = -1; i < 3; i++) {
    const off = row % 2 ? bw / 2 : 0;
    x.fillStyle = `hsl(${10 + r() * 8}, ${40 + r() * 15}%, ${30 + r() * 10}%)`;
    x.fillRect(i * bw + off + 3, row * bh + 3, bw - 6, bh - 6);
  }
  speckle(x, 256, 256, r, 2500, 0.2);
  return tex(c, { repeat: [1, 1] });
}

export function grassTexture() {
  const [c, x] = canvas(512); const r = rng(29); const n = makeNoise(4);
  const img = x.createImageData(512, 512);
  for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) {
    const v = n.fbm(i / 64, j / 64, 4), w = r();
    const k = (j * 512 + i) * 4;
    img.data[k] = 58 + v * 40 + w * 22;
    img.data[k + 1] = 78 + v * 46 + w * 26;
    img.data[k + 2] = 34 + v * 18 + w * 10;
    img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  for (let i = 0; i < 6000; i++) {
    x.strokeStyle = `rgba(${r() < 0.5 ? '120,140,60' : '40,60,25'},${0.25 + r() * 0.3})`;
    const px = r() * 512, py = r() * 512; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 3, py - 2 - r() * 5); x.stroke();
  }
  return tex(c, { repeat: [90, 90], aniso: 8 });
}

// Ziemia z placu budowy z miękką krawędzią (kanał alfa).
export function dirtTexture() {
  const [c, x] = canvas(512); const r = rng(31); const n = makeNoise(9);
  const img = x.createImageData(512, 512);
  for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) {
    const v = n.fbm(i / 40, j / 40, 4), w = r();
    const dx = i / 256 - 1, dy = j / 256 - 1, d = Math.sqrt(dx * dx + dy * dy);
    const edge = n.fbm(i / 25 + 50, j / 25, 3) * 0.25;
    const a = Math.max(0, Math.min(1, (0.98 - d - edge) / 0.18));
    const k = (j * 512 + i) * 4;
    img.data[k] = 92 + v * 46 + w * 20;
    img.data[k + 1] = 72 + v * 36 + w * 16;
    img.data[k + 2] = 54 + v * 26 + w * 12;
    img.data[k + 3] = a * 255;
  }
  x.putImageData(img, 0, 0);
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

export function pavingTexture() {
  const [c, x] = canvas(128); const r = rng(37);
  x.fillStyle = '#7d7973'; x.fillRect(0, 0, 128, 128);
  speckle(x, 128, 128, r, 1500, 0.25);
  speckle(x, 128, 128, r, 600, 0.2, true);
  return tex(c);
}

// Rzut parteru w stylu rysunku technicznego na papierze — geometria zgodna z domem w scenie.
export function planTexture(house) {
  const W = 1536, H = 1088; const [c, x] = canvas(W, H); const r = rng(51);
  x.fillStyle = '#efe9dc'; x.fillRect(0, 0, W, H);
  speckle(x, W, H, r, 9000, 0.05);
  const g = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,70,40,0.25)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const ink = '#1d2c4a';
  x.strokeStyle = ink; x.fillStyle = ink;
  x.lineWidth = 3; x.strokeRect(40, 40, W - 80, H - 80);
  x.lineWidth = 1.5; x.strokeRect(52, 52, W - 104, H - 104);
  const S = 82, ox = W / 2 - 30, oy = H / 2 - 20; // px na metr
  const P = (X, Z) => [ox + X * S, oy + Z * S];
  // ściany jako zaczernione pasy z przerwami na otwory
  for (const w of house.walls) {
    const solid = house.subtract([[w.u0, w.u1]], w.openings.filter(o => o.y0 < 1.2).map(o => [o.u0, o.u1]));
    for (const [a, b] of solid) {
      const [x0, z0] = w.axis === 'x' ? [a, w.c - w.t / 2] : [w.c - w.t / 2, a];
      const [x1, z1] = w.axis === 'x' ? [b, w.c + w.t / 2] : [w.c + w.t / 2, b];
      const [px, py] = P(x0, z0), [qx, qy] = P(x1, z1);
      x.fillRect(px, py, qx - px, qy - py);
    }
    for (const o of w.openings.filter(o => o.y0 < 1.2)) {
      x.lineWidth = 2;
      if (w.axis === 'x') { const [px, py] = P(o.u0, w.c - w.t / 2), [qx, qy] = P(o.u1, w.c + w.t / 2); x.strokeRect(px, py, qx - px, qy - py); x.beginPath(); x.moveTo(px, (py + qy) / 2); x.lineTo(qx, (py + qy) / 2); x.stroke(); }
      else { const [px, py] = P(w.c - w.t / 2, o.u0), [qx, qy] = P(w.c + w.t / 2, o.u1); x.strokeRect(px, py, qx - px, qy - py); x.beginPath(); x.moveTo((px + qx) / 2, py); x.lineTo((px + qx) / 2, qy); x.stroke(); }
    }
  }
  // ścianki działowe (poglądowo)
  x.lineWidth = 7;
  const part = [[[-1.2, -3.95], [-1.2, 1.6]], [[-5.7, -0.6], [-1.2, -0.6]], [[2.2, -3.95], [2.2, -1.2]]];
  for (const [[a, b], [cc, d]] of part) { x.beginPath(); x.moveTo(...P(a, b)); x.lineTo(...P(cc, d)); x.stroke(); }
  // łuk otwierania drzwi wejściowych
  x.lineWidth = 1.5; const dr = house.door; const [hx, hy] = P(dr.u0, 3.95);
  x.beginPath(); x.arc(hx, hy, (dr.u1 - dr.u0) * S, -Math.PI / 2, 0); x.stroke();
  // wymiary
  x.lineWidth = 1.2; x.font = '600 26px Georgia, serif'; x.textAlign = 'center';
  const [ax, ay] = P(-6, 5.4), [bx] = P(6, 5.4);
  x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, ay); x.moveTo(ax, ay - 12); x.lineTo(ax, ay + 12); x.moveTo(bx, ay - 12); x.lineTo(bx, ay + 12); x.stroke();
  x.fillText('12,00', (ax + bx) / 2, ay - 12);
  const [cx, cy] = P(7.2, -4.25), [, dy] = P(7.2, 4.25);
  x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx, dy); x.moveTo(cx - 12, cy); x.lineTo(cx + 12, cy); x.moveTo(cx - 12, dy); x.lineTo(cx + 12, dy); x.stroke();
  x.save(); x.translate(cx + 30, (cy + dy) / 2); x.rotate(-Math.PI / 2); x.fillText('8,50', 0, 0); x.restore();
  // tabliczka rysunku
  x.textAlign = 'left'; x.font = '600 30px Georgia, serif';
  x.strokeRect(W - 520, H - 210, 456, 146);
  x.fillText('Dom jednorodzinny', W - 500, H - 165);
  x.font = '22px Georgia, serif';
  x.fillText('Rzut parteru — rysunek poglądowy', W - 500, H - 128);
  x.fillText('Skala umowna · arkusz 1', W - 500, H - 94);
  // strzałka północy
  x.beginPath(); x.moveTo(140, 200); x.lineTo(126, 240); x.lineTo(140, 232); x.lineTo(154, 240); x.closePath(); x.fill();
  x.font = '600 24px Georgia, serif'; x.textAlign = 'center'; x.fillText('N', 140, 190);
  const t = tex(c, { aniso: 8 }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
