import { ReactNode, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ListChecks, X } from 'lucide-react';
import { FLOOR_H, GEO, KEY, STATIONS, drape, ground, keyOf, stName } from '../engine/geo';
import { piezo } from '../engine/network';
import { specLoad } from '../engine/consum';
import { ROUTE_NAME, RouteId, routeOf, useApp, useNet } from '../store';
import { MODS } from '../data/modules';
import { COMPONENTS } from '../data/components';
import { OTHER } from '../scene/City';
import { PIPES } from '../engine/tables';
import { floorsOf } from '../scene/Section';
import { pct, statusOf } from '../academy/progress';
import { openModule, goPage } from './Shell';
import { PiezoChart } from './Charts';
import { Btn, Check, Dot, Frame, Mark, Row, Seg, TrustKey, n0, n1, n2, pathOf, ticks } from './kit';

const Icon = ({ d }: { d: string }) => <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round"><path d={d} /></svg>;
const Ico = ({ n, d, on, go }: { n: string; d: string; on?: boolean; go: () => void }) => <button title={n} aria-label={n} aria-pressed={!!on} onClick={go} className={`el-ico ${on ? 'is-on' : ''}`}><Icon d={d} /></button>;
const Sep = () => <i className="w-px bg-[#4B5155] my-2 mx-[3px] flex-none" />;

// ---------------- naslov i 12 tačaka ----------------
export function Title() {
  const p = useApp((s) => s.p), sel = useApp((s) => s.sel), { net } = useNet();
  if (sel && matchMedia('(max-width: 820px)').matches) return null;
  return (<>
    <div className="absolute left-0 top-0 w-[640px] h-[210px] max-w-full pointer-events-none z-[9]" style={{ background: 'radial-gradient(ellipse at 0 0, rgba(27,30,32,.82), rgba(27,30,32,0) 70%)' }} />
    <div className="absolute left-5 top-4 z-10 pointer-events-none max-w-[380px] max-[820px]:left-3 max-[820px]:top-3 max-[820px]:max-w-[230px]" style={{ textShadow: '0 0 10px #1b1e20' }}>
      <h1 className="text-s4 font-semibold max-[820px]:text-[20px] max-[820px]:leading-6">Sistemi daljinskog grijanja</h1>
      <p className="text-ink mt-0.5">Projektni zadatak 2026/2027, naselje Breka</p>
      <p className="text-[#c3c9cc] mt-2 max-[820px]:hidden">{STATIONS.length} podstanica, {n0(net.Q)} kW, trasa {n0(net.len)} m. Tvoja podstanica: {stName(p.station)}, {n0(p.kw[p.station])} kW.</p>
    </div></>);
}
export function Points() {
  const p = useApp((s) => s.p), open = useApp((s) => s.points), sel = useApp((s) => s.sel), next = MODS.find((m) => statusOf(p, m.id) !== 'gotovo')!;
  const done = MODS.filter((m) => statusOf(p, m.id) === 'gotovo').length;
  if (sel) return null;
  const list = (
    <div className="bg-panel border border-line2 w-[268px] max-[820px]:w-full flex flex-col max-h-full">
      <div className="px-3.5 pt-3 pb-3 border-b border-line2"><div className="flex items-baseline"><h2 className="font-semibold text-[16px] flex-1">12 tačaka</h2><span className="text-ink-2">{done} završeno, {12 - done} ostaje</span></div>
        <Btn v="amber" className="w-full mt-2.5" onClick={() => openModule(next.id)}>Nastavi gdje si stala<ArrowRight size={14} /></Btn></div>
      <div className="overflow-y-auto min-h-0">{MODS.map((m) => { const s = statusOf(p, m.id); return (
        <button key={m.id} onClick={() => openModule(m.id)} className="w-full flex items-center gap-2.5 min-h-[31px] max-[820px]:min-h-[42px] px-3.5 text-left hover:bg-hover"><span className={`w-[18px] text-right ${s === 'u toku' ? 'text-amber' : 'text-ink-3'}`}>{m.id}</span><span className="flex-1 truncate">{m.kratko}</span>{s === 'gotovo' ? <Mark ok /> : s === 'u toku' ? <b className="text-amber font-semibold">{n0(pct(p, m.id) * 100)} %</b> : m.opc ? <span className="text-s1 text-ink-3">opciono</span> : null}</button>); })}</div>
    </div>);
  return <>
    <div className="absolute right-4 top-4 z-10 flex max-[820px]:hidden" style={{ maxHeight: 'calc(100% - 96px)' }}>{list}</div>
    <button aria-expanded={open} onClick={() => useApp.getState().set({ points: !open })} className="min-[821px]:hidden absolute right-3 top-3 z-20 bg-panel border border-line2 min-h-[44px] px-3 flex items-center gap-2 font-semibold"><ListChecks size={17} className="text-amber" />{done}/12</button>
    {open && <div className="min-[821px]:hidden absolute inset-x-3 top-[64px] bottom-[70px] z-20 flex flex-col">{list}</div>}
  </>;
}

