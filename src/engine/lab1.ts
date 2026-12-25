import type { Project } from '../store';
import { KEY, keyOf } from './geo';
import { roundUp } from './consum';
import { design, heatPump, offDesign } from './hx';
import { DESIGN, slide } from './tables';
import { baseKW } from './network';
const BASE = baseKW();
import { EnvIn, Load, envDefaults, loadOf, uWall, wallProfile } from './envelope';

/** Ulazi laboratorije 01. Čuvaju se u projektu, a snage projekta mijenjaju se samo na izričit upis. */
export interface Lab1 extends EnvIn { tok: number; b: string | null; src: 'IT' | 'TP'; size: 'ovojnica' | 'usvojeno'; tP2: number; done: Record<string, boolean> }
export const lab1Defaults = (): Lab1 => ({ ...envDefaults(), tok: DESIGN.tok, b: null, src: 'IT', size: 'ovojnica', tP2: 60, done: {} });
export const MIN_LOAD = 0.05;
/** Cijeli lanac modula 01: ovojnica → opterećenje → podstanica → izmjenjivač ili toplotna pumpa. */
export function lab1(p: Project, i: Lab1 = p.lab1) {
  const b = i.b ? KEY.find((k) => k.id === i.b)! : keyOf(p.station), st = b.st.includes(p.station) ? p.station : b.st[0];
  const env: Load = loadOf(b, i, i.tok, p.m1.G24), share = BASE[st] / b.kw, needN = env.QN * share, need = env.Q * share;
  const Qd = i.size === 'ovojnica' ? roundUp(needN) : p.kw[st], tP1 = slide(p.group, DESIGN.tok);
  const load = Math.min(1, Math.max(0, (DESIGN.ti - i.tok) / (DESIGN.ti - DESIGN.tok))), d = design(Qd, tP1, i.tP2, 70, 55), o = load >= MIN_LOAD ? offDesign(d, load, p.group) : null;
  const hp = heatPump(Qd, p.m1.cop, 50, p.m1.tSrcOut, 70);
  return { b, st, env, U: uWall(i), wall: wallProfile(i, i.tok), share, needN, need, Qd, load, d, o, hp, over: i.tok < DESIGN.tok };
}
export type Lab1Res = ReturnType<typeof lab1>;
