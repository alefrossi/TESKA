import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KEY } from '../engine/geo';
import type { Seg } from '../engine/network';
import { K_VIEW, OtherBuildings, Terrain, Z0, offsetLine, rad, v3 } from '../scene/City';
import { RET, SUP, flowMat } from '../scene/flow';
import type { V3 } from './Stage';

/** Dionica na terenu: par razvod i povrat. color boji razvod po rezultatu; dim je za dionice izvan izabranog puta. */
export function Line({ s, v, color, dim, hi, onClick }: { s: Seg; v: number; color?: string; dim?: boolean; hi?: boolean; onClick?: () => void }) {
  const r = rad(s.dn), vq = Math.round(v * 50) / 50, parts = useMemo(() => ([1, -1] as const).map((d) => {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offsetLine(s.pts, d, r), false, 'centripetal'), Math.max(6, s.pts.length), r, 8), uv = g.attributes.uv, t = new Float32Array(uv.count);
    for (let i = 0; i < uv.count; i++) t[i] = ((s.s0 + uv.getX(i) * s.L) / Math.max(0.02, vq) / K_VIEW); g.setAttribute('aTau', new THREE.BufferAttribute(t, 1)); return { g, m: flowMat(d > 0 ? SUP : RET, 0.6, d) };
  }), [s.id, s.dn, s.L, vq, r]); // eslint-disable-line
  useEffect(() => () => parts.forEach((p) => { p.g.dispose(); p.m.dispose(); }), [parts]);
  parts.forEach((p, k) => { p.m.uniforms.uDim.value = dim ? 0.16 : 1; p.m.uniforms.uHi.value = hi ? 0.8 : 0; if (k === 0) p.m.uniforms.uC.value.set(color ?? SUP); });
  return <group onClick={onClick && ((e) => { if (e.delta > 4) return; e.stopPropagation(); onClick(); })} onPointerOver={onClick && (() => { document.body.style.cursor = 'pointer'; })} onPointerOut={() => { document.body.style.cursor = ''; }}>{parts.map((p, i) => <mesh key={i} geometry={p.g} material={p.m} />)}</group>;
}
/** Naselje bez vlastitih oznaka: podloga za module 2, 3 i 5. */
export function Ground({ hi, ghost = 1 }: { hi?: string; ghost?: number }) {
  const geo = useMemo(() => KEY.map((b) => { const g = mergeGeometries(b.polys.map((p) => { const s = new THREE.Shape(); for (let k = 0; k < p.length; k += 2) s[k ? 'lineTo' : 'moveTo'](p[k], p[k + 1]); return new THREE.ExtrudeGeometry(s, { depth: b.h, bevelEnabled: false }); }))!; g.rotateX(-Math.PI / 2); g.translate(0, b.base - Z0, 0); return { b, g, e: new THREE.EdgesGeometry(g, 20) }; }), []);
  return <group><Terrain /><OtherBuildings />{geo.map(({ b, g, e }) => <group key={b.id}><mesh geometry={g} castShadow receiveShadow raycast={() => null}><meshStandardMaterial color={b.id === hi ? '#efe2c4' : '#cfc7b8'} roughness={0.85} transparent={ghost < 1} opacity={ghost} depthWrite={ghost >= 1} /></mesh><lineSegments geometry={e} raycast={() => null}><lineBasicMaterial color={b.id === hi ? '#ffffff' : '#3a3d3f'} toneMapped={false} /></lineSegments></group>)}</group>;
}
/** kadar koji obuhvata zadane tačke (metri, x istok, y sjever) */
export function frame(pts: { x: number; y: number; z: number }[], k = 1, up = 0.75): { p: V3; t: V3 } {
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, z = pts.reduce((s, p) => s + p.z, 0) / pts.length, R = Math.max(90, Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * 1.25) * k, t = v3(cx, cy, z);
  return { t: t.toArray() as V3, p: [t.x + R * 0.42, t.y + R * up, t.z + R * 0.98] };
}
