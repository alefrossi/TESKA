import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Stream, V3 } from './Stage';
import { useLab } from './state';

/** Centrifugalna pumpa, shematski presjek. Osa je z, kolo se okreće suprotno od kazaljke gledano sprijeda, potis ide prema gore. */
const R0 = 0.32, TAU = Math.PI * 2, rv = (t: number) => 0.1 + (0.3 * t) / TAU, Rc = (t: number) => 1.12 + rv(t);
function volute(full: boolean) {
  const n = 90, m = 18, a0 = full ? 0 : Math.PI, a1 = full ? TAU : TAU, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) { const t = (i / n) * TAU, r = rv(t); for (let j = 0; j <= m; j++) { const f = a0 + ((a1 - a0) * j) / m, q = Rc(t) + Math.cos(f) * r; pos.push(Math.cos(t) * q, Math.sin(t) * q, Math.sin(f) * r); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; idx.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const BEND = 1.25; // uvijenost lopatica unazad, rad
function blade() { const s = new THREE.Shape(), n = 16, P = (r: number, o: number) => { const f = -BEND * (Math.log(r / R0) / Math.log(1 / R0)); return [Math.cos(f + o) * r, Math.sin(f + o) * r]; }; for (let i = 0; i <= n; i++) { const q = P(R0 + ((0.98 - R0) * i) / n, 0.025); s[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } for (let i = n; i >= 0; i--) { const q = P(R0 + ((0.98 - R0) * i) / n, -0.025); s.lineTo(q[0], q[1]); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); g.translate(0, 0, -0.16); return g; }
/** n je broj obrtaja prema nominalnom, q protok prema nominalnom. Vrtnja je usporena da se vidi. */
export function Pump3D({ n, q, full = false, hi, detail = true, tint }: { n: number; q: number; full?: boolean; hi?: string | null; detail?: boolean; tint?: string }) {
  const wheel = useRef<THREE.Group>(null), xray = useLab((s) => s.xray), V = useMemo(() => volute(full), [full]), B = useMemo(blade, []);
  useFrame((_, dt) => { const s = useLab.getState(); if (wheel.current && s.play) wheel.current.rotation.z += Math.min(dt, 0.05) * s.speed * n * 2.6; });
  const paths = useMemo(() => Array.from({ length: detail ? 6 : 2 }, (_, k): V3[] => {
    const f0 = (k / (detail ? 6 : 2)) * TAU, p: V3[] = [[Math.cos(f0) * 0.14, Math.sin(f0) * 0.14, 2.3], [Math.cos(f0) * 0.16, Math.sin(f0) * 0.16, 1.1], [Math.cos(f0) * 0.2, Math.sin(f0) * 0.2, 0.25]];
    for (let i = 1; i <= 8; i++) { const r = 0.2 + (0.86 * i) / 8, f = f0 + (1.9 * i) / 8; p.push([Math.cos(f) * r, Math.sin(f) * r, 0]); }
    let t = (f0 + 1.9 + 0.15) % TAU; if (t > TAU - 0.35) t = TAU - 0.35; for (; t < TAU; t += 0.3) p.push([Math.cos(t) * Rc(t), Math.sin(t) * Rc(t), 0]);
    p.push([1.52, 0.35, 0], [1.52, 1.4, 0], [1.52, 2.9, 0]); return p;
  }), [detail]);
  const cas = tint ?? '#2f8f6a', M = (c: string, o = 1, metal = 0.25) => <meshStandardMaterial color={c} roughness={0.5} metalness={metal} side={THREE.DoubleSide} transparent={o < 1} opacity={o} depthWrite={o >= 1} />;
  return <group>
    <mesh geometry={V} castShadow>{M(cas, xray ? 0.3 : 1)}</mesh>
    <mesh position={[0, 0, -0.3]} receiveShadow><circleGeometry args={[1.2, 48]} />{M('#4a5257', xray ? 0.3 : 1)}</mesh>
    {full && <mesh position={[0, 0, 0.3]}><ringGeometry args={[0.34, 1.2, 48]} />{M(cas, xray ? 0.25 : 1)}</mesh>}
    <group ref={wheel}><mesh position={[0, 0, -0.19]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[1, 1, 0.05, 48]} />{M(hi === 'kolo' ? '#ffffff' : '#c9a14a', 1, 0.6)}</mesh>{Array.from({ length: 6 }, (_, k) => <mesh key={k} geometry={B} rotation-z={(k / 6) * TAU} castShadow>{M(hi === 'kolo' ? '#ffffff' : '#e0bd6a', 1, 0.6)}</mesh>)}<mesh position={[0, 0, -0.05]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.09, 0.13, 0.3, 20]} />{M('#8d9498', 1, 0.7)}</mesh></group>
    <mesh position={[0, 0, -0.75]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.09, 0.09, 1, 16]} />{M('#c3cace', 1, 0.8)}</mesh>
    <group position={[0, 0, -1.95]}><mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.72, 0.72, 1.6, 32]} />{M(hi === 'motor' ? '#ffffff' : '#30414f', 1, 0.4)}</mesh>{Array.from({ length: 7 }, (_, k) => <mesh key={k} position={[0, 0, -0.66 + k * 0.22]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.8, 0.8, 0.05, 32]} />{M('#22303b', 1, 0.4)}</mesh>)}<mesh position={[0, 0.85, 0]} castShadow><boxGeometry args={[0.5, 0.34, 0.6]} />{M('#465563')}</mesh></group>
    <mesh position={[0, 0, 1.3]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.34, 0.34, 2, 32, 1, true, full ? 0 : -Math.PI / 2 - 0.9, full ? TAU : Math.PI + 1.8]} />{M('#9aa3a9', xray ? 0.3 : 0.9, 0.5)}</mesh>
    <mesh position={[1.52, 1.45, 0]} rotation-y={full ? 0 : Math.PI / 2}><cylinderGeometry args={[0.4, 0.4, 2.9, 32, 1, true, 0, full ? TAU : Math.PI]} />{M(cas, xray ? 0.3 : 1)}</mesh>
    {paths.map((p, k) => <Stream key={k} path={p} n={detail ? 30 : 14} v={q * 2.6} size={detail ? 0.045 : 0.06} />)}
  </group>;
}
