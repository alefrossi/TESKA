import { useEffect } from 'react';
import { Viewport } from './scene/Viewport';
import { useApp } from './store';
import { Bar, Rail } from './ui/Shell';
import { Dock, Inspector, Legend, Points, Profile, SectionUI, Title } from './ui/Home';
import { Module01 } from './academy/Module01';
import { LabView } from './lab/Shell';
import { DEFS } from './lab/registry';
import { useLab } from './lab/state';
import { Report } from './ui/Report';
import { Academy, Sources, Tools, Workspace } from './ui/Pages';

export default function App() {
  const { page, section, module, profile, hover, edit } = useApp(), mode = useLab((s) => s.mode), m1 = module === 1 && !section, def = module && !section && mode === 'lab' ? DEFS[module] : undefined, lab = !!def && page === (module === 1 ? 'blizanac' : 'akademija');
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; const s = useApp.getState(); if (s.comp) s.set({ comp: null }); else if (s.section) { s.openSection(null); s.select(null); } else if (s.edit || s.measure) s.set({ edit: false, measure: null }); else if (s.sel) s.select(null); else if (s.profile) s.set({ profile: false }); else if (s.module) s.set({ module: null }); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const home = page === 'blizanac';
  return (
    <div className="h-full flex flex-col bg-scene">
      <Bar />
      <div className="flex-1 flex min-h-0 max-[820px]:flex-col-reverse">
        <Rail />
        <main className="flex-1 relative min-w-0 min-h-0 overflow-hidden">
          {lab && <LabView key={def!.id} d={def!} />}
          {home && !lab && <>
            {/* uz otvorenu lekciju 3D prikaz zauzima preostali prostor */}
            <div className={`absolute inset-y-0 left-0 ${m1 ? 'right-[560px] max-[1180px]:right-[500px] max-[820px]:right-0 max-[820px]:bottom-[66%]' : section ? 'right-[320px] max-[820px]:right-0 max-[820px]:bottom-[46%]' : profile ? 'right-0 min-[1001px]:bottom-[318px] bottom-[45%]' : 'right-0'}`}><Viewport /></div>
            {section ? <SectionUI /> : <>
              {!m1 && <Title />}{!m1 && !profile && !edit && <Points />}{!m1 && <Inspector />}<Legend />{!m1 && (profile ? <Profile /> : <Dock />)}{m1 && <Module01 />}
              {hover && !m1 && <div className="absolute left-1/2 -translate-x-1/2 top-3 z-10 px-3 py-1 bg-panel border border-line2 whitespace-nowrap pointer-events-none max-[820px]:hidden">{hover}</div>}</>}
          </>}
          {page === 'akademija' && !lab && <Academy />}{page === 'projekat' && <Workspace />}{page === 'alati' && <Tools />}{page === 'dokumentacija' && <Report />}{page === 'izvori' && <Sources />}
        </main>
      </div>
    </div>
  );
}
