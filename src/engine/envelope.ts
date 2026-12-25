import { FLOOR_H, KB, P2 } from './geo';
import { F_NET } from './consum';
import { DESIGN } from './tables';

/** Toplotni gubici zgrade odozdo nagore: Φ = [Σ U·A + b·U·A(pod) + 0,34·n·V]·(tu − tok). Stacionarno, bez dobitaka. */
export type Elem = 'zid' | 'prozor' | 'krov' | 'pod' | 'zrak';
export const ELEMS: Elem[] = ['zid', 'prozor', 'krov', 'pod', 'zrak'];
export const ELEM_NAME: Record<Elem, string> = { zid: 'Vanjski zidovi', prozor: 'Prozori', krov: 'Ravni krov', pod: 'Pod prema podrumu', zrak: 'Izmjena zraka' };
export const RSI = 0.13, RSE = 0.04, RHO_C = 0.34, H_ROOM = 2.6; // m²K/W; Wh/(m³K); svijetla visina, pretpostavka
export interface Layer { n: string; d: number; l: number; c: string; ins?: boolean }
export type TypeId = 'D5' | 'E5';
export const TYPES: Record<TypeId, { n: string; layers: Layer[]; Up: number; Uk: number; Ud: number; src: string }> = {
  D5: { n: 'Lamela 1971–1980', src: 'Tipologija stambenih zgrada BiH, tip D5, str. 220–223', Up: 3.0, Uk: 0.59, Ud: 1.46, layers: [{ n: 'armirani beton', d: 0.09, l: 2.3, c: '#a9a59c' }, { n: 'izolacija', d: 0.03, l: 0.041, c: '#e2c26a', ins: true }, { n: 'armirani beton', d: 0.05, l: 2.3, c: '#918d85' }] },
  E5: { n: 'Lamela 1981–1991', src: 'Tipologija stambenih zgrada BiH, tip E5, str. 226–229', Up: 3.0, Uk: 0.59, Ud: 0.51, layers: [{ n: 'malter', d: 0.01, l: 0.87, c: '#d9d4c8' }, { n: 'gasbeton', d: 0.12, l: 0.2, c: '#c3c0b6' }, { n: 'izolacija', d: 0.05, l: 0.041, c: '#e2c26a', ins: true }, { n: 'fasadna opeka', d: 0.12, l: 0.79, c: '#a8614a' }] },
};
export interface EnvIn { type: TypeId; dins: number; fw: number; Up: number; Uk: number; Ud: number; bd: number; n: number; ti: number }
export const envDefaults = (t: TypeId = 'D5'): EnvIn => ({ type: t, dins: TYPES[t].layers.find((l) => l.ins)!.d * 100, fw: 25, Up: TYPES[t].Up, Uk: TYPES[t].Uk, Ud: TYPES[t].Ud, bd: 0.5, n: 0.5, ti: DESIGN.ti });
export const layersOf = (i: EnvIn): Layer[] => TYPES[i.type].layers.map((l) => (l.ins ? { ...l, d: i.dins / 100 } : l));
export const resist = (ls: Layer[]) => RSI + ls.reduce((s, l) => s + l.d / l.l, 0) + RSE;
export const uWall = (i: EnvIn) => 1 / resist(layersOf(i));

/** Temperature na granicama slojeva: isti toplotni fluks prolazi kroz svaki otpor. */
export function wallProfile(i: EnvIn, tok: number) {
  const ls = layersOf(i), q = (i.ti - tok) / resist(ls); let x = 0, t = i.ti - q * RSI; const pts: { x: number; t: number }[] = [{ x, t }];
  for (const l of ls) { x += l.d; t -= (q * l.d) / l.l; pts.push({ x, t }); }
  return { q, pts, d: x, tsi: pts[0].t, tse: pts[pts.length - 1].t };
}

/** Prozor kao jedan otpor: bez podataka o staklu unutrašnja raspodjela nije poznata, pa se crta samo pad između površina. */
export function windowProfile(i: EnvIn, tok: number) { const q = i.Up * (i.ti - tok), d = 0.11; return { q, d, pts: [{ x: 0, t: i.ti - q * RSI }, { x: d, t: tok + q * RSE }] }; }

