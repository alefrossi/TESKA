import { describe, expect, it } from 'vitest';
import { pipeFlow, pickDN, friction, frictionImplicit } from './hydraulics';
import { design, epsilon, offDesign, phi, secondary } from './hx';
import { slide, water } from './tables';
import { GEO, KEY, STATIONS, ground } from './geo';
import { baseKW, piezo, solve, NetIn } from './network';
import { loadFromEnergy, netArea, specLoad } from './consum';

const near = (a: number, b: number, rel: number) => expect(Math.abs(a - b) / Math.abs(b)).toBeLessThan(rel);

describe('Predavanje 11: alat za dimenzionisanje i tabela do kritičnog potrošača', () => {
  // Q [kW], DN, ṁ, u, Re, λ, Rlin
  const rows = [[7550, 200, 60.0, 1.8, 9.62e5, 0.0125, 91.7], [4175, 150, 33.2, 1.69, 6.97e5, 0.0133, 114.7], [3800, 125, 30.2, 2.2, 7.68e5, 0.0133, 247.2], [2400, 100, 19.1, 2.2, 6.0e5, 0.0139, 298.7], [900, 80, 7.2, 1.4, 2.92e5, 0.0155, 172.4], [450, 65, 3.6, 0.95, 1.71e5, 0.0169, 104.6]];
  it.each(rows)('%d kW / DN %d', (Q, dn, m, v, Re, l, R) => {
    const f = pipeFlow(Q, dn, 90, 60, 0.01);
    near(f.m, m, 0.012); near(f.v, v, 0.04); near(f.Re, Re, 0.006); near(f.lambda, l, 0.006); near(f.R, R, 0.001);
  });
  it('kućni priključak 4500 kW / DN150 = 132,1 Pa/m', () => near(pipeFlow(4500, 150, 90, 60).R, 132.1, 0.001));
  it('implicitni izraz s Predavanja 2 je do 3,5 % iznad', () => { const a = friction(6.97e5, 0.01 / 160.3), b = frictionImplicit(6.97e5, 0.01 / 160.3); expect(b / a).toBeGreaterThan(1); expect(b / a).toBeLessThan(1.035); });
  it('laminarni tok λ = 64/Re', () => expect(friction(1000, 0.001)).toBeCloseTo(0.064, 6));
});

describe('Predavanje 10: Bošnjakovićeva karakteristika', () => {
  it.each([[3.0, 0.308], [3.04, 0.305], [3.14, 0.297], [4.08, 0.239], [5.25, 0.189], [6.86, 0.146], [9.26, 0.108]])('kA/Cs = 1,1; Cs/Cp = %d', (r, p) => expect(phi(1.1, r)).toBeCloseTo(p, 2));
  it('ε–NTU i Φ daju istu snagu', () => { const d = design(300, 90, 60, 70, 55); const e = epsilon(d.kA / d.Cp, d.Cp / d.Cs); near(e * d.Cp * (90 - 55), 300, 1e-6); });
});

describe('Izmjenjivač 300 kW, 90/60 – 70/55', () => {
  const d = design(300, 90, 60, 70, 55);
  it('ΔTln = 15/ln4', () => expect(d.lm).toBeCloseTo(15 / Math.log(4), 6));
  it('Φ iz temperatura = Φ iz kA', () => expect(phi(d.kA / d.Cs, d.Cs / d.Cp)).toBeCloseTo(d.phi, 6));
  it('100 % vraća nominalnu tačku', () => { const o = offDesign(d, 1, 'I'); expect(o.tP2).toBeCloseTo(60, 3); });
  it('svako djelimično opterećenje zadovoljava Q = kA·ΔTln', () => { for (const x of [0.75, 0.5, 0.25]) { const o = offDesign(d, x, 'I'); near(d.kA * o.lm, o.Q, 1e-4); expect(o.tP2).toBeGreaterThan(o.tS1); } });
  it('kriva grijanja 75/55 na 75 % = 63,6/48,6 (raniji rad)', () => { const s = secondary(0.75, 75, 55); expect(s.sup).toBeCloseTo(63.57, 1); expect(s.ret).toBeCloseTo(48.57, 1); });
});

describe('Tabele zadatka', () => {
  it('klizanje, grupa I', () => { expect(slide('I', -16)).toBe(90); expect(slide('I', 0)).toBeCloseTo(77.5, 6); expect(slide('I', 12)).toBe(65); });
  it('voda na 75 °C', () => { const w = water(75); expect(w.rho).toBe(974.83); expect(w.nu).toBe(3.88e-7); });
});

describe('Konzum', () => {
  it('Predavanje 10: zgrada 2 naše grupe', () => near(netArea(1638.67, 5), 6145.01, 1e-4));
  it('HO 10: 450 kW na 4550,2 m² = 98,9 W/m²', () => expect(specLoad(450, 4550.2)).toBeCloseTo(98.9, 1));
  it('zbir 72.983,7 m² i 7550 kW', () => { near(KEY.reduce((s, b) => s + b.net, 0), 72983.7, 1e-6); expect(KEY.reduce((s, b) => s + b.kw, 0)).toBe(7550); });
  it('energija ↔ opterećenje je konzistentno', () => { const q = loadFromEnergy(83.85, 64300, 39550); near((q.cont * 64300) / 36 / 1000, 83.85, 1e-9); expect(q.peak).toBeGreaterThan(q.cont); });
});

