import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { GEO, KEY, ground } from '../engine/geo';
import { netOf, useApp } from '../store';
import { City, Z0, v3 } from './City';
import { BASE, CLOSE, FH, SectionScene, floorsOf } from './Section';
import { K_VIEW, OTHER } from './City';
import { flowTime } from './flow';

export const mobile = typeof window !== 'undefined' && matchMedia('(max-width: 820px)').matches;
const calm = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function backdrop() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512;
  const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#24282B'); g.addColorStop(0.55, '#3A4045'); g.addColorStop(1, '#2A2E31'); x.fillStyle = g; x.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
type Pose = { p: THREE.Vector3; t: THREE.Vector3 };
function Rig({ inside }: { inside: string | null }) {
  const { camera, size, controls } = useThree(), goal = useRef<Pose | null>(null);
  const sel = useApp((s) => s.sel), fly = useApp((s) => s.fly), section = useApp((s) => s.section), profile = useApp((s) => s.profile);
  const ctl = controls as unknown as { target: THREE.Vector3; update: () => void; addEventListener: (e: string, f: () => void) => void; removeEventListener: (e: string, f: () => void) => void } | null;
  const asp = size.width / size.height, far = Math.max(1, 1.25 / asp);
  const home = (k = fly.t): Pose => { const t = v3(46, -12, 628); return { t, p: k === 'top' ? new THREE.Vector3(t.x, 640 * far, t.z + 1) : k === 'low' ? new THREE.Vector3(t.x + 250 * far, 95, t.z + 330 * far) : new THREE.Vector3(t.x + 190 * far, 345 * far, t.z + 440 * far) }; };
  const over = (id: string): Pose => { const h = floorsOf(id) * FH, top = h + 3.4, low = BASE - 1.2, c = (top + low) / 2, R = Math.max((top - low) * 1.86, (21 / asp) * 1.86); return { t: new THREE.Vector3(0, c, 0), p: new THREE.Vector3(R * 0.36, c + R * 0.16, R * 0.92) }; };
  const comp = useApp((s) => s.comp), roof = useApp((s) => s.p.roof);
  useEffect(() => { // izbor dijela približava kameru tom dijelu
    if (!inside || !ctl || !section) return; const n = floorsOf(inside), y = (roof ? n * FH : BASE) + 1.1, k = Math.max(1, 1.2 / asp);
    if (comp && CLOSE.includes(comp)) goal.current = { t: new THREE.Vector3(-0.1, y, -1.6), p: new THREE.Vector3(1.6, y + 1.5, -1.6 + 13.5 * k) };
    else if (comp === 'radijator' || comp === 'trv') goal.current = { t: new THREE.Vector3(4.3, (n - 2) * FH + 0.9, -3.8), p: new THREE.Vector3(3, (n - 2) * FH + 1.7, 5.5 * k) };
    else goal.current = over(inside);
  }, [comp, roof]);
  useEffect(() => { if (!ctl) return; const f = () => { goal.current = null; }; ctl.addEventListener('start', f); return () => ctl.removeEventListener('start', f); }, [ctl]);
  // početni kadar i ulaz/izlaz iz presjeka su skokovi; ostalo je let kamere
  useEffect(() => {
    if (!ctl) return;
    if (inside) { const g = over(inside); ctl.target.copy(g.t); camera.position.copy(g.p); goal.current = null; }
    else { const h = home('home'); ctl.target.copy(h.t); camera.position.copy(h.p); goal.current = null; }
    ctl.update();
  }, [inside, ctl, asp > 1]);
  useEffect(() => { if (!inside && fly.n) goal.current = home(); }, [fly]);
  const go = (t: THREE.Vector3, d: number) => { const dir = camera.position.clone().sub(ctl!.target).normalize(); dir.y = Math.max(0.42, dir.y); goal.current = { t, p: t.clone().add(dir.normalize().multiplyScalar(d * Math.max(1, 1.1 / asp))) }; };
  useEffect(() => { if (!section || inside || !ctl) return; const b = KEY.find((k) => k.id === section)!; go(v3(b.cx, b.cy, b.base + b.h / 2), 62); }, [section, inside, ctl]);
  useEffect(() => {
    if (!sel || !ctl || inside || section) return;
    if (sel.k === 'zgrada') { const b = KEY.find((k) => k.id === sel.id)!; go(v3(b.cx, b.cy, b.base + 6), 215); }
    if (sel.k === 'podstanica') { const c = GEO.stations[sel.id]; go(v3(c.x, c.y, ground(c.x, c.y) + 8), 190); }
    if (sel.k === 'tc') { const c = GEO.stations.TC; go(v3(c.x, c.y, ground(c.x, c.y) + 6), 150); }
    if (sel.k === 'objekat') { const o = OTHER[sel.id]; go(v3(o.x, o.y, o.base), 230); }
    if (sel.k === 'dionica') { const s = netOf(useApp.getState().p).net.segs.find((q) => q.id === sel.id); if (s) { const m = s.pts[Math.floor(s.pts.length / 2)]; go(v3(m.x, m.y, m.z), Math.max(150, s.L * 1.7)); } }
  }, [sel, ctl]);
  useEffect(() => { if (profile && !inside) goal.current = home('home'); }, [profile]);
  useFrame((_, dt) => {
    if (!calm) flowTime.value += Math.min(dt, 0.05) * (inside ? 1 : K_VIEW);
    const g = goal.current; if (!g || !ctl) return; const k = 1 - Math.exp(-Math.min(dt, 0.05) * 3.4);
    camera.position.lerp(g.p, k); ctl.target.lerp(g.t, k); ctl.update(); if (camera.position.distanceTo(g.p) < 0.5) goal.current = null;
  });
  return null;
}
function Sun({ inside }: { inside: boolean }) {
  const r = useRef<THREE.DirectionalLight>(null), gl = useThree((s) => s.gl), view = useApp((s) => s.view), n = useRef(0);
  useEffect(() => { gl.shadowMap.autoUpdate = false; n.current = 6; }, [inside, view, gl]); // scena miruje: sjenke se računaju samo pri promjeni
  useFrame(() => { if (n.current > 0) { gl.shadowMap.needsUpdate = true; n.current--; } });
  const s = inside ? 22 : 430;
  return <directionalLight key={String(inside)} ref={r} position={inside ? [9, 26, 40] : [-260, 420, 260]} intensity={inside ? 2.4 : 2.7} color="#FFF1DC" castShadow shadow-mapSize={mobile ? [1024, 1024] : [3072, 3072]} shadow-camera-left={-s} shadow-camera-right={s} shadow-camera-top={s} shadow-camera-bottom={-s} shadow-camera-near={1} shadow-camera-far={inside ? 90 : 1200} shadow-bias={-0.0006} shadow-normalBias={inside ? 0.03 : 1.2} />;
}
export function Viewport() {
  const section = useApp((s) => s.section), edit = useApp((s) => s.edit);
  const [inside, setInside] = useState<string | null>(null), [veil, setVeil] = useState(false), bg = useMemo(backdrop, []);
  useEffect(() => { // prilaz zgradi → zatamnjenje → presjek
    if (section === inside) return;
    const a = setTimeout(() => setVeil(true), section ? 900 : 0), b = setTimeout(() => { setInside(section); }, section ? 1250 : 300), c = setTimeout(() => setVeil(false), section ? 1450 : 520);
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c); setVeil(false); };
  }, [section]);
  return (
    <div className="absolute inset-0" data-inside={inside ?? ''}>
      <Canvas shadows dpr={mobile ? [1, 1.5] : [1, 2]} gl={{ antialias: mobile, powerPreference: 'high-performance' }} camera={{ position: [240, 300, 420], fov: 32, near: 1, far: 3000 }}
        onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; }}>
        <primitive attach="background" object={bg} />
        {!inside && <fog attach="fog" args={['#32373B', 900, 2300]} />}
        <ambientLight intensity={inside ? 0.95 : 0.4} /><hemisphereLight args={['#BFD3E6', '#3A3833', 0.6]} /><Sun inside={!!inside} /><directionalLight position={[300, 160, -200]} intensity={0.35} color="#9EC3FF" />
        <Environment resolution={64} frames={1}><Lightformer intensity={1.2} position={[0, 10, -10]} scale={[30, 8, 1]} color="#DCE6F0" /><Lightformer intensity={0.6} position={[-12, 4, 10]} scale={[10, 10, 1]} color="#F2C79A" /></Environment>
        {inside ? <SectionScene id={inside} /> : <City />}
        <OrbitControls makeDefault enableDamping dampingFactor={0.09} minDistance={inside ? 4 : 35} maxDistance={inside ? 60 : 1500} maxPolarAngle={Math.PI * (inside ? 0.55 : 0.485)} enablePan zoomToCursor={!inside && !edit} />
        <Rig inside={inside} />
        {!mobile && <EffectComposer multisampling={4} enableNormalPass={false}><Bloom mipmapBlur intensity={0.35} luminanceThreshold={0.95} luminanceSmoothing={0.2} radius={0.6} /><Vignette offset={0.35} darkness={0.35} eskil={false} /></EffectComposer>}
      </Canvas>
      <div className="absolute inset-0 bg-scene pointer-events-none transition-opacity duration-300" style={{ opacity: veil ? 1 : 0 }} />
    </div>
  );
}
export { Z0 };