// ---------------- traka komandi ----------------
export function Dock() {
  const { view, profile, edit, measure, p } = useApp(), { set, proj } = useApp.getState(), v = (o: Partial<typeof view>) => set({ view: { ...view, ...o } });
  const full = view.zgrade && view.teren && view.mreza, only = (k: 'zgrade' | 'teren' | 'mreza') => view[k] && !(['zgrade', 'teren', 'mreza'] as const).some((x) => x !== k && view[x]);
  const solo = (k: 'zgrade' | 'teren' | 'mreza') => v(only(k) ? { zgrade: true, teren: true, mreza: true } : { zgrade: k === 'zgrade', teren: k === 'teren', mreza: k === 'mreza' });
  const [more, setMore] = useState(false);
  return (
    <div className={`absolute bottom-3 left-3 z-20 flex flex-col items-center gap-1.5 pointer-events-none ${useApp.getState().sel ? 'right-[344px] max-[820px]:hidden' : 'right-3'}`}>
      {edit && <div className="el-bar pointer-events-auto items-center flex-wrap px-3 py-2 gap-x-4 gap-y-2 max-w-[760px]"><span className="flex-1 min-w-[220px]">Povuci žutu tačku da pomjeriš trasu, a sivu da dodaš prelom. Dvoklik briše prelom. Proračun se mijenja odmah.</span>{p.route === 'moja' && <Btn onClick={() => proj({ route: 'nasa', custom: null })}>Odbaci korekciju</Btn>}<Btn v="amber" onClick={() => set({ edit: false })}>Gotovo</Btn></div>}
      {measure && <MeasureBar />}
      {(more || p.route === 'moja') && !edit && !measure && <div className="el-bar pointer-events-auto items-center px-2 py-1.5 gap-2"><span className="text-ink-2 pl-1 max-[600px]:hidden">Trasa</span><Seg<RouteId> label="Trasa" value={p.route} onChange={(r) => proj({ route: r })} options={[{ v: 'nasa', l: ROUTE_NAME.nasa }, { v: 'prof', l: ROUTE_NAME.prof }, ...(p.custom ? [{ v: 'moja' as RouteId, l: ROUTE_NAME.moja }] : [])]} /></div>}
      <div role="toolbar" aria-label="Prikaz modela" className="el-bar pointer-events-auto overflow-x-auto">
        <Ico n="Kompletan model" on={full} go={() => v({ zgrade: true, teren: true, mreza: true })} d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9" />
        <Ico n="Samo zgrade" on={only('zgrade')} go={() => solo('zgrade')} d="M5 20V8h6v12M11 20V4h8v16M2 20h20M14 8h2M14 12h2M8 12h.1M8 16h.1" />
        <Ico n="Samo teren" on={only('teren')} go={() => solo('teren')} d="M2 19l7-11 4 6 3-4 6 9zM6 19c2-3 5-3 7 0" />
        <Ico n="Samo toplovodna mreža" on={only('mreza')} go={() => solo('mreza')} d="M3 9h7V4M3 14h12v6M10 9h11M15 14h6" /><Sep />
        <Ico n="Boja po nadmorskoj visini" on={view.boja === 'visina'} go={() => v({ boja: view.boja === 'visina' ? 'model' : 'visina', teren: true })} d="M4 20h16M6 20v-5h3v5M11 20V10h3v10M16 20V5h3v15" />
        <Ico n="Boja po nagibu terena" on={view.boja === 'nagib'} go={() => v({ boja: view.boja === 'nagib' ? 'model' : 'nagib', teren: true })} d="M3 19h18L21 6zM11 19c0-2-.5-3.500-1.500-4.800" />
        <Ico n="Izohipse, 5 i 25 m" on={view.izo} go={() => v({ izo: !view.izo })} d="M12 4c6 0 9 4 9 8s-4 8-9 8-9-3-9-8 3-8 9-8zM12 8c3 0 5 2 5 4s-2 4-5 4-5-1-5-4 2-4 5-4z" />
        <Ico n="Oznake podstanica" on={view.naljepnice} go={() => v({ naljepnice: !view.naljepnice })} d="M4 5h16v9h-9l-4 5v-5H4zM8 9.500h8" /><Sep />
        <Ico n="Trase" on={more} go={() => setMore(!more)} d="M4 19a2 2 0 1 0 .1 0M20 5a2 2 0 1 0 .1 0M6 19h8a3 3 0 0 0 0-7h-4a3 3 0 0 1 0-6h8" />
        <Ico n="Uredi trasu" on={edit} go={() => { set({ edit: !edit, measure: null, profile: false, sel: null, view: { ...view, mreza: true, teren: true } }); }} d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />
        <Ico n="Uzdužni profil i piezometar" on={profile} go={() => set({ profile: !profile, edit: false, measure: null })} d="M3 4v16h18M3 16c4-6 6-1 9-4s4-4 9-3M6 7h15" />
        <Ico n="Izmjeri udaljenost" on={!!measure} go={() => set({ measure: measure ? null : [], edit: false, profile: false, sel: null })} d="M3 15L15 3l6 6L9 21zM7 11l2 2M10 8l3 3M13 5l2 2" /><Sep />
        <Ico n="Početni pogled" go={() => { useApp.getState().select(null); set({ fly: { t: 'home', n: Date.now() } }); }} d="M4 11l8-7 8 7M6 9.500V20h12V9.500" />
        <Ico n="Pogled odozgo" go={() => set({ fly: { t: 'top', n: Date.now() } })} d="M4 5h16v14H4zM9 5v14M4 12h16" />
      </div>
    </div>);
}
function MeasureBar() {
  const m = useApp((s) => s.measure)!, d = m.length === 2 ? drape(m) : null, a = m[0], b = m[1];
  return <div className="el-bar pointer-events-auto items-center px-3 min-h-[40px] gap-4 flex-wrap">{!d ? <span>{m.length ? 'Klikni drugu tačku na terenu.' : 'Klikni prvu tačku na terenu.'}</span> : <>
    <span><span className="text-ink-2">Horizontalno</span> <b>{n1(d.L2)} m</b></span><span><span className="text-ink-2">Prostorno, prava linija</span> <b>{n1(Math.hypot(d.L2, ground(...b) - ground(...a)))} m</b></span><span><span className="text-ink-2">Po terenu</span> <b>{n1(d.L3)} m</b></span><span><span className="text-ink-2">Δz</span> <b>{n1(ground(...b) - ground(...a))} m</b></span></>}</div>;
}
export function Legend() {
  const b = useApp((s) => s.view.boja), page = useApp((s) => s.module), sel = useApp((s) => s.sel), prof = useApp((s) => s.profile); if (prof || (sel && b === 'model')) return null;
  return <div className="absolute left-5 bottom-4 z-10 text-s1 text-ink pointer-events-none max-[1180px]:hidden" style={{ textShadow: '0 0 4px #1b1e20, 0 0 8px #1b1e20, 0 0 12px #1b1e20' }}>
    {b !== 'model' && <div className="mb-2 w-[200px]"><div className="h-[8px]" style={{ background: b === 'visina' ? 'linear-gradient(90deg,#1a333d,#2e6b6b 25%,#9e9e6b 50%,#d18047 75%,#ede0d1)' : 'linear-gradient(90deg,#336b5c 10%,#dbb34d 50%,#c73829)' }} /><div className="flex justify-between"><span>{b === 'visina' ? '560' : '0'}</span><span>{b === 'visina' ? '730 m n. v.' : '55 % nagib'}</span></div></div>}
    {page === 1 && <div className="mb-1">Boja zgrada: W/m² za usvojene snage</div>}
    <div className="flex gap-3"><span className="flex items-center gap-1.5"><i className="w-[16px] h-[3px] bg-supply" />razvod</span><span className="flex items-center gap-1.5"><i className="w-[16px] h-[3px] bg-ret" />povrat</span></div>
    <div className="mt-1">Teren EU-DEM 25 m, zgrade © OpenStreetMap</div></div>;
}