describe('Mreža na terenu', () => {
  const inp = (id: 'prof' | 'nasa'): NetIn => ({ route: GEO.routes[id], routeId: id, kw: baseKW(), dn: {}, tP: 90, tR: 60, k: 0.01, loc: 0.2, ds: 'DS2', tg: 5, dpSub: 100, dpTC: 100, pStat: null, roof: true, pMin: 100 });
  it.each(['prof', 'nasa'] as const)('%s: sve podstanice spojene, bilans mase', (id) => {
    const n = solve(inp(id)); expect(n.segs.filter((s) => s.station).length).toBe(STATIONS.length); expect(n.Q).toBe(7550);
    for (const s of n.segs) { const k = n.segs.filter((q) => q.from === s.to); if (k.length) expect(k.reduce((a, q) => a + q.Q, 0)).toBe(s.Q); expect(s.L).toBeGreaterThanOrEqual(s.L2 - 1e-9); expect(s.f.R).toBeLessThanOrEqual(200); }
    expect(n.path(n.crit)[0].from).toBe('TC');
  });
  it('snage dionica s Predavanja 7, slajd 44', () => { const Q = solve(inp('prof')).segs.map((s) => s.Q); for (const q of [7550, 4350, 4050, 3600, 2250, 1800, 1500, 675, 3200, 2750, 2300, 1775, 1250, 800]) expect(Q).toContain(q); });
  it('visinska razlika ne ulazi u napor pumpe', () => { const i = inp('prof'), n = solve(i); expect(n.dpPump).toBeCloseTo(n.dpCrit + 200, 9); });
  it('piezometar: kod kritičnog potrošača ostaje tačno 100 kPa', () => { const i = inp('prof'), n = solve(i); for (const x of [1, 0.25]) { const p = piezo(n, i, n.crit, x), e = p.pts[p.pts.length - 1]; expect(((e.sup - e.ret) * 974.83 * 9.81) / 1000).toBeCloseTo(100, 1); } });
  it('teren je u rasponu EU-DEM', () => { const z = ground(0, 0); expect(z).toBeGreaterThan(630); expect(z).toBeLessThan(646); });
});

import { cubic, head, operating, duty } from './pump';
import { profile, stat } from './season';
import { results, sig, avail } from './results';
import { defaults } from '../store';
describe('Predavanja 4–6: pumpe', () => {
  it('P4: koeficijenti polinoma', () => { const c = cubic([[0, 7.5], [10, 6.9], [15, 6.2], [25, 3.4]]); expect(c[0]).toBeCloseTo(7.5, 6); expect(c[1]).toBeCloseTo(-3.07e-2, 3); expect(c[2]).toBeCloseTo(-1.33e-3, 4); expect(c[3]).toBeCloseTo(-1.6e-4, 5); });
  const c: [number, number, number, number] = [12.33, -0.106, -1.27e-3, -1.06e-4];
  it.each([[1, 2.24e-2, 19.93, 8.88], [2, 2.24e-2, 22.05, 10.87], [3, 2.24e-2, 22.6, 11.42], [1, 4.47e-3, 31.5, 4.43], [2, 4.47e-3, 43.28, 8.37], [3, 4.47e-3, 47.16, 9.94]])('P6: %d pumpi, k = %d', (N, k, V, h) => { const o = operating(c, N, k); near(o.V, V, 0.003); near(o.h, h, 0.006); });
});
describe('Sezona', () => {
  it('četiri sezone, stepen-sati', () => { const s = stat('sve'); near(s.hours, 4374, 0.001); near(s.mean, 5.31, 0.003); near(s.G24, 64300, 0.01); near(s.Gop, 39550, 0.002); });
  it('površina ispod krive = E', () => { const p = profile('sve', 6000, 0.2); near((p.load.reduce((a, b) => a + b, 0) * p.w) / 1000, 6000, 1e-9); });
});
describe('Lanac svih tačaka', () => {
  const p = defaults(), r = results(p);
  it('pumpa u nominalnoj tački daje potrebni napor', () => { const d = duty(r.pump, 1); near(d.H, r.pump.Hn, 1e-9); expect(d.n).toBeLessThanOrEqual(1.0001); expect(head(r.pump.c, r.pump.Vn / r.pump.N)).toBeGreaterThan(r.pump.Hn); });
  it('zbir sati po klasama protoka = sati grijanja', () => near(r.bins.reduce((a, b) => a + b.h, 0), r.prof.hours, 1e-9));
  it('svaka podstanica ima ≥ 100 kPa na 100 i 25 %', () => { for (const k of STATIONS) for (const f of [1, 0.25]) expect(avail(r, k, f)).toBeGreaterThan(99.9); });
  it('ekstrapolacija: zbir protoka = protok prve dionice', () => { const kw = p.kw, m = STATIONS.reduce((a, k) => a + (r.od[0].mP * kw[k]) / kw[p.station], 0); near(m, r.net.m, 0.001); });
  it('regulacija smanjuje struju', () => { const e = (reg: 'bez' | 'const' | 'prop' | 'kraj') => results({ ...p, les: { ...p.les, reg } }).Eel; expect(e('bez')).toBeGreaterThan(e('const')); expect(e('const')).toBeGreaterThan(e('prop')); expect(e('prop')).toBeGreaterThan(e('kraj')); });
  it('potpis se mijenja kad se promijeni ulaz', () => { for (const m of [2, 3, 4, 7, 9, 10]) expect(sig({ ...p, kw: { ...p.kw, JN4: 700 } }, m)).not.toBe(sig(p, m)); });
  it('ventil: autoritet i ukupni pad na podstanici', () => { expect(r.valve.a).toBeGreaterThan(0.4); expect(r.valve.set).toBeLessThanOrEqual(100); });
});
