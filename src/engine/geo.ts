import raw from '../data/breka.json';

export interface KeyB { id: string; name: string; st: string[]; net: number; floors: number; osm: number[]; polys: number[][]; bruto: number }
export type P2 = [number, number];
export interface Route { nodes: Record<string, P2>; edges: [string, string, P2[]][] }
interface Raw { dem: number[]; key: KeyB[]; other: [number, string, number, number, number[]][]; roads: [string, string, number[]][]; stations: Record<string, { x: number; y: number; kw: number }>; routes: Record<'prof' | 'nasa', Route> }
export const GEO = raw as unknown as Raw;

// Lokalni metarski sistem: x istok, y sjever; ishodište 43,8712° N, 18,4180° E
export const ORIGIN = { lat: 43.8712, lon: 18.418 };
export const DEM = { n: 43, step: 25, half: 525 };
const at = (i: number, j: number) => GEO.dem[Math.min(42, Math.max(0, j)) * 43 + Math.min(42, Math.max(0, i))] / 10;
const cr = (a: number, b: number, c: number, d: number, t: number) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

// Mreža 25 m se bikubno zagladi na 5 m; isti teren koriste prikaz, zgrade i cijevi.
export const FINE = { n: 211, step: 5 };
const fine = new Float32Array(FINE.n * FINE.n);
for (let j = 0; j < FINE.n; j++) for (let i = 0; i < FINE.n; i++) {
  const u = i / 5, v = j / 5, a = Math.min(41, Math.floor(u)), b = Math.min(41, Math.floor(v)), r = [0, 1, 2, 3].map((k) => cr(at(a - 1, b + k - 1), at(a, b + k - 1), at(a + 1, b + k - 1), at(a + 2, b + k - 1), u - a));
  fine[j * FINE.n + i] = cr(r[0], r[1], r[2], r[3], v - b);
}
export const fineAt = (i: number, j: number) => fine[j * FINE.n + i];
/** nadmorska visina terena [m] u tački (x, y) */
export function ground(x: number, y: number) {
  const u = Math.min(FINE.n - 1.001, Math.max(0, (x + DEM.half) / FINE.step)), v = Math.min(FINE.n - 1.001, Math.max(0, (y + DEM.half) / FINE.step));
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  return fineAt(i, j) * (1 - a) * (1 - b) + fineAt(i + 1, j) * a * (1 - b) + fineAt(i, j + 1) * (1 - a) * b + fineAt(i + 1, j + 1) * a * b;
}
export const slopeAt = (x: number, y: number) => Math.hypot((ground(x + 5, y) - ground(x - 5, y)) / 10, (ground(x, y + 5) - ground(x, y - 5)) / 10);

export const FLOOR_H = 2.8; // pretpostavka visine etaže
export const KEY = GEO.key.map((b) => {
  const pts = b.polys.flatMap((p) => p.flatMap((_, i) => (i % 2 ? [] : [[p[i], p[i + 1]] as P2])));
  const z = pts.map((p) => ground(p[0], p[1])), base = Math.min(...z), h = b.floors * FLOOR_H + 1;
  const kw = b.st.reduce((s, k) => s + GEO.stations[k].kw, 0);
  return { ...b, base, zMax: Math.max(...z), h, top: base + h, kw, cx: pts.reduce((s, p) => s + p[0], 0) / pts.length, cy: pts.reduce((s, p) => s + p[1], 0) / pts.length };
});
export type KB = (typeof KEY)[number];
export const keyOf = (st: string) => KEY.find((b) => b.st.includes(st))!;
const STREET: Record<string, string> = { JN: 'J. Najtharta', HP: 'H. Polovine', HO: 'H. Orlovića', HS: 'H. Sušića', IM: 'I. Mujezinovića', JB: 'J. Bijelića' };
export const stName = (id: string) => (id === 'TC' ? 'Toplotna centrala' : `${STREET[id.slice(0, 2)]} ${id.slice(2)}`);
export const STATIONS = Object.keys(GEO.stations).filter((k) => k !== 'TC');

export interface Sample { s: number; x: number; y: number; z: number }
/** trasa po terenu, uzorkovana na ≈4 m; s je horizontalna stacionaža */
export function drape(pts: P2[]): { pts: Sample[]; L2: number; L3: number } {
  const o: Sample[] = [{ s: 0, x: pts[0][0], y: pts[0][1], z: ground(pts[0][0], pts[0][1]) }];
  let s = 0, L3 = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / 4));
    for (let k = 1; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n, z = ground(x, y), q = o[o.length - 1];
      s += d / n; L3 += Math.hypot(d / n, z - q.z); o.push({ s, x, y, z });
    }
  }
  return { pts: o, L2: s, L3 };
}
