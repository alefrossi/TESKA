import { ReactNode, useEffect, useRef, useState } from 'react';
import { Frame, n1, pathOf, ticks } from '../ui/kit';

export function useBox() {
  const r = useRef<HTMLDivElement>(null), [b, set] = useState({ w: 600, h: 220 });
  useEffect(() => { const o = new ResizeObserver((e) => set({ w: Math.max(280, Math.round(e[0].contentRect.width)), h: Math.max(150, Math.round(e[0].contentRect.height)) })); o.observe(r.current!); return () => o.disconnect(); }, []);
  return [r, b] as const;
}
export interface Line { id: string; n: string; c: string; pts: [number, number][]; dash?: boolean; w?: number; at?: number; dy?: number; pre?: boolean }
/** Interaktivni linijski dijagram. stage: 1 X-osa, 2 Y-osa, 3 podaci, 4 tačke, 5 linija, 6 nagib, 7 uticaj parametra; null = gotov dijagram. */
export function Plot({ x, y, xl, yl, lines, dots = [], now, stage, onX, read, slope, extra, label, xt, yt, fx, fy, tag }: { xt?: number[]; yt?: number[]; fx?: (v: number) => string; fy?: (v: number) => string; tag?: (q: [number, number]) => string; x: [number, number]; y: [number, number]; xl: string; yl: string; lines: Line[]; dots?: [number, number][]; now?: number; stage: number | null; onX?: (x: number) => void; read: (x: number) => ReactNode; slope?: { a: [number, number]; b: [number, number]; t: string }; extra?: (X: (v: number) => number, Y: (v: number) => number) => ReactNode; label: string }) {
  const [box, { w, h }] = useBox(), [hv, setHv] = useState<number | null>(null), st = stage ?? 9, inv = (px: number, r: DOMRect) => Math.min(x[1], Math.max(x[0], x[0] + (((px - r.left) / r.width) * w - 44) / (w - 56) * (x[1] - x[0])));
  const at = hv ?? now ?? null, val = (l: Line, v: number) => { const p = l.pts, i = p.findIndex((q) => q[0] >= v); if (i < 0) return null; if (i === 0) return p[0][0] - v < 1e-6 ? p[0][1] : null; const a = p[i - 1], b = p[i]; return b[0] === a[0] ? b[1] : a[1] + ((b[1] - a[1]) * (v - a[0])) / (b[0] - a[0]); };
  const drag = useRef(false);
  return <div ref={box} className="relative w-full h-full min-h-0 overflow-hidden">
    <div className={`absolute inset-0 ${onX ? 'cursor-ew-resize' : 'cursor-crosshair'} touch-none`} onPointerDown={(e) => { if (!onX) return; drag.current = true; (e.target as Element).setPointerCapture?.(e.pointerId); onX(inv(e.clientX, e.currentTarget.getBoundingClientRect())); }} onPointerUp={() => { drag.current = false; }} onPointerMove={(e) => { const v = inv(e.clientX, e.currentTarget.getBoundingClientRect()); setHv(v); if (drag.current && onX) onX(v); }} onPointerLeave={() => { setHv(null); drag.current = false; }}>
      <Frame low w={w} h={h} x={x} y={y} xt={xt ?? ticks(x[0], x[1], w < 480 ? 5 : 8)} yt={st >= 2 ? yt ?? ticks(y[0], y[1], 5) : []} fx={fx} fy={fy} xl={xl} yl={st >= 2 ? yl : ''} label={label}>{(X, Y) => <>
        {st >= 5 && lines.filter((l) => st >= 7 || !l.pre).map((l) => <g key={l.id}><path d={pathOf(l.pts.map((q) => [X(q[0]), Y(q[1])]))} fill="none" stroke={l.c} strokeWidth={l.w ?? 2.2} strokeDasharray={l.dash ? '5 4' : undefined} />{st === 9 && l.at !== undefined && val(l, l.at) !== null && <text x={X(l.at)} y={Y(val(l, l.at)!) + (l.dy ?? -7)} fontSize="12" fill={l.c}>{l.n}</text>}</g>)}
        {(st === 3 || st === 4) && dots.map((q, k) => <line key={k} x1={X(q[0])} x2={X(q[0])} y1={Y(y[0])} y2={Y(st === 3 ? y[0] : q[1]) - (st === 3 ? 7 : 0)} stroke="#E9A23B" strokeWidth={1.4} strokeDasharray={st === 4 ? '3 3' : undefined} />)}
        {st >= 4 && dots.map((q, k) => <circle key={k} cx={X(q[0])} cy={Y(q[1])} r={3.6} fill="#E9A23B" />)}
        {st >= 4 && st < 9 && dots.map((q, k) => <text key={k} x={X(q[0]) + 6} y={Y(q[1]) - 7} fontSize="12" fill="currentColor">{tag ? tag(q) : n1(q[1])}</text>)}
        {st === 6 && slope && <g stroke="#6FBF95" strokeWidth={1.8} fill="none"><path d={`M${X(slope.a[0])} ${Y(slope.a[1])}L${X(slope.b[0])} ${Y(slope.a[1])}L${X(slope.b[0])} ${Y(slope.b[1])}`} /><text x={(X(slope.a[0]) + X(slope.b[0])) / 2} y={Y(slope.a[1]) + 15} fontSize="12" fill="#6FBF95" stroke="none" textAnchor="middle">{slope.t}</text></g>}
        {st >= 5 && extra?.(X, Y)}
        {st >= 5 && at !== null && <g><line x1={X(at)} x2={X(at)} y1={Y(y[0])} y2={Y(y[1])} stroke="currentColor" opacity={hv === null ? 0.35 : 0.7} />{lines.filter((l) => !l.pre).map((l) => { const v = val(l, at); return v === null ? null : <circle key={l.id} cx={X(at)} cy={Y(v)} r={4.4} fill={l.c} stroke="#16191B" strokeWidth={1.4} />; })}</g>}</>}</Frame></div>
    {st >= 5 && hv !== null && <div className="absolute top-0 pointer-events-none bg-field border border-line2 px-2.5 py-1.5 max-w-[250px] z-10" style={hv > (x[0] + x[1]) / 2 ? { left: 50 } : { right: 14 }}>{read(hv)}</div>}
  </div>;
}
/** Vodoravni stupci: raspodjela po elementima. */
export function Bars({ rows, max, unit, sel, onSel, stage, before, whole, keep }: { keep?: boolean; whole?: number; rows: { id: string; n: string; v: number; c: string; f: string }[]; max: number; unit: string; sel: string | null; onSel: (id: string) => void; stage: number | null; before?: Record<string, number> | null }) {
  const st = stage ?? 9, tot = whole ?? rows.reduce((s, r) => s + r.v, 0), ord = st >= 6 && !keep ? [...rows].sort((a, b) => b.v - a.v) : rows;
  return <div className="h-full flex flex-col justify-center overflow-y-auto">{ord.map((r) => <button key={r.id} onClick={() => onSel(r.id)} className={`flex items-center gap-3 min-h-[34px] text-left px-1 ${sel === r.id ? 'bg-hover' : 'hover:bg-hover'}`}><span className="w-[132px] flex-none">{r.n}</span><span className="flex-1 h-[18px] bg-field relative overflow-hidden">{st >= 5 && <span className="block h-full" style={{ width: `${Math.min(100, (r.v / max) * 100)}%`, background: r.c }} />}{before && st >= 7 && <i className="absolute top-0 bottom-0 w-[2px] bg-ink" style={{ left: `${Math.min(99.6, (before[r.id] / max) * 100)}%` }} title="prije promjene" />}</span><span className="w-[118px] text-right flex-none">{st >= 4 ? <><b className="font-semibold">{n1(r.v)}</b> <span className="text-ink-3">{unit}{st >= 6 && tot > 0 ? `, ${Math.round((r.v / tot) * 100)} %` : ''}</span></> : st >= 3 ? <span className="text-ink-3">{r.f}</span> : ''}</span></button>)}</div>;
}