// ---------- geometrija ovojnice iz stvarnog tlocrta ----------
const inside = (p: number[], x: number, y: number) => { let c = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) { const yi = p[2 * i + 1], yj = p[2 * j + 1]; if (yi > y !== yj > y && x < ((p[2 * j] - p[2 * i]) * (y - yi)) / (yj - yi) + p[2 * i]) c = !c; } return c; };
export interface Run { a: P2; b: P2; n: P2; L: number }
const runMemo = new Map<string, Run[]>();
/** Vanjske ivice tlocrta. Zidovi između naslonjenih lamela se ne računaju jer ne gube toplotu. */
export function runsOf(b: Pick<KB, 'id' | 'polys'>): Run[] {
  const hit = runMemo.get(b.id); if (hit) return hit; const out: Run[] = [];
  b.polys.forEach((p, k) => {
    const n = p.length / 2; let ar = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1]; } const s = ar > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, x0 = p[2 * i], y0 = p[2 * i + 1], dx = p[2 * j] - x0, dy = p[2 * j + 1] - y0, L = Math.hypot(dx, dy); if (L < 0.01) continue;
      const m = Math.max(1, Math.round(L / 0.25)), nr: P2 = [(dy / L) * s, (-dx / L) * s]; let from = -1;
      for (let t = 0; t <= m; t++) {
        const f = (t + 0.5) / m, free = t < m && !b.polys.some((q, z) => z !== k && inside(q, x0 + dx * f + nr[0] * 0.5, y0 + dy * f + nr[1] * 0.5));
        if (free && from < 0) from = t; if (!free && from >= 0) { out.push({ a: [x0 + (dx * from) / m, y0 + (dy * from) / m], b: [x0 + (dx * t) / m, y0 + (dy * t) / m], n: nr, L: (L * (t - from)) / m }); from = -1; }
      }
    }
  });
  runMemo.set(b.id, out); return out;
}
export interface Shape { P: number; Af: number; H: number; Afas: number; V: number; net: number }
export function shapeOf(b: KB): Shape { const Af = b.net / F_NET / b.floors, P = runsOf(b).reduce((s, r) => s + r.L, 0), H = b.floors * FLOOR_H; return { P, Af, H, Afas: P * H, V: b.net * H_ROOM, net: b.net }; }

export interface Part { A: number; U: number; H: number }
/** Koeficijenti gubitaka [W/K] po elementima. */
export function lossCoeff(s: Shape, i: EnvIn) {
  const Aw = (s.Afas * i.fw) / 100, mk = (A: number, U: number, k = 1): Part => ({ A, U, H: A * U * k });
  const e: Record<Elem, Part> = { zid: mk(s.Afas - Aw, uWall(i)), prozor: mk(Aw, i.Up), krov: mk(s.Af, i.Uk), pod: mk(s.Af, i.Ud, i.bd), zrak: { A: s.V, U: RHO_C * i.n, H: RHO_C * i.n * s.V } };
  return { e, H: ELEMS.reduce((a, k) => a + e[k].H, 0) };
}
export interface Load { H: number; e: Record<Elem, Part>; kw: Record<Elem, number>; Q: number; QN: number; qN: number; dT: number; E: number }
/** Gubici na trenutnoj i projektnoj temperaturi. E je godišnja energija bez dobitaka, kWh/m². */
export function loadOf(b: KB, i: EnvIn, tok: number, G24 = 64300): Load {
  const s = shapeOf(b), { e, H } = lossCoeff(s, i), dT = Math.max(0, i.ti - tok), kw = Object.fromEntries(ELEMS.map((k) => [k, (e[k].H * dT) / 1000])) as Record<Elem, number>, QN = (H * (i.ti - DESIGN.tok)) / 1000;
  return { H, e, kw, Q: (H * dT) / 1000, QN, qN: (QN * 1000) / s.net, dT, E: (H * G24) / 1000 / s.net };
}
