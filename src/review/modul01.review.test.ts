/** Nezavisna provjera Modula 01. Ne koristi iste formule kao engine: zid i izmjenjivač se rješavaju numerički, a obim i zbir ručno. */
import { describe, expect, it } from 'vitest';
import { KEY } from '../engine/geo';
import { envDefaults, layersOf, loadOf, runsOf, shapeOf, wallProfile, windowProfile } from '../engine/envelope';
import { lab1 } from '../engine/lab1';
import { slide } from '../engine/tables';
import { defaults } from '../store';
import { tk } from '../ui/kit';
import { STEPS, HOW, PARAM, calcs, chain, PROF } from '../lab/content01';
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b), i = envDefaults(), p = defaults(), r = lab1(p);

describe('Modul 01, nezavisni račun', () => {
  it('zid: vremensko rješenje provođenja u 1D konvergira stacionarnom fluksu', () => {
    const cells: { dx: number; l: number }[] = []; for (const l of layersOf(i)) for (let k = 0; k < 6; k++) cells.push({ dx: l.d / 6, l: l.l });
    const n = cells.length, T = Array(n).fill(0), g = (a: number, b: number) => 1 / (cells[a].dx / 2 / cells[a].l + cells[b].dx / 2 / cells[b].l), gi = 1 / (0.13 + cells[0].dx / 2 / cells[0].l), go = 1 / (0.04 + cells[n - 1].dx / 2 / cells[n - 1].l);
    for (let it = 0; it < 200000; it++) for (let k = 0; k < n; k++) { const a = k ? g(k - 1, k) : gi, b = k < n - 1 ? g(k, k + 1) : go; T[k] = (a * (k ? T[k - 1] : 20) + b * (k < n - 1 ? T[k + 1] : -16)) / (a + b); }
    expect(rel(gi * (20 - T[0]), wallProfile(i, -16).q)).toBeLessThan(1e-4);
  });
  it('obim: za zgrade s jednim poligonom jednak zbiru stranica', () => { for (const b of KEY.filter((x) => x.polys.length === 1)) { const q = b.polys[0], n = q.length / 2; let P = 0; for (let k = 0; k < n; k++) { const j = (k + 1) % n; P += Math.hypot(q[2 * j] - q[2 * k], q[2 * j + 1] - q[2 * k + 1]); } expect(rel(runsOf(b).reduce((s, x) => s + x.L, 0), P)).toBeLessThan(0.03); } });
  it('obim JN 4 i 12: unija poligona sa zatvorenim pukotinama do 0,3 m daje 267,1 m (Shapely)', () => expect(rel(runsOf(KEY.find((k) => k.id === 'JN4-12')!).reduce((s, x) => s + x.L, 0), 267.1)).toBeLessThan(0.01));
  it('ukupni gubici JN 4 i 12 ručno', () => { const b = KEY.find((k) => k.id === 'JN4-12')!, s = shapeOf(b), A = 6661.8 / 0.75 / 5.5, F = s.P * 5.5 * 2.8, U = 1 / (0.13 + 0.09 / 2.3 + 0.03 / 0.041 + 0.05 / 2.3 + 0.04), H = 0.75 * F * U + 0.25 * F * 3 + A * 0.59 + A * 1.46 * 0.5 + 0.34 * 0.5 * 6661.8 * 2.6; expect(rel(loadOf(b, i, -16).QN, (H * 36) / 1000)).toBeLessThan(1e-9); });
  it('izmjenjivač: integracija duž ploča predaje nominalnu snagu', () => { const d = r.d, N = 20000; let tP = d.tP1, tS = d.tS2, Q = 0; for (let k = 0; k < N; k++) { const q = (d.kA / N) * (tP - tS); Q += q; tP -= q / d.Cp; tS -= q / d.Cs; } expect(rel(Q, r.Qd)).toBeLessThan(2e-3); expect(tP).toBeCloseTo(d.tP2, 1); expect(tS).toBeCloseTo(d.tS1, 1); });
  it('djelimično opterećenje: isto integriranjem, s razvodom iz Tabele 3', () => { for (const tok of [-7, 2, 11]) { const q = lab1({ ...p, lab1: { ...p.lab1, tok } }), o = q.o!, N = 20000; expect(o.tP1).toBeCloseTo(slide('I', tok), 9); let tP = o.tP1, tS = o.tS2, Q = 0; for (let k = 0; k < N; k++) { const f = (o.kA / N) * (tP - tS); Q += f; tP -= f / o.Cp; tS -= f / o.Cs; } expect(rel(Q, o.Q)).toBeLessThan(0.01); } });
  it('toplotna pumpa: ulazi = izlaz, protok iz bilansa, ispod Carnota', () => { const h = r.hp; expect(h.Qe + h.Pel).toBeCloseTo(r.Qd, 9); expect(rel(h.m * 4.18 * (50 - p.m1.tSrcOut), h.Qe)).toBeLessThan(0.002); expect(p.m1.cop).toBeLessThan(h.carnot); });
});
describe('Modul 01, granični slučajevi', () => {
  it.each([20, 25, 19.5, -16, -25])('tok = %d', (tok) => { const q = lab1({ ...p, lab1: { ...p.lab1, tok } }); expect(q.env.Q).toBeGreaterThanOrEqual(0); expect(Number.isFinite(q.env.Q + q.d.kA + q.hp.Qe)).toBe(true); if (tok >= 19.5) expect(q.o).toBeNull(); });
  it('krajnje vrijednosti klizača daju konačne rezultate', () => { for (const o of [{ dins: 0, fw: 60, Up: 5, n: 2 }, { dins: 25, fw: 5, Up: 0.7, n: 0.1 }, { tP2: 56 }, { tP2: 70 }]) { const q = lab1({ ...p, lab1: { ...p.lab1, ...o } }); expect(Number.isFinite(q.env.QN + q.Qd + q.d.kA)).toBe(true); expect(q.d.kA).toBeGreaterThan(0); } });
  it('prozor i zid: temperatura opada od unutra prema vani', () => { for (const q of [wallProfile(i, -16), windowProfile(i, -16)]) q.pts.reduce((a, b) => { expect(b.t).toBeLessThanOrEqual(a.t); return b; }); });
});
describe('Modul 01, sadržaj', () => {
  it('svaka veličina ima jednačinu, simbole, uvrštavanje, rezultat i značenje', () => { for (const c of [...calcs(p, p.lab1, r), ...calcs(p, { ...p.lab1, src: 'TP' }, r)]) { expect(c.eq && c.sub && c.res && c.why).toBeTruthy(); expect(c.sym.length).toBeGreaterThan(0); } });
  it('oznake osa se ne zaokružuju na pogrešan broj', () => { expect(tk(2.5)).toBe('2,5'); expect(tk(-7)).toBe('−7'); expect(tk(400)).toBe('400'); });
  it('svaki dijagram ima sedam koraka nastanka', () => { for (const k of ['snaga', 'podjela', 'zid', 'it']) expect(HOW[k](r, p.lab1)).toHaveLength(7); });
  it('uzročno-posljedični lanac ima pet karika za svaki parametar', () => { const v: Record<string, unknown> = { tok: 0, ti: 22, dins: 10, fw: 40, Up: 1.1, Uk: 0.3, Ud: 0.4, bd: 0.8, n: 1, tP2: 57, type: 'E5', size: 'usvojeno', src: 'TP' }; for (const k of Object.keys(PARAM)) expect(chain(p, k, p.lab1, { ...p.lab1, [k]: v[k] })).toHaveLength(5); });
  it('dopune bez profesorovog izvora su označene, a izvori imaju slajd', () => { expect(STEPS.some((s) => s.src === null)).toBe(true); for (const x of PROF) expect(x.sl.length).toBeGreaterThan(3); });
});
