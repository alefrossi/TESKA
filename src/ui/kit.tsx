import { ReactNode, useMemo } from 'react';
import katex from 'katex';
import { TRUST, Trust } from '../data/modules';

const f = (v: number, d: number) => { if (!Number.isFinite(v)) return '—'; const [a, b] = Math.abs(v).toFixed(d).split('.'); return (v < 0 && +Math.abs(v).toFixed(d) !== 0 ? '−' : '') + a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? ',' + b : ''); };
export const n0 = (v: number) => f(v, 0), n1 = (v: number) => f(v, 1), n2 = (v: number) => f(v, 2), n3 = (v: number) => f(v, 3), nf = f;

export function Tex({ t, block }: { t: string; block?: boolean }) {
  const h = useMemo(() => katex.renderToString(t, { displayMode: block, throwOnError: false, output: 'html' }), [t, block]);
  return block ? <div className="fx-row" dangerouslySetInnerHTML={{ __html: h }} /> : <span dangerouslySetInnerHTML={{ __html: h }} />;
}
export function Btn({ children, onClick, v = 'line', className = '', title, disabled }: { children: ReactNode; onClick?: () => void; v?: 'ghost' | 'amber' | 'line'; className?: string; title?: string; disabled?: boolean }) {
  const c = v === 'amber' ? 'bg-amber text-[#16191B] hover:bg-[#FFBA52] font-semibold' : v === 'line' ? 'border border-line2 text-ink hover:border-amber/60 hover:text-amber' : 'text-ink-2 hover:text-ink hover:bg-hover';
  return <button title={title} disabled={disabled} onClick={onClick} className={`min-h-[32px] px-3 inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-35 disabled:pointer-events-none ${c} ${className}`}>{children}</button>;
}
export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { v: T; l: ReactNode }[]; onChange: (v: T) => void; label?: string }) {
  return <div role="group" aria-label={label} className="flex border border-line bg-field p-[2px] gap-[2px]">{options.map((o) => <button key={o.v} aria-pressed={value === o.v} onClick={() => onChange(o.v)} className={`flex-1 min-h-[28px] px-2 ${value === o.v ? 'bg-hover text-ink font-semibold shadow-[inset_0_-2px_0_#E9A23B]' : 'text-ink-2 hover:text-ink'}`}>{o.l}</button>)}</div>;
}
export function Num({ value, onChange, step = 1, min, max, w = 72, label }: { value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; w?: number; label: string }) {
  const bad = (min !== undefined && value < min) || (max !== undefined && value > max);
  return <input aria-label={label} aria-invalid={bad} type="number" className="el-num" style={{ width: w, borderColor: bad ? '#F0524A' : undefined }} value={Number.isFinite(value) ? +value.toFixed(4) : ''} step={step} min={min} max={max} onChange={(e) => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) onChange(v); }} />;
}
export function Slider({ label, value, min, max, step, unit, onChange, d = 1 }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void; d?: number }) {
  return <label className="block py-1"><span className="flex items-baseline gap-2"><span className="flex-1 text-ink-2">{label}</span><b className="font-semibold">{nf(value, d)}</b><span className="text-ink-3 w-[52px]">{unit}</span></span><input type="range" className="el-range" min={min} max={max} step={step} value={value} style={{ ['--p' as string]: `${((value - min) / (max - min)) * 100}%` }} onChange={(e) => onChange(+e.target.value)} /></label>;
}
export function Row({ k, v, u, t, c }: { k: ReactNode; v: ReactNode; u?: string; t?: Trust; c?: string }) {
  return <div className="flex items-baseline gap-2 min-h-[26px] py-[3px] border-t border-line"><span className="text-ink-2 flex-1">{k}</span>{t && <Dot t={t} />}<b className="font-semibold text-right" style={{ color: c }}>{v}</b>{u !== undefined && <span className="text-ink-3 w-[46px]">{u}</span>}</div>;
}
export const Dot = ({ t }: { t: Trust }) => <i title={`${TRUST[t].n}: ${TRUST[t].d}`} aria-label={TRUST[t].n} className="inline-block w-[7px] h-[7px] self-center flex-none" style={{ background: TRUST[t].c }} />;
export const TrustKey = ({ only }: { only?: Trust[] }) => <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-s1 text-ink-3">{(only ?? (Object.keys(TRUST) as Trust[])).map((k) => <span key={k} className="flex items-center gap-1.5"><Dot t={k} />{TRUST[k].n}</span>)}</div>;
export function Mark({ ok }: { ok: boolean }) {
  return ok ? <svg width="14" height="14" viewBox="0 0 12 12" className="flex-none text-ok" aria-label="ispunjeno"><path d="M2 6.5l2.500 2.500L10 3" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
    : <svg width="14" height="13" viewBox="0 0 13 12" className="flex-none" aria-label="nije ispunjeno"><path d="M6.500 .8L12.400 11.200H.6Z" fill="#E9A23B" /><path d="M6.500 4v3.600M6.500 8.800v1.200" stroke="#16191B" strokeWidth="1.4" /></svg>;
}
export const Check = ({ ok, children }: { ok: boolean; children: ReactNode }) => <div className="flex gap-2.5 py-1.5 border-t border-line"><span className="pt-[3px]"><Mark ok={ok} /></span><div className="flex-1">{children}</div></div>;
export const H = ({ children, right }: { children: ReactNode; right?: ReactNode }) => <div className="flex items-baseline gap-3 mb-2"><h3 className="text-s3 font-semibold flex-1">{children}</h3>{right}</div>;

