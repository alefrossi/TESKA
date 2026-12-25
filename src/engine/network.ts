import { Flow, G, Verdict, judge, pickDN, pipeFlow } from './hydraulics';
import { DS, PIPES, pipe, water } from './tables';
import { GEO, P2, Route, Sample, drape, keyOf } from './geo';

export interface NetIn {
  route: Route; routeId: string; kw: Record<string, number>; dn: Record<string, number>;
  tP: number; tR: number; k: number; loc: number; ds: DS; tg: number; dpSub: number; dpTC: number; pStat: number | null; roof: boolean; pMin: number;
}
export interface Seg {
  id: string; from: string; to: string; Q: number; pts: Sample[]; L2: number; L: number; dz: number; dn: number; auto: boolean; f: Flow;
  dpLin: number; dpLoc: number; dp: number; q: number; loss: number; verdict: Verdict; station: string | null; s0: number; dpTo: number;
}
export interface Net {
  segs: Seg[]; byTo: Record<string, Seg>; Q: number; m: number; V: number; len: number; crit: string; dpCrit: number; dpPump: number; H: number;
  loss: number; path: (st: string) => Seg[]; zTC: number; zTop: number; zTopAt: string; zLow: number; pStatMin: number; pStat: number; pMaxSup: number; pMaxAt: string; byDN: [number, number][];
}

/** Razgranata mreža: snaga dionice je zbir podstanica nizvodno; svaka dionica je dio cjevovoda između dva račvanja. */
export function solve(i: NetIn): Net {
  const kids: Record<string, typeof i.route.edges> = {};
  for (const e of i.route.edges) (kids[e[0]] ??= []).push(e);
  const load = (n: string): number => (i.kw[n] ?? 0) + (kids[n] ?? []).reduce((s, e) => s + load(e[1]), 0);
  const segs: Seg[] = [], byTo: Record<string, Seg> = {}, tg = i.tg;
  const walk = (n: string, s0: number, dp0: number) => {
    for (const [a, b, mid] of kids[n] ?? []) {
      const Q = load(b), line: P2[] = [i.route.nodes[a], ...mid, i.route.nodes[b]], d = drape(line), id = `${i.routeId}:${b}`;
      const over = i.dn[id], dn = over ?? pickDN(Q, i.tP, i.tR, i.k), f = pipeFlow(Q, dn, i.tP, i.tR, i.k);
      const smaller = PIPES[PIPES.findIndex((p) => p.dn === dn) - 1];
      // stvarna dužina cijevi × 2 (razvod i povrat); lokalni gubici kao udio ukupnog pada
      const dpLin = (f.R * d.L3 * 2) / 1000, dp = dpLin / (1 - i.loc), q = pipe(dn).u[i.ds] * ((i.tP + i.tR) / 2 - tg);
      const s: Seg = { id, from: a, to: b, Q, pts: d.pts, L2: d.L2, L: d.L3, dz: d.pts[d.pts.length - 1].z - d.pts[0].z, dn, auto: over === undefined, f, dpLin, dpLoc: dp - dpLin, dp, q, loss: (q * d.L3) / 1000, verdict: judge(f, smaller && pipeFlow(Q, smaller.dn, i.tP, i.tR, i.k)), station: b in i.kw ? b : null, s0, dpTo: dp0 + dp };
      segs.push(s); byTo[b] = s; walk(b, s0 + d.L2, dp0 + dp);
    }
  };
  walk('TC', 0, 0);
  const path = (st: string) => { const o: Seg[] = []; let n = st; while (byTo[n]) { o.unshift(byTo[n]); n = byTo[n].from; } return o; };
  const ends = segs.filter((s) => s.station), c = ends.reduce((a, b) => (b.dpTo > a.dpTo ? b : a)), w = water((i.tP + i.tR) / 2), rg = (w.rho * G) / 1000;
  const zTC = segs[0].pts[0].z, zs = segs.flatMap((s) => s.pts.map((p) => p.z)), zLow = Math.min(...zs);
  // Ako su izmjenjivači u postojećim krovnim kotlovnicama, primar se penje do krova: to je najviša tačka mreže.
  const tops = ends.map((s) => ({ id: s.station!, z: i.roof ? keyOf(s.station!).top : s.pts[s.pts.length - 1].z }));
  const top = tops.reduce((a, b) => (b.z > a.z ? b : a)), zGround = Math.max(...zs), zTop = Math.max(top.z, zGround);
  const pStatMin = i.pMin + rg * (zTop - zTC), pStat = i.pStat ?? Math.ceil(pStatMin / 50) * 50, dpPump = c.dpTo + i.dpSub + i.dpTC;
  // najveći pritisak: polaz u najnižoj tački (pumpa radi, usis na statičkom pritisku)
  let pMaxSup = pStat + dpPump, pMaxAt = 'TC';
  for (const s of segs) { const L = s.pts[s.pts.length - 1].s; for (const p of s.pts) { const v = pStat + dpPump - i.dpTC - (s.dpTo - s.dp + (s.dp * p.s) / L) / 2 - rg * (p.z - zTC); if (v > pMaxSup) { pMaxSup = v; pMaxAt = s.to; } } }
  const m = new Map<number, number>(); for (const s of segs) m.set(s.dn, (m.get(s.dn) ?? 0) + s.L);
  const Q = load('TC'), F = segs[0].f;
  return { segs, byTo, Q, m: F.m, V: F.V, len: segs.reduce((a, s) => a + s.L, 0), crit: c.station!, dpCrit: c.dpTo, dpPump, H: dpPump / rg, loss: segs.reduce((a, s) => a + s.loss, 0), path, zTC, zTop, zTopAt: top.id, zLow, pStatMin, pStat, pMaxSup, pMaxAt, byDN: [...m].sort((a, b) => b[0] - a[0]) };
}

export interface Piezo { s: number; z: number; sup: number; ret: number }
/** Piezometarske linije u metrima nadmorske visine. part je udio nominalnog protoka; pritisak se održava na usisu pumpe. */
export function piezo(n: Net, i: NetIn, st: string, part: number): { pts: Piezo[]; dpPump: number; hStat: number; hMax: (z: number) => number } {
  const rho = water((i.tP + i.tR) / 2).rho, k = 1000 / (rho * G), hS = n.zTC + n.pStat * k;
  const scale = (s: Seg) => { const f = pipeFlow(s.Q, s.dn, i.tP, i.tR, i.k, part); return ((f.R * s.L * 2) / 1000) / (1 - i.loc); };
  // pumpa drži potrebni Δp kod kritičnog potrošača (Δp = const na kraju mreže)
  const dpPump = n.path(n.crit).reduce((a, s) => a + scale(s), 0) + i.dpSub + i.dpTC;
  const pts: Piezo[] = []; let used = 0;
  for (const s of n.path(st)) {
    const dp = scale(s), L = s.pts[s.pts.length - 1].s;
    for (const p of s.pts) { const d = used + (dp * p.s) / L; pts.push({ s: s.s0 + p.s, z: p.z, ret: hS + (d / 2) * k, sup: hS + (dpPump - i.dpTC - d / 2) * k }); }
    used += dp;
  }
  return { pts, dpPump, hStat: hS, hMax: (z) => z + 1600 * k };
}
export const baseKW = () => Object.fromEntries(Object.entries(GEO.stations).filter(([k]) => k !== 'TC').map(([k, v]) => [k, v.kw]));