// ---------------- inspektor ----------------
const Panel = ({ kind, title, sub, children }: { kind: string; title: string; sub?: string; children: ReactNode }) => (
  <aside className="absolute right-0 top-0 bottom-0 w-[332px] z-20 bg-panel border-l border-line2 flex flex-col max-[820px]:w-full max-[820px]:top-auto max-[820px]:max-h-[52%] max-[820px]:border-l-0 max-[820px]:border-t">
    <header className="flex items-start pl-4 pr-1 pt-3 pb-2 flex-none"><div className="flex-1 min-w-0"><div className="text-s1 text-ink-2">{kind}</div><h2 className="text-s3 font-semibold leading-tight">{title}</h2>{sub && <div className="text-ink-2 mt-0.5">{sub}</div>}</div><button aria-label="Zatvori" onClick={() => useApp.getState().select(null)} className="w-[40px] h-[40px] grid place-items-center text-ink-3 hover:text-ink"><X size={16} /></button></header>
    <div className="overflow-y-auto min-h-0 px-4 pb-5">{children}</div>
  </aside>);
export function Inspector() {
  const sel = useApp((s) => s.sel), p = useApp((s) => s.p), { net, i } = useNet(), { select, set, proj, openSection } = useApp.getState();
  if (!sel) return null;
  if (sel.k === 'zgrada') {
    const b = KEY.find((k) => k.id === sel.id)!, kw = b.st.reduce((s, k) => s + p.kw[k], 0), q = specLoad(kw, b.net);
    return <Panel kind="Stambena zgrada" title={b.name} sub={b.st.includes(p.station) ? 'Tvoja podstanica je u ovoj zgradi.' : undefined}>
      <Btn v="amber" className="w-full mb-3" onClick={() => openSection(b.id)}>Otvori tehnički presjek<ArrowRight size={14} /></Btn>
      <Row k="Toplotna snaga" v={n0(kw)} u="kW" t="zadatak" /><Row k="Grijana površina" v={n0(b.net)} u="m²" t="procjena" /><Row k="Specifično opterećenje" v={n1(q)} u="W/m²" t="model" />
      <Row k="Broj etaža (prosjek)" v={n1(b.floors)} u="" t="procjena" /><Row k="Površina osnove" v={n0(b.bruto)} u="m²" t="gis" /><Row k="Kota dna" v={n1(b.base)} u="m n. v." t="gis" /><Row k="Kota vrha" v={n1(b.top)} u="m n. v." t="procjena" /><Row k="Pad terena uz zgradu" v={n1(b.zMax - b.base)} u="m" t="gis" />
      <div className="mt-3 mb-3"><TrustKey only={['zadatak', 'gis', 'procjena', 'model']} /></div>
      <h3 className="font-semibold mb-1">Podstanice</h3>{b.st.map((k) => <button key={k} onClick={() => select({ k: 'podstanica', id: k })} className="w-full flex min-h-[34px] items-center border-t border-line hover:bg-hover text-left"><span className="flex-1">{stName(k)}</span><b className="font-semibold">{n0(p.kw[k])} kW</b><ArrowRight size={13} className="ml-2 text-ink-3" /></button>)}
      <p className="text-ink-3 text-s1 mt-3">Visina je približna: etaže × {n1(FLOOR_H)} m + 1 m. Fasada i krov nisu modelirani jer za njih nema podatka.</p></Panel>;
  }
  if (sel.k === 'objekat') { const o = OTHER[sel.id]; return <Panel kind="Okolni objekat" title={o.name || 'Objekat bez adrese'} sub="Nije priključen u projektnom zadatku."><Row k="Oznaka u OSM-u" v={o.id} t="gis" /><Row k="Broj etaža" v={o.floors} t={o.lev ? 'gis' : 'procjena'} /><Row k="Kota dna" v={n1(o.base)} u="m n. v." t="gis" /><Row k="Kota vrha" v={n1(o.base + o.h)} u="m n. v." t="procjena" /><p className="text-ink-2 mt-3">{o.lev ? 'Broj etaža je upisan u OpenStreetMap.' : 'Približno modelirano: broj etaža nije dostupan.'}</p></Panel>; }
  if (sel.k === 'tc') return <Panel kind="Izvor toplote" title="Toplotna centrala" sub="Predviđena pozicija iz projektnog zadatka. Objekat je shematski.">
    <Row k="Snaga mreže" v={n0(net.Q)} u="kW" t="model" /><Row k="Protok pumpe" v={n1(net.V)} u="m³/h" t="model" /><Row k="Potrebni Δp pumpe" v={n0(net.dpPump)} u="kPa" t="model" /><Row k="Napor pumpe" v={n1(net.H)} u="m" t="model" /><Row k="Kota centrale" v={n1(net.zTC)} u="m n. v." t="gis" /><Row k="Statički pritisak" v={n0(net.pStat)} u="kPa" t="model" />
    <h3 className="font-semibold mt-4 mb-1">Od čega je Δp pumpe</h3><Row k={`Do kritičnog potrošača, ${net.crit}`} v={n0(net.dpCrit)} u="kPa" /><Row k="Podstanica" v="100" u="kPa" t="zadatak" /><Row k="Rezerva u centrali" v="100" u="kPa" t="zadatak" />
    <p className="mt-3">Visinska razlika od {n0(net.zTop - net.zTC)} m nije u ovom zbiru. Krug je zatvoren, pa je pokriva statički pritisak, a ne pumpa.</p>
    <div className="flex gap-2 mt-4 flex-wrap"><Btn onClick={() => openModule(3)}>Tačka 3: pumpa</Btn><Btn onClick={() => openModule(4)}>Tačka 4: regulacija</Btn><Btn onClick={() => set({ profile: true, sel: null })}>Piezometar</Btn></div></Panel>;
  if (sel.k === 'podstanica') {
    const k = sel.id, s = net.byTo[k], b = keyOf(k), st = GEO.stations[k], own = net.dpPump - 100 - s.dpTo;
    return <Panel kind="Toplotna podstanica" title={stName(k)} sub={k === p.station ? 'Tvoja podstanica' : undefined}>
      <Btn v="amber" className="w-full mb-3" onClick={() => openSection(b.id)}>Pogledaj je u presjeku<ArrowRight size={14} /></Btn>
      <Row k="Snaga" v={n0(p.kw[k])} u="kW" t={p.kw[k] === st.kw ? 'zadatak' : 'unos'} /><Row k="Protok primara, nominalno" v={n2(s.f.m)} u="kg/s" t="model" /><Row k="Pad pritiska od centrale" v={n0(s.dpTo)} u="kPa" t="model" /><Row k="Raspoloživi Δp" v={n0(own)} u="kPa" t="model" /><Row k="Udaljenost po trasi" v={n0(net.path(k).reduce((a, q) => a + q.L, 0))} u="m" t="model" /><Row k="Kota terena" v={n1(ground(st.x, st.y))} u="m n. v." t="gis" />
      <div className="mt-3"><Check ok={own >= 99.9}>Zahtjev od 100 kPa {own >= 99.9 ? 'je ispunjen' : 'nije ispunjen'}. {own > 130 && `Višak od ${n0(own - 100)} kPa prigušuje regulator diferencijalnog pritiska.`}{k === net.crit && 'Ovo je kritični potrošač.'}</Check></div>
      <div className="flex gap-2 mt-3 flex-wrap"><Btn onClick={() => openModule(k === p.station ? 1 : 6)}>{k === p.station ? 'Modul 01: izbor izmjenjivača' : 'Tačka 6: proračun'}</Btn><Btn onClick={() => set({ profile: true })}>Uzdužni profil</Btn></div></Panel>;
  }
  const s = net.segs.find((q) => q.id === sel.id); if (!s) return null;
  const path = net.path(s.to);
  return <Panel kind={`Dionica, trasa ${ROUTE_NAME[p.route]}`} title={`DN ${s.dn} / ${n0(s.Q)} kW, L=${n0(s.L)} m`} sub={`${s.from === 'TC' ? 'TC' : s.from} → ${s.station ? stName(s.to) : s.to}`}>
    <div className="mb-3"><Check ok={s.verdict.ok}>{n0(s.f.R)} Pa/m, {n2(s.f.v)} m/s: {s.verdict.text}.</Check></div>
    <label className="flex items-center gap-2 mb-2"><span className="flex-1 text-ink-2">Prečnik</span><select className="el-select" value={s.auto ? 'auto' : s.dn} onChange={(e) => { const d = { ...p.dn }; if (e.target.value === 'auto') delete d[s.id]; else d[s.id] = +e.target.value; proj({ dn: d }); }}><option value="auto">Automatski ({s.auto ? `DN ${s.dn}` : 'prijedlog'})</option>{PIPES.filter((x) => x.dn <= 300).map((x) => <option key={x.dn} value={x.dn}>DN {x.dn}</option>)}</select></label>
    <Row k="Stvarna dužina cijevi" v={n1(s.L)} u="m" t="model" /><Row k="Horizontalna projekcija" v={n1(s.L2)} u="m" t="model" /><Row k="Visinska razlika" v={n1(s.dz)} u="m" t="gis" /><Row k="Kote početka i kraja" v={`${n1(s.pts[0].z)} / ${n1(s.pts[s.pts.length - 1].z)}`} u="m" t="gis" />
    <Row k="Vanjski × zid, čelik" v={`${n1(s.f.p.dOut)} × ${n1(s.f.p.s)}`} u="mm" t="zadatak" /><Row k="Maseni protok" v={n2(s.f.m)} u="kg/s" t="model" /><Row k="Zapreminski protok" v={n1(s.f.V)} u="m³/h" t="model" /><Row k="Reynoldsov broj" v={n0(s.f.Re)} u="" t="model" /><Row k="Koeficijent trenja" v={s.f.lambda.toFixed(4).replace('.', ',')} u="" t="model" />
    <Row k="Linijski pad, razvod + povrat" v={n1(s.dpLin)} u="kPa" t="model" /><Row k={`Lokalni pad, ${n0(i.loc * 100)} % ukupnog`} v={n1(s.dpLoc)} u="kPa" t="procjena" /><Row k="Ukupno od centrale" v={n0(s.dpTo)} u="kPa" t="model" /><Row k="Razvod / povrat" v={`${n0(p.tP)} / ${n0(p.tR)}`} u="°C" t="zadatak" /><Row k={`Gubici toplote, ${p.ds}`} v={`${n1(s.q)} W/m, ${n2(s.loss)}`} u="kW" t="model" />
    <p className="text-ink-2 mt-3">Do kraja ove dionice prolaziš kroz {path.length} {path.length === 1 ? 'dionicu' : path.length < 5 ? 'dionice' : 'dionica'}. Pad pritiska je računat na 2L.</p>
    <div className="flex gap-2 mt-3 flex-wrap"><Btn onClick={() => openModule(2)}>Tačka 2: DN</Btn><Btn onClick={() => openModule(3)}>Tačka 3: pad pritiska</Btn></div></Panel>;
}

