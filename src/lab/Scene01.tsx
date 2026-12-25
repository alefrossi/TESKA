import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FLOOR_H, KB, KEY } from '../engine/geo';
import { ELEMS, Elem, layersOf, loadOf, runsOf, shapeOf, windowProfile } from '../engine/envelope';
import type { Lab1, Lab1Res } from '../engine/lab1';
import { OtherBuildings, Terrain, Z0, v3 } from '../scene/City';
import { RET, SUP, flowMat, pipeGeo } from '../scene/flow';
import { useApp } from '../store';
import { n0, n1, n2 } from '../ui/kit';
import { Heat, Pose, Tag, Track, V3, ramp } from './Stage';
import { useLab } from './state';

export const ELEM_C: Record<Elem, string> = { zid: '#e08a4a', prozor: '#5fb4da', krov: '#d2625a', pod: '#a99472', zrak: '#c3ced4' };
export const Q_MAX = 120; // W/m², kraj rampe boja
export const X_MM = 10; // debljina zida je u sceni uvećana 10 puta
const pick = (id: string) => (e: { stopPropagation: () => void; delta?: number }) => { if ((e.delta ?? 0) > 4) return; e.stopPropagation(); const s = useLab.getState(); s.set({ sel: s.sel === id ? null : id }); };
const hand = { onPointerOver: () => { document.body.style.cursor = 'pointer'; }, onPointerOut: () => { document.body.style.cursor = ''; } };
const rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

