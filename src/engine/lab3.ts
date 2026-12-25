import type { Project } from '../store';
import { netIn, netOf } from '../store';
import { G, pipeFlow } from './hydraulics';
import { Net, Seg, solve } from './network';

/** Laboratorija 03: put do jednog potrošača pri zadanom protoku i lokalni otpori jedne dionice. */
export interface Lab3 { st: string; part: number; k: number; loc: number; seg: string; nK: number; nT: number; nV: number; done: Record<string, boolean> }
export function lab3Defaults(p: Project): Lab3 { const { net } = netOf(p); return { st: net.crit, part: 1, k: p.k, loc: p.loc, seg: net.path(net.crit)[0].to, nK: 4, nT: 2, nV: 2, done: {} }; }
/** Koeficijenti lokalnih gubitaka. Ogranak i protočni ventil: Predavanje 2, sl. 7. Koljeno: uobičajena vrijednost za luk r ≈ 1,5 d. */
export const XI = { koljeno: 0.3, ogranak: 1.3, ventil: (dn: number) => (dn >= 100 ? 0.6 : dn >= 65 ? 0.7 : 1) };
export const DP_SUB = 100, DP_TC = 100;
export function lab3(p: Project, i: Lab3) {
  const N = netIn(p), inp = { ...N, k: i.k, loc: i.loc }, base = netOf(p).net;
  // DN-ovi ostaju iz projekta: laboratorija mijenja uslove, a ne cijevi
  const net: Net = solve({ ...inp, dn: Object.fromEntries(base.segs.map((s) => [s.id, s.dn])) });
  const at = (s: Seg, f: number) => { const w = pipeFlow(s.Q, s.dn, N.tP, N.tR, i.k, f), lin = (w.R * 2 * s.L) / 1000, tot = lin / (1 - i.loc); return { s, w, lin, loc: tot - lin, tot }; };
  const sum = (st: string, f: number) => net.path(st).reduce((a, s) => a + at(s, f).tot, 0), rows = net.path(i.st).map((s) => at(s, i.part)), path = rows.reduce((a, r) => a + r.tot, 0), critN = net.crit;
  const pumpDp = (f: number) => sum(critN, f) + DP_SUB + DP_TC, kPa = 1000 / (net.segs[0].f.rho * G), avail = pumpDp(i.part) - DP_TC - path;
  const seg = net.byTo[i.seg] ?? net.segs[0], a = at(seg, i.part), xi = i.nK * XI.koljeno + i.nT * XI.ogranak + i.nV * XI.ventil(seg.dn), dyn = (a.w.rho * a.w.v ** 2) / 2000, locXi = xi * dyn;
  return { net, rows, path, crit: critN, dp: pumpDp(i.part), H: pumpDp(i.part) * kPa, V: net.V * i.part, kPa, pumpDp, avail, seg, a, xi, dyn, locXi, shareXi: locXi / (locXi + a.lin), xiV: XI.ventil(seg.dn) };
}
export type Lab3Res = ReturnType<typeof lab3>;
