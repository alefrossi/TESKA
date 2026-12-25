import { ReactNode, useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { KEY } from '../engine/geo';
import { Comp, useApp } from '../store';
import { COMPONENTS } from '../data/components';
import { RET, SUP, flowMat, pipeGeo } from './flow';

export const FH = 2.8, HW = 6.6, HD = 4.2, BASE = -2.7;
export const CLOSE: Comp[] = ['podstanica', 'izmjenjivac', 'pumpa', 'ventil', 'mjerac', 'ekspanzija'];
export const floorsOf = (id: string) => Math.round(KEY.find((b) => b.id === id)!.floors);
type P = [number, number, number];
const pick = (c: Comp) => (e: { stopPropagation: () => void }) => { e.stopPropagation(); useApp.getState().set({ comp: c }); };
const cur = (on: boolean) => () => { document.body.style.cursor = on ? 'pointer' : ''; };

function Pipe({ pts, c, r = 0.07, v = 0.7, comp, prim, t0 = 0 }: { pts: P[]; c: 's' | 'r'; r?: number; v?: number; comp: Comp; prim?: boolean; t0?: number }) {
  const on = useApp((s) => s.comp === comp), key = JSON.stringify(pts);
  const { g, m } = useMemo(() => ({ g: pipeGeo((JSON.parse(key) as P[]).map((p) => new THREE.Vector3(...p)), r, v, t0), m: flowMat(prim ? (c === 's' ? '#ff4326' : '#2c7df0') : c === 's' ? SUP : RET, 0.7, 1) }), [key, r, v, t0, c, prim]);
  m.uniforms.uHi.value = on ? 1 : 0;
  return <mesh geometry={g} material={m} onClick={pick(comp)} onPointerOver={cur(true)} onPointerOut={cur(false)} />;
}
const Box = ({ p, s, c, o = 1, shadow = true, rough = 0.9 }: { p: P; s: P; c: string; o?: number; shadow?: boolean; rough?: number }) => <mesh position={p} castShadow={shadow} receiveShadow raycast={() => null}><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={rough} transparent={o < 1} opacity={o} depthWrite={o >= 1} /></mesh>;
function Part({ comp, p, children, label, up = 0.9, show = true }: { comp: Comp; p: P; children: ReactNode; label?: boolean; up?: number; show?: boolean }) {
  const on = useApp((s) => s.comp === comp);
  return <group position={p} onClick={pick(comp)} onPointerOver={cur(true)} onPointerOut={cur(false)}>{children}{label && show && <Html position={[0, up, 0]} center zIndexRange={[5, 0]}><button className={`dr dr--p ${on ? 'is-on' : ''}`} onClick={pick(comp)}><b>{COMPONENTS[comp].short}</b></button></Html>}</group>;
}
const M = ({ c, on, metal = 0.1, r = 0.6 }: { c: string; on?: boolean; metal?: number; r?: number }) => <meshStandardMaterial color={c} metalness={metal} roughness={r} emissive={on ? '#ffffff' : '#000'} emissiveIntensity={on ? 0.35 : 0} />;

function Radiator({ p, side, first, trv }: { p: P; side: 1 | -1; first: boolean; trv: boolean }) {
  const on = useApp((s) => s.comp === 'radijator'), tv = useApp((s) => s.comp === 'trv');
  return (
    <group position={p}>
      <Part comp="radijator" p={[0, 0, 0]} label={first} up={0.62}>{Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[(i - 4) * 0.13, 0, 0]} castShadow><boxGeometry args={[0.1, 0.62, 0.11]} /><M c="#f2efe9" on={on} r={0.4} /></mesh>)}</Part>
      <Part comp="trv" p={[side * 0.72, 0.26, 0.05]} label={first && trv} up={0.34}><mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.07, 0.07, 0.17, 14]} /><M c="#E9E9E9" on={tv} /></mesh><mesh position={[0, 0.1, 0]}><sphereGeometry args={[0.055, 12, 10]} /><M c="#8d9498" metal={0.8} r={0.3} /></mesh></Part>
    </group>
  );
}

