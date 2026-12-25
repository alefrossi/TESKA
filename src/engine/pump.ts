import { G } from './hydraulics';
/** Kriva pumpe h = a + bV + cV² + dV³ kroz četiri tačke (Predavanje 4). V u m³/h, h u m. */
export type Cubic = [number, number, number, number];
export function cubic(p: [number, number][]): Cubic {
  const m = p.map(([v, h]) => [1, v, v * v, v ** 3, h]);
  for (let i = 0; i < 4; i++) {
    let k = i; for (let r = i + 1; r < 4; r++) if (Math.abs(m[r][i]) > Math.abs(m[k][i])) k = r; [m[i], m[k]] = [m[k], m[i]];
    for (let r = 0; r < 4; r++) if (r !== i) { const f = m[r][i] / m[i][i]; for (let c = i; c < 5; c++) m[r][c] -= f * m[i][c]; }
  }
  return [0, 1, 2, 3].map((i) => m[i][4] / m[i][i]) as Cubic;
}
export const head = (c: Cubic, V: number) => c[0] + c[1] * V + c[2] * V * V + c[3] * V ** 3;
/** Radna tačka N paralelnih pumpi s krivom cjevovoda h = h0 + kV² (bisekcija, protoci se sabiraju pri istom naporu). */
export function operating(c: Cubic, N: number, k: number, h0 = 0) {
  let a = 0, b = 1; while (head(c, b / N) > h0 + k * b * b && b < 1e5) b *= 1.3;
  for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (head(c, m / N) > h0 + k * m * m) a = m; else b = m; }
  return { V: a, h: h0 + k * a * a };
}
/** Broj obrtaja (udio nominalnog) za tačku (V, H) po zakonima sličnosti. */
export function speed(c: Cubic, V: number, H: number) {
  let a = 0.05, b = 1.5; const f = (n: number) => n * n * head(c, V / n) - H;
  for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; } return b;
}
export type Reg = 'bez' | 'const' | 'prop' | 'kraj';
export const REG: Record<Reg, string> = { bez: 'Bez regulacije, prigušivanje', const: 'Δp = const na pumpi', prop: 'Δp proporcionalno', kraj: 'Δp = const kod kritičnog potrošača' };
export interface PumpIn { c: Cubic; N: number; Vn: number; Hn: number; Hfix: number; eH: number; eM: number; reg: Reg; rho: number; one?: number }
export interface Duty { V: number; H: number; need: number; on: number; n: number; eta: number; P: number }
/** Pogon pri udjelu protoka f. Hfix je dio napora koji ne zavisi od protoka (podstanica i rezerva). */
export function duty(i: PumpIn, f: number): Duty {
  const V = i.Vn * f, need = i.Hfix + (i.Hn - i.Hfix) * f * f, one = i.one ?? i.Vn / i.N; // veličina jedne pumpe; kad se dodaje pumpa, ona ostaje ista
  const on = Math.min(i.N, Math.max(1, Math.ceil(V / one - 1e-6))), v = V / on;
  const H = i.reg === 'bez' ? head(i.c, v) : i.reg === 'const' ? i.Hn : i.reg === 'prop' ? i.Hn * (0.5 + 0.5 * f) : need;
  const n = i.reg === 'bez' ? 1 : speed(i.c, v, H), x = v / (one * n), eta = Math.max(0.05, i.eH * (2 * x - x * x));
  return { V, H, need, on, n, eta, P: ((V / 3600) * i.rho * G * H) / (eta * i.eM) / 1000 };
}
