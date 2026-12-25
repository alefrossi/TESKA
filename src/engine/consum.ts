import { DESIGN } from './tables';
/** Faktor neto/bruto s predavanja 10. */
export const F_NET = 0.75;
export const netArea = (floorArea: number, floors: number, f = F_NET) => floorArea * floors * f;
/** specifično opterećenje [W/m²] */
export const specLoad = (kW: number, net: number) => (kW * 1000) / net;
/** Nominalno opterećenje koje slijedi iz mjerene godišnje potrošnje: q = e·(ti − tok)/G.
 *  G24 su stepen-sati cijele sezone (neprekidan rad), Gop samo u satima grijanja (noćni prekid). */
export function loadFromEnergy(e: number, G24: number, Gop: number) { const n = e * 1000 * (DESIGN.ti - DESIGN.tok); return { cont: n / G24, peak: n / Gop }; }
export const STEPS_KW = [50, 75, 100, 125, 150, 175, 200, 225, 250, 275, 300, 325, 350, 375, 400, 425, 450, 475, 500, 525, 550, 575, 600, 650, 700, 750, 800, 850, 900];
export const roundUp = (kW: number) => STEPS_KW.find((x) => x >= kW - 1e-6) ?? Math.ceil(kW / 50) * 50;
