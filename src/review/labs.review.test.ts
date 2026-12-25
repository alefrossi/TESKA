/** Nezavisna provjera laboratorija 02–05 i zajednička provjera sadržaja svih laboratorija. */
import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { defaults, merge } from '../store';
import { STATIONS, keyOf } from '../engine/geo';
import { DN_LAB, flowAt, lab2, lab2Defaults } from '../engine/lab2';
import { lab3, lab3Defaults } from '../engine/lab3';
import { lab4, lab4Defaults, scale } from '../engine/lab4';
import { lab5, lab5Defaults } from '../engine/lab5';
import { pipeFlow } from '../engine/hydraulics';
import { head } from '../engine/pump';
import { DEFS } from '../lab/registry';
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b), p = defaults();

describe('02: cijev', () => {
  it('trenje prema Colebrook–Whiteu, iterativno, do 2 %', () => { for (const Q of [100, 300, 1500, 7550]) for (const x of DN_LAB) { const f = flowAt(Q, x.di, 90, 60, 0.01); if (f.Re < 4000) continue; let y = 7; for (let k = 0; k < 60; k++) y = -2 * Math.log10(0.01 / x.di / 3.7 + (2.51 * y) / f.Re); expect(rel(f.lambda, 1 / (y * y))).toBeLessThan(0.02); } });
  it('kriva kroz neprekidni prečnik prolazi kroz standardne DN-ove', () => { for (const x of DN_LAB) expect(rel(flowAt(300, x.di, 90, 60, 0.01).R, pipeFlow(300, x.dn, 90, 60, 0.01).R)).toBeLessThan(1e-9); });
  it('zakon 1/7: srednja brzina prikaza jednaka je proračunskoj', () => { let s = 0; const N = 20000; for (let k = 0; k < N; k++) { const r = (k + 0.5) / N; s += 1.224 * Math.pow(1 - r, 1 / 7) * 2 * r / N; } expect(s).toBeCloseTo(1, 2); });
  it('Tabela 1 je za par cijevi: 1,8–2,3 puta jedna cijev s pjenom 0,026 W/mK u tlu 1,2 W/mK', () => { for (const x of DN_LAB.filter((q) => q.dn >= 50 && q.dn <= 200)) { const one = 1 / (Math.log((x.jacket.DS2 - 6) / x.dOut) / (2 * Math.PI * 0.026) + Math.log(4000 / x.jacket.DS2) / (2 * Math.PI * 1.2)); expect(x.u.DS2 / one).toBeGreaterThan(1.8); expect(x.u.DS2 / one).toBeLessThan(2.3); } });
  it('bilans snage: Q = ṁ·cp·Δt', () => { const r = lab2(p, lab2Defaults(p)); expect(rel((r.f.m * r.f.w.cp * 30) / 1000, 300)).toBeLessThan(1e-9); });
});
describe('03: pad pritiska', () => {
  // Predavanje 11, slajd 3: Φ, DN, L, Σξ, Δp ukupno. Zadnji red na slajdu sadrži i 100 kPa podstanice.
  const T: [number, number, number, number, number][] = [[7550, 200, 50, 1, 10.7], [4175, 150, 78, 15, 38.7], [4175, 150, 72, 2.2, 19.6], [3800, 125, 68, 4.8, 45.4], [3500, 125, 36, 2.2, 19.8], [3200, 125, 38, 5.4, 23.0], [2850, 125, 60, 2.8, 21.1], [2400, 100, 23, 2.2, 18.8], [1950, 100, 48, 2.2, 22.7], [1425, 100, 18, 4.8, 7.9], [900, 80, 92, 12.6, 43.3], [450, 65, 65, 2.8, 114.8]];
  it('cijela profesorova tabela: 386,0 kPa', () => { let s = 0; T.forEach(([Q, dn, L, xi, dp], k) => { const f = pipeFlow(Q, dn, 90, 60, 0.01), v = (f.R * 2 * L + (xi * f.rho * f.v ** 2) / 2) / 1000 + (k === 11 ? 100 : 0); s += v; expect(Math.abs(v - dp)).toBeLessThan(0.15); }); expect(Math.abs(s - 386)).toBeLessThan(0.5); });
  it('svaka podstanica pri 25, 50 i 100 % ima najmanje 100 kPa, a kritična tačno 100', () => { for (const part of [0.25, 0.5, 1]) for (const st of STATIONS) { const r = lab3(p, { ...lab3Defaults(p), st, part }); expect(r.avail).toBeGreaterThan(99.99); if (st === r.crit) expect(r.avail).toBeCloseTo(100, 6); } });
  it('eksponent pada po protoku je između 1,75 i 2', () => { const f = (part: number) => lab3(p, { ...lab3Defaults(p), part }).path, n = Math.log(f(1) / f(0.5)) / Math.log(2); expect(n).toBeGreaterThan(1.75); expect(n).toBeLessThan(2); });
  it('laboratorija ne mijenja DN-ove projekta kad se promijeni hrapavost', () => { const a = lab3(p, lab3Defaults(p)), b = lab3(p, { ...lab3Defaults(p), k: 0.5 }); expect(b.net.segs.map((s) => s.dn)).toEqual(a.net.segs.map((s) => s.dn)); expect(b.path).toBeGreaterThan(a.path); });
});
describe('04: pumpa', () => {
  const d = lab4Defaults(p);
  it('radna tačka nađena gustim pretraživanjem', () => { for (const o of [{}, { n: 0.8 }, { z: 3 }, { N: 1 }, { N: 3 }]) { const i = { ...d, ...o }, r = lab4(p, i); let best = 0, m = 1e9; for (let V = 1; V < 400; V += 0.02) { const e = Math.abs(i.n ** 2 * head(r.c, V / i.N / i.n) - (r.P.Hfix + r.kN * i.z * V * V)); if (e < m) { m = e; best = V; } } expect(Math.abs(best - r.V)).toBeLessThan(0.05); } });
  it('zakoni sličnosti: V ~ n, H ~ n²', () => { for (const n of [0.6, 0.85, 1.1]) expect(head(scale(lab4(p, d).c, n), 80 * n)).toBeCloseTo(n * n * head(lab4(p, d).c, 80), 9); });
  it('dodavanje pumpe ne mijenja veličinu postojećih: 40 % protoka uvijek nosi jedna', () => { for (const N of [2, 3, 4]) { const r = lab4(p, { ...d, mode: 'reg', reg: 'kraj', f: 0.4, N }); expect(r.on).toBe(1); expect(r.one).toBeCloseTo(lab4(p, d).one, 9); } });
  it('bilans: električna snaga puta efikasnosti = hidraulička', () => { const r = lab4(p, d); expect(rel(r.el * r.eta * p.les.eM, r.hyd)).toBeLessThan(1e-9); });
  it('regulacija nikad ne daje manje od potrebe mreže', () => { for (const reg of ['bez', 'const', 'prop', 'kraj'] as const) for (let f = 0.05; f <= 1; f += 0.05) { const r = lab4(p, { ...d, mode: 'reg', reg, f }); expect(r.H).toBeGreaterThan(r.need - 1e-6); } });
  it('premali obrtaji: nema protoka, nema snage, nema NaN', () => { const r = lab4(p, { ...d, n: 0.5 }); expect(r.stuck).toBe(true); expect(r.V + r.el + r.eta).toBe(0); });
});
describe('05: piezometar', () => {
  const d = lab5Defaults(p);
  it('linije ručno: statički nivo, pola pada u svakom vodu, na kraju 100 kPa', () => { for (const part of [1, 0.25]) { const r = lab5(p, { ...d, part }), h = lab3(p, { ...lab3Defaults(p), part }), H0 = r.net.zTC + (d.pStat * 1000) / (974.83 * 9.81); expect(r.pz.hStat).toBeCloseTo(H0, 6); expect(r.end.ret).toBeCloseTo(H0 + h.path / 2 / r.rg, 6); expect(r.end.sup).toBeCloseTo(H0 + (h.path / 2 + 100) / r.rg, 6); expect(r.dpEnd).toBeCloseTo(100, 6); } });
  it('najmanji statički pritisak: najviši krov dobije tačno rezervu', () => { const a = lab5(p, d), r = lab5(p, { ...d, pStat: a.net.pStatMin }); expect(r.low.p).toBeCloseTo(p.pMin, 6); expect(keyOf(r.low.st).top).toBeCloseTo(Math.max(...STATIONS.map((k) => keyOf(k).top)), 6); });
  it('statički pritisak pomjera linije paralelno, a protok ih ne pomjera u centrali na povratu', () => { const a = lab5(p, d), b = lab5(p, { ...d, pStat: d.pStat + 100 }), c = lab5(p, { ...d, part: 0.25 }); a.pz.pts.forEach((q, k) => expect(b.pz.pts[k].sup - q.sup).toBeCloseTo(100 / a.rg, 6)); expect(c.pz.pts[0].ret).toBeCloseTo(a.pz.pts[0].ret, 9); });
  it('u podrumu treba manji statički pritisak nego na krovu', () => expect(lab5(p, { ...d, roof: false }).net.pStatMin).toBeLessThan(lab5(p, d).net.pStatMin));
});
describe.each(Object.values(DEFS))('Laboratorija $id: sadržaj', (D) => {
  const i = D.get(p), c = { p, i, r: D.solve(p, i) }, tex = (t: string) => katex.renderToString(t, { throwOnError: true });
  const alt: Record<string, unknown> = { tok: 0, ti: 22, dins: 10, fw: 40, Up: 1.1, Uk: 0.3, Ud: 0.4, bd: 0.8, n: 0.7, tP2: 57, type: 'E5', size: 'usvojeno', src: 'TP', seg: D.id === 2 ? 'L0' : 'L1', Q: 900, L: 60, dn: 80, k: 0.1, ds: 'DS3', tP: 80, tR: 40, tg: 8, st: 'JB1', part: 0.4, loc: 0.15, nK: 8, nT: 1, nV: 0, mode: 'reg', N: 3, z: 3, f: 0.3, reg: 'bez', pStat: 200, roof: false };
  it('formule se ispisuju bez greške i potpune su', () => { for (const x of D.calcs(c)) { tex(x.eq); tex(x.sub); expect(x.sub).not.toMatch(/NaN|Infinity/); x.sym.forEach((s) => tex(s[0])); expect(x.res && x.why && x.sym.length).toBeTruthy(); } });
  it('svaki parametar ima lanac od pet karika', () => { for (const k of Object.keys(D.param)) { const j = { ...i, [k]: alt[k] }; expect(alt[k]).toBeDefined(); expect(D.chain(k, c, { p, i: j, r: D.solve(p, j) })).toHaveLength(5); } });
  it('svaki dijagram ima sedam koraka i objašnjenje', () => { for (const x of D.charts(c)) { expect(D.how(x.v, c)).toHaveLength(7); expect(D.read(x.v, c, null).t).not.toMatch(/NaN/); } });
  it('tri zadatka nisu unaprijed riješena, a vođenje ima izvore', () => { const T = D.tasks(c); expect(T).toHaveLength(3); T.forEach((t) => expect(t.ok).toBe(false)); expect(D.steps.length).toBeGreaterThan(5); if (D.steps.some((s) => !s.src)) expect(D.missing).toBeTruthy(); expect(D.prof.length).toBeGreaterThan(2); });
  it('stanje se čuva i vraća', () => { const q = merge(JSON.parse(JSON.stringify({ ...p, ...D.put(p, { ...i, done: { x: true } }) }))); expect(D.get(q).done.x).toBe(true); });
});
