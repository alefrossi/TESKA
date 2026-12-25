import type { Project } from '../store';
import { results } from './results';
import { G } from './hydraulics';
import { Cubic, Reg, duty, head, operating } from './pump';

/** Laboratorija 04. Ručni način: biraš broj obrtaja i prigušenje mreže, a radna tačka je presjek krivih. Regulacija: biraš potražnju, a obrtaje određuje regulator. */
export interface Lab4 { mode: 'rucno' | 'reg'; n: number; N: number; z: number; f: number; reg: Reg; done: Record<string, boolean> }
export const lab4Defaults = (p: Project): Lab4 => ({ mode: 'rucno', n: 1, N: p.les.pumps, z: 1, f: 0.5, reg: p.les.reg, done: {} });
/** Zakoni sličnosti primijenjeni na polinom: h(V, n) = n²·h(V/n). */
export const scale = (c: Cubic, n: number): Cubic => [c[0] * n * n, c[1] * n, c[2], c[3] / n];
export function lab4(p: Project, i: Lab4) {
  const r = results(p), P = r.pump, one = P.Vn / P.N, kN = (P.Hn - P.Hfix) / P.Vn ** 2, eta = (v: number, n: number) => { const x = v / (one * n); return Math.max(0.05, P.eH * (2 * x - x * x)); };
  const power = (V: number, H: number, e: number) => ((V / 3600) * P.rho * G * H) / (e * P.eM) / 1000, hyd = (V: number, H: number) => ((V / 3600) * P.rho * G * H) / 1000;
  let n = i.n, V: number, H: number, on = i.N, need: number;
  if (i.mode === 'rucno') {
    const c = scale(P.c, n), stuck = c[0] <= P.Hfix, o = stuck ? { V: 0, h: c[0] } : operating(c, i.N, kN * i.z, P.Hfix); V = o.V; H = o.h; need = P.Hfix + kN * V * V;
  } else { const d = duty({ ...P, N: i.N, reg: i.reg, one }, i.f); n = d.n; V = d.V; H = d.H; on = d.on; need = d.need; }
  const v = V / on, e = V > 0 ? eta(v, n) : 0, hy = hyd(V, H);
  return { P: { ...P, one }, c: P.c, cn: scale(P.c, n), one, kN, n, V, H, on, need, throttle: Math.max(0, H - need), eta: e, hyd: hy, el: V > 0 ? power(V, H, e) : 0, stuck: V === 0, z: i.mode === 'rucno' ? i.z : 1, etaAt: eta, power, curve: (x: number, m = 1, k = 1) => head(scale(P.c, m), x / k), sys: (x: number, z = 1) => P.Hfix + kN * z * x * x, reach: head(P.c, P.Vn / i.N) >= P.Hn };
}
export type Lab4Res = ReturnType<typeof lab4>;
