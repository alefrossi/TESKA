// Jedan lanac proračuna za svih 12 tačaka. Svaka tačka čita rezultate prethodnih, ništa se ne unosi dvaput.
import type { Project } from '../store';
import { netOf } from '../store';
import { KEY, STATIONS } from './geo';
import { Net, NetIn, piezo } from './network';
import { HX, design, heatPump, offDesign, secondary, tokAt } from './hx';
import { DESIGN, slide, water } from './tables';
import { Cubic, Duty, PumpIn, cubic, duty } from './pump';
import { Profile, Stat, profile, series, stat } from './season';
import { G } from './hydraulics';
import { baseKW } from './network';
import { keyOf } from './geo';

export const BASE = baseKW();
/** Tabela daje površinu cijele zgrade; na podstanice se dijeli srazmjerno postojećim snagama. */
export function netShare(st: string) { const b = keyOf(st), s = b.st.reduce((a, k) => a + BASE[k], 0); return (b.net * BASE[st]) / s; }
export const LOADS = [1, 0.75, 0.5, 0.25];
export interface OD { load: number; tok: number; Q: number; tP1: number; tP2: number; tS2: number; tS1: number; mP: number; phi: number; r: number }
export interface Res {
  net: Net; i: NetIn; TP: boolean; hx: HX; od: OD[]; flow: (x: number) => number; ret: (x: number) => number;
  area: number; E: number; perB: { id: string; name: string; net: number; E: number }[]; HDA: number; HDL: number; st: Stat;
  prof: Profile; Qn: number; bins: { f: number; h: number }[]; fullH: number; over: number;
  pump: PumpIn; pts: [number, number][]; duty: Duty[]; Eel: number; elShare: number; Edu: { d: Duty; h: number; E: number }[];
  loss: { tR: number; tP: number; tm: number; tg: number; q: number; E: number; share: number; hours: number; rows: { dn: number; L: number; u: number; q: number; E: number }[] }; Esrc: number;
  valve: { kvs: number; V: number; kv: number; dp: number; set: number; a: number; mMax: number };
}
export const SETT_HA = 7.6364; // Predavanje 7, slajd 47
export const KVS = [1.6, 2.5, 4, 6.3, 10, 16, 25, 40, 63];
export const defPts = (V: number, H: number): [number, number][] => ([[0, 1.22], [0.5, 1.17], [1, 1.02], [1.4, 0.78]] as const).map(([a, b]) => [+(a * V).toFixed(1), +(b * H).toFixed(1)]);

