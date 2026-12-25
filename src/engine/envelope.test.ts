import { describe, expect, it } from 'vitest';
import { KEY } from './geo';
import { ELEMS, RSE, RSI, envDefaults, layersOf, loadOf, lossCoeff, runsOf, shapeOf, uWall, wallProfile } from './envelope';
import { lab1 } from './lab1';
import { defaults } from '../store';
const i = envDefaults(), b = KEY.find((k) => k.id === 'JN4-12')!;
describe('Modul 01: ovojnica', () => {
  it('U zida D5 ručno', () => expect(uWall(i)).toBeCloseTo(1 / (0.13 + 0.09 / 2.3 + 0.03 / 0.041 + 0.05 / 2.3 + 0.04), 9));
  it('kontura: kvadrat i dva naslonjena kvadrata', () => { const L = (polys: number[][], id: string) => runsOf({ id, polys }).reduce((s, r) => s + r.L, 0); expect(L([[0, 0, 10, 0, 10, 10, 0, 10]], 't1')).toBeCloseTo(40, 6); expect(L([[0, 0, 10, 0, 10, 10, 0, 10], [10, 0, 20, 0, 20, 10, 10, 10]], 't2')).toBeCloseTo(60, 6); });
  it('normala gleda napolje za oba smjera obilaska', () => { for (const [k, q] of [[0, 0, 10, 0, 10, 10, 0, 10], [0, 0, 0, 10, 10, 10, 10, 0]].entries()) for (const r of runsOf({ id: `n${k}`, polys: [q] })) { const mx = (r.a[0] + r.b[0]) / 2 - 5, my = (r.a[1] + r.b[1]) / 2 - 5; expect(mx * r.n[0] + my * r.n[1]).toBeGreaterThan(0); } });
  it('zbir elemenata = ukupno; površine zida i prozora = fasada', () => { const s = shapeOf(b), c = lossCoeff(s, i); expect(ELEMS.reduce((a, k) => a + c.e[k].H, 0)).toBeCloseTo(c.H, 6); expect(c.e.zid.A + c.e.prozor.A).toBeCloseTo(s.Afas, 6); });
  it('temperatura kroz zid: krajevi i isti fluks kroz svaki sloj', () => { const w = wallProfile(i, -16), ls = layersOf(i); expect((i.ti - w.tsi) / RSI).toBeCloseTo(w.q, 9); expect((w.tse + 16) / RSE).toBeCloseTo(w.q, 9); ls.forEach((l, k) => expect(((w.pts[k].t - w.pts[k + 1].t) * l.l) / l.d).toBeCloseTo(w.q, 9)); });
  it('linearno po temperaturi, nula na tu, nikad negativno', () => { const q = (t: number) => loadOf(b, i, t).Q; expect(q(2)).toBeCloseTo(q(-16) / 2, 9); expect(q(20)).toBe(0); expect(q(30)).toBe(0); });
  it('monotono: više izolacije manje gubitaka, više prozora više gubitaka', () => { const q = (o: object) => loadOf(b, { ...i, ...o }, -16).Q; expect(q({ dins: 15 })).toBeLessThan(q({})); expect(q({ fw: 40 })).toBeGreaterThan(q({})); expect(q({ n: 1 })).toBeGreaterThan(q({})); });
  it('bez izolacije i s 30 cm ostaje konačno', () => { for (const dins of [0, 30]) expect(Number.isFinite(uWall({ ...i, dins }))).toBe(true); });
  it('sve zgrade su između neprekidne potrošnje i postojećih kotlova', () => { for (const k of KEY) { const q = loadOf(k, i, -16).qN; expect(q).toBeGreaterThan(47); expect(q).toBeLessThan((k.kw * 1000) / k.net); } });
});
describe('Modul 01: lanac do podstanice', () => {
  const p = defaults();
  it('projektna tačka: Φ = ṁ·cp·Δt na obje strane', () => { const r = lab1(p); expect(r.o!.Q).toBeCloseTo(r.Qd, 6); expect(r.d.Cp * (r.d.tP1 - r.d.tP2)).toBeCloseTo(r.Qd, 6); expect(r.d.Cs * 15).toBeCloseTo(r.Qd, 6); });
  it('udio podstanica jedne zgrade se sabira na cijelu zgradu', () => { const r = lab1(p); expect(r.share).toBeCloseTo(300 / 675, 9); });
  it('granice: tu, toplije od tu, hladnije od projektnog', () => { for (const tok of [20, 25, 19, -25]) { const r = lab1({ ...p, lab1: { ...p.lab1, tok } }); for (const v of [r.env.Q, r.need, r.Qd, r.d.kA]) expect(Number.isFinite(v)).toBe(true); if (tok >= 19) expect(r.o).toBeNull(); else expect(r.over).toBe(true); } });
  it('laboratorija ne mijenja snage projekta', () => { const k = JSON.stringify(p.kw); lab1({ ...p, lab1: { ...p.lab1, dins: 20 } }); expect(JSON.stringify(p.kw)).toBe(k); });
});
