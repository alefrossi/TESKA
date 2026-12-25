import met from '../data/met.json';
import { DESIGN } from './tables';
export type Season = 'sve' | '2021' | '2022' | '2023' | '2024';
const M = met as unknown as Record<string, number[]>;
export const YEARS = ['2021', '2022', '2023', '2024'];
export const seasonName = (s: Season) => (s === 'sve' ? 'Prosjek četiri sezone' : `${s}/${String(+s + 1).slice(2)}`);
/** Satni niz: temperatura, sat u danu i težina (h). Prosjek sezona = svi sati, svaki s težinom 1/4. */
export function series(s: Season) { const ys = s === 'sve' ? YEARS : [s], w = 1 / ys.length; return { w, T: ys.flatMap((y) => M[y].map((v) => v / 10)), h: ys.flatMap((y) => M[y].map((_, i) => i % 24)) }; }
export interface Stat { hours: number; mean: number; min: number; G24: number; Gop: number; opH: number }
/** G24: stepen-sati cijele sezone; Gop: samo u satima grijanja [K·h] */
export function stat(s: Season, from = 6, to = 22): Stat {
  const { w, T, h } = series(s); let sum = 0, G24 = 0, Gop = 0, op = 0, min = 99;
  T.forEach((t, i) => { sum += t; min = Math.min(min, t); const d = Math.max(0, DESIGN.ti - t); G24 += d; if (h[i] >= from && h[i] < to) { Gop += d; op++; } });
  return { hours: T.length * w, mean: sum / T.length, min, G24: G24 * w, Gop: Gop * w, opH: op * w };
}
export interface Profile { load: Float64Array; w: number; k: number; max: number; hours: number; E: number; hb: number[] }
/** Profil opterećenja: Φ = k(ti − t) u satima grijanja, uz jutarnji dodatak u prvom satu. k slijedi iz uslova ∫Φdτ = E [MWh]. */
export function profile(s: Season, E: number, boost: number, from = 6, to = 22): Profile {
  const { w, T, h } = series(s), x = new Float64Array(T.length); let S = 0;
  T.forEach((t, i) => { if (h[i] >= from && h[i] < to) x[i] = Math.max(0, DESIGN.ti - t) * (h[i] === from ? 1 + boost : 1); S += x[i]; });
  const k = (E * 1000) / (S * w), day = new Array(24).fill(0), n = new Array(24).fill(0);
  for (let i = 0; i < x.length; i++) { x[i] *= k; day[h[i]] += x[i]; n[h[i]]++; }
  const load = x.slice().sort().reverse(); let on = 0; while (on < load.length && load[on] > 0) on++;
  return { load, w, k, max: load[0], hours: on * w, E, hb: day.map((v, i) => v / n[i]) };
}
