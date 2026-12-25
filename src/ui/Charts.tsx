import { useEffect, useRef, useState } from 'react';
import { Net, NetIn, piezo } from '../engine/network';
import { keyOf } from '../engine/geo';
import { duty, head } from '../engine/pump';
import type { Res } from '../engine/results';
import { Frame, n0, pathOf, ticks } from './kit';

export function useWidth(min = 320) {
  const r = useRef<HTMLDivElement>(null), [w, set] = useState(720);
  useEffect(() => { const o = new ResizeObserver((e) => set(Math.max(min, Math.round(e[0].contentRect.width)))); o.observe(r.current!); return () => o.disconnect(); }, [min]);
  return [r, w] as const;
}
export function PiezoChart({ net, i, st, part, h = 244, w: fixed }: { net: Net; i: NetIn; st: string; part: number; h?: number; w?: number }) {
  const [box, bw] = useWidth(), W = fixed ?? bw, d = piezo(net, i, st, part), z = d.pts.map((q) => q.z), max = Math.max(...z.map(d.hMax)), lo = Math.floor((Math.min(...z) - 8) / 10) * 10, hi = Math.ceil((max + 6) / 10) * 10, L = d.pts[d.pts.length - 1].s, roof = i.roof ? keyOf(st).top : null, N = d.pts.length;
  return <div ref={box}><Frame w={W} h={h} x={[0, L]} y={[lo, hi]} xt={ticks(0, L, W < 600 ? 4 : 8)} yt={ticks(lo, hi, 5)} xl="m od centrale" yl="m n. v." label={`Piezometarski dijagram, ${n0(part * 100)} % protoka`}>{(X, Y) => <>
    <path d={`${pathOf(d.pts.map((q) => [X(q.s), Y(q.z)]))}L${X(L)} ${Y(lo)}L${X(0)} ${Y(lo)}Z`} fill="#8a6a48" opacity={0.5} /><path d={pathOf(d.pts.map((q) => [X(q.s), Y(q.z)]))} fill="none" stroke="#a87b48" strokeWidth={2} />
    <path d={pathOf(d.pts.map((q) => [X(q.s), Y(d.hMax(q.z))]))} fill="none" stroke="#F0524A" strokeDasharray="5 4" strokeWidth={1.4} /><line x1={X(0)} x2={X(L)} y1={Y(d.hStat)} y2={Y(d.hStat)} stroke="currentColor" strokeDasharray="5 4" strokeWidth={1.4} />
    <path d={pathOf(d.pts.map((q) => [X(q.s), Y(q.sup)]))} fill="none" stroke="#FF6A3D" strokeWidth={2.4} /><path d={pathOf(d.pts.map((q) => [X(q.s), Y(q.ret)]))} fill="none" stroke="#3b93ea" strokeWidth={2.4} />
    {roof && <g><line x1={X(L)} x2={X(L)} y1={Y(z[N - 1])} y2={Y(roof)} stroke="currentColor" opacity={0.7} strokeWidth={7} /><text x={X(L) - 10} y={Y(roof) + 4} textAnchor="end" fontSize="12" fill="currentColor">krov</text></g>}
    <text x={X(L * 0.03)} y={Y(Math.min(...z.slice(0, Math.ceil(N * 0.4)).map(d.hMax))) + 17} fontSize="12" fill="#F0524A">najveći dozvoljeni pritisak, PN 16</text><text x={X(L * 0.02)} y={Y(d.hStat) + 15} fontSize="12" fill="currentColor">statički nivo</text><text x={X(L * 0.3)} y={Y(d.pts[Math.floor(N * 0.3)].sup) - 6} fontSize="12" fill="#e8623a">razvod</text><text x={X(L * 0.86)} y={Y(d.pts[Math.floor(N * 0.86)].ret) - 6} fontSize="12" fill="#3b93ea">povrat</text></>}</Frame></div>;
}
export function PumpChart({ r, w: fixed }: { r: Res; w?: number }) {
  const [box, bw] = useWidth(), W = fixed ?? bw, p = r.pump, vm = p.Vn * 1.3, hm = Math.ceil((head(p.c, 0) * 1.1) / 5) * 5, xs = Array.from({ length: 61 }, (_, i) => (i / 60) * vm);
  const line = (n: number, s: number, X: (v: number) => number, Y: (v: number) => number) => pathOf(xs.map((v) => [v, s * s * head(p.c, v / n / s)] as [number, number]).filter((q) => q[1] >= 0).map((q) => [X(q[0]), Y(q[1])]));
  const nom = duty(p, 1);
  return <div ref={box}><Frame w={W} h={300} x={[0, vm]} y={[0, hm]} xt={ticks(0, vm, 6)} yt={ticks(0, hm, 5)} xl="m³/h" yl="m" label="Kriva pumpe i mreže">{(X, Y) => <>
    {Array.from({ length: p.N }, (_, i) => i + 1).map((n) => <g key={n}><path d={line(n, 1, X, Y)} fill="none" stroke="#FF6A3D" strokeWidth={2} opacity={n === p.N ? 1 : 0.55} /></g>)}
    {nom.n < 0.995 && <path d={line(p.N, nom.n, X, Y)} fill="none" stroke="#FF6A3D" strokeDasharray="4 4" strokeWidth={1.4} />}
    <path d={pathOf(xs.map((v) => [X(v), Y(Math.min(hm, p.Hfix + (p.Hn - p.Hfix) * (v / p.Vn) ** 2))]))} fill="none" stroke="#3b93ea" strokeWidth={2} />
    {r.duty.map((d) => <g key={d.V}><circle cx={X(d.V)} cy={Y(d.H)} r={4.5} fill="#E9A23B" /><text x={X(d.V)} y={Y(d.H) - 9} textAnchor="middle" fontSize="12" fill="currentColor">{n0((d.V / p.Vn) * 100)} %</text></g>)}
    <text x={X(vm * 0.02)} y={Y(head(p.c, 0)) - 7} fontSize="12" fill="#e8623a">{p.N > 1 ? `1 do ${p.N} pumpe, puni obrtaji` : 'puni obrtaji'}</text><text x={X(vm * 0.02)} y={Y(p.Hfix) + 16} fontSize="12" fill="#3b93ea">potrebno mreži</text></>}</Frame></div>;
}
export function DurationChart({ r, w: fixed }: { r: Res; w?: number }) {
  const [box, bw] = useWidth(), W = fixed ?? bw, p = r.prof, hm = Math.ceil((Math.max(r.Qn, p.max) / 1000) * 1.05), n = 240, pts = Array.from({ length: n + 1 }, (_, i) => { const h = (i / n) * p.hours; return [h, p.load[Math.min(p.load.length - 1, Math.round(h / p.w))] / 1000] as [number, number]; });
  return <div ref={box}><Frame w={W} h={300} x={[0, 3200]} y={[0, hm]} xt={ticks(0, 3200, 8)} yt={ticks(0, hm, 5)} xl="h" yl="MW" label="Kriva trajanja toplotnog opterećenja">{(X, Y) => <><path d={`${pathOf(pts.map((q) => [X(q[0]), Y(q[1])]))}L${X(p.hours)} ${Y(0)}L${X(0)} ${Y(0)}Z`} fill="#E9A23B" opacity={0.25} /><path d={pathOf(pts.map((q) => [X(q[0]), Y(q[1])]))} fill="none" stroke="#E9A23B" strokeWidth={2.4} /><line x1={X(0)} x2={X(3200)} y1={Y(r.Qn / 1000)} y2={Y(r.Qn / 1000)} stroke="currentColor" strokeDasharray="5 4" /><text x={X(3180)} y={Y(r.Qn / 1000) - 6} textAnchor="end" fontSize="12" fill="currentColor">snaga podstanica {n0(r.Qn)} kW</text><text x={X(p.hours * 0.3)} y={Y(hm * 0.13)} fontSize="13" fill="currentColor">površina = {n0(r.E)} MWh</text></>}</Frame></div>;
}
export function DayChart({ r, w: fixed }: { r: Res; w?: number }) {
  const [box, bw] = useWidth(), W = fixed ?? bw, m = Math.max(...r.prof.hb) / 1000, hm = Math.ceil(m * 2) / 2;
  return <div ref={box}><Frame w={W} h={200} x={[0, 24]} y={[0, hm]} xt={[0, 6, 12, 18, 24]} yt={ticks(0, hm, 3)} xl="sat u danu" yl="MW, prosjek" label="Prosječan dnevni profil">{(X, Y) => <>{r.prof.hb.map((v, i) => <rect key={i} x={X(i) + 1} width={X(1) - X(0) - 2} y={Y(v / 1000)} height={Y(0) - Y(v / 1000)} fill="#E9A23B" opacity={0.8} />)}</>}</Frame></div>;
}
