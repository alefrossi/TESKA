import { ReactNode, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import { flowTime } from '../scene/flow';
import { useLab } from './state';

/** Zajednička 3D pozornica za module: svjetlo, kamera, sat animacije, čestice i rampa boja. Fizika ovdje ne postoji, samo prikaz brojeva iz modela. */
export type V3 = [number, number, number];
export interface Pose { p: V3; t: V3 }
export const labTime = { value: 0 };
const media = (q: string) => typeof matchMedia !== 'undefined' && matchMedia(q).matches, mobile = media('(max-width: 820px)'), calm = media('(prefers-reduced-motion: reduce)');
const RAMP = ['#1f4e79', '#2f8f9d', '#c9c27a', '#f0913a', '#e2412e'].map((c) => new THREE.Color(c));
export const RAMP_CSS = 'linear-gradient(90deg,#1f4e79,#2f8f9d,#c9c27a,#f0913a,#e2412e)';
export function ramp(f: number, out = new THREE.Color()) { const x = Math.min(0.9999, Math.max(0, f)) * 4, i = Math.floor(x); return out.copy(RAMP[i]).lerp(RAMP[i + 1], x - i); }

function Rig({ pose, id, min, max, fit }: { pose: Pose; id: string; min: number; max: number; fit: number }) {
  const { camera, size, controls } = useThree(), ctl = controls as unknown as { target: THREE.Vector3; update: () => void; addEventListener: (e: string, f: () => void) => void; removeEventListener: (e: string, f: () => void) => void } | null;
  const goal = useRef<{ p: THREE.Vector3; t: THREE.Vector3 } | null>(null), last = useRef(''), cam = useLab((s) => s.cam), asp = size.width / Math.max(1, size.height), k = Math.max(1, fit / asp);
  useEffect(() => { if (!ctl) return; const f = () => { goal.current = null; }; ctl.addEventListener('start', f); return () => ctl.removeEventListener('start', f); }, [ctl]);
  const key = JSON.stringify(pose), scene = id.split('/')[0];
  useEffect(() => {
    if (!ctl) return; const t = new THREE.Vector3(...pose.t), p = new THREE.Vector3(...pose.p).sub(t).multiplyScalar(k).add(t);
    if (last.current !== scene) { camera.position.copy(p); ctl.target.copy(t); (camera as THREE.PerspectiveCamera).near = Math.max(0.05, min / 8); (camera as THREE.PerspectiveCamera).far = max * 6; camera.updateProjectionMatrix(); ctl.update(); goal.current = null; last.current = scene; } else goal.current = { p, t };
  }, [key, id, ctl, cam, asp > 1.5]);
  useFrame((_, dt) => {
    const s = useLab.getState(), d = Math.min(dt, 0.05); if (s.play && !calm) { labTime.value += d * s.speed; flowTime.value += d * s.speed; }
    const g = goal.current; if (!g || !ctl) return; const a = 1 - Math.exp(-d * 4); camera.position.lerp(g.p, a); ctl.target.lerp(g.t, a); ctl.update(); if (camera.position.distanceTo(g.p) < min * 0.02) goal.current = null;
  });
  return null;
}
export function Stage({ pose, id, min, max, light, fit = 1.55, children }: { fit?: number; pose: Pose; id: string; min: number; max: number; light: number; children: ReactNode }) {
  return <Canvas shadows dpr={mobile ? [1, 1.5] : [1, 1.75]} gl={{ antialias: true, powerPreference: 'high-performance' }} camera={{ fov: 32, position: pose.p }} onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; gl.localClippingEnabled = true; }}>
    <color attach="background" args={['#30353A']} />
    <ambientLight intensity={0.75} /><hemisphereLight args={['#BFD3E6', '#3A3833', 0.7]} />
    <directionalLight key={id.split('/')[0]} position={[-light * 0.7, light * 1.3, light]} intensity={2.3} color="#FFF1DC" castShadow shadow-mapSize={mobile ? [1024, 1024] : [2048, 2048]} shadow-camera-left={-light} shadow-camera-right={light} shadow-camera-top={light} shadow-camera-bottom={-light} shadow-camera-near={light * 0.05} shadow-camera-far={light * 4} shadow-normalBias={light * 0.0045} shadow-bias={-0.0005} />
    <Environment resolution={64} frames={1}><Lightformer intensity={1.2} position={[0, 10, -10]} scale={[30, 8, 1]} color="#DCE6F0" /><Lightformer intensity={0.6} position={[-12, 4, 10]} scale={[10, 10, 1]} color="#F2C79A" /></Environment>
    {children}
    <OrbitControls makeDefault enableDamping dampingFactor={0.09} minDistance={min} maxDistance={max} maxPolarAngle={Math.PI * 0.53} enablePan />
    <Rig pose={pose} id={id} min={min} max={max} fit={fit} />
  </Canvas>;
}
/** Čestica toplote: putuje od a do b. Broj čestica je broj kilovata (ili W/m²) koji prikazuje model. */
export interface Track { a: V3; b: V3; c?: string; s?: number }
export function Heat({ tracks, size, dur = 2.6, color = '#ffb066' }: { tracks: Track[]; size: number; dur?: number; color?: string }) {
  const ref = useRef<THREE.InstancedMesh>(null), n = tracks.length, o = useMemo(() => new THREE.Object3D(), []);
  const ph = useMemo(() => tracks.map((_, i) => (i * 0.61803) % 1), [n]);
  useEffect(() => { const c = new THREE.Color(); tracks.forEach((t, i) => ref.current?.setColorAt(i, c.set(t.c ?? color))); if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true; }, [tracks, color]);
  useFrame(() => { const m = ref.current; if (!m) return; for (let i = 0; i < n; i++) { const t = tracks[i], u = ((labTime.value * (t.s ?? 1)) / dur + ph[i]) % 1; o.position.set(t.a[0] + (t.b[0] - t.a[0]) * u, t.a[1] + (t.b[1] - t.a[1]) * u, t.a[2] + (t.b[2] - t.a[2]) * u); o.scale.setScalar(size * Math.min(1, Math.min(u, 1 - u) * 6)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; });
  if (!n) return null;
  return <instancedMesh key={n} ref={ref} args={[undefined, undefined, n]} frustumCulled={false} raycast={() => null}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial toneMapped={false} /></instancedMesh>;
}
export const Tag = ({ p, children, on, click, plain }: { p: V3; children: ReactNode; on?: boolean; click?: () => void; plain?: boolean }) => <Html position={p} center zIndexRange={[5, 0]}>{click ? <button className={`dr ${plain ? '' : 'dr--p'} ${on ? 'is-on' : ''}`} onClick={click}>{children}</button> : <span className={`dr ${plain ? '' : 'dr--p'}`} style={{ pointerEvents: 'none' }}>{children}</span>}</Html>;

/** Čestice vode duž zadate putanje. v je brzina u jedinicama scene u sekundi; 0 zaustavlja tok. Boja ide od from do to, npr. rast pritiska kroz pumpu. */
export function Stream({ path, n, v, size, from = '#4AA8FF', to = '#FF9A5C' }: { path: V3[]; n: number; v: number; size: number; from?: string; to?: string }) {
  const ref = useRef<THREE.InstancedMesh>(null), key = JSON.stringify(path), acc = useRef(0), C = useMemo(() => { const c = new THREE.CatmullRomCurve3((JSON.parse(key) as V3[]).map((p) => new THREE.Vector3(...p)), false, 'centripetal'); return { pts: c.getSpacedPoints(160), L: c.getLength() }; }, [key]), o = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => { const m = ref.current; if (!m) return; const c = new THREE.Color(from); for (let i = 0; i < n; i++) m.setColorAt(i, c); if (m.instanceColor) m.instanceColor.needsUpdate = true; }, [n, from, to]);
  const A = useMemo(() => new THREE.Color(from), [from]), B = useMemo(() => new THREE.Color(to), [to]), c = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => { const m = ref.current, s = useLab.getState(); if (!m) return; if (s.play && !calm) acc.current += (Math.min(dt, 0.05) * s.speed * v) / C.L; for (let i = 0; i < n; i++) { const u = (acc.current + i / n) % 1, p = C.pts[Math.min(160, Math.floor(u * 160))]; o.position.copy(p); o.scale.setScalar(size * (v > 0 ? Math.min(1, Math.min(u, 1 - u) * 12) : 0.6)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.copy(A).lerp(B, u)); } m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  return <instancedMesh key={n} ref={ref} args={[undefined, undefined, n]} frustumCulled={false} raycast={() => null}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial toneMapped={false} /></instancedMesh>;
}