// ---------------- uzdužni profil ----------------
export function Profile() {
  const sel = useApp((s) => s.sel), part = useApp((s) => s.part), { net, i } = useNet(), { set, proj } = useApp.getState(), auto = useApp((s) => s.p.pStat === null), st = sel?.k === 'podstanica' ? sel.id : net.crit;
  const d = useMemo(() => piezo(net, i, st, part), [net, i, st, part]);
  const topOk = net.pStat >= net.pStatMin - 0.5, lowOk = net.pMaxSup <= 1600;
  return (
    <section aria-label="Uzdužni profil i piezometar" className={`absolute left-0 bottom-0 z-20 bg-panel border-t border-line2 min-[1001px]:h-[318px] max-[1000px]:h-[45%] max-[1000px]:overflow-y-auto ${sel ? 'right-[332px] max-[820px]:right-0' : 'right-0'}`}>
      <header className="flex items-center gap-x-4 gap-y-1 flex-wrap px-4 py-2 border-b border-line"><b className="font-semibold text-[16px]">Od centrale do: {stName(st)}</b><span className="text-ink-2">{st === net.crit ? 'kritični potrošač' : `kritični je ${stName(net.crit)}`}</span><span className="flex-1" />
        <div className="w-[190px]"><Seg label="Protok" value={String(part)} onChange={(v) => set({ part: v === '1' ? 1 : 0.25 })} options={[{ v: '1', l: '100 %' }, { v: '0.25', l: '25 % protoka' }]} /></div>
        <label className="flex items-center gap-2 text-ink-2">Statički pritisak u TC<input aria-label="Statički pritisak" type="number" step={50} className="el-num w-[70px]" value={net.pStat} onChange={(e) => { const v = +e.target.value; if (v > 0) proj({ pStat: v }); }} />kPa</label>{!auto && <Btn v="ghost" onClick={() => proj({ pStat: null })}>Automatski</Btn>}
        <button aria-label="Zatvori profil" onClick={() => set({ profile: false })} className="w-[36px] h-[36px] grid place-items-center text-ink-3 hover:text-ink"><X size={16} /></button></header>
      <div className="flex max-[1000px]:block"><div className="flex-1 min-w-0 px-2 pt-1"><PiezoChart net={net} i={i} st={st} part={part} /></div>
        <div className="w-[300px] max-[1000px]:w-full px-4 py-2 border-l border-line max-[1000px]:border-l-0"><Row k={`Δp pumpe na ${n0(part * 100)} %`} v={n0(d.dpPump)} u="kPa" /><Row k="Najviša tačka primara" v={`${n0(net.zTop)} (${net.zTopAt})`} u="m n. v." /><Row k="Najmanji statički pritisak" v={n0(net.pStatMin)} u="kPa" /><Check ok={topOk}>{topOk ? 'Najviša tačka ima dovoljan pritisak.' : 'Statički pritisak je prenizak za najvišu tačku.'}</Check><Check ok={lowOk}>Najveći pritisak je {n0(net.pMaxSup)} kPa{lowOk ? ', ispod PN 16.' : ', iznad PN 16.'}</Check></div></div>
    </section>);
}

