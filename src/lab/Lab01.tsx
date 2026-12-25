import type { ReactNode } from 'react';
import { Layers, Square } from 'lucide-react';
import { Lab1, Lab1Res, lab1, lab1Defaults } from '../engine/lab1';
import { ELEMS, ELEM_NAME, TYPES, TypeId, envDefaults, layersOf, windowProfile } from '../engine/envelope';
import { loadFromEnergy } from '../engine/consum';
import { stName } from '../engine/geo';
import { useApp } from '../store';
import { Btn, Check, H, Row, Seg, Slider, n0, n1, n2 } from '../ui/kit';
import { Bars, Plot } from './Plot';
import { ELEM_C, Q_MAX, RANGE, Scene01, VIEWS, X_MM, poseOf } from './Scene01';
import { ASSUME, HOW, PARAM, PROF, STEPS, calcs, chain } from './content01';
import { Ctx, Def, MISSING } from './def';
import { Ico, change } from './Shell';
import { useLab } from './state';

type C = Ctx<Lab1, Lab1Res>;
function Chart({ p, i, r, c, st, before: bf }: C & { c: string; st: number | null; before: C | null }) {
  const l = useLab(), before = bf?.r ?? null, show = l.change && before && l.change.key !== 'tok' ? before : null;
  const H1 = r.env.H / 1000, yMax = Math.max(r.b.kw, r.env.QN * 1.12, before ? before.env.QN : 0) * 1.06, line = (h: number, ti: number) => Array.from({ length: 41 }, (_, k) => { const x = -20 + k; return [x, Math.max(0, h * (ti - x))] as [number, number]; });
  const win = l.sel === 'prozor' && l.view === 'zid', wp = windowProfile(i, i.tok), W = win ? wp : r.wall, LS = win ? [{ n: 'prozor', d: 0.11, l: 0, c: '#5fb4da' }] : layersOf(i), o = r.o ?? r.d, prof = W.pts.map((q) => [q.x * 100, q.t] as [number, number]);
  return <>
        {c === 'snaga' && <Plot label="Potrebna snaga u zavisnosti od vanjske temperature" x={[-20, 20]} y={[0, yMax]} xl="vanjska temperatura, °C" yl="kW" stage={st} now={i.tok} onX={(x) => change('tok', Math.round(x * 2) / 2)} dots={[-16, -7, 2, 11, 20].map((x) => [x, Math.max(0, H1 * (i.ti - x))])}
          lines={[...(show ? [{ id: 'pre', n: '', c: '#8B9296', pts: line(show.env.H / 1000, bf!.i.ti), dash: true, w: 1.5, pre: true }] : []), { id: 'q', n: 'potreba zgrade', c: '#E9A23B', pts: line(H1, i.ti), at: 3, dy: -12 }, { id: 'k', n: `postojeći kotlovi, ${n0(r.b.kw)} kW`, c: '#A3A9AC', pts: [[-20, r.b.kw], [20, r.b.kw]], dash: true, at: 1 }]} slope={{ a: [-7, H1 * (i.ti + 7)], b: [2, H1 * (i.ti - 2)], t: `9 K → ${n0(H1 * 9)} kW` }}
          read={(x) => <><b className="font-semibold">{n1(x)} °C: {n0(Math.max(0, H1 * (i.ti - x)))} kW</b><br /><span className="text-ink-2">{n2(H1)} kW/K · ({n0(i.ti)} − ({n1(x)})) K</span><br /><span className="text-ink-3">Klik postavlja ovu temperaturu.</span></>} />}
        {c === 'podjela' && <Bars stage={st} unit="kW" sel={l.sel} onSel={(id) => l.set({ sel: l.sel === id ? null : id, view: 'zgrada', tab: 'racun' })} max={Math.max(...ELEMS.map((k) => Math.max(r.env.kw[k], before?.env.kw[k] ?? 0)), 1) * 1.05} before={l.change && before ? before.env.kw : null} rows={ELEMS.map((k) => ({ id: k, n: ELEM_NAME[k], v: r.env.kw[k], c: ELEM_C[k], f: k === 'zrak' ? `${n0(r.env.e[k].A)} m³` : `${n0(r.env.e[k].A)} m²` }))} />}
        {c === 'zid' && <Plot label="Temperatura kroz zid" x={[-3, W.d * 100 + 3]} y={[-25, 25]} xl="cm" yl="°C" stage={st} dots={prof} lines={[...(show && !win && Math.abs(show.U - r.U) > 1e-4 ? [{ id: 'pre', n: '', c: '#8B9296', pts: show.wall.pts.map((q) => [q.x * 100, q.t] as [number, number]), dash: true, w: 1.5, pre: true }] : []), { id: 't', n: '', c: '#FF8A66', pts: [[-3, i.ti], [-0.6, i.ti], ...prof, [W.d * 100 + 0.6, i.tok], [W.d * 100 + 3, i.tok]] }]}
          extra={(X, Y) => { let x = 0; return <g>{LS.map((q, k) => { const a = x; x += q.d * 100; return q.d > 0 && <g key={k}><rect x={X(a)} width={X(x) - X(a)} y={Y(25)} height={Y(-25) - Y(25)} fill={q.c} opacity={0.16} />{X(x) - X(a) > 48 && <text x={(X(a) + X(x)) / 2} y={Y(-25) - 7} textAnchor="middle" fontSize="12" fill="currentColor" opacity={0.8}>{q.n}</text>}</g>; })}</g>; }}
          read={(x) => { let a = 0; const s = LS.find((q) => { const ok = x >= a && x <= a + q.d * 100; a += q.d * 100; return ok; }); return s && win ? <><b className="font-semibold">prozor, U = {n1(i.Up)}</b><br /><span className="text-ink-2">fluks {n1(wp.q)} W/m²</span></> : s ? <><b className="font-semibold">{s.n}</b><br /><span className="text-ink-2">R = {n2(s.d / s.l)} m²K/W, pad {n1((r.wall.q * s.d) / s.l)} K</span></> : <span className="text-ink-2">zrak {x < 0 ? 'u prostoriji' : 'vani'}</span>; }} />}
        {c === 'it' && (i.src === 'TP' ? <Bars stage={st} unit="kW" sel={null} onSel={() => l.set({ view: 'podstanica' })} max={r.Qd * 1.02} whole={r.Qd * r.load} rows={[{ id: 'e', n: 'Iz mreže, isparivač', v: r.hp.Qe * r.load, c: '#4AA8FF', f: 'Φkond − Pel' }, { id: 'p', n: 'Struja, kompresor', v: r.hp.Pel * r.load, c: '#E9A23B', f: 'Φkond / COP' }, { id: 'k', n: 'Zgradi, kondenzator', v: r.Qd * r.load, c: '#FF6A3D', f: 'potreba' }]} />
          : <Plot label="Temperature duž izmjenjivača" x={[0, 100]} y={[20, 100]} xl="% predane toplote" yl="°C" stage={st} dots={[[0, o.tP1], [100, o.tP2], [0.01, o.tS2], [99.99, o.tS1]]} lines={[...(show && show.o && (l.change!.key === 'tP2') ? [{ id: 'pre', n: '', c: '#8B9296', dash: true, w: 1.5, pre: true, pts: [[0, show.o.tP1], [100, show.o.tP2]] as [number, number][] }] : []), { id: 'p', n: 'primar', c: '#FF6A3D', pts: [[0, o.tP1], [100, o.tP2]], at: 42 }, { id: 's', n: 'sekundar', c: '#4AA8FF', pts: [[0, o.tS2], [100, o.tS1]], at: 42, dy: 18 }]}
            read={(x) => { const a = o.tP1 - ((o.tP1 - o.tP2) * x) / 100, b = o.tS2 - ((o.tS2 - o.tS1) * x) / 100; return <><b className="font-semibold">razlika {n1(a - b)} K</b><br /><span className="text-ink-2">primar {n1(a)} °C, sekundar {n1(b)} °C</span><br /><span className="text-ink-3">predano {n0((o.Q * x) / 100)} od {n0(o.Q)} kW</span></>; }} />)}
  </>;
}
function read(c: string, { p, i, r }: C, sel: string | null): { t: string; d: ReactNode } {
  const win = sel === 'prozor';
  if (c === 'snaga') return { t: 'Šta čitaš', d: <>Na {n1(i.tok)} °C zgrada traži {n0(r.env.Q)} kW, a nominalno {n0(r.env.QN)} kW. Razmak do linije kotlova je njihova rezerva.</> };
  if (c === 'zid') return { t: win ? `Prozor, U = ${n1(i.Up)} W/(m²K)` : `Zid, U = ${n2(r.U)} W/(m²K)`, d: <>Kroz m² zida prolazi {n1(r.wall.q)} W, a kroz m² prozora {n1(i.Up * Math.max(0, i.ti - i.tok))} W.</> };
  if (c === 'it') return i.src === 'TP' ? { t: `COP = ${n1(p.m1.cop)}`, d: 'Zgrada dobija zbir toplote iz mreže i struje kompresora.' } : { t: `kA = ${n1(r.d.kA)} kW/K`, d: r.o ? <>Povrat primara je {n1(r.o.tP2)} °C i ne može pasti ispod {n1(r.o.tS1)} °C, koliki je povrat sekundara.</> : 'Na ovoj temperaturi podstanica miruje. Prikazane su nominalne temperature.' };
  return { t: `Ukupno ${n0(r.env.Q)} kW`, d: <>Najveća stavka: {ELEM_NAME[[...ELEMS].sort((a, b) => r.env.kw[b] - r.env.kw[a])[0]].toLowerCase()}. Klik na red je izdvaja u 3D prikazu.</> };
}
function Params({ p, i, r, view }: C & { view: string }) {
  const l = useLab(), e = loadFromEnergy(p.m1.e, p.m1.G24, p.m1.Gop), S = (k: keyof Lab1, label: string, min: number, max: number, step: number, unit: string, d = 1) => <Slider label={label} value={i[k] as number} min={min} max={max} step={step} unit={unit} d={d} onChange={(v) => change(k, v)} />;
  return <div>
    {S('tok', 'Vanjska temperatura', -25, 20, 0.5, '°C')}{r.over && <p className="text-ink-2 mb-1">Hladnije je od projektnih −16 °C. Potreba zgrade i dalje raste, a podstanica ostaje na nominalnoj snazi.</p>}
    {view === 'podstanica' ? <>
      <div className="py-2"><Seg label="Uređaj" value={i.src} onChange={(v) => change('src', v)} options={[{ v: 'IT', l: 'Izmjenjivač' }, { v: 'TP', l: 'Toplotna pumpa' }]} /></div>
      <div className="py-2"><span className="text-ink-2 block mb-1.5">Snaga podstanice {stName(r.st)}</span><Seg label="Snaga" value={i.size} onChange={(v) => change('size', v)} options={[{ v: 'ovojnica', l: 'Iz ovojnice' }, { v: 'usvojeno', l: 'Iz projekta' }]} /></div>
      {i.src === 'IT' ? S('tP2', 'Povrat primara, nominalno', 56, 70, 0.5, '°C') : <Slider label="COP" value={p.m1.cop} min={2} max={7} step={0.1} unit="" onChange={(cop) => useApp.getState().m1({ cop })} />}
      <div className="mt-3"><Row k="Potreba, nominalno" v={n0(r.needN)} u="kW" t="model" /><Row k="Snaga uređaja" v={n0(r.Qd)} u="kW" t="model" />{i.src === 'IT' ? <><Row k="kA" v={n2(r.d.kA)} u="kW/K" t="model" /><Row k="Protok primara sada" v={r.o ? n2(r.o.mP) : '0'} u="kg/s" t="model" /><Row k="Povrat primara sada" v={r.o ? n1(r.o.tP2) : '–'} u="°C" t="model" /></> : <><Row k="Isparivačka snaga" v={n0(r.hp.Qe)} u="kW" t="model" /><Row k="Električna snaga" v={n0(r.hp.Pel)} u="kW" t="model" /><Row k="Protok iz mreže, nominalno" v={n2(r.hp.m)} u="kg/s" t="model" /></>}</div>
      <p className="text-ink-2 mt-2">Snaga iz ovojnice je zaokružena naviše na 25 kW i ne sadrži rezervu za jutarnje zagrijavanje.</p></>
      : <>{S('ti', 'Unutrašnja temperatura', 16, 24, 0.5, '°C')}{i.ti !== 20 && <p className="text-ink-2 mb-1">Zadatak propisuje 20 °C.</p>}
        <div className="py-2"><span className="text-ink-2 block mb-1.5">Tip gradnje</span><Seg<TypeId> label="Tip gradnje" value={i.type} onChange={(t) => { const d = envDefaults(t); change('type', t, { dins: d.dins, Up: d.Up, Uk: d.Uk, Ud: d.Ud }); }} options={(['D5', 'E5'] as TypeId[]).map((v) => ({ v, l: TYPES[v].n.replace('Lamela ', '') }))} /></div>
        {S('dins', 'Izolacija zida', 0, 25, 1, 'cm', 0)}{S('fw', 'Prozori, udio fasade', 5, 60, 1, '%', 0)}{S('Up', 'U prozora', 0.7, 5, 0.1, 'W/(m²K)')}
        {view !== 'zid' && <>{S('n', 'Izmjena zraka', 0.1, 2, 0.05, '1/h', 2)}<details className="border-t border-line mt-1"><summary className="py-2 cursor-pointer text-ink-2">Krov, pod i podrum</summary>{S('Uk', 'U krova', 0.1, 2, 0.05, 'W/(m²K)', 2)}{S('Ud', 'U poda', 0.1, 2.5, 0.05, 'W/(m²K)', 2)}{S('bd', 'Faktor podruma b', 0.2, 1, 0.05, '', 2)}</details></>}
        <div className="mt-3">{view === 'zid' ? <><Row k="U zida" v={n2(r.U)} u="W/m²K" t="model" /><Row k="Fluks kroz zid" v={n1(r.wall.q)} u="W/m²" t="model" /><Row k="Unutrašnja površina zida" v={n1(r.wall.tsi)} u="°C" t="model" /><div className="pt-3"><Seg label="Element" value={l.sel === 'prozor' ? 'prozor' : 'zid'} onChange={(v) => l.set({ sel: v })} options={[{ v: 'zid', l: 'Zid' }, { v: 'prozor', l: 'Prozor' }]} /></div></>
          : <><Row k="Gubici sada" v={n0(r.env.Q)} u="kW" t="model" /><Row k="Nominalno, −16 °C" v={n0(r.env.QN)} u="kW" t="model" /></>}</div>
        {view !== 'zid' && <div className="mt-4"><H>Četiri procjene iste zgrade</H><Row k="Postojeći kotlovi" v={n0((r.b.kw * 1000) / r.b.net)} u="W/m²" t="zadatak" /><Row k="Iz računa, grijanje 6–22 h" v={n0(e.peak)} u="W/m²" t="model" /><Row k="Iz ovojnice, ova laboratorija" v={n0(r.env.qN)} u="W/m²" t="model" c="#E9A23B" /><Row k="Iz računa, neprekidno grijanje" v={n0(e.cont)} u="W/m²" t="model" /><p className="text-ink-2 mt-2">{r.env.qN > e.cont && r.env.qN < e.peak ? 'Ovojnica daje vrijednost između dvije procjene iz računa, a dobijena je bez ijednog računa. To jača tvoj argument za manju snagu.' : 'S ovim ulazima ovojnica izlazi iz opsega koji daju računi. Provjeri U-vrijednosti ili izmjenu zraka.'}</p></div>}
      </>}
  </div>;
}
const toggle = (k: string) => { const l = useLab.getState(); l.set({ hide: l.hide.includes(k) ? l.hide.filter((x) => x !== k) : [...l.hide, k] }); };
function Tools({ view }: { view: string }) { const h = useLab((s) => s.hide); return view === 'zgrada' ? <><Ico t="Sakrij krov" on={h.includes('krov')} f={() => toggle('krov')}><Layers size={17} /></Ico><Ico t="Sakrij zidove" on={h.includes('zid')} f={() => toggle('zid')}><Square size={16} /></Ico></> : null; }
function Extra({ p, r }: C) {
  const pk = loadFromEnergy(p.m1.e, p.m1.G24, p.m1.Gop).peak;
  return <><H>Prenos u projekat</H><p className="text-ink-2 mb-2">Laboratorija ne mijenja projekat sama. Ovim opterećenje od {n0(Math.ceil(r.env.qN))} W/m² postaje prijedlog u koraku Konzum, a snage usvajaš tamo.</p><Check ok={r.env.qN >= pk}>Opterećenje iz računa s noćnim prekidom je {n0(pk)} W/m². Ispod toga nema rezerve za jutro.</Check><Btn className="mt-2" onClick={() => { const s = useApp.getState(); s.m1({ qMode: 'korigovano', q: Math.min(105, Math.max(45, Math.ceil(r.env.qN))) }); s.proj({ step: 3 }); useLab.getState().set({ mode: 'projekat' }); }}>Prenesi u korak Konzum</Btn></>;
}
const CHART_OF: Record<string, string> = { naselje: 'snaga', zgrada: 'podjela', zid: 'zid', podstanica: 'it' };
export const DEF01: Def<Lab1, Lab1Res> = {
  id: 1, get: (p) => p.lab1, put: (_, i) => ({ lab1: i }), reset: () => lab1Defaults(), solve: (p, i) => lab1(p, i),
  views: [VIEWS[1], VIEWS[0], VIEWS[2], VIEWS[3]], chartOf: CHART_OF, range: RANGE, fit: { podstanica: 1.95 }, pose: (v, { r }, sel) => poseOf(v, r.b, sel), sceneKey: (v, { r }) => (v === 'zgrada' ? r.b.id : ''), Scene: Scene01, ramp: ['zgrada', 'naselje'], Tools,
  charts: ({ i }) => [{ v: 'podjela', l: 'Raspodjela gubitaka' }, { v: 'snaga', l: 'Snaga i vanjska temperatura' }, { v: 'zid', l: 'Temperatura kroz zid' }, { v: 'it', l: i.src === 'TP' ? 'Bilans toplotne pumpe' : 'Temperature u izmjenjivaču' }],
  legend: (v, { i }) => (v === 'zid' ? <>1 čestica = 1 W/m². Debljina je uvećana {X_MM} puta, visina linije je temperatura.</> : v === 'podstanica' ? <>1 čestica = 5 kW. Brzina toka prati protok. {i.src === 'IT' ? 'Broj ploča shematski prati kA.' : 'Kružni tok kompresora je shematski.'}</> : v === 'naselje' ? <>1 čestica = 10 kW. Boja: 0–80 W po m² grijane površine.</> : <>1 čestica = 1 kW. Boja: 0–{Q_MAX} W po m² površine.</>),
  caption: (_, { i, r }) => <><b>{r.b.name}</b>, {n0(i.tok)} °C vani</>, steps: STEPS, Chart, read, how: (c, { r, i }) => HOW[c](r, i), Params, calcs: ({ p, i, r }) => calcs(p, i, r), open: (v, sel) => (v === 'zgrada' ? sel ?? 'QN' : undefined), param: PARAM, chain: (k, a, b) => chain(b.p, k, a.i, b.i),
  tasks: ({ i, r }) => { const def = i.type === 'D5' && i.fw === 25 && i.Up === 3, big = [...ELEMS].sort((a, b) => r.env.kw[b] - r.env.kw[a]); return [
    { id: 'pola', n: 'Pola snage', t: 'Nađi vanjsku temperaturu na kojoj zgradi treba tačno pola nominalne snage. Prvo je izračunaj, pa postavi.', ok: r.env.QN > 0 && Math.abs(r.env.Q / r.env.QN - 0.5) < 0.008, now: `sada ${n0((100 * r.env.Q) / r.env.QN)} %`, done: 'Na 2 °C, jer je to sredina između 20 i −16 °C.' },
    { id: 'zid', n: 'Zid ispod 0,35 W/(m²K)', t: 'Mijenjaj samo debljinu izolacije. Zapamti kako se prvih i zadnjih 5 cm razlikuju po učinku.', ok: r.U < 0.35 && def, now: `sada ${n2(r.U)}${def ? '' : ', vrati tip 1971–1980, 25 % prozora i U prozora 3,0'}`, done: 'Prvi centimetri izolacije donose najviše, jer dodaju otpor zidu koji ga skoro nema.' },
    { id: 'pedeset', n: 'Ispod 45 W/m²', t: 'Spusti nominalno opterećenje zgrade ispod 45 W/m² uz 20 °C unutra i izmjenu zraka najmanje 0,4.', ok: r.env.qN < 45 && i.ti === 20 && i.n >= 0.4, now: `sada ${n1(r.env.qN)} W/m²`, done: `Najveća stavka je sada: ${ELEM_NAME[big[0]].toLowerCase()}. Tu bi išla sljedeća mjera.` }]; },
  TaskExtra: Extra, prof: PROF, assume: ASSUME,
  missing: <><p className="border-l-2 border-amber pl-3">{MISSING}</p><p className="text-ink-2 mt-2">To važi za prolaz toplote kroz zid i prozor, izmjenu zraka i raspodjelu gubitaka. Predavanja procjenjuju opterećenje preko površine i snage kotla. Slojevi i U-vrijednosti: <a className="underline underline-offset-2" href="https://af.unsa.ba/publikacije/Typology_of_Residential_Buildings_in_Bosnia_and_Herzegovina.pdf" target="_blank" rel="noreferrer">Tipologija stambenih zgrada BiH</a>, str. 220–229.</p></>,
  Results: ({ r }) => <><Row k="Nominalno opterećenje" v={n0(r.env.QN)} u="kW" t="model" /><Row k="Specifično" v={n1(r.env.qN)} u="W/m²" t="model" /><Row k="Godišnje, bez dobitaka" v={n0(r.env.E)} u="kWh/m²" t="model" /><p className="text-ink-2 mt-2">Računi pokazuju 84 kWh/m². Razlika su dobici od sunca i ljudi, noćni prekid i neizvjesnost U-vrijednosti. Nijedan broj ovdje nije izmjeren.</p></>,
  sweep: () => ({ n: 'Zahladi do −16 °C', key: 'tok', from: 15, to: -16, step: 0.25 }), exit: 'Zadatak, izmjenjivač i test',
};
