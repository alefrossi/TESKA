import { ReactNode, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Eye, FastForward, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useApp } from '../store';
import { MODS } from '../data/modules';
import { Btn, Dot, H, Mark, Tex, TrustKey } from '../ui/kit';
import { RAMP_CSS, Stage } from './Stage';
import { START, useLab } from './state';
import type { Ctx, Def } from './def';

// Okvir ne zna ništa o fizici modula, pa mu je tip ulaza i rezultata svejedno.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyDef = Def<any, any>;
let cur: AnyDef | null = null;
/** Svaka promjena ulaza pamti stanje prije nje: iz toga nastaje uzročno-posljedični lanac i isprekidana linija na dijagramu. */
export function change(key: string, v: unknown, extra?: object) {
  if (!cur) return; const s = useApp.getState(), l = useLab.getState(), i = cur.get(s.p) as Record<string, unknown>; if (i[key] === v) return;
  const same = l.change?.key === key; l.set({ base: same ? l.base : i, change: { key, from: same ? l.change!.from : i[key], to: v } }); s.proj(cur.put(s.p, { ...i, ...extra, [key]: v }));
}
/** promjena koja nije fizički ulaz (npr. mjerno mjesto): ne ulazi u lanac */
export function move(o: object) { if (!cur) return; const s = useApp.getState(); s.proj(cur.put(s.p, { ...cur.get(s.p), ...o })); }
const goView = (d: AnyDef, view: string) => useLab.getState().set({ view, chart: d.chartOf[view], sel: null, stage: null });
function goStep(d: AnyDef, k: number) {
  const s = d.steps[k]; useLab.getState().set({ guide: k, view: s.view, chart: s.chart, sel: s.sel ?? null, stage: null, sweep: false }); if (s.set) { const e = Object.entries(s.set); e.forEach(([a, b]) => change(a, b)); }
}
const useCtx = (d: AnyDef): Ctx<any, any> => { const p = useApp((s) => s.p); return useMemo(() => { const i = d.get(p); return { p, i, r: d.solve(p, i) }; }, [p, d]); }; // eslint-disable-line
const useBefore = (d: AnyDef, c: Ctx<any, any>) => { const b = useLab((s) => s.base); return useMemo(() => (b ? { p: c.p, i: b, r: d.solve(c.p, b) } : null), [b, c.p, d]); }; // eslint-disable-line