// ---------------- presjek zgrade ----------------
export function SectionUI() {
  const id = useApp((s) => s.section)!, comp = useApp((s) => s.comp), p = useApp((s) => s.p), b = KEY.find((k) => k.id === id)!, { openSection, set, proj, select } = useApp.getState();
  const c = comp ? COMPONENTS[comp] : null, st = b.st.includes(p.station) ? p.station : b.st[0], kw = p.kw[st], m = p.m1;
  const vals: Partial<Record<string, [string, string, string][]>> = { izmjenjivac: [['Snaga', n0(kw), 'kW'], ['Primar', `${n0(p.tP)} / ${n0(m.tP2)}`, '°C'], ['Sekundar', `${n0(m.tS2)} / ${n0(m.tS1)}`, '°C']], primar: [['Protok, nominalno', n2(kw / 4.192 / (p.tP - p.tR)), 'kg/s']], polaz: [['Temperatura', n0(m.tS2), '°C'], ['Protok', n2(kw / 4.186 / (m.tS2 - m.tS1)), 'kg/s']], povrat: [['Temperatura', n0(m.tS1), '°C']] };
  return <>
    <div className="absolute left-5 top-4 z-10 max-w-[230px] max-[820px]:left-3 max-[820px]:top-3" style={{ textShadow: '0 0 10px #1b1e20' }}>
      <Btn onClick={() => { openSection(null); select(null); }} className="bg-panel"><ArrowLeft size={14} />Nazad u naselje</Btn>
      <h1 className="text-[22px] leading-7 font-semibold mt-3">{b.name}</h1><p className="text-[#c3c9cc] max-[820px]:hidden">Presjek jednog ulaza, {floorsOf(id)} etaža. Spratnost je iz projektne tabele, a raspored prostorija i opreme je shematski.</p></div>
    <div className="absolute left-5 bottom-4 z-10 w-[300px] max-[820px]:left-3 max-[820px]:bottom-auto max-[820px]:top-[92px] max-[820px]:w-[210px]"><Seg label="Položaj podstanice" value={p.roof ? 'k' : 'p'} onChange={(v) => proj({ roof: v === 'k' })} options={[{ v: 'k', l: 'Na krovu' }, { v: 'p', l: 'U podrumu' }]} /><p className="text-s1 text-[#c3c9cc] mt-1.5 max-[820px]:hidden" style={{ textShadow: '0 0 6px #1b1e20' }}>Zadatak mijenja postojeće krovne kotlove, pa je krov početna varijanta. Izbor mijenja najvišu tačku primara i statički pritisak.</p></div>
    <aside className="absolute right-0 top-0 bottom-0 w-[320px] z-20 bg-panel border-l border-line2 flex flex-col max-[820px]:w-full max-[820px]:top-auto max-[820px]:max-h-[46%] max-[820px]:border-l-0 max-[820px]:border-t">
      {c && comp ? <div className="overflow-y-auto px-4 pt-3 pb-5"><div className="flex items-start"><h2 className="text-s3 font-semibold flex-1">{c.name}</h2><button aria-label="Svi dijelovi" onClick={() => set({ comp: null })} className="w-[36px] h-[36px] -mt-1 -mr-2 grid place-items-center text-ink-3 hover:text-ink"><X size={16} /></button></div><p className="mt-2 text-[15px] leading-[22px]">{c.what}</p><div className="mt-3">{vals[comp]?.map(([k, v, u]) => <Row key={k} k={k} v={v} u={u} />)}</div><h3 className="font-semibold mt-4">U projektnom zadatku</h3><p className="mt-1 text-[15px] leading-[22px]">{c.task}</p>{c.mod && <Btn className="mt-4" onClick={() => openModule(c.mod!)}>Otvori tačku {c.mod}<ArrowRight size={14} /></Btn>}</div>
        : <div className="overflow-y-auto py-3"><h2 className="text-s3 font-semibold px-4 mb-1">Dijelovi sistema</h2><p className="text-ink-2 px-4 mb-2">Klikni dio u presjeku ili na listi.</p>{Object.entries(COMPONENTS).map(([k, x]) => <button key={k} onClick={() => set({ comp: k as typeof comp })} className="w-full px-4 min-h-[36px] flex items-center text-left border-t border-line hover:bg-hover"><span className="flex-1">{x.name}</span>{x.mod && <span className="text-s1 text-ink-3">tačka {x.mod}</span>}</button>)}</div>}
    </aside></>;
}
export { goPage, routeOf, Dot };
