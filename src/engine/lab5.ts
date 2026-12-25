import type { Project } from '../store';
import { netIn, netOf } from '../store';
import { G } from './hydraulics';
import { keyOf } from './geo';
import { Piezo, piezo, solve } from './network';
import { water } from './tables';

/** Laboratorija 05: piezometarske linije nad stvarnim terenom. s je položaj mjernog mjesta duž trase. */
export interface Lab5 { st: string; part: number; pStat: number; roof: boolean; s: number; done: Record<string, boolean> }
export function lab5Defaults(p: Project): Lab5 { const { net } = netOf(p); return { st: net.crit, part: 1, pStat: net.pStat, roof: p.roof, s: 0, done: {} }; }
export const PN = 1600;
export function lab5(p: Project, i: Lab5) {
  const I = { ...netIn(p), pStat: i.pStat, roof: i.roof }, net = solve(I), pz = piezo(net, I, i.st, i.part), rho = net.segs[0].f.rho, rg = (rho * G) / 1000, L = pz.pts[pz.pts.length - 1].s, s = Math.min(L, Math.max(0, i.s));
  const at = (q: Piezo[], x: number): Piezo => { const k = Math.max(1, q.findIndex((y) => y.s >= x - 1e-9)), a = q[k - 1], b = q[k], t = b.s === a.s ? 0 : (x - a.s) / (b.s - a.s), f = (u: 'z' | 'sup' | 'ret') => a[u] + (b[u] - a[u]) * t; return { s: x, z: f('z'), sup: f('sup'), ret: f('ret') }; };
  const c = at(pz.pts, s), end = pz.pts[pz.pts.length - 1], b = keyOf(i.st), kPa = (h: number, z: number) => (h - z) * rg, top = b.top, xy = net.path(i.st).flatMap((q) => q.pts.map((t) => ({ s: q.s0 + t.s, x: t.x, y: t.y, z: t.z })));
  const all = net.segs.filter((q) => q.station).flatMap((q) => piezo(net, I, q.station!, i.part).pts.map((t) => kPa(t.sup, t.z)));
  const roofs = net.segs.filter((q) => q.station).map((q) => ({ st: q.station!, p: kPa(pz.hStat, i.roof ? keyOf(q.station!).top : q.pts[q.pts.length - 1].z) })), low = roofs.reduce((a, q) => (q.p < a.p ? q : a));
  return { net, I, pz, both: [piezo(net, I, i.st, 1), piezo(net, I, i.st, 0.25)], L, s, c, end, rg, b, top, xy, pS: kPa(c.sup, c.z), pR: kPa(c.ret, c.z), pSt: kPa(pz.hStat, c.z), dpEnd: (end.sup - end.ret) * rg, roofStat: kPa(pz.hStat, top), roofSup: kPa(end.sup, top), roofRet: kPa(end.ret, top), maxP: Math.max(...all), low, pv: (water(p.tP).pv - 1.013) * 100, kPa };
}
export type Lab5Res = ReturnType<typeof lab5>;
