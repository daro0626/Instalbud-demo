// Ścieżka kamery: łuk ok. 80° wokół domu (az: 0° = oś frontu), potem dojazd do wejścia.
// Osobne ujęcia dla ekranu poziomego i pionowego (telefon), mieszane według proporcji ekranu.
import * as THREE from 'three';

const DEG = Math.PI / 180;
// p, azymut [°], promień [m], wysokość [m], cel [x,y,z], pionowy kąt widzenia [°]
export const KEYS_WIDE = [
  [0.00, -50, 16.9, 1.45, [-4.2, -0.2, 3.6], 42],
  [0.10, -42, 24.0, 4.6, [-1.0, 1.8, 1.5], 41],
  [0.22, -31, 23.0, 6.4, [0, 2.4, 0.2], 40],
  [0.38, -12, 22.0, 6.4, [0, 3.0, 0], 40],
  [0.52, 6, 21.8, 6.0, [0, 3.5, 0], 40],
  [0.64, 23, 21.0, 5.0, [0, 3.4, 0], 40],
  [0.76, 39, 21.0, 3.8, [0, 3.1, 0.5], 40],
  [0.88, 51, 24.9, 3.0, [-.8, 2.9, 1.1], 40],
  [0.95, 54, 24.2, 2.6, [-.8, 2.9, 1.3], 40],
  [1.00, 46, 22.7, 2.15, [-.6, 2.7, 1.8], 40],
];
export const KEYS_TALL = [
  [0.00, -50, 16.4, 1.6, [-5.6, -0.9, 4.9], 60],
  [0.10, -42, 37.0, 9.4, [-1.0, -0.2, 2.0], 56],
  [0.22, -31, 39.0, 11.4, [0, 0.6, 0.4], 56],
  [0.38, -12, 38.0, 10.4, [0, 1.2, 0], 56],
  [0.52, 6, 37.0, 9.4, [0, 1.9, 0], 56],
  [0.64, 23, 36.5, 8.0, [0, 1.9, 0], 56],
  [0.76, 39, 35.0, 6.0, [0.2, 1.6, 0.5], 56],
  [0.88, 49, 36.5, 4.6, [0.2, 1.5, 1.0], 56],
  [0.95, 52, 36.0, 4.0, [0.2, 1.7, .3], 56],
  [1.00, 46, 33.2, 3.0, [0.3, 1.6, .3], 56],
]

function cr(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
function sample(keys, p) {
  const n = keys.length;
  let i = 0; while (i < n - 2 && p > keys[i + 1][0]) i++;
  const f = Math.min(1, Math.max(0, (p - keys[i][0]) / (keys[i + 1][0] - keys[i][0])));
  const k = j => keys[Math.min(n - 1, Math.max(0, j))];
  const flat = j => { const [, az, r, h, [tx, ty, tz], fov] = k(j); return [az, r, h, tx, ty, tz, fov]; };
  const a = flat(i - 1), b = flat(i), c = flat(i + 1), d = flat(i + 2);
  return b.map((_, m) => cr(a[m], b[m], c[m], d[m], f));
}

export function cameraAt(p, aspect) {
  const w = Math.min(1, Math.max(0, (aspect - 0.62) / (1.35 - 0.62)));
  const s = w * w * (3 - 2 * w);
  const A = sample(KEYS_TALL, p), B = sample(KEYS_WIDE, p);
  const v = A.map((a, i) => a + (B[i] - a) * s);
  const [az, r, h, tx, ty, tz, fov] = v;
  // cel: ruch kamery po okręgu wokół środka domu, przesunięty w stronę celu na końcu (dojazd)
  const pos = new THREE.Vector3(Math.sin(az * DEG) * r, h, Math.cos(az * DEG) * r);
  // Przesunięcie osi optycznej zostawia tekstowi lewy margines, bez przesuwania modelu.
  const offset = s * Math.min(1, p/.14) * 1.65;
  return { pos, target: new THREE.Vector3(tx - Math.cos(az*DEG)*offset, ty, tz + Math.sin(az*DEG)*offset), fov };
}
