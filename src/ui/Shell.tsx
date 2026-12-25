import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Page, defaults, merge, useApp } from '../store';
import { MODS } from '../data/modules';
import { doneOf, hasLab, progress } from '../academy/progress';
import { useLab } from '../lab/state';
import { saveText } from './save';
import { n0 } from './kit';

/** Razvod i povrat koji zajedno čine slovo T */
export const Logo = ({ s = 22 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" strokeWidth="2.6" aria-hidden><path d="M2 5h8.200v16" stroke="#FF6A3D" /><path d="M22 5h-8.200v16" stroke="#4AA8FF" /></svg>;
export const PAGES: { id: Page; n: string; d: string }[] = [
  { id: 'blizanac', n: 'Breka', d: 'M3 20V11l4-2v11M9 20V6l6-3v17M17 20v-8l4 2v6M1 20h22' },
  { id: 'akademija', n: 'Akademija', d: 'M2 9l10-5 10 5-10 5zM6 11.500V17c3 2.500 9 2.500 12 0v-5.500M22 9v6' },
  { id: 'projekat', n: 'Projekat', d: 'M4 3h11l5 5v13H4zM15 3v5h5M8 12h8M8 16h8' },
  { id: 'alati', n: 'Kalkulatori', d: 'M5 3h14v18H5zM8 6h8v4H8zM8 14h.1M12 14h.1M16 14h.1M8 18h.1M12 18h.1M16 18h.1' },
  { id: 'dokumentacija', n: 'Izvještaj', d: 'M6 3h12v18H6zM9 7h6M9 11h6M9 15h3' },
  { id: 'izvori', n: 'Izvori', d: 'M12 3a9 9 0 1 0 .1 0M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18' },
];
export const goPage = (page: Page) => useApp.getState().set({ page, edit: false, measure: null });
export const openModule = (m: number) => { const s = useApp.getState(); s.openSection(null); if (hasLab(m)) useLab.getState().set({ mode: 'lab' }); s.set({ module: m, page: m === 1 ? 'blizanac' : 'akademija', sel: null, profile: false, points: false }); };

export function Bar() {
  const p = useApp((s) => s.p), { proj } = useApp.getState(), pr = progress(p), [open, set] = useState(false), ref = useRef<HTMLDivElement>(null), file = useRef<HTMLInputElement>(null), [msg, setMsg] = useState(''), [sure, setSure] = useState(false);
  useEffect(() => { if (!open) { setSure(false); return; } const f = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) set(false); }; window.addEventListener('pointerdown', f); return () => window.removeEventListener('pointerdown', f); }, [open]);
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(''), 5000); return () => clearTimeout(t); } }, [msg]);
  const item = 'w-full min-h-[34px] px-3 text-left hover:bg-hover';
  return (
    <header className="h-[44px] flex-none flex items-stretch bg-panel border-b border-line2 relative z-40">
      <button onClick={() => { useApp.getState().openSection(null); useApp.getState().set({ module: null }); goPage('blizanac'); }} className="px-3.5 flex items-center gap-2.5 font-semibold text-[16px] tracking-[0.02em] border-r border-line hover:bg-hover"><Logo />TESKA</button>
      <div ref={ref} className="relative min-w-0">
        <button aria-expanded={open} onClick={() => set(!open)} className="h-full px-3 flex items-center gap-1.5 hover:bg-hover max-w-full"><b className="font-semibold truncate">{p.name}</b><ChevronDown size={13} className="text-ink-3 flex-none" /></button>
        {open && <div className="absolute left-0 top-full w-[270px] bg-panel border border-line2 py-1">
          <label className="block px-3 py-2 text-s1 text-ink-3">Naziv projekta<input className="el-num !text-left w-full mt-1" style={{ fontSize: 14 }} value={p.name} maxLength={60} onChange={(e) => proj({ name: e.target.value })} /></label>
          <button className={item} onClick={async () => { setMsg(await saveText('teska-projekat.json', JSON.stringify(p, null, 1), 'application/json')); set(false); }}>Sačuvaj projekat u fajl</button>
          <button className={item} onClick={() => file.current?.click()}>Otvori projekat iz fajla</button>
          <button className={`${item} ${sure ? 'text-crit' : ''}`} onClick={() => { if (!sure) return setSure(true); proj(defaults()); set(false); }}>{sure ? 'Potvrdi: obriši sve unose' : 'Novi projekat'}</button>
          <p className="px-3 py-2 text-s1 text-ink-3 border-t border-line mt-1">Projekat se sam čuva u ovom pregledniku. Fajl ti treba za drugi računar.</p>
        </div>}
        <input ref={file} type="file" accept=".json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { const o = JSON.parse(await f.text()); if (!o.m1 || !o.kw) throw 0; proj(merge(o)); setMsg('Projekat je otvoren.'); } catch { setMsg('Ovaj fajl nije TESKA projekat.'); } set(false); }} />
      </div>
      <div className="flex-1" />
      {msg && <div role="status" className="absolute top-full right-0 bg-panel border border-line2 px-3 py-2 z-50">{msg}</div>}
      <div title={`${pr.done} od ${MODS.length} tačaka završeno`} className="px-4 flex items-center gap-3 border-l border-line max-[600px]:hidden"><span className="text-ink-2">Napredak</span><span className="w-[110px] h-[4px] bg-line"><span className="block h-full bg-amber" style={{ width: `${pr.pct}%` }} /></span><b className="font-semibold">{n0(pr.pct)} %</b></div>
    </header>
  );
}
export function Rail() {
  const page = useApp((s) => s.page);
  return (
    <nav aria-label="Glavna navigacija" className="flex-none bg-panel z-30 flex border-line2 w-[68px] flex-col border-r max-[820px]:w-full max-[820px]:flex-row max-[820px]:border-r-0 max-[820px]:border-t">
      {PAGES.map((x) => { const on = page === x.id; return (
        <button key={x.id} aria-current={on ? 'page' : undefined} onClick={() => goPage(x.id)} className={`h-[58px] flex flex-col items-center justify-center gap-0.5 max-[820px]:flex-1 max-[820px]:min-w-0 ${on ? 'text-amber bg-scene' : 'text-ink-2 hover:text-ink'}`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round"><path d={x.d} /></svg><span className="text-[12px] leading-[14px]">{x.n}</span></button>); })}
    </nav>
  );
}
export { doneOf };
