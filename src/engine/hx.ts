import { DESIGN, Group, slide, water } from './tables';

/** Srednja logaritamska razlika temperatura, protivstrujni tok. */
export function lmtd(tP1: number, tP2: number, tS1: number, tS2: number) {
  // P1 ulaz primara, P2 izlaz primara, S1 ulaz sekundara (povrat), S2 izlaz sekundara (polaz)
  const a = tP1 - tS2, b = tP2 - tS1;
  if (a <= 0 || b <= 0) return NaN;
  return Math.abs(a - b) < 1e-6 ? a : (a - b) / Math.log(a / b);
}
/** Bošnjakovićeva radna karakteristika Φ = f(kA/Cs, Cs/Cp) za protivstrujni izmjenjivač. */
export function phi(kACs: number, CsCp: number) {
  if (Math.abs(CsCp - 1) < 1e-9) return kACs / (1 + kACs);
  const e = Math.exp(-(1 - CsCp) * kACs);
  return (1 - e) / (1 - CsCp * e);
}
/** Efikasnost ε = f(NTU, Cmin/Cmax), protivstrujno. */
export function epsilon(ntu: number, c: number) {
  if (Math.abs(c - 1) < 1e-9) return ntu / (1 + ntu);
  const e = Math.exp(-ntu * (1 - c));
  return (1 - e) / (1 - c * e);
}
export interface HX { Q: number; tP1: number; tP2: number; tS1: number; tS2: number; lm: number; kA: number; mP: number; mS: number; Cs: number; Cp: number; phi: number }
/** Nominalna tačka: iz snage i četiri temperature slijede kA [kW/K] i oba protoka [kg/s]. */
export function design(Q: number, tP1: number, tP2: number, tS2: number, tS1: number): HX {
  const lm = lmtd(tP1, tP2, tS1, tS2), Cp = Q / (tP1 - tP2), Cs = Q / (tS2 - tS1);
  const cP = water((tP1 + tP2) / 2).cp / 1000, cS = water((tS1 + tS2) / 2).cp / 1000;
  return { Q, tP1, tP2, tS1, tS2, lm, kA: Q / lm, mP: Cp / cP, mS: Cs / cS, Cs, Cp, phi: (tS2 - tS1) / (tP1 - tS1) };
}
/** Kriva grijanja sekundara uz konstantan protok; radijatorski eksponent n. */
export function secondary(load: number, tS2n: number, tS1n: number, ti = DESIGN.ti, n = 1.3) {
  const dm = ((tS2n + tS1n) / 2 - ti) * Math.pow(load, 1 / n), dT = (tS2n - tS1n) * load;
  return { sup: ti + dm + dT / 2, ret: ti + dm - dT / 2 };
}
export const tokAt = (load: number) => DESIGN.ti - load * (DESIGN.ti - DESIGN.tok);
/** Djelimično opterećenje uz kA = const i ṁs = const: traži se Cs/Cp koji daje potrebno Φ. */
export function offDesign(d: HX, load: number, g: Group): HX & { load: number; tok: number } {
  const tok = tokAt(load), s = secondary(load, d.tS2, d.tS1), tP1 = slide(g, tok), Q = d.Q * load;
  const need = (s.sup - s.ret) / (tP1 - s.ret), N = d.kA / d.Cs;
  let lo = 1e-6, hi = 1e4; // Φ opada sa Cs/Cp
  for (let i = 0; i < 200; i++) { const mid = Math.sqrt(lo * hi); if (phi(N, mid) > need) lo = mid; else hi = mid; }
  const R = Math.sqrt(lo * hi), Cp = d.Cs / R, tP2 = tP1 - Q / Cp;
  return { ...d, load, tok, Q, tP1, tP2, tS1: s.ret, tS2: s.sup, lm: lmtd(tP1, tP2, s.ret, s.sup), Cp, mP: Cp / (water((tP1 + tP2) / 2).cp / 1000), phi: need };
}
/** Toplotna pumpa voda–voda: dimenzioniše se na isparivačku stranu. */
export function heatPump(Qc: number, cop: number, tSrcIn: number, tSrcOut: number, tCondOut: number) {
  const Pel = Qc / cop, Qe = Qc - Pel, m = Qe / ((water((tSrcIn + tSrcOut) / 2).cp / 1000) * (tSrcIn - tSrcOut));
  return { Pel, Qe, m, carnot: (tCondOut + 273.15) / Math.max(0.1, tCondOut - tSrcOut) };
}