/** Tehnički presjek jednog ulaza. Broj etaža je iz projektne tabele; raspored prostorija i oprema su shematski. */
export function SectionScene({ id }: { id: string }) {
  const roof = useApp((s) => s.p.roof), comp = useApp((s) => s.comp), variant = useApp((s) => s.p.m1.variant);
  const n = floorsOf(id), top = n * FH, yR = roof ? top + 0.12 : BASE + 0.12, zb = -HD + 0.42, dist = roof ? top + 0.55 : -0.42; // kota razvoda sekundara
  const xs = [-3.35, 3.35], wall = '#ded6c7', slab = '#b9b0a0';
  const near = !!comp && CLOSE.includes(comp);
  // pozicije opreme u podstanici
  const y = yR + 0.95, z0 = -1.6;
  return (
    <group>
      {/* tlo i podrum */}
      <Box p={[0, BASE - 0.75, 0]} s={[30, 1.2, 14]} c="#3d3a35" /><Box p={[-11, BASE / 2 - 0.15, 0]} s={[8.4, -BASE, 14]} c="#57524a" /><Box p={[11, BASE / 2 - 0.15, 0]} s={[8.4, -BASE, 14]} c="#57524a" /><Box p={[0, BASE / 2 - 0.15, -5.9]} s={[13.6, -BASE, 3]} c="#4a463f" />
      <Box p={[-11, -0.1, 0]} s={[8.4, 0.12, 14]} c="#5d6b58" /><Box p={[11, -0.1, 0]} s={[8.4, 0.12, 14]} c="#5d6b58" />
      <group onClick={pick('podrum')}><Box p={[0, BASE, 0]} s={[2 * HW, 0.2, 2 * HD]} c="#8a8c8e" /></group>
      <Box p={[-HW + 0.1, BASE / 2, 0]} s={[0.25, -BASE, 2 * HD]} c="#7c7f81" /><Box p={[HW - 0.1, BASE / 2, 0]} s={[0.25, -BASE, 2 * HD]} c="#7c7f81" /><Box p={[0, BASE / 2, -HD + 0.1]} s={[2 * HW, -BASE, 0.25]} c="#7c7f81" />
      {/* etaže */}
      {Array.from({ length: n + 1 }, (_, i) => <Box key={i} p={[0, i * FH, 0]} s={[2 * HW, 0.2, 2 * HD]} c={i === n ? '#5E5B56' : slab} />)}
      {Array.from({ length: n }, (_, i) => {
        const c = i * FH + FH / 2;
        return (
          <group key={i}>
            <Box p={[-HW + 0.1, c, 0]} s={[0.24, FH - 0.2, 2 * HD]} c={wall} /><Box p={[HW - 0.1, c, 0]} s={[0.24, FH - 0.2, 2 * HD]} c={wall} />
            {/* zadnji zid s otvorima: parapet, nadvoj, stubovi */}
            <Box p={[0, i * FH + 0.5, -HD + 0.1]} s={[2 * HW, 0.8, 0.24]} c={wall} /><Box p={[0, i * FH + FH - 0.32, -HD + 0.1]} s={[2 * HW, 0.44, 0.24]} c={wall} />
            {[-6, -3.35, 0, 3.35, 6].map((x) => <Box key={x} p={[x, c, -HD + 0.1]} s={[x === 0 ? 1.6 : 1.1, FH - 0.2, 0.24]} c={wall} />)}
            {[-4.65, -2.0, 2.0, 4.65].map((x) => <Box key={x} p={[x, i * FH + 1.65, -HD + 0.1]} s={[1.6, 1.5, 0.05]} c="#9fc4d8" o={0.35} shadow={false} rough={0.1} />)}
            <Box p={[-0.75, c, -1.6]} s={[0.14, FH - 0.2, 2 * HD - 3.4]} c="#ebe5da" /><Box p={[0.75, c, -1.6]} s={[0.14, FH - 0.2, 2 * HD - 3.4]} c="#ebe5da" />
            <Html position={[-HW - 0.5, i * FH + 0.1, HD]} zIndexRange={[4, 0]} center><span className="dr" style={{ pointerEvents: 'none' }}>{i === 0 ? 'Prizemlje' : `${i}. sprat`}</span></Html>
            {xs.flatMap((x, k) => [-1, 1].map((d) => {
              const rx = x + d * 1.35, ry = i * FH + 0.55, sx = x + 0.12, tx = x - 0.12, nx = rx - d * 0.72;
              return (
                <group key={`${k}${d}`}>
                  <Radiator p={[rx, ry, zb]} side={(-d) as 1 | -1} first={i === n - 2 && k === 1 && d === 1 && !near} trv={comp === 'radijator' || comp === 'trv'} />
                  <Pipe comp="polaz" c="s" r={0.032} v={0.35} pts={[[sx, ry + 0.26, zb + 0.16], [nx, ry + 0.26, zb + 0.1], [nx, ry + 0.26, zb]]} />
                  <Pipe comp="povrat" c="r" r={0.032} v={0.35} pts={[[nx, ry - 0.24, zb], [nx, ry - 0.24, zb + 0.1], [tx, ry - 0.24, zb + 0.16]]} />
                </group>);
            }))}
          </group>);
      })}
      {/* vertikale */}
      {xs.map((x) => <group key={x}>
        <Pipe comp="vertikala" c="s" r={0.055} v={0.55} pts={roof ? [[x + 0.12, dist, zb + 0.16], [x + 0.12, 0.8, zb + 0.16]] : [[x + 0.12, dist, zb + 0.16], [x + 0.12, (n - 1) * FH + 0.82, zb + 0.16]]} />
        <Pipe comp="vertikala" c="r" r={0.055} v={0.55} pts={roof ? [[x - 0.12, 0.3, zb + 0.16], [x - 0.12, dist + 0.25, zb + 0.16]] : [[x - 0.12, (n - 1) * FH + 0.3, zb + 0.16], [x - 0.12, dist - 0.25, zb + 0.16]]} />
      </group>)}
      {/* prostorija podstanice */}
      {roof && <><Box p={[0, top + 1.45, -HD + 0.3]} s={[7.4, 2.7, 0.2]} c="#bdb5a6" /><Box p={[-3.6, top + 1.45, -1.9]} s={[0.2, 2.7, 4.6]} c="#bdb5a6" /><Box p={[3.6, top + 1.45, -1.9]} s={[0.2, 2.7, 4.6]} c="#bdb5a6" /><Box p={[0, top + 2.85, -1.9]} s={[7.7, 0.16, 4.8]} c="#5E5B56" /></>}
      <Part comp="podstanica" p={[0, yR, z0]} label show={!near} up={roof ? 1.3 : 1.2}><mesh receiveShadow><boxGeometry args={[6.4, 0.08, 2.2]} /><M c="#4f5659" on={comp === 'podstanica'} /></mesh></Part>
      {/* izmjenjivač ili toplotna pumpa */}
      <Part comp="izmjenjivac" p={[-0.4, y, z0]} label={near} up={1.05}>
        {variant === 'IT' ? <>{Array.from({ length: 13 }, (_, i) => <mesh key={i} position={[(i - 6) * 0.055, 0, 0]} castShadow><boxGeometry args={[0.036, 1.25, 0.6]} /><M c={i % 2 ? '#d8795c' : '#6f9fcb'} on={comp === 'izmjenjivac'} metal={0.55} r={0.35} /></mesh>)}{[-0.42, 0.42].map((x) => <mesh key={x} position={[x, 0, 0]} castShadow><boxGeometry args={[0.08, 1.45, 0.74]} /><M c="#2f5f9c" on={comp === 'izmjenjivac'} /></mesh>)}</>
          : <mesh castShadow><boxGeometry args={[1.0, 1.4, 0.9]} /><M c="#dfe3e4" on={comp === 'izmjenjivac'} /></mesh>}
      </Part>
      {/* primar: ulaz u zgradu ispod terena, pa do podstanice */}
      {(() => {
        const xi = -HW - 0.55, e: P[] = roof ? [[-HW - 6, -1.1, 2.6], [xi, -1.1, 2.6], [xi, y + 0.45, 2.6], [xi, y + 0.45, z0 + 0.25]] : [[-HW - 6, -1.1, 2.6], [xi, -1.1, 2.6], [xi, y + 0.45, 2.6], [xi, y + 0.45, z0 + 0.25]];
        const e2 = e.map((p, i) => (i < 1 ? [p[0], p[1] - 0.35, p[2]] : i === 1 ? [p[0] + 0.3, p[1] - 0.35, p[2]] : [p[0] + 0.3, y - 0.45, p[2]]) as P).reverse();
        return <><Pipe comp="primar" prim c="s" r={0.085} v={1} pts={[...e, [-0.85, y + 0.45, z0 + 0.25]]} /><Pipe comp="primar" prim c="r" r={0.085} v={1} pts={[[-0.85, y - 0.45, z0 + 0.25], ...e2]} /></>;
      })()}
      {/* regulacioni ventil na povratu primara, mjerač toplote */}
      <Part comp="ventil" p={[-2.0, y - 0.45, z0 + 0.25]} label={near} up={-0.42}><mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[0.16, 0.05, 0.22, 16]} /><M c="#c9a14a" on={comp === 'ventil'} metal={0.7} r={0.35} /></mesh><mesh rotation-z={-Math.PI / 2} position={[0.2, 0, 0]}><cylinderGeometry args={[0.16, 0.05, 0.22, 16]} /><M c="#c9a14a" on={comp === 'ventil'} metal={0.7} r={0.35} /></mesh><mesh position={[0.1, 0.34, 0]} castShadow><boxGeometry args={[0.24, 0.32, 0.22]} /><M c="#d9dcdd" on={comp === 'ventil'} /></mesh></Part>
      <Part comp="mjerac" p={[-3.05, y - 0.45, z0 + 0.25]} label={near} up={0.45}><mesh castShadow><boxGeometry args={[0.36, 0.28, 0.3]} /><M c="#e8e4da" on={comp === 'mjerac'} /></mesh></Part>
      {/* sekundar: polaz s pumpom, povrat s ekspanzijom */}
      <Pipe comp="polaz" c="s" r={0.075} pts={[[0.05, y + 0.45, z0 - 0.15], [2.1, y + 0.45, z0 - 0.15], [2.1, dist, z0 - 0.15], [2.1, dist, zb + 0.16]]} />
      <Pipe comp="polaz" c="s" r={0.065} pts={[[2.1, dist, zb + 0.16], [xs[1] + 0.12, dist, zb + 0.16]]} /><Pipe comp="polaz" c="s" r={0.065} pts={[[2.1, dist, zb + 0.16], [xs[0] + 0.12, dist, zb + 0.16]]} />
      {(() => { const d = dist + (roof ? 0.25 : -0.25); return <><Pipe comp="povrat" c="r" r={0.065} pts={[[xs[1] - 0.12, d, zb + 0.16], [1.6, d, zb + 0.16]]} /><Pipe comp="povrat" c="r" r={0.065} pts={[[xs[0] - 0.12, d, zb + 0.16], [1.6, d, zb + 0.16]]} /><Pipe comp="povrat" c="r" r={0.075} pts={[[1.6, d, zb + 0.16], [1.6, d, z0 - 0.15], [1.6, y - 0.45, z0 - 0.15], [0.05, y - 0.45, z0 - 0.15]]} /></>; })()}
      <Part comp="pumpa" p={[1.15, y + 0.45, z0 - 0.15]} label={near} up={0.55}><mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.2, 0.2, 0.26, 22]} /><M c="#2f8f5b" on={comp === 'pumpa'} /></mesh><mesh rotation-x={Math.PI / 2} position={[0, 0, 0.26]}><cylinderGeometry args={[0.13, 0.13, 0.3, 18]} /><M c="#24282a" on={comp === 'pumpa'} /></mesh></Part>
      <Part comp="ekspanzija" p={[2.75, y - 0.5, z0]} label={near} up={0.75}><mesh castShadow><cylinderGeometry args={[0.36, 0.36, 0.75, 24]} /><M c="#b5372c" on={comp === 'ekspanzija'} /></mesh><mesh position={[0, 0.37, 0]}><sphereGeometry args={[0.36, 24, 12, 0, 7, 0, 1.57]} /><M c="#b5372c" on={comp === 'ekspanzija'} /></mesh></Part>
    </group>
  );
}
