import { ReactNode, useEffect, useRef, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { KEY, STATIONS, keyOf, stName } from '../engine/geo';
import { loadFromEnergy, roundUp, specLoad } from '../engine/consum';
import { HX, design, heatPump, phi } from '../engine/hx';
import { DESIGN, slide } from '../engine/tables';
import { BASE, netShare } from '../engine/results';
export { netShare };
import { Project, useApp } from '../store';
import { MODS } from '../data/modules';
import { M1_ACTS, m1Pct } from './progress';
import { openModule, goPage } from '../ui/Shell';
import { useLab } from '../lab/state';
import { Btn, Check, Frame, H, Mark, Num, Row, Seg, Slider, Tex, TrustKey, n0, n1, n2, n3 } from '../ui/kit';

const TABS = ['Zadatak', 'Teorija', 'Primjer', 'Konzum', 'Izmjenjivač', 'Provjera', 'Test', 'Zaključak'];
const Src = ({ children }: { children: ReactNode }) => <span className="text-ink-3 text-s1 whitespace-nowrap"> [{children}]</span>;
const Fx = ({ t, d }: { t: string; d: ReactNode }) => <div className="py-2 border-t border-line"><Tex block t={t} /><p className="text-ink-2">{d}</p></div>;
const act = (id: string) => { const s = useApp.getState(); if (!s.p.acts[id]) s.proj({ acts: { ...s.p.acts, [id]: true } }); };
/** promjena ulaza poslije upisa znači da upisani rezultat više ne odgovara */
export const m1Result = (p: Project) => {
  const kw = p.kw[p.station], m = p.m1, tP1 = slide(p.group, DESIGN.tok), hx: HX = design(kw, tP1, m.tP2, m.tS2, m.tS1), hp = heatPump(kw, m.cop, 50, m.tSrcOut, m.tS2);
  return { kw, tP1, hx, hp, q: specLoad(kw, netShare(p.station)) };
};
export const stale = (p: Project) => { const s = p.saved.m1; if (!s) return false; const r = m1Result(p); return s.variant !== p.m1.variant || Math.abs(s.kw - r.kw) > 0.01 || (p.m1.variant === 'IT' ? Math.abs((s.kA ?? 0) - r.hx.kA) > 0.01 : Math.abs((s.Qe ?? 0) - r.hp.Qe) > 0.01); };

export function Module01() {
  const p = useApp((s) => s.p), t = p.step, { proj, set } = useApp.getState(), box = useRef<HTMLDivElement>(null);
  const go = (i: number) => { proj({ step: i }); };
  useEffect(() => { box.current?.scrollTo(0, 0); }, [t]);
  const V = [Task, Theory, Example, Consum, Exchanger, Verify, Quiz, End][t];
  return (
    <section aria-label="Modul 01" className="absolute right-0 top-0 bottom-0 z-20 w-[560px] bg-panel border-l border-line2 flex flex-col max-[1180px]:w-[500px] max-[820px]:w-full max-[820px]:top-[34%] max-[820px]:border-l-0 max-[820px]:border-t">
      <header className="flex-none border-b border-line2">
        <div className="flex items-start pl-5 pr-1 pt-3 max-[820px]:pl-4"><div className="flex-1"><h2 className="text-[20px] leading-6 font-semibold">1. {MODS[0].t}</h2><div className="flex items-center gap-2 mt-1.5 mb-2 text-ink-2"><span className="w-[120px] h-[4px] bg-line"><span className="block h-full bg-amber" style={{ width: `${m1Pct(p) * 100}%` }} /></span>{M1_ACTS.filter((a) => p.acts[a.id]).length} od {M1_ACTS.length} aktivnosti</div></div><Btn className="mt-1" onClick={() => useLab.getState().set({ mode: 'lab' })}>3D laboratorija</Btn><button aria-label="Zatvori modul" onClick={() => set({ module: null })} className="w-[44px] h-[44px] grid place-items-center text-ink-3 hover:text-ink"><X size={18} /></button></div>
        <div role="tablist" className="flex overflow-x-auto px-3 max-[820px]:px-2">{TABS.map((x, i) => { const a = M1_ACTS.filter((k) => k.tab === i), ok = a.length > 0 && a.every((k) => p.acts[k.id]); return <button key={x} role="tab" aria-selected={t === i} onClick={() => go(i)} className={`min-h-[36px] px-2 whitespace-nowrap flex items-center gap-1 ${t === i ? 'font-semibold shadow-[inset_0_-2px_0_#E9A23B]' : 'text-ink-2 hover:text-ink'}`}>{x}{ok && <Mark ok />}</button>; })}</div>
      </header>
      <div ref={box} className="flex-1 overflow-y-auto min-h-0 px-5 py-4 max-[820px]:px-4"><V /></div>
      <footer className="flex-none flex items-center gap-2 px-5 py-2.5 border-t border-line2 max-[820px]:px-4"><Btn v="ghost" disabled={t === 0} onClick={() => go(t - 1)}>Nazad</Btn><span className="flex-1" />{t < 7 && <Btn v="amber" onClick={() => go(t + 1)}>{TABS[t + 1]}<ArrowRight size={14} /></Btn>}</footer>
    </section>);
}

function Task() {
  const p = useApp((s) => s.p);
  return <div className="prose-t">
    <p>Profesor traži dvije stvari: <b>koliko toplote zgrade stvarno trebaju</b> i <b>koji izmjenjivač to može predati</b> umjesto postojećeg krovnog kotla.</p>
    <div className="mt-4"><H>Šta predaješ</H>{MODS[0].zahtjev.map((z) => <div key={z} className="flex gap-2.5 py-1.5 border-t border-line"><span className="text-ink-3">–</span><span>{z}</span></div>)}</div>
    <div className="mt-5"><H>Tvoja podstanica</H><label className="flex items-center gap-3 mb-2"><span className="flex-1 text-ink-2">Adresa</span><select className="el-select" value={p.station} onChange={(e) => useApp.getState().proj({ station: e.target.value })}>{STATIONS.map((k) => <option key={k} value={k}>{stName(k)}, {BASE[k]} kW</option>)}</select></label>
      <div className="flex items-center gap-3"><span className="flex-1 text-ink-2">Grupa klizanja primara (Tabela 3)</span><div className="w-[180px]"><Seg label="Grupa" value={p.group} onChange={(g) => useApp.getState().proj({ group: g })} options={(['I', 'II', 'III', 'IV'] as const).map((v) => ({ v, l: v }))} /></div></div></div>
    <p className="text-ink-2 mt-3 !text-s2">Po listi zaduženja: grupa I, J. Najtharta 4, šifra H2D, 300 kW. Druge grupe ovdje biraju svoju adresu.</p>
    <div className="mt-5"><H>Gdje rezultat ide dalje</H><p>Snage podstanica nose <b>tačku 2</b> (DN svake dionice) i <b>tačku 3</b> (pumpa). Izmjenjivač ide u <b>tačku 6</b>, gdje ga ispituješ na djelimičnom opterećenju.</p></div>
  </div>;
}
function Theory() {
  const st: [string, ReactNode, string][] = [
    ['Osnova zgrade', 'Izmjeri površinu jednog sprata na Google Earthu.', 'P7, sl. 49'], ['Bruto površina', 'Pomnoži s brojem etaža. Prolazi, garaže i potkrovlja mijenjaju prosjek, pa može biti i 4,5.', 'P10, sl. 5'],
    ['Grijana površina', <>Uzmi 75 % bruto površine. Ostatak su zidovi, stubišta i zajednički prostor.</>, 'P10, sl. 5'], ['Specifično opterećenje', 'Podijeli snagu kotla s grijanom površinom. Za Breku izlazi oko 103 W/m².', 'P10, sl. 6'],
    ['Pitanje predimenzionisanosti', 'Površine trebaju upravo za ovo: da vidiš da li je sistem prevelik i koliko.', 'P7, sl. 51'], ['Izmjenjivač', 'Za usvojenu snagu i četiri temperature odredi kA. Taj kA kasnije ostaje konstantan.', 'Zadatak, str. 4']];
  return <div>
    <H>Tok misli s predavanja</H>{st.map(([a, b, c], i) => <div key={a} className="flex gap-3 py-2 border-t border-line"><span className="text-amber font-semibold w-[14px]">{i + 1}</span><div className="flex-1"><b className="font-semibold">{a}</b><p className="text-ink-2">{b}<Src>{c}</Src></p></div></div>)}
    <div className="mt-5"><H>Formule za konzum</H>
      <Fx t="A_{gr}=A_{sp}\cdot n\cdot 0{,}75" d={<>A<sub>sp</sub> je površina sprata u m², n broj etaža, A<sub>gr</sub> grijana površina.</>} />
      <Fx t="q_N=\frac{\Phi_N}{A_{gr}}" d="Specifično nominalno opterećenje, W/m². Vrijedi na projektnoj temperaturi −16 °C i 20 °C u prostoru." />
      <Fx t="q_N=\frac{e\cdot(t_u-t_{ok})}{\sum(t_u-t)\,\Delta\tau}" d="Kontrola preko mjerene potrošnje e. U nazivniku su stepen-sati sezone. Ako grijanje radi samo od 6 do 22 h, sabiraju se samo ti sati, pa ista energija traži veću snagu. Kontrola je izvedena iz toplotnog bilansa i nije sa slajda." /></div>
    <div className="mt-5"><H>Formule za izmjenjivač</H>
      <Fx t="\Delta t_{ln}=\frac{\Delta t_1-\Delta t_2}{\ln(\Delta t_1/\Delta t_2)}" d="Δt₁ je razlika na toplom kraju (razvod primara i polaz sekundara), Δt₂ na hladnom kraju (dva povrata)." />
      <Fx t="kA=\frac{\Phi_N}{\Delta t_{ln}}" d="Toplotna propusnost izmjenjivača, kW/K." />
      <Fx t="\dot m=\frac{\Phi_N}{c_p\,\Delta t}" d="Protok svake strane, kg/s." /></div>
    <p className="prose-t mt-4">Fizički: povrat primara nikad ne može biti hladniji od povrata sekundara. Što mu se više približi, to ti treba veći izmjenjivač, ali kroz mrežu ide manje vode.</p>
  </div>;
}
function Example() {
  const [a, setA] = useState(''), [q, setQ] = useState(''), done = useApp((s) => s.p.acts.primjer), v = (x: string) => parseFloat(x.replace(',', '.')), okA = Math.abs(v(a) - 4500) < 25, okQ = Math.abs(v(q) - 100) < 2;
  useEffect(() => { if (okA && okQ) act('primjer'); }, [okA, okQ]);
  return <div className="prose-t">
    <H>Hamze Orlovića 10, profesorova provjera</H>
    <p>Zgrada ima 5 ulaza. Po ulazu je oko 200 m² grijane površine na svakom spratu, a prosječna spratnost je 4,5. Instalirano je 450 kW.<Src>P10, sl. 6</Src></p>
    <p>Prvo procijeni grijanu površinu, pa specifično opterećenje. Faktor 0,75 ovdje ne množiš, jer je 200 m² već grijana površina.</p>
    <div className="mt-3">{([['Grijana površina', a, setA, okA, 'm²'], ['Specifično opterećenje', q, setQ, okQ, 'W/m²']] as const).map(([l, x, s, ok, u]) => <label key={l} className="flex items-center gap-3 py-2 border-t border-line"><span className="flex-1">{l}</span>{x && <Mark ok={ok} />}<input inputMode="decimal" className="el-num w-[100px]" style={{ height: 34 }} value={x} onChange={(e) => s(e.target.value)} /><span className="w-[46px] text-ink-3">{u}</span></label>)}</div>
    {a && !okA && <p className="text-ink-2">Pomnoži ulaze, površinu po ulazu i spratnost.</p>}{okA && q && !okQ && <p className="text-ink-2">Snagu pretvori u W, pa podijeli s površinom.</p>}
    {(done || (okA && okQ)) && <div className="mt-4"><Tex block t="A_{gr}=5\cdot200\cdot4{,}5=4500\ \text{m}^2\qquad q=\frac{450\,000}{4500}=100\ \text{W/m}^2" /><p className="mt-2">U profesorovoj tabeli stoji 4.550,2 m² i 98,9 W/m². Gruba procjena promašuje za oko 1 %, dakle površina je pouzdana. Ostaje pitanje da li je pouzdana i <b>snaga kotla</b>. To provjeravaš u sljedećem koraku.</p></div>}
  </div>;
}
function Consum() {
  const p = useApp((s) => s.p), { m1, proj } = useApp.getState(), m = p.m1, e = loadFromEnergy(m.e, m.G24, m.Gop), net = KEY.reduce((s, b) => s + b.net, 0), b = keyOf(p.station), share = netShare(p.station);
  const prop = (k: string) => (m.qMode === 'postojece' ? BASE[k] : roundUp((m.q * netShare(k)) / 1000)), tot = STATIONS.reduce((s, k) => s + prop(k), 0), adopted = STATIONS.every((k) => p.kw[k] === prop(k));
  const bar = (l: ReactNode, q: number, c: string) => <div className="flex items-center gap-3 py-1.5"><span className="w-[196px] max-[600px]:w-[150px] text-ink-2 leading-[18px]">{l}</span><span className="flex-1 h-[14px] bg-field"><span className="block h-full" style={{ width: `${Math.min(100, (q / 110) * 100)}%`, background: c }} /></span><b className="font-semibold w-[74px] text-right">{n1(q)} <span className="font-normal text-ink-3">W/m²</span></b></div>;
  return <div>
    <H>Koliko su kotlovi preveliki</H>
    {bar('Postojeći kotlovi, 7.550 kW', specLoad(7550, net), '#A3A9AC')}{bar('Vaša procjena, 11 zgrada', 70, '#E6E8E8')}{bar('Iz potrošnje, s noćnim prekidom', e.peak, '#6FBF95')}{bar('Iz potrošnje, neprekidno', e.cont, '#4b7f86')}
    <p className="mt-2">Mjerena potrošnja odgovara nominalnom opterećenju od {n0(e.cont)} do {n0(e.peak)} W/m². Kotlovi su birani na {n0(specLoad(7550, net))} W/m². {e.peak < 95 && 'To je argument za korekciju koju zadatak dopušta.'}</p>
    <details className="mt-3 border-t border-line"><summary className="py-2.5 cursor-pointer font-semibold">Ulazi za kontrolu preko potrošnje</summary>
      {([['Godišnja potrošnja', 'e', 1, 20, 300, 'kWh/m²'], ['Stepen-sati, cijela sezona', 'G24', 100, 20000, 150000, 'K·h'], ['Stepen-sati, 6–22 h', 'Gop', 100, 10000, 150000, 'K·h']] as const).map(([l, k, s, lo, hi, u]) => <label key={k} className="flex items-center gap-3 py-1.5 border-t border-line"><span className="flex-1 text-ink-2">{l}</span><Num label={l} value={m[k]} step={s} min={lo} max={hi} onChange={(v) => m1({ [k]: v })} /><span className="w-[52px] text-ink-3">{u}</span></label>)}
      <p className="text-ink-2 py-2">Potrošnja je prosjek računa jednog stana od 77 m² za četiri sezone, iz ranijeg studentskog rada. Zamijeni je računima koje ste usvojili. Stepen-sati su iz ERA5 satnih temperatura za iste četiri sezone, 2021/22 do 2024/25.</p></details>
    <div className="mt-5"><H>Izaberi podlogu za snage</H>
      <Seg label="Podloga" value={m.qMode} onChange={(v) => m1({ qMode: v })} options={[{ v: 'postojece', l: 'Postojeće snage' }, { v: 'korigovano', l: 'Korigovane snage' }]} />
      {m.qMode === 'korigovano' && <div className="mt-2"><Slider label="Usvojeno specifično opterećenje" value={m.q} min={45} max={105} step={1} unit="W/m²" d={0} onChange={(q) => m1({ q })} />{m.q < e.peak - 0.5 && <Check ok={false}>Manje je od opterećenja koje slijedi iz potrošnje s noćnim prekidom ({n0(e.peak)} W/m²). Tada nema rezerve za jutarnje zagrijavanje.</Check>}</div>}
      <div className="overflow-x-auto mt-3"><table className="tbl"><thead><tr><th>Zgrada</th><th>Grijana površina, m²</th><th>Postojeće, kW</th><th>W/m²</th><th>Prijedlog, kW</th></tr></thead><tbody>{KEY.map((x) => <tr key={x.id} className={x.id === b.id ? 'font-semibold text-amber' : ''}><td className="!whitespace-normal">{x.name}</td><td>{n0(x.net)}</td><td>{n0(x.kw)}</td><td>{n1(specLoad(x.kw, x.net))}</td><td>{n0(x.st.reduce((s, k) => s + prop(k), 0))}</td></tr>)}<tr className="font-semibold"><td>Ukupno</td><td>{n0(net)}</td><td>7.550</td><td>{n1(specLoad(7550, net))}</td><td>{n0(tot)}</td></tr></tbody></table></div>
      <p className="mt-3">{stName(p.station)}: {n0(share)} m² grijane površine, prijedlog <b>{n0(prop(p.station))} kW</b>.</p>
      {b.st.length > 1 && <p className="text-ink-2 mt-1">Tabela daje površinu cijele zgrade. Na dvije podstanice je podijeljena srazmjerno postojećim snagama.</p>}
      <Btn v={adopted && p.acts.snaga ? 'line' : 'amber'} className="mt-3" onClick={() => { proj({ kw: Object.fromEntries(STATIONS.map((k) => [k, prop(k)])) }); act('konzum'); act('snaga'); }}>{adopted && p.acts.snaga ? 'Snage su usvojene' : 'Usvoji snage za svih 16 podstanica'}</Btn>
      <p className="text-ink-3 text-s1 mt-2">Korigovane snage su zaokružene naviše na korak od 25 kW. Mreža u 3D modelu se odmah preračuna.</p></div>
  </div>;
}
function Exchanger() {
  const p = useApp((s) => s.p), { m1 } = useApp.getState(), m = p.m1, r = m1Result(p), d = r.hx, okT = d.tP2 > d.tS1 && d.tP1 > d.tS2 && d.tS2 > d.tS1;
  useEffect(() => { if (m.variant === 'IT' ? okT : r.hp.Qe > 0) { const t = setTimeout(() => act('it'), 1500); return () => clearTimeout(t); } }, [m, okT]);
  return <div>
    <Seg label="Varijanta" value={m.variant} onChange={(variant) => m1({ variant })} options={[{ v: 'IT', l: 'Izmjenjivač toplote' }, { v: 'TP', l: 'Toplotna pumpa voda–voda' }]} />
    {m.variant === 'IT' ? <>
      <div className="mt-4"><Row k="Usvojena snaga" v={n0(r.kw)} u="kW" t="unos" /><Row k={`Razvod primara na −16 °C, grupa ${p.group}`} v={n0(r.tP1)} u="°C" t="zadatak" /><Row k="Polaz / povrat sekundara" v={`${n0(m.tS2)} / ${n0(m.tS1)}`} u="°C" t="zadatak" /></div>
      <Slider label="Povrat primara, tvoj izbor" value={m.tP2} min={56} max={70} step={0.5} unit="°C" onChange={(tP2) => m1({ tP2 })} />
      <p className="text-ink-2">U profesorovom alatu za dimenzionisanje mreža radi u režimu 90/60 °C.<Src>P11, sl. 2</Src></p>
      <figure className="mt-3"><Frame w={520} h={190} x={[0, 1]} y={[45, 95]} xt={[]} yt={[50, 60, 70, 80, 90]} xl="" yl="°C" label="Temperature duž izmjenjivača">{(X, Y) => { const f = (a: number, b: number, c: number, e: number) => { const n = 40, da = a - c, db = b - e, k = Math.log(da / db); return Array.from({ length: n + 1 }, (_, i) => { const x = i / n, dt = da * Math.exp(-k * x), g = Math.abs(k) < 1e-6 ? x : (1 - Math.exp(-k * x)) / (1 - Math.exp(-k)); return [x, a - (a - b) * g, a - (a - b) * g - dt]; }); }; const z = okT ? f(d.tP1, d.tP2, d.tS2, d.tS1) : []; const l = (j: number) => z.map((q, i) => `${i ? 'L' : 'M'}${X(q[0])} ${Y(q[j])}`).join(''); return <><path d={l(1)} fill="none" stroke="#FF6A3D" strokeWidth={2.4} /><path d={l(2)} fill="none" stroke="#4AA8FF" strokeWidth={2.4} /><text x={X(0.04)} y={Y(d.tP1) - 6} fontSize="12" fill="#FF8A66">primar {n0(d.tP1)} °C</text><text x={X(0.98)} y={Y(d.tP2) - 8} textAnchor="end" fontSize="12" fill="#FF8A66">{n1(d.tP2)} °C</text><text x={X(0.01)} y={Y(d.tS2) + 24} fontSize="12" fill="#7CC0FF">sekundar {n0(d.tS2)} °C</text><text x={X(0.98)} y={Y(d.tS1) + 15} textAnchor="end" fontSize="12" fill="#7CC0FF">{n0(d.tS1)} °C</text></>; }}</Frame><figcaption className="flex justify-between text-s1 text-ink-3 pl-[44px] pr-3 -mt-3"><span>topli kraj</span><span>hladni kraj</span></figcaption></figure>
      {okT ? <div className="mt-3"><H>Račun</H>
        <Tex block t={`\\Delta t_{ln}=\\frac{(${tx(d.tP1)}-${tx(d.tS2)})-(${tx(d.tP2)}-${tx(d.tS1)})}{\\ln\\frac{${tx(d.tP1 - d.tS2)}}{${tx(d.tP2 - d.tS1)}}}=${tx(d.lm, 2)}\\ \\text{K}`} />
        <Tex block t={`kA=\\frac{${tx(r.kw)}}{${tx(d.lm, 2)}}=${tx(d.kA, 2)}\\ \\text{kW/K}`} />
        <Tex block t={`\\dot m_P=\\frac{${tx(r.kw)}}{${tx(d.Cp / d.mP, 3)}\\cdot ${tx(d.tP1 - d.tP2)}}=${tx(d.mP, 2)}\\ \\text{kg/s}\\qquad \\dot m_S=${tx(d.mS, 2)}\\ \\text{kg/s}`} />
        <Tex block t={`\\Phi=\\frac{${tx(d.tS2)}-${tx(d.tS1)}}{${tx(d.tP1)}-${tx(d.tS1)}}=${tx(d.phi, 3)}\\quad \\frac{kA}{\\dot C_S}=${tx(d.kA / d.Cs, 2)}\\quad \\frac{\\dot C_S}{\\dot C_P}=${tx(d.Cs / d.Cp, 2)}`} />
        <p className="text-ink-2 mt-2">Ove tri vrijednosti su tvoja tačka u Bošnjakovićevom dijagramu.<Src>P10, sl. 4</Src> U SWEP-u unesi istu snagu i temperature, pa uporedi kA. Ako ponudi više izmjenjivača, računaj ih kao paralelne.</p></div> : <Check ok={false}>Povrat primara mora biti topliji od povrata sekundara.</Check>}
    </> : <>
      <p className="mt-4">Mreža dovodi vodu od 50 °C cijele godine, a pumpa je diže na {n0(m.tS2)} °C. Snaga podstanice je <b>kondenzatorska</b>, a pumpa se bira po <b>isparivačkoj</b> strani.<Src>Zadatak, str. 4, 8 i 9</Src></p>
      <div className="mt-2"><Slider label="COP iz kataloga pumpe" value={m.cop} min={2} max={7} step={0.1} unit="" onChange={(cop) => m1({ cop })} /><Slider label="Povrat u mrežu iza isparivača" value={m.tSrcOut} min={20} max={45} step={1} unit="°C" d={0} onChange={(tSrcOut) => m1({ tSrcOut })} /></div>
      <Row k="Kondenzatorska snaga" v={n0(r.kw)} u="kW" t="unos" /><Row k="Električna snaga" v={n1(r.hp.Pel)} u="kW" t="model" /><Row k="Isparivačka snaga" v={n1(r.hp.Qe)} u="kW" t="model" /><Row k="Protok iz mreže" v={n2(r.hp.m)} u="kg/s" t="model" />
      <Tex block t="\Phi_{isp}=\Phi_{kond}\left(1-\frac{1}{COP}\right)" />
      <Check ok={m.cop < r.hp.carnot * 0.65}>Carnotov COP za ove temperature je {n1(r.hp.carnot)}. {m.cop < r.hp.carnot * 0.65 ? 'Uneseni COP je ispod 65 % te granice.' : 'Uneseni COP je preblizu granici; stvarne pumpe postižu oko polovine.'}</Check>
      <p className="text-ink-2 mt-2">COP je ilustrativan dok ne uneseš podatak proizvođača. Za ovu varijantu profesor najavljuje dodatne konsultacije.</p></>}
  </div>;
}
const tx = (v: number, d?: number) => { const s = d === undefined ? String(+v.toFixed(1)) : v.toFixed(d); return s.replace('.', '{,}'); };
export function m1Checks(p: Project): [boolean, ReactNode][] {
  const r = m1Result(p), d = r.hx, m = p.m1, e = loadFromEnergy(m.e, m.G24, m.Gop), out: [boolean, ReactNode][] = [];
  out.push([r.q >= e.peak - 0.5, <>Snaga pokriva opterećenje iz mjerene potrošnje: {n0(r.q)} prema {n0(e.peak)} W/m².</>]);
  out.push([r.q <= 105, <>Specifično opterećenje je u razumnom opsegu za ovo naselje ({n0(r.q)} W/m²).</>]);
  const less = r.kw < BASE[p.station]; if (less) out.push([m.arg.trim().length > 80, 'Priložena je analiza za manju snagu. Zadatak je traži kad ideš ispod postojeće.']);
  if (m.variant === 'IT') { out.push([d.tP2 - d.tS1 >= 3, <>Razlika na hladnom kraju je {n1(d.tP2 - d.tS1)} K. Ispod 3 K izmjenjivač naglo raste.</>]); out.push([Math.abs(phi(d.kA / d.Cs, d.Cs / d.Cp) - d.phi) < 1e-3, <>Φ iz temperatura ({n3(d.phi)}) jednak je Φ iz kA ({n3(phi(d.kA / d.Cs, d.Cs / d.Cp))}).</>]); out.push([d.tP2 <= 62, <>Povrat primara od {n1(d.tP2)} °C daje razliku od {n0(d.tP1 - d.tP2)} K, pa mreža ne prenosi suvišnu vodu.</>]); }
  else out.push([m.cop < r.hp.carnot * 0.65, 'COP je fizički ostvariv.']);
  return out;
}
export const autoArg = (p: Project) => { const m = p.m1, e = loadFromEnergy(m.e, m.G24, m.Gop), r = m1Result(p); return `Postojeći kotao od ${n0(BASE[p.station])} kW daje ${n0(specLoad(BASE[p.station], netShare(p.station)))} W/m² grijane površine. Mjerena potrošnja od ${n1(m.e)} kWh/m² uz ${n0(m.G24)} K·h po sezoni odgovara nominalnom opterećenju od ${n0(e.cont)} W/m² u neprekidnom radu, odnosno ${n0(e.peak)} W/m² kad grijanje radi od 6 do 22 h (${n0(m.Gop)} K·h). Usvojeno je ${n0(r.kw)} kW, tj. ${n0(r.q)} W/m².`; };
function Verify() {
  const p = useApp((s) => s.p), { m1, proj } = useApp.getState(), r = m1Result(p), c = m1Checks(p), old = stale(p), less = r.kw < BASE[p.station], ready = p.acts.snaga && p.acts.it;
  const save = () => { const TP = p.m1.variant === 'TP'; proj({ saved: { ...p.saved, m1: { at: new Date().toISOString(), kw: r.kw, q: r.q, kA: TP ? null : r.hx.kA, mP: TP ? r.hp.m : r.hx.mP, mS: r.hx.mS, tP2: TP ? p.m1.tSrcOut : r.hx.tP2, variant: p.m1.variant, Qe: TP ? r.hp.Qe : undefined } }, tP: TP ? 50 : r.tP1, tR: TP ? p.m1.tSrcOut : p.m1.tP2, evap: TP ? 1 - 1 / p.m1.cop : 1, acts: { ...p.acts, save: true } }); };
  return <div><H>Kontrola rezultata</H>{c.map(([ok, t], i) => <Check key={i} ok={ok}>{t}</Check>)}
    {less && <div className="mt-4"><H right={<Btn v="ghost" onClick={() => m1({ arg: autoArg(p) })}>Popuni iz proračuna</Btn>}>Obrazloženje manje snage</H><textarea aria-label="Obrazloženje" rows={6} className="el-num" value={p.m1.arg} onChange={(e) => m1({ arg: e.target.value })} placeholder="Zašto je manja snaga dovoljna?" /></div>}
    <div className="mt-5"><H>Upis u projekat</H>{!ready && <p className="text-ink-2 mb-2">Prvo usvoji snage u koraku Konzum i prođi kroz korak Izmjenjivač.</p>}
      {p.saved.m1 && <p className="mb-2">{old ? 'Ulazi su promijenjeni poslije upisa. Upiši rezultat ponovo.' : `Upisano: ${n0(p.saved.m1.kw)} kW, ${p.saved.m1.kA ? `kA = ${n2(p.saved.m1.kA)} kW/K, ` : ''}protok primara ${n2(p.saved.m1.mP)} kg/s.`}</p>}
      <Btn v="amber" disabled={!ready} onClick={save}>{p.saved.m1 && !old ? 'Upiši ponovo' : 'Upiši rezultat u projekat'}</Btn><p className="text-ink-2 mt-2">Upis postavlja i temperaturni režim mreže, pa tačke 2 i 3 odmah računaju s tvojim izborom.</p></div>
    <div className="mt-4"><TrustKey /></div></div>;
}
const Q: { q: string; o: string[]; a: number; w: string }[] = [
  { q: 'Zašto profesor traži površine objekata kad su snage kotlova već poznate?', o: ['Da se vidi da li je sistem predimenzionisan i koliko', 'Da se odredi unutrašnji prečnik cijevi prve dionice', 'Da se izračuna statički pritisak u toplotnoj centrali'], a: 0, w: 'Poznata snaga kotla nije isto što i potreba zgrade. Površina daje W/m², a to je mjera s kojom se može porediti.' },
  { q: 'Sprat ima 1.500 m² bruto, a zgrada pet etaža. Kolika je grijana površina?', o: ['7.500 m²', '5.625 m²', '10.000 m²'], a: 1, w: '1.500 · 5 · 0,75 = 5.625 m².' },
  { q: 'Spustiš povrat primara sa 65 na 57 °C, a snaga i sekundar 70/55 ostanu isti. Šta se dešava?', o: ['Protok primara raste, a kA se smanjuje', 'Protok primara i kA se smanjuju', 'Protok primara se smanjuje, a kA raste'], a: 2, w: 'Veće hlađenje primara znači manje vode, ali razlika na hladnom kraju pada na 2 K. Zato ΔTln pada, a potrebni kA raste.' },
  { q: 'Koliko najniže teorijski može pasti povrat primara kod sekundara 70/55?', o: ['Do 70 °C, koliki je polaz sekundara', 'Do 55 °C, koliki je povrat sekundara', 'Do 20 °C, kolika je temperatura prostora'], a: 1, w: 'Kod protivstrujnog izmjenjivača hladni kraj primara susreće povrat sekundara. Jednakost bi tražila beskonačan kA.' },
  { q: 'Zašto ista godišnja potrošnja znači veće nominalno opterećenje kad grijanje radi samo od 6 do 22 h?', o: ['Ista dnevna energija se preda za manje sati, pa snaga mora biti veća', 'Gubici cjevovoda su noću manji, pa ih treba dodati snazi', 'Radijatori noću rade s drugačijim eksponentom n'], a: 0, w: 'To je i razlog što kotlovi ne mogu biti birani tačno na prosjek neprekidnog rada.' },
  { q: 'Podstanica dobija toplotnu pumpu. Snaga iz tabele od 300 kW je:', o: ['Isparivačka snaga', 'Električna snaga kompresora', 'Kondenzatorska snaga'], a: 2, w: 'Zadatak kaže da se snaga iz tabele odnosi na kondenzatorsku stranu, a pumpa se dimenzioniše po isparivačkoj.' }];
function Quiz() {
  const quiz = useApp((s) => s.p.quiz), { proj } = useApp.getState(), n = Q.filter((x, i) => quiz[`m1-${i}`] === x.a).length, all = Q.every((_, i) => quiz[`m1-${i}`] !== undefined);
  useEffect(() => { if (n >= 5) act('test'); }, [n]);
  return <div><H right={<span className="text-ink-2">{n} od {Q.length} tačno</span>}>Test znanja</H>{Q.map((x, i) => { const v = quiz[`m1-${i}`]; return <fieldset key={i} className="py-3 border-t border-line"><legend className="sr-only">Pitanje {i + 1}</legend><p className="text-[15px] leading-[21px] font-semibold mb-2">{i + 1}. {x.q}</p>{x.o.map((o, k) => { const on = v === k, right = v !== undefined && k === x.a; return <button key={o} disabled={v !== undefined} onClick={() => proj({ quiz: { ...useApp.getState().p.quiz, [`m1-${i}`]: k } })} className={`w-full min-h-[36px] px-3 py-1.5 mb-1 border text-left flex items-center gap-2 ${right ? 'border-ok' : on ? 'border-amber' : 'border-line enabled:hover:border-line2 enabled:hover:bg-hover'} ${v !== undefined && !right && !on ? 'text-ink-3' : ''}`}><span className="flex-1">{o}</span>{right && <Mark ok />}{on && !right && <Mark ok={false} />}</button>; })}{v !== undefined && <p className="text-ink-2 mt-1.5">{x.w}</p>}</fieldset>; })}
    {all && n < 5 && <Btn onClick={() => { const q = { ...quiz }; Q.forEach((x, i) => { if (q[`m1-${i}`] !== x.a) delete q[`m1-${i}`]; }); proj({ quiz: q }); }}>Ponovi netačna pitanja</Btn>}</div>;
}
function End() {
  const p = useApp((s) => s.p), r = m1Result(p), miss = M1_ACTS.filter((a) => !p.acts[a.id]), s = p.saved.m1;
  return <div className="prose-t"><H>{miss.length ? 'Još ti ostaje' : 'Tačka 1 je završena'}</H>
    {miss.map((a) => <button key={a.id} onClick={() => (a.tab < 0 ? useLab.getState().set({ mode: 'lab', tab: 'zadaci' }) : useApp.getState().proj({ step: a.tab }))} className="w-full min-h-[38px] flex items-center gap-2.5 border-t border-line text-left hover:bg-hover"><Mark ok={false} /><span className="flex-1">{a.n}</span><ArrowRight size={14} className="text-ink-3" /></button>)}
    {s && <div className="mt-4"><H>U izvještaj ide</H><Row k={stName(p.station)} v={n0(s.kw)} u="kW" /><Row k="Specifično opterećenje" v={n1(s.q)} u="W/m²" />{s.kA && <Row k="kA izmjenjivača" v={n2(s.kA)} u="kW/K" />}{s.Qe && <Row k="Isparivačka snaga" v={n1(s.Qe)} u="kW" />}<Row k="Protok primara" v={n2(s.mP)} u="kg/s" /><Row k="Protok sekundara" v={n2(s.mS)} u="kg/s" /></div>}
    <div className="mt-5"><H>Šta treba da znaš odbraniti</H><p>Zašto {n0(r.kw)} kW, a ne {n0(BASE[p.station])} kW ili manje. Odakle površina. Zašto povrat primara ne može ispod 55 °C. Zašto kA držiš konstantnim u tački 6, iako se stvarni koeficijent prelaza mijenja s protokom.</p></div>
    <div className="flex gap-2 mt-5 flex-wrap"><Btn v="amber" onClick={() => openModule(2)}>Sljedeća tačka: cjevovod i DN<ArrowRight size={14} /></Btn><Btn onClick={() => goPage('dokumentacija')}>Pogledaj izvještaj</Btn></div></div>;
}