// ---------- zgrada u lokalnom sistemu: duža strana uz x-osu ----------
export function localOf(b: KB) {
  const R = runsOf(b), m = R.reduce((a, r) => (r.L > a.L ? r : a)), th = Math.atan2(m.b[1] - m.a[1], m.b[0] - m.a[0]), c = Math.cos(th), s = Math.sin(th);
  const pts = b.polys.flatMap((p) => p.flatMap((_, i) => (i % 2 ? [] : [[p[i] * c + p[i + 1] * s, -p[i] * s + p[i + 1] * c]]))), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, T = (x: number, y: number): [number, number] => [x * c + y * s - cx, -x * s + y * c - cy];
  return { T, N: (n: [number, number]): [number, number] => [n[0] * c + n[1] * s, -n[0] * s + n[1] * c], lx: Math.max(...xs) - Math.min(...xs), ly: Math.max(...ys) - Math.min(...ys) };
}
const slab = (b: KB, T: (x: number, y: number) => [number, number], y: number, h: number) => { const g = mergeGeometries(b.polys.map((p) => { const s = new THREE.Shape(); for (let i = 0; i < p.length; i += 2) { const q = T(p[i], p[i + 1]); s[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); }))!; g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
export function posesBuilding(b: KB, sel: string | null): Pose {
  const { lx } = localOf(b), H = b.floors * FLOOR_H, R = Math.max(lx, 34) * 1.3, t: V3 = [0, H * 0.5, 0];
  if (sel === 'krov') return { t: [0, H, 0], p: [R * 0.35, H + R * 0.95, R * 0.8] }; if (sel === 'pod') return { t: [0, 0, 0], p: [R * 0.15, H * 0.12, R * 1.05] };
  if (sel) return { t: [lx * 0.18, H * 0.5, 0], p: [lx * 0.18 + R * 0.35, H * 0.9, R * 0.85] }; return { t, p: [R * 0.62, H * 0.5 + R * 0.62, R * 1.12] };
}
function Building({ r, i }: { r: Lab1Res; i: Lab1 }) {
  const { b, env } = r, cut = useLab((s) => s.cut), xray = useLab((s) => s.xray), hide = useLab((s) => s.hide), sel = useLab((s) => s.sel);
  const G = useMemo(() => {
    const L = localOf(b), H = b.floors * FLOOR_H, R = runsOf(b).filter((q) => q.L > 0.3), walls: THREE.BufferGeometry[] = [], spots: { x: number; y: number; z: number; ry: number; nx: number; nz: number }[] = [];
    for (const q of R) {
      const a = L.T(...q.a), e = L.T(...q.b), n = L.N(q.n), ry = Math.atan2(n[0], -n[1]), g = new THREE.BoxGeometry(q.L + 0.02, H, 0.36); g.rotateY(ry); g.translate((a[0] + e[0]) / 2 - n[0] * 0.18, H / 2, -(a[1] + e[1]) / 2 + n[1] * 0.18); walls.push(g);
      const k = Math.round(q.L / 3.2); for (let j = 0; j < k; j++) { const f = (j + 0.5) / k; for (let fl = 0; fl + 0.6 < b.floors; fl++) spots.push({ x: a[0] + (e[0] - a[0]) * f + n[0] * 0.03, y: fl * FLOOR_H + 1.5, z: -(a[1] + (e[1] - a[1]) * f) - n[1] * 0.03, ry, nx: n[0], nz: -n[1] }); }
    }
    const fl = Math.floor(b.floors + 0.01), floors = mergeGeometries(Array.from({ length: fl }, (_, k) => slab(b, L.T, k * FLOOR_H, 0.22)))!, slabAll = slab(b, L.T, 0, 0.1), cellar = mergeGeometries(R.map((q) => { const a = L.T(...q.a), e = L.T(...q.b), n = L.N(q.n), g = new THREE.BoxGeometry(q.L + 0.02, 2.5, 0.3); g.rotateY(Math.atan2(n[0], -n[1])); g.translate((a[0] + e[0]) / 2 - n[0] * 0.15, -1.3, -(a[1] + e[1]) / 2 + n[1] * 0.15); return g; }))!;
    return { L, H, R, walls: mergeGeometries(walls)!, spots, floors, cellar, roof: slab(b, L.T, H, 0.5), base: slab(b, L.T, -2.6, 0.2), slabAll };
  }, [b]);
  const zc = G.L.ly / 2 + 1 - cut * (G.L.ly + 1), plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), []); plane.constant = cut > 0.01 ? zc : 1e4;
  const col = (k: Elem) => ramp((env.e[k].U * (k === 'pod' ? i.bd : 1) * env.dT) / Q_MAX), op = xray ? 0.28 : 1;
  // širina prozora slijedi iz udjela: fw = (širina · 1,5 m) / (3,2 m · 2,8 m)
  const ww = Math.min(3.1, ((i.fw / 100) * 3.2 * FLOOR_H) / 1.5), win = useMemo(() => new THREE.BoxGeometry(1, 1.5, 0.12), []);
  const wm = useMemo(() => { const m = new THREE.InstancedMesh(win, new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide }), G.spots.length), o = new THREE.Object3D(); G.spots.forEach((q, k) => { o.position.set(q.x, q.y, q.z); o.rotation.y = q.ry; o.scale.set(ww, 1, 1); o.updateMatrix(); m.setMatrixAt(k, o.matrix); }); m.computeBoundingSphere(); return m; }, [G, ww, win]);
  useEffect(() => () => { wm.dispose(); }, [wm]);
  const M = wm.material as THREE.MeshStandardMaterial; M.color.copy(col('prozor')); M.clippingPlanes = [plane]; M.transparent = xray; M.opacity = xray ? 0.5 : 1; M.emissive.set(sel === 'prozor' ? '#ffffff' : '#000'); M.emissiveIntensity = 0.3;
  const kwKey = ELEMS.map((k) => Math.round(env.kw[k])).join();
  const tracks = useMemo(() => { // jedna čestica = 1 kW
    const o: Track[] = [], R = rnd(7), tot = G.R.reduce((s, q) => s + q.L, 0), vis = (z: number) => cut <= 0.01 || z < zc;
    const wall = () => { let u = R() * tot; const q = G.R.find((x) => (u -= x.L) <= 0) ?? G.R[0], f = R(), a = G.L.T(...q.a), e = G.L.T(...q.b), n = G.L.N(q.n); return { x: a[0] + (e[0] - a[0]) * f, z: -(a[1] + (e[1] - a[1]) * f), nx: n[0], nz: -n[1] }; };
    const flat = () => { const p = b.polys[Math.floor(R() * b.polys.length)], w = Array.from({ length: p.length / 2 }, () => -Math.log(R() + 1e-9)), s = w.reduce((x, y) => x + y, 0); let x = 0, y = 0; w.forEach((q, k) => { x += (p[2 * k] * q) / s; y += (p[2 * k + 1] * q) / s; }); const t = G.L.T(x, y); return { x: t[0], z: -t[1] }; };
    const till = <T extends { z: number }>(f: () => T) => { let q = f(); for (let k = 0; k < 60 && !vis(q.z); k++) q = f(); return q; };
    for (const k of ELEMS) if (!sel || sel === k) for (let j = Math.round(env.kw[k]); j > 0; j--) {
      if (k === 'krov' || k === 'pod') { const q = till(flat); o.push(k === 'krov' ? { a: [q.x, G.H - 1, q.z], b: [q.x, G.H + 6.5, q.z], c: ELEM_C.krov } : { a: [q.x, 1, q.z], b: [q.x, -2.3, q.z], c: ELEM_C.pod }); }
      else if (k === 'prozor' && G.spots.length) { const q = till(() => G.spots[Math.floor(R() * G.spots.length)]), d = (R() - 0.5) * ww; const x = q.x + d * Math.cos(q.ry), z = q.z - d * Math.sin(q.ry), y = q.y + (R() - 0.5); o.push({ a: [x - q.nx * 2, y, z - q.nz * 2], b: [x + q.nx * 6, y, z + q.nz * 6], c: ELEM_C.prozor }); }
      else { const q = till(wall), y = R() * G.H; o.push({ a: [q.x - q.nx * 2, y, q.z - q.nz * 2], b: [q.x + q.nx * (k === 'zrak' ? 8 : 5), y + (k === 'zrak' ? 2.5 : 0), q.z + q.nz * (k === 'zrak' ? 8 : 5)], c: ELEM_C[k] }); }
    }
    return o;
  }, [G, kwKey, cut, sel, ww]);
  const mat = (c: THREE.Color | string, k?: string, o = op) => <meshStandardMaterial color={c} roughness={0.85} side={THREE.DoubleSide} clippingPlanes={[plane]} clipShadows transparent={o < 1} opacity={o} depthWrite={o >= 1} emissive={k && sel === k ? '#ffffff' : '#000'} emissiveIntensity={0.25} />;
  const show = (k: string) => !hide.includes(k), tag = (k: Elem, p: V3) => <Tag key={k} p={p} on={sel === k} click={() => useLab.getState().set({ sel: sel === k ? null : k })}><b>{n0(env.kw[k])} kW</b><span className="dr__id"> {k === 'zid' ? 'zidovi' : k === 'prozor' ? 'prozori' : k === 'krov' ? 'krov' : k === 'pod' ? 'pod' : 'zrak'}</span></Tag>;
  const zf = Math.min(zc, G.L.ly / 2);
  const soil = useMemo(() => { // tlo na ravni presjeka: svuda gdje ravan ne siječe zgradu
    if (cut <= 0.01) return [] as [number, number][]; const W = G.L.lx * 2, hit = (x: number) => b.polys.some((p) => { let c = false; for (let k = 0, n = p.length / 2, j = n - 1; k < n; j = k++) { const A = G.L.T(p[2 * k], p[2 * k + 1]), B = G.L.T(p[2 * j], p[2 * j + 1]), y = -(zc - 0.05); if (A[1] > y !== B[1] > y && x < ((B[0] - A[0]) * (y - A[1])) / (B[1] - A[1]) + A[0]) c = !c; } return c; });
    const o: [number, number][] = [], N = 480; let from = NaN; for (let k = 0; k <= N; k++) { const x = -W + (2 * W * k) / N, free = k < N && !hit(x); if (free && Number.isNaN(from)) from = x; if (!free && !Number.isNaN(from)) { o.push([from, x]); from = NaN; } } return o; }, [G, zc, cut]);
  return <group>
    <mesh position={[0, -0.12, 0]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[G.L.lx * 4, G.L.lx * 4]} /><meshStandardMaterial color="#4f5a50" roughness={1} side={THREE.DoubleSide} clippingPlanes={[plane]} /></mesh>
    <mesh position={[0, -4.2, zf - 60.01]}><boxGeometry args={[G.L.lx * 4, 3.0, 120]} /><meshStandardMaterial color="#3c3934" roughness={1} /></mesh>
    {soil.map(([a, e]) => <mesh key={a} position={[(a + e) / 2, -1.42, zc - 0.25]}><boxGeometry args={[e - a, 2.58, 0.5]} /><meshStandardMaterial color="#4a443b" roughness={1} /></mesh>)}
    <mesh geometry={G.cellar}>{mat('#8a8d8f', undefined, 1)}</mesh><mesh geometry={G.base}>{mat('#7c7f81', undefined, 1)}</mesh>
    {show('zid') && <mesh geometry={G.walls} castShadow receiveShadow onClick={pick('zid')} {...hand}>{mat(col('zid'), 'zid')}</mesh>}
    {show('prozor') && <primitive object={wm} onClick={pick('prozor')} {...hand} />}
    <mesh geometry={G.floors} receiveShadow castShadow>{mat('#cfc6b6', undefined, 1)}</mesh><mesh geometry={G.slabAll} position={[0, -0.08, 0]} onClick={pick('pod')} {...hand}>{mat(col('pod'), 'pod', 1)}</mesh>
    {show('krov') && <mesh geometry={G.roof} castShadow onClick={pick('krov')} {...hand}>{mat(col('krov'), 'krov')}</mesh>}
    <Heat tracks={tracks} size={0.3} />
    {tag('krov', [0, G.H + 4, Math.min(0, zf - 2)])}{tag('zid', [G.L.lx / 2 + 1, G.H * 0.3, Math.min(0, zf - 2)])}{tag('prozor', [-G.L.lx / 2 - 1, G.H * 0.72, Math.min(0, zf - 2)])}{tag('pod', [0, -2.2, zf + 0.6])}{tag('zrak', [G.L.lx * 0.36, G.H + 4, Math.min(0, zf - 3)])}
  </group>;
}
// ---------- presjek zida i prozora ----------
export const yT = (t: number) => 0.35 + ((t + 25) / 50) * 2.2;
function Wall({ r, i }: { r: Lab1Res; i: Lab1 }) {
  const isWin = useLab((s) => s.sel) === 'prozor', xray = useLab((s) => s.xray), wp = windowProfile(i, i.tok), q = isWin ? wp.q : r.wall.q;
  const ls = isWin ? [{ n: 'staklo, zrak, staklo', d: 0.11, c: '#a8d4e6' }] : layersOf(i), tot = ls.reduce((s, l) => s + l.d, 0) * X_MM; let x = -tot / 2;
  const prof = isWin ? wp.pts : r.wall.pts;
  const line = useMemo(() => { const pts = [[-tot / 2 - 1.5, i.ti], [-tot / 2 - 0.35, i.ti], ...prof.map((p) => [p.x * X_MM - tot / 2, p.t]), [tot / 2 + 0.35, i.tok], [tot / 2 + 1.5, i.tok]].map((p) => new THREE.Vector3(p[0], yT(p[1]), 1.12)); return pipeGeo(pts, 0.026, 1, 0, 8); }, [JSON.stringify(prof), tot, i.ti, i.tok]);
  useEffect(() => () => line.dispose(), [line]);
  const N = Math.round(q), tr = useMemo(() => { const R = rnd(11); return Array.from({ length: Math.max(0, N) }, (): Track => { const y = 0.25 + R() * 2.2, z = -0.85 + R() * 1.7; return { a: [-tot / 2 - 1.7, y, z], b: [tot / 2 + 1.7, y, z] }; }); }, [N, tot]);
  return <group>
    <mesh position={[0, -0.05, 0]} receiveShadow><boxGeometry args={[tot + 4.4, 0.1, 2.6]} /><meshStandardMaterial color="#4b5257" roughness={0.9} /></mesh>
    {ls.map((l, k) => { const w = l.d * X_MM, c = x + w / 2; x += w; return w < 0.001 ? null : <group key={k}>{!isWin && <mesh position={[c, 1.3, 0]} castShadow receiveShadow><boxGeometry args={[Math.max(0.01, w - 0.012), 2.6, 2]} /><meshStandardMaterial color={l.c} roughness={isWin ? 0.1 : 0.9} transparent={xray || isWin} opacity={isWin ? 0.3 : xray ? 0.32 : 1} depthWrite={!(xray || isWin)} /></mesh>}<Tag p={[c, 2.74 + (k % 3) * 0.2, 0.4]} plain><b>{l.n}</b><span className="dr__id"> {n0(l.d * 100)} cm</span></Tag></group>; })}
    {isWin && <>{[-0.4, 0.4].map((z) => <mesh key={z} position={[z, 1.3, 0]}><boxGeometry args={[0.05, 2.2, 1.7]} /><meshStandardMaterial color="#cfeaf5" transparent opacity={0.5} roughness={0.05} /></mesh>)}{([[1.3, 0, -0.93, 0.14]] as const).map(([y, , z, d]) => <mesh key={z} position={[0, y, z]} castShadow><boxGeometry args={[tot, 2.6, d]} /><meshStandardMaterial color="#8d6b48" transparent={z > 0} opacity={z > 0 ? 0.12 : 1} depthWrite={z < 0} /></mesh>)}{[0.1, 2.5].map((y) => <mesh key={y} position={[0, y, 0]} castShadow><boxGeometry args={[tot, 0.2, 1.9]} /><meshStandardMaterial color="#8d6b48" /></mesh>)}</>}
    <mesh geometry={line}><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
    {prof.map((p, k) => <group key={k}><mesh position={[p.x * X_MM - tot / 2, yT(p.t), 1.12]}><sphereGeometry args={[0.055, 14, 10]} /><meshBasicMaterial color={ramp((p.t + 16) / 36)} toneMapped={false} /></mesh>{(k === 0 || k === prof.length - 1) && <Tag p={[p.x * X_MM - tot / 2 + (k ? 0.36 : -0.5), yT(p.t) + (k ? 0.2 : -0.2), 1.12]} plain><b>{n1(p.t)} °C</b></Tag>}</group>)}
    <Tag p={[-tot / 2 - 1.35, yT(i.ti) + 0.24, 1.12]}><b>unutra {n0(i.ti)} °C</b></Tag><Tag p={[tot / 2 + 1.35, yT(i.tok) - 0.22, 1.12]}><b>vani {n0(i.tok)} °C</b></Tag>
    <Heat tracks={tr} size={0.034} dur={3.4} color="#ffb066" />
  </group>;
}
// ---------- podstanica: izmjenjivač ili toplotna pumpa ----------
function Pipe({ pts, c, v, r = 0.09 }: { pts: V3[]; c: string; v: number; r?: number }) {
  const k = JSON.stringify(pts), vq = Math.max(0, Math.round(v * 50) / 50), g = useMemo(() => pipeGeo((JSON.parse(k) as V3[]).map((p) => new THREE.Vector3(...p)), r, Math.max(0.02, vq), 0, 14), [k, vq, r]), m = useMemo(() => flowMat(c, 0.8, 1), [c]);
  useEffect(() => () => g.dispose(), [g]); m.uniforms.uDim.value = vq > 0 ? 1 : 0.35; return <mesh geometry={g} material={m} />;
}
const Bx = ({ p, s, c, m = 0.1, o = 1 }: { p: V3; s: V3; c: string; m?: number; o?: number }) => <mesh position={p} castShadow receiveShadow raycast={() => null}><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={0.5} metalness={m} transparent={o < 1} opacity={o} depthWrite={o >= 1} /></mesh>;
const plates = (kA: number) => Math.min(44, Math.max(5, Math.round(kA / 1.5)));
function Substation({ r, i }: { r: Lab1Res; i: Lab1 }) {
  const { d, o, hp } = r, xray = useLab((s) => s.xray), sel = useLab((s) => s.sel), TP = i.src === 'TP', n = plates(d.kA), w = n * 0.05, vP = TP ? (o ? r.load : 0) : o ? o.mP / d.mP : 0, vS = o ? 1 : 0, kw = r.Qd * r.load, hx = TP ? 0.75 : w / 2 + 0.05;
  const HN = Math.round((o ? kw : 0) / 5), heat = useMemo(() => { const R = rnd(5); return Array.from({ length: HN }, (): Track => { const y = 0.75 + R() * 1.3, z = 0.42 + R() * 0.1; return TP ? { a: [-1.15, y, z + 0.1], b: [1.15, y, z + 0.1] } : { a: [-w / 2 - 0.12, y, z], b: [w / 2 + 0.12, y, z] }; }); }, [HN, w, TP]);
  const open = o && !TP ? o.mP / d.mP : r.load, X = 5.2, zp = 0.18;
  return <group>
    <Bx p={[0, -0.06, 0]} s={[11.6, 0.12, 4.6]} c="#5a6165" /><Bx p={[0, 1.7, -2.3]} s={[11.6, 3.4, 0.12]} c="#8f897d" />
    {TP ? <group onClick={pick('it')} {...hand}>
      {([[-1.15, '#3f7fb0', 'Isparivač'], [1.15, '#b8553f', 'Kondenzator']] as const).map(([x, c, t]) => <group key={t}>{Array.from({ length: 9 }, (_, k) => <Bx key={k} p={[x + (k - 4) * 0.06, 1.4, 0]} s={[0.04, 1.5, 0.7]} c={k % 2 ? c : '#c9ced1'} m={0.5} o={xray ? 0.35 : 1} />)}<Tag p={[x, 2.45, 0]}><b>{t} {n0((t === 'Isparivač' ? hp.Qe : r.Qd) * r.load)} kW</b></Tag></group>)}
      <mesh position={[0, 0.55, 0.9]} castShadow><cylinderGeometry args={[0.32, 0.32, 0.9, 26]} /><meshStandardMaterial color="#30363a" metalness={0.4} roughness={0.4} /></mesh><Tag p={[0, 0.0, 1.45]}><b>Kompresor {n0(hp.Pel * r.load)} kW</b></Tag>
      <Pipe c="#7fd18a" v={vS * 0.8} r={0.045} pts={[[-1.15, 2.15, 0.2], [-0.5, 2.15, 0.9], [-0.18, 0.95, 0.9]]} /><Pipe c="#7fd18a" v={vS * 0.8} r={0.045} pts={[[0.18, 0.95, 0.9], [0.5, 2.15, 0.9], [1.15, 2.15, 0.2]]} /><Pipe c="#7fd18a" v={vS * 0.8} r={0.045} pts={[[1.15, 0.7, -0.2], [0, 0.7, -0.6], [-1.15, 0.7, -0.2]]} />
    </group> : <group onClick={pick('it')} {...hand}>{Array.from({ length: n }, (_, k) => <Bx key={k} p={[(k - (n - 1) / 2) * 0.05, 1.4, 0]} s={[0.03, 1.55, 0.72]} c={k % 2 ? '#d8795c' : '#6f9fcb'} m={0.5} o={xray ? 0.3 : 1} />)}{[-1, 1].map((s) => <Bx key={s} p={[s * (w / 2 + 0.05), 1.4, 0]} s={[0.07, 1.8, 0.9]} c={sel === 'it' ? '#8fb7ea' : '#2f5f9c'} o={xray ? 0.45 : 1} />)}<Tag p={[0, 2.62, 0]} on={sel === 'it'} click={() => useLab.getState().set({ sel: sel === 'it' ? null : 'it' })}><b>Izmjenjivač</b><span className="dr__id"> kA = {n1(d.kA)} kW/K</span></Tag></group>}
    <Heat tracks={heat} size={0.045} dur={1.8} color="#ffd9a0" />
    <Pipe c={SUP} v={vP * 1.3} pts={[[-X, 2.05, zp], [-hx, 2.05, zp]]} /><Pipe c={RET} v={vP * 1.3} pts={[[-hx, 0.75, zp], [-X, 0.75, zp]]} />
    <Pipe c={SUP} v={vS * 1.3} pts={[[hx, 2.05, -zp], [X, 2.05, -zp]]} /><Pipe c={RET} v={vS * 1.3} pts={[[X, 0.75, -zp], [hx, 0.75, -zp]]} />
    {/* regulacioni ventil: podizaj vretena prati protok primara */}
    <group position={[-2.9, 0.75, zp]}><mesh rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.18, 0.18, 0.42, 20]} /><meshStandardMaterial color="#c9a14a" metalness={0.7} roughness={0.35} /></mesh><mesh position={[0, 0.3 + 0.22 * open, 0]}><cylinderGeometry args={[0.035, 0.035, 0.5, 10]} /><meshStandardMaterial color="#dfe3e4" metalness={0.8} roughness={0.3} /></mesh><mesh position={[0, 0.58 + 0.22 * open, 0]} castShadow><boxGeometry args={[0.3, 0.22, 0.28]} /><meshStandardMaterial color="#e3e5e6" /></mesh></group><Tag p={[-2.9, 0.28, 0.6]} plain><b>ventil</b><span className="dr__id"> protok {n0(open * 100)} %</span></Tag>
    <group position={[3.3, 0.75, -zp]}><mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.24, 0.24, 0.3, 24]} /><meshStandardMaterial color="#2f8f5b" /></mesh></group><Tag p={[3.3, 0.28, 0.4]} plain><b>pumpa sekundara</b></Tag>
    <Tag p={[-4.5, 2.4, zp]}><b>{TP ? '50,0' : n1(o ? o.tP1 : d.tP1)} °C</b></Tag><Tag p={[-4.5, 1.08, zp]}><b>{TP ? n1(useApp.getState().p.m1.tSrcOut) : o ? n1(o.tP2) : '–'} °C</b></Tag><Tag p={[4.6, 2.4, -zp]}><b>{o ? n1(o.tS2) : '–'} °C</b></Tag><Tag p={[4.6, 1.08, -zp]}><b>{o ? n1(o.tS1) : '–'} °C</b></Tag>
    <Tag p={[-4.4, 1.55, zp]} plain><b>primar</b><span className="dr__id"> {n2(TP ? hp.m * r.load : o ? o.mP : 0)} kg/s</span></Tag><Tag p={[4.5, 1.55, -zp]} plain><b>sekundar</b><span className="dr__id"> {n2(o ? o.mS : 0)} kg/s</span></Tag>
  </group>;
}
// ---------- naselje ----------
function District({ i, r, G24 }: { i: Lab1; r: Lab1Res; G24: number }) {
  const L = useMemo(() => KEY.map((b) => ({ b, l: loadOf(b, i, i.tok, G24) })), [i, G24]), geo = useMemo(() => KEY.map((b) => { const g = mergeGeometries(b.polys.map((p) => { const s = new THREE.Shape(); for (let k = 0; k < p.length; k += 2) s[k ? 'lineTo' : 'moveTo'](p[k], p[k + 1]); return new THREE.ExtrudeGeometry(s, { depth: b.h, bevelEnabled: false }); }))!; g.rotateX(-Math.PI / 2); g.translate(0, b.base - Z0, 0); return { g, e: new THREE.EdgesGeometry(g, 20) }; }), []);
  const key = L.map((x) => Math.round(x.l.Q / 10)).join(), tr = useMemo(() => { const R = rnd(3); return L.flatMap(({ b, l }) => Array.from({ length: Math.round(l.Q / 10) }, (): Track => { const p = b.polys[Math.floor(R() * b.polys.length)], n = p.length / 2, w = Array.from({ length: n }, () => -Math.log(R() + 1e-9)), s = w.reduce((x, y) => x + y, 0); let x = 0, y = 0; w.forEach((q, k) => { x += (p[2 * k] * q) / s; y += (p[2 * k + 1] * q) / s; }); return { a: v3(x, y, b.top).toArray() as V3, b: v3(x, y, b.top + 26).toArray() as V3 }; })); }, [key]);
  return <group><Terrain /><OtherBuildings />{L.map(({ b, l }, k) => { const on = b.id === r.b.id, go = () => useApp.getState().proj({ lab1: { ...useApp.getState().p.lab1, b: b.id } }); return <group key={b.id}><mesh geometry={geo[k].g} castShadow receiveShadow onClick={(e) => { if (e.delta > 4) return; e.stopPropagation(); go(); }} {...hand}><meshStandardMaterial color={ramp((l.Q * 1000) / b.net / 80)} roughness={0.85} /></mesh><lineSegments geometry={geo[k].e} raycast={() => null}><lineBasicMaterial color={on ? '#ffffff' : '#33383b'} toneMapped={false} /></lineSegments><Tag p={v3(b.cx, b.cy, b.top + 9).toArray() as V3} on={on} click={go}><b>{n0(l.Q)} kW</b></Tag></group>; })}<Heat tracks={tr} size={1.5} dur={3.2} /></group>;
}
export const VIEWS = [{ v: 'naselje', l: 'Naselje' }, { v: 'zgrada', l: 'Zgrada' }, { v: 'zid', l: 'Zid i prozor' }, { v: 'podstanica', l: 'Podstanica' }];
export const RANGE: Record<string, { min: number; max: number; light: number }> = { naselje: { min: 35, max: 1500, light: 430 }, zgrada: { min: 8, max: 260, light: 75 }, zid: { min: 2, max: 18, light: 6 }, podstanica: { min: 2.5, max: 26, light: 9 } };
export function poseOf(view: string, b: KB, sel: string | null): Pose {
  if (view === 'naselje') { const t = v3(46, -12, 628); return { t: t.toArray() as V3, p: [t.x + 190, t.y + 345, t.z + 440] }; }
  if (view === 'zid') return { t: [0, 1.35, 0], p: [1.9, 2.5, 7.4] };
  if (view === 'podstanica') return sel === 'it' ? { t: [0, 1.4, 0], p: [1.7, 2.4, 5.4] } : { t: [0, 1.3, 0], p: [1.6, 3.6, 11.2] };
  return posesBuilding(b, sel && ELEMS.includes(sel as Elem) ? sel : null);
}
export function Scene01({ view, r, i }: { view: string; r: Lab1Res; i: Lab1 }) {
  const G24 = useApp((s) => s.p.m1.G24);
  return view === 'naselje' ? <District i={i} r={r} G24={G24} /> : view === 'zid' ? <Wall r={r} i={i} /> : view === 'podstanica' ? <Substation r={r} i={i} /> : <Building r={r} i={i} />;
}
export { shapeOf };
