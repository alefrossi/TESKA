import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const flowTime = { value: 0 };
export const SUP = '#FF6A3D', RET = '#4AA8FF';
/** Cijev s pulsom: aTau je vrijeme putovanja vode [s], pa puls ide brzinom iz hidrauličkog proračuna (× faktor prikaza). */
export function flowMat(color: string, freq: number, dir: 1 | -1) {
  return new THREE.ShaderMaterial({
    uniforms: { uT: flowTime, uC: { value: new THREE.Color(color) }, uF: { value: freq }, uD: { value: dir }, uHi: { value: 0 }, uDim: { value: 1 } }, toneMapped: false, transparent: true,
    vertexShader: `attribute float aTau; varying float vT; varying vec3 vN; varying vec3 vV; void main(){ vT=aTau; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`,
    fragmentShader: `uniform float uT,uF,uD,uHi,uDim; uniform vec3 uC; varying float vT; varying vec3 vN; varying vec3 vV;
      void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.6); float l=.5+.35*f+.3*max(dot(normalize(vN),normalize(vec3(.3,.8,.5))),0.);
      float ph=fract(uD*vT*uF-uT*uF); float s=pow(ph,5.)*smoothstep(1.,.93,ph); vec3 c=uC*l*.82; c+=uC*s*(1.1+1.2*(1.-f)); c=mix(c,vec3(1.15),uHi*(.35+.4*f)); gl_FragColor=vec4(c,uDim);
      #include <colorspace_fragment>
      }`,
  });
}
/** Cijev kroz zadate tačke od cilindara i kuglastih koljena; tau raste s dužinom. */
export function pipeGeo(pts: THREE.Vector3[], r: number, v = 1, t0 = 0, seg = 10) {
  const g: THREE.BufferGeometry[] = [], up = new THREE.Vector3(0, 1, 0); let t = t0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = b.clone().sub(a), L = d.length(); if (L < 1e-4) continue;
    const c = new THREE.CylinderGeometry(r, r, L, seg, Math.max(1, Math.ceil(L / 2)), true), p = c.attributes.position, tau = new Float32Array(p.count);
    for (let k = 0; k < p.count; k++) tau[k] = t + (p.getY(k) + L / 2) / v;
    c.setAttribute('aTau', new THREE.BufferAttribute(tau, 1));
    c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())); c.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); g.push(c); t += L / v;
    if (i < pts.length - 1) { const s = new THREE.SphereGeometry(r, seg, 6); s.setAttribute('aTau', new THREE.BufferAttribute(new Float32Array(s.attributes.position.count).fill(t), 1)); s.translate(b.x, b.y, b.z); g.push(s); }
  }
  return mergeGeometries(g)!;
}