export function LabView({ d }: { d: AnyDef }) {
  cur = d; const c = useCtx(d), l = useLab(), { set } = l, view = d.views.some((v) => v.v === l.view) ? l.view : d.views[0].v;
  useEffect(() => { set({ ...START, change: null, base: null, guide: null }); goView(d, d.views[0].v); }, [d]);
  const sw = d.sweep?.(c), T = d.tasks(c), newly = T.filter((t) => t.ok && !(c.i.done as Record<string, boolean>)[t.id]).map((t) => t.id).join();
  useEffect(() => { if (!newly || l.sweep) return; const s = useApp.getState(), n = { ...(d.get(s.p).done as object), ...Object.fromEntries(newly.split(',').map((k) => [k, true])) } as Record<string, boolean>; s.proj({ ...d.put(s.p, { ...d.get(s.p), done: n }), acts: T.every((t) => n[t.id]) ? { ...s.p.acts, [d.id === 1 ? 'lab' : `lab${d.id}`]: true } : s.p.acts }); }, [newly, l.sweep]);
  useEffect(() => { // vođena promjena jednog parametra: hlađenje, praćenje trase, ubrzavanje pumpe
    if (!l.sweep || !l.play || !sw) return; const t = setInterval(() => { const s = useApp.getState().p, i = d.get(s), x = { p: s, i, r: d.solve(s, i) }, w = d.sweep!(x), to = w.to, a = i[w.key] as number, st = Math.sign(to - a) * w.step * useLab.getState().speed, n = Math.abs(to - a) <= Math.abs(st) ? to : +(a + st).toFixed(4); if (d.param[w.key]) change(w.key, n); else move({ [w.key]: n }); if (n === to) useLab.getState().set({ sweep: false }); }, 90); return () => clearInterval(t);
  }, [l.sweep, l.play, d]);
  const g = d.range[view], step = l.guide !== null ? d.steps[l.guide] : null, Scene = d.Scene, Tools = d.Tools;
  return <div className="absolute inset-0 flex bg-scene max-[900px]:flex-col">
    <div className="flex-1 min-w-0 flex flex-col max-[900px]:flex-none max-[900px]:h-[44%]">
      <div className="relative flex-1 min-h-0">
        <Stage pose={d.pose(view, c, l.sel)} id={`${d.id}${view}/${d.sceneKey?.(view, c) ?? ''}`} fit={d.fit?.[view]} {...g}><Scene view={view} {...c} /></Stage>
        <div className="absolute left-3 top-3 max-w-[calc(100%-24px)] z-10 flex flex-col gap-2 items-start pointer-events-none [&>*]:pointer-events-auto">
          <div role="tablist" className="el-bar overflow-x-auto">{d.views.map((v) => <button key={v.v} role="tab" aria-selected={view === v.v} onClick={() => { set({ guide: null }); goView(d, v.v); }} className={`h-[36px] px-3 whitespace-nowrap ${view === v.v ? 'font-semibold shadow-[inset_0_-2px_0_#E9A23B]' : 'text-ink-2 hover:text-ink'}`}>{v.l}</button>)}</div>
          {step && <div className="bg-panel border border-line2 px-4 py-3 w-[340px] max-w-full max-[900px]:hidden"><div className="flex items-baseline gap-2"><b className="font-semibold text-[16px] flex-1">{l.guide! + 1}. {step.t}</b><button aria-label="Zatvori vođenje" onClick={() => set({ guide: null })} className="text-ink-3 hover:text-ink"><X size={15} /></button></div><p className="mt-1 text-[15px] leading-[21px]">{step.d(c)}</p><p className="mt-1.5 text-s1 text-ink-3">{step.src ? `Profesorov materijal: ${step.src}` : 'Dopuna opštom teorijom, nije s predavanja'}</p></div>}
          {!step && <span className="dr dr--p" style={{ pointerEvents: 'none' }}>{d.caption(view, c)}</span>}
        </div>
        <div className="absolute z-10 right-3 top-3 flex flex-col items-end gap-2 max-[900px]:top-[52px]">
          <div className="el-bar">{view !== 'naselje' && view !== 'trasa' && view !== 'mreza' && <Ico t="Providno" on={l.xray} f={() => set({ xray: !l.xray })}><Eye size={17} /></Ico>}{Tools && <Tools view={view} {...c} />}<Ico t="Početni kadar" on={false} f={() => set({ cam: l.cam + 1, sel: null })}><RotateCcw size={16} /></Ico></div>
          {d.id === 1 && view === 'zgrada' && <label className="bg-panel border border-line2 px-3 py-1.5 w-[172px] block max-[900px]:hidden"><span className="text-s1 text-ink-2">Presjek</span><input aria-label="Položaj presjeka" type="range" className="el-range" min={0} max={0.85} step={0.01} value={l.cut} style={{ ['--p' as string]: `${(l.cut / 0.85) * 100}%` }} onChange={(e) => set({ cut: +e.target.value })} /></label>}
        </div>
        <div className="absolute z-10 left-3 bottom-3 el-bar items-center">
          <Ico t={l.play ? 'Pauza' : 'Pokreni'} on={false} f={() => set({ play: !l.play })}>{l.play ? <Pause size={16} /> : <Play size={16} />}</Ico>
          <select aria-label="Brzina animacije" className="bg-transparent text-ink-2 h-[36px] px-1 outline-none" value={l.speed} onChange={(e) => set({ speed: +e.target.value })}>{[0.25, 0.5, 1, 2, 4].map((v) => <option key={v} value={v} className="bg-panel">{String(v).replace('.', ',')}×</option>)}</select>
          {sw && <button aria-label={sw.n} aria-pressed={l.sweep} onClick={() => { if (!l.sweep && c.i[sw.key] === sw.to) { const f = sw.from; if (d.param[sw.key]) change(sw.key, f); else move({ [sw.key]: f }); } set({ sweep: !l.sweep, play: true }); }} className={`h-[36px] px-2.5 flex items-center gap-1.5 border-l border-line ${l.sweep ? 'text-amber' : 'text-ink-2 hover:text-ink'}`}><FastForward size={15} /><span className="max-[900px]:sr-only">{sw.n}</span></button>}
          <span className="flex items-center border-l border-line"><Ico t="Prethodni korak" on={false} f={() => goStep(d, Math.max(0, (l.guide ?? 1) - 1))}><ChevronLeft size={17} /></Ico><button onClick={() => goStep(d, l.guide === null ? 0 : (l.guide + 1) % d.steps.length)} className="h-[36px] px-1 text-ink-2 hover:text-ink whitespace-nowrap">{l.guide === null ? 'Korak po korak' : `${l.guide + 1} od ${d.steps.length}`}</button><Ico t="Sljedeći korak" on={false} f={() => goStep(d, l.guide === null ? 0 : Math.min(d.steps.length - 1, l.guide + 1))}><ChevronRight size={17} /></Ico></span>
        </div>
        <div className="absolute right-3 bottom-3 text-right max-w-[250px] pointer-events-none max-[900px]:hidden">{d.ramp?.includes(view) && <span className="block h-[6px] w-[172px] ml-auto mb-1" style={{ background: RAMP_CSS }} />}<span className="dr dr--p inline-block !whitespace-normal text-s1">{d.legend(view, c)}</span></div>
      </div>
      <div className="flex-none h-[272px] border-t border-line2 bg-panel max-[900px]:hidden"><ChartPane d={d} /></div>
    </div>
    <Panel d={d} />
  </div>;
}
export const Ico = ({ t, on, f, children }: { t: string; on: boolean; f: () => void; children: ReactNode }) => <button title={t} aria-label={t} aria-pressed={on} onClick={f} className={`el-ico !w-[36px] !h-[36px] ${on ? 'is-on' : ''}`}>{children}</button>;
const HOW_T = ['X-osa', 'Y-osa', 'Podaci', 'Računanje tačaka', 'Linija', 'Nagib i oblik', 'Uticaj parametara'];
function ChartPane({ d }: { d: AnyDef }) {
  const c = useCtx(d), l = useLab(), before = useBefore(d, c), ch = d.charts(c), k = ch.some((x) => x.v === l.chart) ? l.chart : ch[0].v, st = l.stage, Chart = d.Chart, rd = d.read(k, c, l.sel);
  return <div className="h-full flex max-[900px]:flex-col max-[900px]:h-auto">
    <div className="flex-1 min-w-0 flex flex-col">
      <div role="tablist" className="flex-none flex overflow-x-auto px-2 border-b border-line">{ch.map((x) => <button key={x.v} role="tab" aria-selected={k === x.v} onClick={() => l.set({ chart: x.v, stage: null })} className={`h-[34px] px-2.5 whitespace-nowrap ${k === x.v ? 'font-semibold shadow-[inset_0_-2px_0_#E9A23B]' : 'text-ink-2 hover:text-ink'}`}>{x.l}</button>)}</div>
      <div className="flex-1 min-h-0 px-3 py-2 max-[900px]:h-[250px] max-[900px]:flex-none"><Chart {...c} c={k} st={st} before={l.change ? before : null} /></div>
    </div>
    <div className="w-[292px] flex-none border-l border-line px-4 py-3 flex flex-col max-[900px]:w-full max-[900px]:border-l-0 max-[900px]:border-t">
      {st === null ? <><b className="font-semibold text-[16px]">{rd.t}</b><div className="mt-1 mb-2 flex-1 overflow-y-auto">{rd.d}</div><Btn onClick={() => l.set({ stage: 1 })}>Nacrtaj korak po korak</Btn></>
        : <><b className="font-semibold text-[16px]">{(d.howT?.[k] ?? HOW_T)[st - 1]}</b><p className="mt-1 flex-1 overflow-y-auto">{d.how(k, c)[st - 1]}</p><div className="flex gap-2 items-center"><Btn disabled={st === 1} onClick={() => l.set({ stage: st - 1 })}>Nazad</Btn><Btn v="amber" onClick={() => l.set({ stage: st === 7 ? null : st + 1 })}>{st === 7 ? 'Gotovo' : 'Dalje'}</Btn><span className="text-ink-3">{st} od 7</span></div></>}
    </div>
  </div>;
}
const TABS = [{ v: 'param', l: 'Parametri' }, { v: 'racun', l: 'Račun' }, { v: 'lanac', l: 'Posljedice' }, { v: 'zadaci', l: 'Zadaci' }, { v: 'izvori', l: 'Izvori' }];
function Panel({ d }: { d: AnyDef }) {
  const l = useLab(), tab = l.tab, m = MODS[d.id - 1], V = { param: ParamsTab, racun: Calcs, lanac: Chain, zadaci: Tasks, izvori: Refs }[tab as 'param'] ?? ChartPane;
  return <aside aria-label={`Laboratorija, modul ${d.id}`} className="w-[384px] flex-none bg-panel border-l border-line2 flex flex-col min-h-0 max-[900px]:w-full max-[900px]:flex-1 max-[900px]:border-l-0 max-[900px]:border-t">
    <header className="flex-none px-4 pt-3 pb-2 flex items-start gap-2 max-[900px]:py-1.5"><h2 className="flex-1 text-[18px] leading-[22px] font-semibold max-[900px]:text-[15px]">{m.id}. {m.t}</h2><button aria-label="Zatvori modul" onClick={() => useApp.getState().set({ module: null })} className="text-ink-3 hover:text-ink p-1"><X size={18} /></button></header>
    <div role="tablist" className="flex-none flex border-b border-line2 px-2 overflow-x-auto"><button role="tab" aria-selected={tab === 'dijagram'} onClick={() => l.set({ tab: 'dijagram' })} className={`h-[36px] px-2 min-[901px]:hidden ${tab === 'dijagram' ? 'font-semibold shadow-[inset_0_-2px_0_#E9A23B]' : 'text-ink-2'}`}>Dijagram</button>{TABS.map((x) => <button key={x.v} role="tab" aria-selected={tab === x.v} onClick={() => l.set({ tab: x.v })} className={`h-[36px] px-2 whitespace-nowrap ${tab === x.v ? 'font-semibold shadow-[inset_0_-2px_0_#E9A23B]' : 'text-ink-2 hover:text-ink'}`}>{x.l}</button>)}</div>
    <div className={`flex-1 min-h-0 overflow-y-auto ${tab === 'dijagram' ? '' : 'px-4 py-3'}`}><V d={d} /></div>
    <footer className="flex-none border-t border-line2 px-4 py-2"><Btn v="amber" className="w-full" onClick={() => l.set({ mode: 'projekat' })}>{d.exit}</Btn></footer>
  </aside>;
}
function ParamsTab({ d }: { d: AnyDef }) {
  const c = useCtx(d), l = useLab(), P = d.Params;
  return <div><P {...c} view={l.view} /><div className="flex gap-2 mt-4"><Btn onClick={() => { const s = useApp.getState(); s.proj(d.put(s.p, { ...d.reset(s.p), done: c.i.done })); l.set({ ...START, change: null, base: null, guide: null, cam: l.cam + 1 }); }}>Vrati početno stanje</Btn></div><div className="mt-4"><TrustKey /></div></div>;
}
function Calcs({ d }: { d: AnyDef }) {
  const c = useCtx(d), l = useLab(), all = d.calcs(c).filter((x) => x.views.includes(l.view)), open = d.open?.(l.view, l.sel) ?? all[0]?.id;
  return <div key={`${l.view}${open}`}>{all.map((x) => <details key={x.id} open={x.id === open} className="border-t border-line first:border-t-0"><summary className="py-2.5 cursor-pointer flex items-baseline gap-2"><b className="font-semibold flex-1">{x.n}</b><span className="whitespace-nowrap">{x.res.split(', tj')[0]}</span></summary><div className="pb-4">
    <Tex block t={x.eq} /><table className="w-full mt-1 text-[13px] leading-[17px]"><tbody>{x.sym.map((s) => <tr key={s[0]} className="border-t border-line align-top"><td className="py-1 pr-2 whitespace-nowrap"><Tex t={s[0]} /></td><td className="py-1 text-ink-2">{s[1]}</td><td className="py-1 pl-2 text-right whitespace-nowrap"><b className="font-semibold">{s[3]}</b> <span className="text-ink-3">{s[2] !== '–' && s[2]}</span> <span className="inline-block align-middle"><Dot t={s[4]} /></span></td></tr>)}</tbody></table>
    <div className="mt-2"><Tex block t={x.sub} /></div><p className="mt-1"><b className="font-semibold text-amber text-[16px]">{x.res}</b></p><p className="mt-1">{x.why}</p><p className="text-s1 text-ink-3 mt-1.5">{x.src ? `Profesorov materijal: ${x.src}` : 'Dopuna opštom teorijom, nije s predavanja'}</p></div></details>)}</div>;
}
function Chain({ d }: { d: AnyDef }) {
  const c = useCtx(d), l = useLab(), b = useBefore(d, c); if (!l.change || !b) return <p className="text-ink-2">Pomjeri bilo koji parametar. Ovdje će se s brojevima prije i poslije ispisati šta se desilo, od uzroka do zaključka.</p>;
  return <div>{d.chain(l.change.key, b, c).map(([h, x], k) => <div key={h} className="relative pl-6 pb-4"><i className="absolute left-[3px] top-[7px] w-[9px] h-[9px]" style={{ background: k === 4 ? '#6FBF95' : '#E9A23B' }} />{k < 4 && <i className="absolute left-[7px] top-[18px] bottom-[-6px] w-px bg-line2" />}<span className="text-ink-3 text-s1 block">{h}</span><div className="text-[15px] leading-[21px]">{x}</div></div>)}</div>;
}
/** Zadatak se priznaje čim je uslov ispunjen, i kad kartica Zadaci nije otvorena. */
function Tasks({ d }: { d: AnyDef }) {
  const c = useCtx(d), done = c.i.done as Record<string, boolean>, T = d.tasks(c), X = d.TaskExtra;
  return <div><H right={<span className="text-ink-2">{T.filter((t) => done[t.id]).length} od {T.length}</span>}>Zadaci u laboratoriji</H>{T.map((t) => <div key={t.id} className="py-3 border-t border-line"><div className="flex items-center gap-2"><b className="font-semibold flex-1 text-[15px]">{t.n}</b>{done[t.id] ? <Mark ok /> : <span className="text-ink-3">{t.now}</span>}</div><p className="text-ink-2 mt-1">{t.t}</p>{done[t.id] && <p className="mt-1">{t.done}</p>}</div>)}{X && <div className="mt-4 border-t border-line2 pt-3"><X {...c} /></div>}</div>;
}
function Refs({ d }: { d: AnyDef }) {
  const c = useCtx(d), R = d.Results;
  return <div><H>Iz profesorovih materijala</H>{d.prof.map((x) => <div key={x.sl + x.no} className="py-2 border-t border-line"><b className="font-semibold">{x.no}, {x.sl}</b><p>{x.topic}</p><p className="text-ink-3 text-s1">{x.doc}. Ovdje: {x.use}.</p></div>)}
    {d.missing && <div className="mt-5"><H>Dodatna teorija</H>{d.missing}</div>}
    <div className="mt-5"><H>Pretpostavke modela</H>{d.assume.map((x) => <p key={x} className="py-1.5 border-t border-line">{x}</p>)}</div>
    <div className="mt-5"><H>Rezultati simulacije</H><R {...c} /></div></div>;
}
