import type { Project } from '../store';
import { MODS } from '../data/modules';
import { sig } from '../engine/results';
/** Aktivnosti modula 01. Otvaranje stranice se ne računa. */
export const M1_ACTS: { id: string; n: string; tab: number }[] = [
  { id: 'lab', n: 'Tri zadatka u 3D laboratoriji', tab: -1 }, { id: 'primjer', n: 'Riješen vođeni primjer', tab: 2 }, { id: 'konzum', n: 'Izabrano specifično opterećenje', tab: 3 }, { id: 'snaga', n: 'Usvojena snaga podstanice', tab: 3 }, { id: 'it', n: 'Proračunat izmjenjivač ili pumpa', tab: 4 }, { id: 'test', n: 'Test znanja, najmanje 5 od 6', tab: 6 }, { id: 'save', n: 'Rezultat upisan u projekat', tab: 5 },
];
/** Moduli koji imaju 3D laboratoriju. */
export const LABS = [1, 2, 3, 4, 5];
export const hasLab = (m: number) => LABS.includes(m);
export const m1Pct = (p: Project) => M1_ACTS.filter((a) => p.acts[a.id]).length / M1_ACTS.length;
/** Tačke 2–12: primjer, upisan i još važeći rezultat, test. */
export const lesActs = (p: Project, m: number): { id: 'lab' | 'primjer' | 'upis' | 'test'; n: string; ok: boolean; tab: number }[] => [
  ...(hasLab(m) ? [{ id: 'lab' as const, n: 'Zadaci u laboratoriji', ok: !!p.acts[`lab${m}`], tab: -1 }] : []),
  { id: 'primjer', n: 'Riješen primjer', ok: !!p.acts[`p${m}`], tab: 2 }, { id: 'upis', n: 'Rezultat upisan u projekat', ok: !!p.les.saved[m] && p.les.saved[m].sig === sig(p, m), tab: 3 }, { id: 'test', n: 'Položen test', ok: !!p.acts[`t${m}`], tab: 4 }];
export const pct = (p: Project, m: number) => (m === 1 ? m1Pct(p) : lesActs(p, m).filter((a) => a.ok).length / lesActs(p, m).length);
export const doneOf = (p: Project, m: number) => pct(p, m) === 1;
export const statusOf = (p: Project, m: number): 'gotovo' | 'u toku' | 'nezapočeto' => { const x = pct(p, m); return x === 1 ? 'gotovo' : x > 0 || (m === 1 && p.step > 0) ? 'u toku' : 'nezapočeto'; };
export function progress(p: Project) { return { done: MODS.filter((m) => doneOf(p, m.id)).length, pct: (MODS.reduce((s, m) => s + pct(p, m.id), 0) / MODS.length) * 100 }; }
