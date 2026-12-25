import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FINE, FLOOR_H, GEO, KEY, KB, P2, STATIONS, Sample, fineAt, ground, keyOf, stName } from '../engine/geo';
import { Net, Seg } from '../engine/network';
import { routeOf, useApp, useNet } from '../store';
import { RET, SUP, flowMat, flowTime } from './flow';
import { n0 } from '../ui/kit';

export const Z0 = 630;
export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, z - Z0, -y);
export const K_VIEW = 14; // koliko puta je animacija brža od stvarnog toka

// ---------------- teren ----------------
function drapeTexture() {
  const S = 2048, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!, X = (x: number) => ((x + 525) / 1050) * S, Y = (y: number) => S - ((y + 525) / 1050) * S;
  g.fillStyle = '#8a9187'; g.fillRect(0, 0, S, S);
  const draw = (p: number[]) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(p[i]), Y(p[i + 1])); };
  const areas: Record<string, string> = { park: '#778a6c', forest: '#5f755a', grass: '#778a6c', scrub: '#6c7f62', grassland: '#778a6c', shrubbery: '#6c7f62', cemetery: '#7f8a76', pitch: '#7c8885', playground: '#93897b', sports_centre: '#87908d' };
  for (const [t, , p] of GEO.roads) if (t.startsWith('A:') && areas[t.slice(2)]) { draw(p); g.fillStyle = areas[t.slice(2)]; g.fill(); }
  const w: Record<string, number> = { tertiary: 9, residential: 6.5, service: 4, pedestrian: 4, tertiary_link: 6, footway: 1.8, path: 1.5, steps: 1.8 };
  g.lineCap = g.lineJoin = 'round';
  for (const pass of [0, 1]) for (const [t, , p] of GEO.roads) if (w[t]) { draw(p); g.lineWidth = ((w[t] + (pass ? 0 : 1.4)) / 1050) * S; g.strokeStyle = pass ? (w[t] > 3 ? '#bfc2bf' : '#a9ada9') : '#6f7472'; g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const terrainU = { uMode: { value: 0 }, uIso: { value: 1 } };
export function Terrain() {
  const { boja, izo } = useApp((s) => s.view);
  const geo = useMemo(() => {
    const n = FINE.n, g = new THREE.PlaneGeometry(1050, 1050, n - 1, n - 1), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const i = k % n, j = n - 1 - Math.floor(k / n); p.setXYZ(k, -525 + i * 5, fineAt(i, j) - Z0, -(-525 + j * 5)); }
    g.computeVertexNormals(); return g;
  }, []);
  const skirt = useMemo(() => { // bočne strane: teren izgleda kao isječena maketa
    const q: number[] = [], n = FINE.n, low = -95, edge = (f: (k: number) => [number, number, number]) => { for (let k = 0; k < n - 1; k++) { const a = f(k), b = f(k + 1); q.push(...a, a[0], low, a[2], ...b, ...b, a[0], low, a[2], b[0], low, b[2]); } };
    const P = (i: number, j: number): [number, number, number] => [-525 + i * 5, fineAt(i, j) - Z0, -(-525 + j * 5)];
    edge((k) => P(k, 0)); edge((k) => P(n - 1, k)); edge((k) => P(n - 1 - k, n - 1)); edge((k) => P(0, n - 1 - k));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); return g;
  }, []);
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: drapeTexture(), roughness: 0.96, metalness: 0 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, terrainU);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vEl; varying vec3 vWn;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvEl=position.y+${Z0}.0; vWn=normal;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vEl; varying vec3 vWn; uniform float uMode,uIso;
        vec3 rmp(float t){ t=clamp(t,0.,1.); vec3 a=vec3(.10,.20,.24),b=vec3(.18,.42,.42),c=vec3(.62,.62,.42),d=vec3(.82,.50,.28),e=vec3(.93,.88,.82); if(t<.25)return mix(a,b,t*4.); if(t<.5)return mix(b,c,(t-.25)*4.); if(t<.75)return mix(c,d,(t-.5)*4.); return mix(d,e,(t-.75)*4.); }
        float ln(float e,float w){ float f=abs(fract(e-.5)-.5)/fwidth(e); return 1.-smoothstep(w-.5,w+.5,f); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        float g0=dot(diffuseColor.rgb,vec3(.33));
        if(uMode>.5&&uMode<1.5) diffuseColor.rgb=rmp((vEl-560.)/170.)*(.55+g0);
        if(uMode>1.5){ float sl=length(vWn.xz)/max(vWn.y,.01); diffuseColor.rgb=mix(vec3(.20,.42,.36),mix(vec3(.86,.70,.30),vec3(.78,.22,.16),smoothstep(.25,.55,sl)),smoothstep(.05,.27,sl))*(.55+g0); }
        if(uIso>.5){ float a=ln(vEl/5.,.8)*.42, b=ln(vEl/25.,1.2)*.78; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.10,.11),max(a,b)); }`);
    };
    return m;
  }, []);
  terrainU.uMode.value = boja === 'model' ? 0 : boja === 'visina' ? 1 : 2; terrainU.uIso.value = izo ? 1 : 0;
  const { set } = useApp.getState();
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 4) return; const s = useApp.getState(); e.stopPropagation();
    if (s.measure) { const p: P2 = [e.point.x, -e.point.z]; set({ measure: s.measure.length >= 2 ? [p] : [...s.measure, p] }); } else if (!s.edit) s.select(null);
  };
  return <group><mesh name="teren" geometry={geo} material={mat} receiveShadow onClick={click} /><mesh geometry={skirt} raycast={() => null}><meshStandardMaterial color="#3b4043" roughness={1} side={THREE.DoubleSide} /></mesh></group>;
}

// ---------------- zgrade ----------------
function extrude(p: number[], base: number, h: number) {
  const s = new THREE.Shape(); for (let i = 0; i < p.length; i += 2) s[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, base - Z0, 0); g.deleteAttribute('uv'); return g;
}
export const OTHER = GEO.other.map(([id, name, lev, hosp, p]) => {
  let lo = 1e9, hi = -1e9; for (let i = 0; i < p.length; i += 2) { const z = ground(p[i], p[i + 1]); lo = Math.min(lo, z); hi = Math.max(hi, z); }
  const f = lev || (hosp ? 3 : 2); return { id, name, lev, floors: f, base: lo, h: f * FLOOR_H + 1 + (hi - lo) * 0.5, x: p[0], y: p[1] };
});
export function OtherBuildings() {
  const sel = useApp((s) => (s.sel?.k === 'objekat' ? s.sel.id : -1));
  const { geo, ids } = useMemo(() => {
    const gs: THREE.BufferGeometry[] = [], ids: number[] = [];
    GEO.other.forEach((o, k) => { const g = extrude(o[4], OTHER[k].base, OTHER[k].h); gs.push(g); const n = g.attributes.position.count / 3; for (let i = 0; i < n; i++) ids.push(k); });
    return { geo: mergeGeometries(gs)!, ids };
  }, []);
  const hi = useMemo(() => (sel < 0 ? null : new THREE.EdgesGeometry(extrude(GEO.other[sel][4], OTHER[sel].base, OTHER[sel].h))), [sel]);
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow onClick={(e) => { if (e.delta > 4 || useApp.getState().measure || useApp.getState().edit) return; e.stopPropagation(); useApp.getState().select({ k: 'objekat', id: ids[e.faceIndex!] }); }}>
        <meshStandardMaterial color="#8c9296" roughness={0.95} />
      </mesh>
      {hi && <lineSegments geometry={hi}><lineBasicMaterial color="#fff" /></lineSegments>}
    </group>
  );
}
function KeyBuilding({ b }: { b: KB }) {
  const on = useApp((s) => (s.sel?.k === 'zgrada' && s.sel.id === b.id) || (s.sel?.k === 'podstanica' && b.st.includes(s.sel.id))), mine = useApp((s) => b.st.includes(s.p.station)), q = useApp((s) => (s.module === 1 ? (b.st.reduce((a, k) => a + s.p.kw[k], 0) * 1000) / b.net : null));
  const { geo, edges, mat } = useMemo(() => {
    const gs = b.polys.map((p) => extrude(p, b.base, b.h)), geo = mergeGeometries(gs)!, edges = mergeGeometries(gs.map((g) => new THREE.EdgesGeometry(g, 20)))!;
    const mat = new THREE.MeshStandardMaterial({ color: '#d8d0c1', roughness: 0.85 });
    mat.onBeforeCompile = (s) => { // etažne linije: broj etaža je iz tabele, visina etaže je pretpostavka
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH; varying float vU;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvH=position.y-(${(b.base - Z0).toFixed(3)}); vU=normal.y;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH; varying float vU;').replace('#include <map_fragment>', `float e=vH/${FLOOR_H.toFixed(2)}; float f=abs(fract(e-.5)-.5)/fwidth(e); if(vU<.5&&e>.4&&e<${(b.floors + 0.1).toFixed(2)}) diffuseColor.rgb*=1.-.42*(1.-smoothstep(.4,1.5,f)); if(vU>.5) diffuseColor.rgb*=1.06;`);
    };
    return { geo, edges, mat };
  }, [b]);
  mat.color.set(q !== null ? new THREE.Color('#4b7f86').lerp(new THREE.Color('#ff8a4c'), Math.min(1, Math.max(0, (q - 50) / 60))) : mine ? '#efe2c4' : '#d8d0c1');
  return (
    <group onClick={(e) => { const s = useApp.getState(); if (e.delta > 4 || s.measure || s.edit) return; e.stopPropagation(); s.select({ k: 'zgrada', id: b.id }); }} onPointerOver={(e) => { e.stopPropagation(); useApp.getState().set({ hover: b.name }); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { useApp.getState().set({ hover: null }); document.body.style.cursor = ''; }}>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      <lineSegments geometry={edges} raycast={() => null}><lineBasicMaterial color={on ? '#ffffff' : '#3a3d3f'} toneMapped={false} /></lineSegments>
    </group>
  );
}
export const KeyBuildings = () => <group>{KEY.map((b) => <KeyBuilding key={b.id} b={b} />)}</group>;

// ---------------- cjevovod ----------------
export const LIFT = 1.6;
export const rad = (dn: number) => 0.55 + dn / 210;
/** razvod i povrat su na maketi razmaknuti i podignuti iznad terena da budu čitljivi; stvarno su ukopani jedan uz drugi */
export function offsetLine(pts: Sample[], side: number, r: number) {
  return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, o = side * (r + 0.35); return v3(p.x + (-dy / L) * o, p.y + (dx / L) * o, p.z + LIFT); });
}
function Segment({ s, tau0, dim }: { s: Seg; tau0: number; dim: boolean }) {
  const on = useApp((a) => a.sel?.k === 'dionica' && a.sel.id === s.id);
  const r = rad(s.dn), v = s.f.v;
  const parts = useMemo(() => ([1, -1] as const).map((d) => {
    const c = new THREE.CatmullRomCurve3(offsetLine(s.pts, d, r), false, 'centripetal'), g = new THREE.TubeGeometry(c, Math.max(6, s.pts.length), r, 8), uv = g.attributes.uv, t = new Float32Array(uv.count);
    for (let i = 0; i < uv.count; i++) t[i] = tau0 + (uv.getX(i) * s.L) / v; g.setAttribute('aTau', new THREE.BufferAttribute(t, 1));
    return { g, m: flowMat(d > 0 ? SUP : RET, 0.045, d) };
  }), [s, r, v, tau0]);
  useEffect(() => () => parts.forEach((p) => { p.g.dispose(); p.m.dispose(); }), [parts]);
  parts.forEach((p) => { p.m.uniforms.uHi.value = on ? 1 : 0; p.m.uniforms.uDim.value = dim ? 0.18 : 1; });
  return (
    <group onClick={(e) => { const a = useApp.getState(); if (e.delta > 4 || a.edit || a.measure) return; e.stopPropagation(); a.select({ k: 'dionica', id: s.id }); }} onPointerOver={(e) => { e.stopPropagation(); useApp.getState().set({ hover: `DN ${s.dn} / ${n0(s.Q)} kW, L=${n0(s.L)} m` }); document.body.style.cursor = 'pointer'; }} onPointerOut={() => { useApp.getState().set({ hover: null }); document.body.style.cursor = ''; }}>
      {parts.map((p, i) => <mesh key={i} geometry={p.g} material={p.m} />)}
    </group>
  );
}
function Arrows({ net }: { net: Net }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const it = useMemo(() => net.segs.flatMap((s) => { const n = Math.max(1, Math.round(s.L2 / 32)), L = s.pts[s.pts.length - 1].s, r = rad(s.dn); const a = offsetLine(s.pts, 1, r), b = offsetLine(s.pts, -1, r); return Array.from({ length: n }, (_, k) => [{ l: a, o: k / n, v: s.f.v / L, d: 1, r }, { l: b, o: k / n, v: s.f.v / L, d: -1, r }]).flat(); }), [net]);
  const geo = useMemo(() => new THREE.ConeGeometry(1, 2.6, 10).rotateX(Math.PI / 2), []);
  const T = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), f: new THREE.Vector3(0, 0, 1), d: new THREE.Vector3(), p: new THREE.Vector3(), s: new THREE.Vector3() }), []);
  useEffect(() => { const c = new THREE.Color(); it.forEach((a, i) => ref.current?.setColorAt(i, c.set(a.d > 0 ? '#ffd9c9' : '#d3eaff'))); if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true; }, [it]);
  useFrame(() => {
    const m = ref.current; if (!m) return;
    it.forEach((a, i) => {
      let u = (a.o + flowTime.value * a.v) % 1; if (a.d < 0) u = 1 - u;
      const x = u * (a.l.length - 1), k = Math.min(a.l.length - 2, Math.floor(x)), A = a.l[k], B = a.l[k + 1];
      T.p.lerpVectors(A, B, x - k); T.p.y += a.r + 0.7; T.d.subVectors(B, A).multiplyScalar(a.d).normalize(); T.q.setFromUnitVectors(T.f, T.d);
      const e = Math.min(1, Math.min(u, 1 - u) * a.l.length * 0.5) * (0.75 + a.r * 0.45); T.s.setScalar(Math.max(0.001, e)); m.setMatrixAt(i, T.m.compose(T.p, T.q, T.s));
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh key={it.length} ref={ref} args={[geo, undefined, it.length]} frustumCulled={false} raycast={() => null}><meshBasicMaterial toneMapped={false} /></instancedMesh>;
}
function Station({ id, net }: { id: string; net: Net }) {
  const roof = useApp((s) => s.p.roof), kw = useApp((s) => s.p.kw[id]), mine = useApp((s) => s.p.station === id), on = useApp((s) => s.sel?.k === 'podstanica' && s.sel.id === id), lab = useApp((s) => s.view.naljepnice);
  const st = GEO.stations[id], b = keyOf(id), g = ground(st.x, st.y), top = roof ? b.top : g + 3, seg = net.byTo[id];
  const riser = useMemo(() => { if (!roof || !seg) return null; const e = seg.pts[seg.pts.length - 1]; return [0.9, -0.9].map((o, k) => ({ g: new THREE.CylinderGeometry(0.4, 0.4, Math.max(0.1, b.top + 1.5 - e.z), 6).translate(st.x + o, (b.top + 1.5 + e.z) / 2 - Z0, -st.y), c: k ? RET : SUP })); }, [roof, seg, b, st]);
  const pick = (e: { stopPropagation: () => void }) => { const s = useApp.getState(); if (s.edit || s.measure) return; e.stopPropagation(); s.select({ k: 'podstanica', id }); };
  return (
    <group>
      {riser?.map((r) => <mesh key={r.c} geometry={r.g} raycast={() => null}><meshBasicMaterial color={r.c} toneMapped={false} /></mesh>)}
      <mesh position={v3(st.x, st.y, top + 1.6)} onClick={pick} castShadow><cylinderGeometry args={[3, 3, 3.2, 20]} /><meshStandardMaterial color={mine ? '#E9A23B' : '#ffffff'} roughness={0.5} emissive={mine ? '#E9A23B' : '#fff'} emissiveIntensity={on ? 0.6 : 0.12} /></mesh>
      {lab && <Html position={v3(st.x, st.y, top + 7)} center zIndexRange={[5, 0]}><button className={`dr ${on ? 'is-on' : ''} ${mine ? 'dr--p' : ''}`} onClick={pick}><b>{n0(kw)} kW</b><span className="dr__id"> {id}</span></button></Html>}
    </group>
  );
}
function Plant() {
  const c = GEO.stations.TC, z = ground(c.x, c.y), on = useApp((s) => s.sel?.k === 'tc');
  const go = (m: number | null) => (e: ThreeEvent<MouseEvent>) => { const s = useApp.getState(); if (e.delta > 4 || s.edit || s.measure) return; e.stopPropagation(); s.select({ k: 'tc' }); if (m) s.set({ hover: null }); };
  return (
    <group position={v3(c.x, c.y, z)} rotation-y={0.45} onClick={go(null)} onPointerOver={(e) => { e.stopPropagation(); useApp.getState().set({ hover: 'Toplotna centrala, predviđena pozicija' }); }} onPointerOut={() => useApp.getState().set({ hover: null })}>
      <mesh position={[0, 1, 0]} receiveShadow castShadow><boxGeometry args={[34, 4, 22]} /><meshStandardMaterial color="#6d7376" /></mesh>
      <mesh position={[-5, 7, 0]} castShadow><boxGeometry args={[18, 9, 15]} /><meshStandardMaterial color={on ? '#fff' : '#c9ced0'} roughness={0.7} /></mesh>
      <mesh position={[-5, 11.8, 0]}><boxGeometry args={[18.6, 0.7, 15.6]} /><meshStandardMaterial color="#4a5054" /></mesh>
      {[-4, 5].map((x) => <mesh key={x} position={[9, 9, x]} castShadow><cylinderGeometry args={[3.4, 3.4, 13, 24]} /><meshStandardMaterial color="#d9dcdd" metalness={0.35} roughness={0.4} /></mesh>)}
      <mesh position={[-11, 14, -4]} castShadow><cylinderGeometry args={[0.9, 1.1, 14, 14]} /><meshStandardMaterial color="#aeb4b7" /></mesh>
      {[-3, 0, 3].map((x) => <group key={x} position={[-5 + x * 1.6, 4, 9.6]} rotation-x={Math.PI / 2}><mesh><cylinderGeometry args={[1.3, 1.3, 1.6, 20]} /><meshStandardMaterial color="#3f7d5f" /></mesh><mesh position={[0, 1.5, 0]}><cylinderGeometry args={[0.7, 0.7, 1.6, 14]} /><meshStandardMaterial color="#2f3437" /></mesh></group>)}
      <Html position={[0, 25, 0]} center zIndexRange={[5, 0]}><button className={`dr dr--p ${on ? 'is-on' : ''}`} onClick={() => useApp.getState().select({ k: 'tc' })}><b>Toplotna centrala</b></button></Html>
    </group>
  );
}
/** ručke za pomjeranje tačaka trase; račvanja i međutačke, podstanice i TC su fiksni */
function Handles() {
  const p = useApp((s) => s.p), r = routeOf(p), scene = useThree((s) => s.scene), ctl = useThree((s) => s.controls) as unknown as { enabled: boolean } | null, drag = useRef<null | ((q: P2) => void)>(null), { camera, gl } = useThree();
  const put = (f: (x: ReturnType<typeof clone>) => void) => { const c = clone(routeOf(useApp.getState().p)); f(c); useApp.getState().proj({ route: 'moja', custom: c }); };
  useEffect(() => {
    const ray = new THREE.Raycaster(), m = new THREE.Vector2(), el = gl.domElement;
    const mv = (e: PointerEvent) => { if (!drag.current) return; const b = el.getBoundingClientRect(); m.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(m, camera); const t = scene.getObjectByName('teren'); const h = t && ray.intersectObject(t, false)[0]; if (h) drag.current([+h.point.x.toFixed(1), +(-h.point.z).toFixed(1)]); };
    const up = () => { drag.current = null; if (ctl) ctl.enabled = true; };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); return () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
  }, [camera, gl, scene, ctl]);
  const H = ({ q, on, del, mid }: { q: P2; on: (q: P2) => void; del?: () => void; mid?: boolean }) => (
    <mesh position={v3(q[0], q[1], ground(q[0], q[1]) + 3)} onPointerDown={(e) => { e.stopPropagation(); if (ctl) ctl.enabled = false; drag.current = on; }} onDoubleClick={(e) => { e.stopPropagation(); del?.(); }}><sphereGeometry args={[mid ? 1.5 : 2.6, 12, 10]} /><meshBasicMaterial color={mid ? '#A3A9AC' : '#E9A23B'} toneMapped={false} depthTest={false} transparent opacity={0.95} /></mesh>);
  return (
    <group renderOrder={10}>
      {Object.entries(r.nodes).filter(([k]) => !GEO.stations[k]).map(([k, q]) => <H key={k} q={q} on={(x) => put((c) => { c.nodes[k] = x; })} />)}
      {r.edges.flatMap(([a, b, mid], e) => {
        const line = [r.nodes[a], ...mid, r.nodes[b]];
        return [...mid.map((q, i) => <H key={`${b}${i}`} q={q} on={(x) => put((c) => { c.edges[e][2][i] = x; })} del={() => put((c) => { c.edges[e][2].splice(i, 1); })} />),
          ...line.slice(1).map((q, i) => { const o = line[i], m: P2 = [(o[0] + q[0]) / 2, (o[1] + q[1]) / 2]; if (Math.hypot(o[0] - q[0], o[1] - q[1]) < 14) return null; let made = false; return <H key={`${b}m${i}`} mid q={m} on={(x) => put((c) => { if (made) c.edges[e][2][i] = x; else { c.edges[e][2].splice(i, 0, x); made = true; } })} />; })];
      })}
    </group>
  );
}
const clone = (r: ReturnType<typeof routeOf>) => JSON.parse(JSON.stringify(r)) as typeof r;

function Measure() {
  const m = useApp((s) => s.measure); if (!m) return null;
  const pts: THREE.Vector3[] = []; if (m.length === 2) { const n = 60; for (let i = 0; i <= n; i++) { const x = m[0][0] + ((m[1][0] - m[0][0]) * i) / n, y = m[0][1] + ((m[1][1] - m[0][1]) * i) / n; pts.push(v3(x, y, ground(x, y) + 2)); } }
  return <group>{m.map((q, i) => <mesh key={i} position={v3(q[0], q[1], ground(q[0], q[1]) + 2)}><sphereGeometry args={[2.4, 14, 12]} /><meshBasicMaterial color="#fff" toneMapped={false} /></mesh>)}{pts.length > 0 && <mesh><tubeGeometry args={[new THREE.CatmullRomCurve3(pts), 60, 0.6, 6]} /><meshBasicMaterial color="#fff" toneMapped={false} /></mesh>}</group>;
}

export function City() {
  const { net } = useNet(), view = useApp((s) => s.view), edit = useApp((s) => s.edit), sel = useApp((s) => s.sel), prof = useApp((s) => s.profile);
  const tau = useMemo(() => { const t: Record<string, number> = {}; for (const s of net.segs) t[s.to] = (t[s.from] ?? 0) + s.L / s.f.v; return t; }, [net]);
  const path = prof || sel?.k === 'podstanica' ? new Set(net.path(sel?.k === 'podstanica' ? sel.id : net.crit).map((s) => s.id)) : null;
  return (
    <group>
      <group visible={view.teren}><Terrain /></group>
      {view.zgrade && <><KeyBuildings /><OtherBuildings /></>}
      {view.mreza && <><group>{net.segs.map((s) => <Segment key={s.id} s={s} tau0={tau[s.from] ?? 0} dim={!!path && !path.has(s.id)} />)}</group>{!edit && <Arrows net={net} />}{STATIONS.map((k) => <Station key={k} id={k} net={net} />)}<Plant /></>}
      {edit && <Handles />}<Measure />
    </group>
  );
}
export { stName };