let memo: { p: Project; r: Res } | null = null;
export function results(p: Project): Res {
  if (memo && memo.p === p) return memo.r;
  const { net, i } = netOf(p), m = p.m1, L = p.les, TP = p.evap < 1, kw = p.kw[p.station], tP1 = slide(p.group, DESIGN.tok), hx = design(kw, tP1, m.tP2, m.tS2, m.tS1);
  // 6: podstanica
  const hp = heatPump(kw, m.cop, p.tP, p.tR, m.tS2);
  const one = (x: number): OD => { if (TP) { const s = secondary(x, m.tS2, m.tS1); return { load: x, tok: tokAt(x), Q: kw * x, tP1: p.tP, tP2: p.tR, tS2: s.sup, tS1: s.ret, mP: hp.m * x, phi: NaN, r: NaN }; } const o = offDesign(hx, x, p.group); return { load: x, tok: o.tok, Q: o.Q, tP1: o.tP1, tP2: o.tP2, tS2: o.tS2, tS1: o.tS1, mP: o.mP, phi: o.phi, r: hx.Cs / o.Cp }; };
  const od = LOADS.map(one), N = 60, grid = Array.from({ length: N + 1 }, (_, k) => one(Math.max(0.02, k / N))), mN = grid[N].mP;
  const at = (x: number, f: (o: OD) => number) => { const y = Math.min(1, Math.max(0, x)) * N, k = Math.min(N - 1, Math.floor(y)); return f(grid[k]) + (f(grid[k + 1]) - f(grid[k])) * (y - k); };
  const flow = (x: number) => (x <= 0 ? 0 : at(x, (o) => o.mP) / mN), ret = (x: number) => at(x, (o) => o.tP2);
  // 8: energija
  const perB = KEY.map((b) => ({ id: b.id, name: b.name, net: b.net, E: (b.net * m.e) / 1000 })), area = KEY.reduce((s, b) => s + b.net, 0), E = (area * m.e) / 1000, HDA = E / SETT_HA, HDL = E / net.len;
  // 11: profil opterećenja; mreža prenosi isporučenu toplotu
  const st = stat(L.season), prof = profile(L.season, E, L.boost), Qn = STATIONS.reduce((s, k) => s + p.kw[k], 0);
  // 4 i 9: pumpe
  const rho = net.segs[0].f.rho, kPa = 1000 / (rho * G), Hn = net.dpPump * kPa, pts = L.pts ?? defPts(net.V / L.pumps, Hn), c: Cubic = cubic(pts);
  const pump: PumpIn = { c, N: L.pumps, Vn: net.V, Hn, Hfix: 200 * kPa, eH: L.eH, eM: L.eM, reg: L.reg, rho };
  const D = LOADS.map((f) => duty(pump, f)), P = Array.from({ length: 101 }, (_, k) => duty(pump, Math.max(0.02, k / 100)).P);
  let Eel = 0, over = 0; const hb = [0, 0, 0, 0], Eb = [0, 0, 0, 0];
  for (const q of prof.load) { if (q <= 0) break; const x = q / Qn; if (x > 1.0005) over += prof.w; const f = Math.max(0.02, flow(x)), k = Math.round(f * 100), j = f > 0.875 ? 0 : f > 0.625 ? 1 : f > 0.375 ? 2 : 3, e = P[k] * prof.w; Eel += e; hb[j] += prof.w; Eb[j] += e; }
  const bins = LOADS.map((f, k) => ({ f, h: hb[k] })), Edu = LOADS.map((_, k) => ({ d: D[k], h: hb[k], E: Eb[k] }));
  // 10: gubici na sezonskim srednjim temperaturama; cijevi su tople svih sati sezone
  const sr = series(L.season); let a = 0, b = 0; for (const t of sr.T) { a += TP ? p.tP : slide(p.group, t); b += ret(Math.max(0.03, (DESIGN.ti - t) / (DESIGN.ti - DESIGN.tok))); }
  const tR = a / sr.T.length, tPm = b / sr.T.length, tm = (tR + tPm) / 2, tg = st.mean, hours = st.hours;
  const rows = net.byDN.map(([dn, len]) => { const u = net.segs.find((s) => s.dn === dn)!.f.p.u[p.ds], q = u * (tm - tg); return { dn, L: len, u, q, E: (q * len * hours) / 1e6 }; }), raw = rows.reduce((s, x) => s + x.E, 0), El = raw * 1.1, Esrc = E * (p.evap) + El;
  // 12: ventil na najvećem protoku podstanice
  const mMax = Math.max(...od.map((o) => o.mP)), V = (mMax / water((p.tP + p.tR) / 2).rho) * 3600, auto = KVS.find((k) => 100 * (V / k) ** 2 + L.rest <= 100) ?? KVS[KVS.length - 1], kvs = L.kvs || auto, dp = 100 * (V / kvs) ** 2, set = dp + L.rest;
  const r: Res = { net, i, TP, hx, od, flow, ret, area, E, perB, HDA, HDL, st, prof, Qn, bins, fullH: (E * 1000) / Qn, over, pump, pts, duty: D, Eel: Eel / 1000, elShare: Eel / 1000 / E, Edu, loss: { tR, tP: tPm, tm, tg, q: raw / net.len, E: El, share: El / Esrc, hours, rows }, Esrc, valve: { kvs, V, kv: V / Math.sqrt(0.5), dp, set, a: dp / set, mMax } };
  memo = { p, r }; return r;
}
/** raspoloživi Δp na podstanici pri udjelu protoka */
export const avail = (r: Res, st: string, part: number) => { const q = piezo(r.net, r.i, st, part), e = q.pts[q.pts.length - 1]; return ((e.sup - e.ret) * r.net.segs[0].f.rho * G) / 1000; };
/** Potpis rezultata tačke: kad se promijeni nešto uzvodno, upisana tačka postaje zastarjela. */
export function sig(p: Project, m: number): string {
  const r = results(p), f = (...x: (number | string)[]) => x.map((v) => (typeof v === 'number' ? v.toPrecision(5) : v)).join('|');
  switch (m) {
    case 2: return f(p.ds, ...r.net.segs.map((s) => `${s.id}${s.dn}${s.Q.toFixed(0)}${s.L.toFixed(0)}`));
    case 3: return f(r.net.crit, r.net.dpPump, r.net.V); case 4: return f(r.pump.N, r.pump.reg, ...r.pump.c, r.net.V); case 5: return f(r.net.pStat, r.net.dpPump, r.net.crit, p.les.hold, String(p.roof));
    case 6: return f(...r.od.map((o) => o.mP), r.hx.kA); case 7: return f(...r.od.map((o) => o.mP), ...STATIONS.map((k) => p.kw[k])); case 8: return f(r.E, r.HDL); case 9: return f(r.Eel);
    case 10: return f(r.loss.E, p.ds); case 11: return f(r.prof.k, r.prof.max, r.E); case 12: return f(r.valve.V, r.valve.kvs, p.les.rest);
  } return '';
}
