// Jedna, wspólna definicja domu: wymiary, ściany, otwory. Z niej powstają rzut na papierze,
// świetlny obrys, mury, więźba, dach, stolarka i elewacja — dlatego okna, komin i wejście
// pozostają w tym samym miejscu we wszystkich fazach.

export const DEG = Math.PI / 180;

export function subtract(intervals, cuts) {
  let out = intervals.map(i => [...i]);
  for (const [c0, c1] of cuts) {
    const next = [];
    for (const [a, b] of out) {
      if (c1 <= a || c0 >= b) { next.push([a, b]); continue; }
      if (c0 > a) next.push([a, c0]);
      if (c1 < b) next.push([c1, b]);
    }
    out = next;
  }
  return out.filter(([a, b]) => b - a > 1e-4);
}

export function makeHouse() {
  const y0 = 0.45;          // poziom posadzki (wierzch płyty fundamentowej)
  const HB = 0.25;          // wysokość warstwy pustaków
  const BL = 0.375;         // długość pustaka ze spoiną
  const T = 0.30;           // grubość muru
  const X = 6.0, Z = 4.25;  // połowa wymiarów zewnętrznych (12 × 8,5 m)
  const courses = 11;       // 2,75 m muru + 0,25 m wieńca
  const yW = y0 + courses * HB;     // wierzch muru parteru
  const yE = yW + 0.25;             // wierzch wieńca = poziom okapu
  const pitch = 40 * DEG, k = Math.tan(pitch);
  const yR = yE + Z * k;            // kalenica (spód krokwi w osi)
  const ins = 0.15;                 // ocieplenie + tynk

  // Otwory: u wzdłuż ściany (m, współrzędna świata), y względem posadzki.
  const door = { u0: -1.625, u1: -0.5, y0: 0, y1: 2.25, kind: 'door' };
  const walls = [
    { name: 'F', axis: 'x', c: Z - T / 2, n: 1, t: T, u0: -X, u1: X, openings: [
      { u0: -4.875, u1: -3.375, y0: 0.75, y1: 2.25, kind: 'window' },
      door,
      { u0: 0.75, u1: 4.875, y0: 0, y1: 2.25, kind: 'big', mullions: 2 },
    ] },
    { name: 'E', axis: 'z', c: X - T / 2, n: 1, t: T, u0: -(Z - T), u1: Z - T, openings: [
      { u0: -2.0, u1: 2.0, y0: 0, y1: 2.50, kind: 'window', mullions: 1 },
    ] },
    { name: 'B', axis: 'x', c: -(Z - T / 2), n: -1, t: T, u0: -X, u1: X, openings: [
      { u0: -3.75, u1: -1.5, y0: 0, y1: 2.25, kind: 'big', mullions: 1 },
      { u0: 1.5, u1: 3.75, y0: 0.75, y1: 2.25, kind: 'window' },
    ] },
    { name: 'W', axis: 'z', c: -(X - T / 2), n: -1, t: T, u0: -(Z - T), u1: Z - T, openings: [
      { u0: 0.75, u1: 2.25, y0: 0.75, y1: 2.25, kind: 'window' },
    ] },
  ];
  const gables = [
    { name: 'GE', axis: 'z', c: X - T / 2, n: 1, t: T, u0: -Z, u1: Z, openings: [
      { u0: -1.26, u1: 1.26, y0: 3.25, y1: 5.25, kind: 'window', mullions: 1 },
    ] },
    { name: 'GW', axis: 'z', c: -(X - T / 2), n: -1, t: T, u0: -Z, u1: Z, openings: [
      { u0: -0.5, u1: 0.5, y0: 3.5, y1: 5.0, kind: 'window' },
    ] },
  ];
  const roofY = z => yE + (Z - Math.abs(z)) * k; // spód krokwi / wierzch szczytu
  const chimney = { x: 2.6, z: -0.95, s: 0.62, top: yR + 1.05 };
  const roofWindows = [{ x: -3.1, along: 2.0, w: 0.78, l: 1.4 }, { x: -1.9 + 5.4, along: 2.0, w: 0.78, l: 1.4 }];

  return { y0, HB, BL, T, X, Z, courses, yW, yE, pitch, k, yR, ins, walls, gables, door, roofY, chimney, roofWindows, subtract };
}

// Pozycja w układzie ściany: u wzdłuż, y wysokość bezwzględna, d przesunięcie wzdłuż normalnej ściany od osi muru.
export function wallPoint(w, u, y, d = 0) {
  return w.axis === 'x' ? [u, y, w.c + w.n * d] : [w.c + w.n * d, y, u];
}