/** oznaka ose: decimala samo kad je potrebna, da 2,5 ne postane 3 */
export const tk = (v: number) => (Math.abs(v - Math.round(v)) < 1e-6 ? n0(v) : n1(v));
/** Grafikon: osi, mreža i djeca crtana kroz X i Y */
export function Frame({ w, h, x, y, xt, yt, xl, yl, children, label, low, fx = tk, fy = tk }: { low?: boolean; fx?: (v: number) => string; fy?: (v: number) => string; w: number; h: number; x: [number, number]; y: [number, number]; xt: number[]; yt: number[]; xl: string; yl: string; label: string; children: (X: (v: number) => number, Y: (v: number) => number) => ReactNode }) {
  const L = 44, R = 12, T = 20, B = low ? 40 : 26, X = (v: number) => L + ((v - x[0]) / (x[1] - x[0])) * (w - L - R), Y = (v: number) => h - B - ((v - y[0]) / (y[1] - y[0])) * (h - T - B);
  return <svg width="100%" viewBox={`0 0 ${w} ${h}`} className="block" role="img" aria-label={label}>
    {yt.map((t) => <g key={t}><line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} stroke="currentColor" opacity={0.16} /><text x={L - 6} y={Y(t) + 4} textAnchor="end" fontSize="12" fill="currentColor" opacity={0.7}>{fy(t)}</text></g>)}
    {xt.map((t) => <text key={t} x={X(t)} y={h - B + 17} textAnchor="middle" fontSize="12" fill="currentColor" opacity={0.7}>{fx(t)}</text>)}
    <text x={L - 6} y={12} textAnchor="start" fontSize="12" fill="currentColor" opacity={0.6}>{yl}</text><text x={w - R} y={low ? h - 5 : h - B - 5} textAnchor="end" fontSize="12" fill="currentColor" opacity={0.6}>{xl}</text>{children(X, Y)}</svg>;
}
export const pathOf = (p: [number, number][]) => p.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('');
export const ticks = (a: number, b: number, n: number) => { const s = (b - a) / n, m = 10 ** Math.floor(Math.log10(s)), st = [1, 2, 2.5, 5, 10].map((k) => k * m).find((k) => k >= s)!; const o: number[] = []; for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) o.push(+v.toFixed(6)); return o; };
