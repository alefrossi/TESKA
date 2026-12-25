import { create } from 'zustand';
import { DS, Group } from './engine/tables';
import { GEO, P2, Route, STATIONS } from './engine/geo';
import { NetIn, Net, baseKW, solve } from './engine/network';
import type { Reg } from './engine/pump';
import type { Season } from './engine/season';
import { Lab1, lab1Defaults } from './engine/lab1';

export interface Les { pumps: number; reg: Reg; pts: [number, number][] | null; eH: number; eM: number; season: Season; boost: number; hold: 'pumpa' | 'kompresor' | 'posuda'; kvs: number; rest: number; saved: Record<number, { at: string; sig: string }>; tab: Record<number, number> }

export type Page = 'blizanac' | 'akademija' | 'projekat' | 'alati' | 'dokumentacija' | 'izvori';
export type Sel = { k: 'zgrada'; id: string } | { k: 'objekat'; id: number } | { k: 'dionica'; id: string } | { k: 'podstanica'; id: string } | { k: 'tc' } | null;
export type RouteId = 'nasa' | 'prof' | 'moja';
export type Comp = 'izmjenjivac' | 'pumpa' | 'ventil' | 'podstanica' | 'polaz' | 'povrat' | 'vertikala' | 'radijator' | 'trv' | 'primar' | 'ekspanzija' | 'mjerac' | 'podrum';

export interface M1 {
  qMode: 'postojece' | 'korigovano'; q: number; e: number; G24: number; Gop: number; // konzum
  variant: 'IT' | 'TP'; tP2: number; tS2: number; tS1: number; cop: number; tSrcOut: number; kwOwn: number | null; arg: string;
}
export interface Project {
  name: string; student: string; group: Group; station: string; route: RouteId; custom: Route | null; kw: Record<string, number>; net: Record<string, number>; dn: Record<string, number>;
  tP: number; tR: number; evap: number; k: number; loc: number; ds: DS; tg: number; pStat: number | null; pMin: number; roof: boolean;
  m1: M1; saved: { m1?: { at: string; kw: number; q: number; kA: number | null; mP: number; mS: number; tP2: number; variant: 'IT' | 'TP'; Qe?: number } };
  les: Les; lab1: Lab1; labs: Record<number, Record<string, unknown>>; acts: Record<string, boolean>; quiz: Record<string, number>; step: number;
}
export const defaults = (): Project => ({
  name: 'Daljinsko grijanje Breka', student: '', group: 'I', station: 'JN4', route: 'nasa', custom: null, kw: baseKW(), net: {}, dn: {},
  tP: 90, tR: 60, evap: 1, k: 0.01, loc: 0.2, ds: 'DS2', tg: 5, pStat: null, pMin: 100, roof: true,
  m1: { qMode: 'postojece', q: 80, e: 83.85, G24: 64300, Gop: 39550, variant: 'IT', tP2: 60, tS2: 70, tS1: 55, cop: 4, tSrcOut: 35, kwOwn: null, arg: '' },
  les: { pumps: 2, reg: 'kraj', pts: null, eH: 0.78, eM: 0.93, season: 'sve', boost: 0.2, hold: 'pumpa', kvs: 0, rest: 25, saved: {}, tab: {} },
  lab1: lab1Defaults(), labs: {}, saved: {}, acts: {}, quiz: {}, step: 0,
});

const KEY = 'thermoflow.projekat.v1'; // raniji naziv aplikacije; ključ ostaje da se sačuvani projekti ne izgube
const load = (): Project => { try { const s = localStorage.getItem(KEY); if (s) return merge(JSON.parse(s)); } catch { /* prvi put ili blokirano */ } return defaults(); };
export function merge(o: Partial<Project>): Project {
  const d = defaults();
  return { ...d, ...o, m1: { ...d.m1, ...o.m1 }, labs: { ...o.labs }, lab1: { ...d.lab1, ...o.lab1, done: { ...o.lab1?.done } }, les: { ...d.les, ...o.les, saved: { ...o.les?.saved }, tab: { ...o.les?.tab } }, kw: { ...d.kw, ...o.kw }, saved: { ...o.saved }, acts: { ...o.acts }, quiz: { ...o.quiz } };
}

export interface View { zgrade: boolean; teren: boolean; mreza: boolean; boja: 'model' | 'visina' | 'nagib'; izo: boolean; naljepnice: boolean }
interface S {
  p: Project; page: Page; sel: Sel; hover: string | null; view: View; section: string | null; comp: Comp | null; profile: boolean; part: 1 | 0.25; edit: boolean; measure: P2[] | null; module: number | null; fly: { t: 'home' | 'top' | 'low'; n: number }; points: boolean;
  set: (o: Partial<Omit<S, 'p' | 'set' | 'proj' | 'm1' | 'les' | 'select' | 'openSection'>>) => void;
  proj: (o: Partial<Project>) => void; m1: (o: Partial<M1>) => void; les: (o: Partial<Les>) => void; select: (s: Sel) => void; openSection: (id: string | null) => void;
}
export const useApp = create<S>((set) => ({
  p: load(), page: 'blizanac', sel: null, hover: null, section: null, comp: null, profile: false, part: 1, edit: false, measure: null, module: null, fly: { t: 'home', n: 0 }, points: false,
  view: { zgrade: true, teren: true, mreza: true, boja: 'model', izo: true, naljepnice: true },
  set: (o) => set(o as Partial<S>),
  proj: (o) => set((s) => ({ p: { ...s.p, ...o } })),
  m1: (o) => set((s) => ({ p: { ...s.p, m1: { ...s.p.m1, ...o } } })),
  les: (o) => set((s) => ({ p: { ...s.p, les: { ...s.p.les, ...o } } })),
  select: (sel) => set({ sel }),
  openSection: (id) => set({ section: id, comp: null, edit: false, measure: null, profile: false }),
}));
let t = 0;
useApp.subscribe((s, o) => { if (s.p !== o.p) { clearTimeout(t); t = window.setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(useApp.getState().p)); } catch { /* bez lokalnog čuvanja: ostaje izvoz u fajl */ } }, 250); } });

export const ROUTE_NAME: Record<RouteId, string> = { nasa: 'Naša trasa', prof: 'Profesorov primjer', moja: 'Moja korekcija' };
export const routeOf = (p: Project): Route => (p.route === 'moja' && p.custom ? p.custom : GEO.routes[p.route === 'prof' ? 'prof' : 'nasa']);
export const netIn = (p: Project): NetIn => ({ route: routeOf(p), routeId: p.route, kw: p.evap === 1 ? p.kw : Object.fromEntries(Object.entries(p.kw).map(([k, v]) => [k, v * p.evap])), dn: p.dn, tP: p.tP, tR: p.tR, k: p.k, loc: p.loc, ds: p.ds, tg: p.tg, dpSub: 100, dpTC: 100, pStat: p.pStat, roof: p.roof, pMin: p.pMin });
let memo: { k: unknown[]; net: Net; i: NetIn } | null = null;
/** Jedno rješenje mreže za cijelu aplikaciju; računa se ponovo samo kad se promijene ulazi mreže. */
export function netOf(p: Project) {
  const k = [p.route, p.custom, p.kw, p.dn, p.tP, p.tR, p.evap, p.k, p.loc, p.ds, p.tg, p.pStat, p.pMin, p.roof];
  if (memo && memo.k.every((x, j) => x === k[j])) return memo;
  const i = netIn(p); memo = { k, net: solve(i), i }; return memo;
}
export const useNet = () => netOf(useApp((s) => s.p));
export const stationsKW = () => STATIONS;
