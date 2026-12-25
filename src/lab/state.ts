import { create } from 'zustand';
/** Stanje laboratorije koje se ne čuva u projektu: animacija, kamera, vidljivost, izbor. Zajedničko za sve module. */
export interface Change { key: string; from: unknown; to: unknown }
interface L {
  mode: 'lab' | 'projekat'; view: string; tab: string; chart: string; stage: number | null; guide: number | null;
  play: boolean; speed: number; sweep: boolean; cut: number; xray: boolean; hide: string[]; sel: string | null; cam: number; dock: boolean; change: Change | null; base: unknown;
  set: (o: Partial<Omit<L, 'set'>>) => void;
}
export const START = { play: true, speed: 1, sweep: false, cut: 0.5, xray: false, hide: [] as string[], sel: null, stage: null };
export const useLab = create<L>((set) => ({ mode: 'lab', view: '', tab: 'param', chart: '', guide: null, cam: 0, dock: true, change: null, base: null, ...START, set: (o) => set(o as Partial<L>) }));
