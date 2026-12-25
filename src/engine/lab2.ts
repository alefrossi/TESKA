import type { Project } from '../store';
import { netOf } from '../store';
import { R_MAX, R_MIN, V_MAX, friction, frictionImplicit, judge, pickDN } from './hydraulics';
import { DS, PIPES, water } from './tables';

/** Laboratorija 02: jedna dionica. Polazi od dionice iz projekta, a promjene ostaju u laboratoriji dok se DN ne upiše. */
export interface Lab2 { seg: string; Q: number; L: number; dn: number; k: number; ds: DS; tP: number; tR: number; tg: number; done: Record<string, boolean> }
export function lab2Defaults(p: Project, to?: string): Lab2 { const { net } = netOf(p), s = (to && net.byTo[to]) || net.byTo[p.station]; return { seg: s.to, Q: s.Q, L: Math.round(s.L), dn: s.dn, k: p.k, ds: p.ds, tP: p.tP, tR: p.tR, tg: p.tg, done: {} }; }
/** Isti račun kao pipeFlow, ali za bilo koji unutrašnji prečnik [mm]: treba za neprekidnu krivu između standardnih DN-ova. */
export function flowAt(Q: number, di: number, tP: number, tR: number, k: number) {
  const w = water((tP + tR) / 2), d = di / 1000, m = (Q * 1000) / (w.cp * (tP - tR)), v = (4 * m) / (w.rho * Math.PI * d * d), Re = (v * d) / w.nu, lambda = friction(Re, k / di);
  return { m, v, Re, lambda, R: ((lambda / d) * w.rho * v * v) / 2, w };
}
export const DN_LAB = PIPES.filter((x) => x.dn >= 25 && x.dn <= 300);
/** λ u području potpune hrapavosti i za hidraulički glatku cijev: granice između kojih leži radna tačka. */
export const lamRough = (kd: number) => 1 / (-2 * Math.log10(kd / 3.7)) ** 2;
export const lamSmooth = (Re: number) => friction(Re, 0);
export function lab2(p: Project, i: Lab2) {
  const pipe = DN_LAB.find((x) => x.dn === i.dn) ?? DN_LAB[0], f = flowAt(i.Q, pipe.di, i.tP, i.tR, i.k), tm = (i.tP + i.tR) / 2;
  const rows = DN_LAB.map((x) => { const g = flowAt(i.Q, x.di, i.tP, i.tR, i.k); return { x, ...g, q: (['DS1', 'DS2', 'DS3'] as DS[]).map((d) => x.u[d] * (tm - i.tg)) }; });
  const n = DN_LAB.indexOf(pipe), sm = rows[n - 1], u = pipe.u[i.ds], q = u * (tm - i.tg), loss = (q * i.L) / 1000, as = (r: { v: number; R: number }) => r as unknown as Parameters<typeof judge>[0];
  return { pipe, f, rows, best: pickDN(i.Q, i.tP, i.tR, i.k), verdict: judge(as(f), sm && as(sm)), strict: f.R >= R_MIN && f.R <= R_MAX && f.v <= V_MAX, lin: (2 * i.L * f.R) / 1000, u, tm, q, loss, share: loss / i.Q, wall: (pipe.jacket[i.ds] - pipe.dOut) / 2, lamC: frictionImplicit(f.Re, i.k / pipe.di), kd: i.k / pipe.di };
}
export type Lab2Res = ReturnType<typeof lab2>;
