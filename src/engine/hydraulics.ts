import { PIPES, PipeRow, pipe, water } from './tables';

export const G = 9.81;
/** Koeficijent trenja. Haalandov izraz reproducira profesorov Excel (Predavanje 11) unutar 0,1 %. */
export function friction(Re: number, kd: number) {
  if (Re < 1) return 0;
  if (Re < 2320) return 64 / Re;
  return 1 / (-1.8 * Math.log10(Math.pow(kd / 3.7, 1.11) + 6.9 / Re)) ** 2;
}
/** Implicitni izraz s Predavanja 2: 1/√λ = 1,14 − 0,86·ln(k/D + 9,35/(Re·√λ)). Služi kao kontrola, daje oko 2–3 % veće λ. */
export function frictionImplicit(Re: number, kd: number) {
  let x = 7;
  for (let i = 0; i < 50; i++) x = 1.14 - 0.86 * Math.log(kd + (9.35 * x) / Re);
  return 1 / (x * x);
}
export interface Flow { p: PipeRow; m: number; V: number; v: number; Re: number; lambda: number; R: number; rho: number }
/** Stanje toka u cijevi za toplotnu snagu Q [kW] i režim tP/tR. Svojstva na srednjoj temperaturi, kao u profesorovom alatu. */
export function pipeFlow(Q: number, dn: number, tP: number, tR: number, k = 0.01, part = 1): Flow {
  const w = water((tP + tR) / 2), p = pipe(dn), d = p.di / 1000;
  const m = ((Q * 1000) / (w.cp * (tP - tR))) * part, V = m / w.rho, v = V / ((Math.PI * d * d) / 4), Re = (v * d) / w.nu, lambda = friction(Re, k / p.di);
  return { p, m, V: V * 3600, v, Re, lambda, R: ((lambda / d) * w.rho * v * v) / 2, rho: w.rho };
}
export const R_MIN = 80, R_LOW = 100, R_MAX = 200, V_MAX = 3;
/** Najmanji DN koji ne prelazi 200 Pa/m i 3 m/s. */
export function pickDN(Q: number, tP: number, tR: number, k = 0.01) {
  for (const p of PIPES) { const f = pipeFlow(Q, p.dn, tP, tR, k); if (f.R <= R_MAX && f.v <= V_MAX) return p.dn; }
  return PIPES[PIPES.length - 1].dn;
}
export type Verdict = { ok: boolean; text: string };
export function judge(f: Flow, smaller?: Flow): Verdict {
  if (f.v > V_MAX) return { ok: false, text: 'brzina iznad 3 m/s' };
  if (f.R > R_MAX) return { ok: false, text: 'iznad 200 Pa/m' };
  if (f.R < R_LOW && smaller && (smaller.R > R_MAX || smaller.v > V_MAX)) return { ok: true, text: `manji DN ima ${Math.round(smaller.R)} Pa/m` };
  if (f.R < R_MIN) return { ok: false, text: 'ispod 80 Pa/m' };
  if (f.R < R_LOW) return { ok: true, text: '80–100 Pa/m, donja granica' };
  return { ok: true, text: 'u preporuci' };
}
