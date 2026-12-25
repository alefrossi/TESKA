import type { FC, ReactNode } from 'react';
import type { Project } from '../store';
import type { Trust } from '../data/modules';
import type { Pose } from './Stage';

/** Zajednički oblik laboratorije. Svaki modul popuni ovaj opis, a okvir (Shell) je isti za sve. */
export interface Ctx<I, R> { p: Project; i: I; r: R }
export interface Step<I, R> { view: string; chart: string; sel?: string | null; set?: Partial<I>; t: string; d: (c: Ctx<I, R>) => ReactNode; src: string | null }
export interface Calc { id: string; views: string[]; n: string; eq: string; sym: [string, string, string, string, Trust][]; sub: string; res: string; why: ReactNode; src: string | null }
export interface Task { id: string; n: string; t: string; ok: boolean; now: string; done: string }
export interface Prof { doc: string; no: string; sl: string; topic: string; use: string }
export interface Param { n: string; u: string; d: number; f?: (v: never) => string }
export interface Def<I extends object, R> {
  id: number; get: (p: Project) => I; put: (p: Project, i: I) => Partial<Project>; reset: (p: Project) => I; solve: (p: Project, i: I) => R;
  views: { v: string; l: string }[]; charts: (c: Ctx<I, R>) => { v: string; l: string }[]; chartOf: Record<string, string>; range: Record<string, { min: number; max: number; light: number }>;
  pose: (view: string, c: Ctx<I, R>, sel: string | null) => Pose; sceneKey?: (view: string, c: Ctx<I, R>) => string; fit?: Record<string, number>; Scene: FC<Ctx<I, R> & { view: string }>;
  legend: (view: string, c: Ctx<I, R>) => ReactNode; ramp?: string[]; caption: (view: string, c: Ctx<I, R>) => ReactNode; Tools?: FC<Ctx<I, R> & { view: string }>;
  steps: Step<I, R>[]; Chart: FC<Ctx<I, R> & { c: string; st: number | null; before: Ctx<I, R> | null }>; read: (c: string, x: Ctx<I, R>, sel: string | null) => { t: string; d: ReactNode }; how: (c: string, x: Ctx<I, R>) => string[]; howT?: Record<string, string[]>;
  Params: FC<Ctx<I, R> & { view: string }>; calcs: (c: Ctx<I, R>) => Calc[]; open?: (view: string, sel: string | null) => string | undefined;
  param: Record<string, Param>; chain: (key: string, a: Ctx<I, R>, b: Ctx<I, R>) => [string, ReactNode][];
  tasks: (c: Ctx<I, R>) => Task[]; TaskExtra?: FC<Ctx<I, R>>; prof: Prof[]; missing: ReactNode | null; assume: string[]; Results: FC<Ctx<I, R>>;
  sweep?: (c: Ctx<I, R>) => { n: string; key: string; from: number; to: number; step: number }; exit: string;
}
export const MISSING = 'Objašnjenje je dopunjeno opštom inženjerskom teorijom jer odgovarajući dio profesorovih predavanja nije pronađen.';
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** 0,00018 → 1,8·10⁻⁴ */
export const sci = (v: number, d = 1) => { const e = Math.floor(Math.log10(Math.abs(v))), m = (v / 10 ** e).toFixed(d).replace('.', ','); return `${m === '1' ? '' : `${m}·`}10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).split('').map((x) => SUPS[+x]).join('')}`; };
/** Posljedica s brojevima prije i poslije */
export const dir = (a: number, b: number, more = 'raste', less = 'pada') => (Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a)) ? 'ostaje isto' : b > a ? more : less);
export const tx = (v: number, d = 1) => v.toFixed(d).replace('.', '{,}');
