import { Btn } from './screenChrome';
import { enterPoliWorld } from './onboardingFlow';

// Shown while phase==='flyaround': a compact prompt + the player-paced handoff into POLI's world.
export const FlightHud = () => (
  <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex flex-col items-center gap-2 px-4">
    <div className="rounded-full bg-black/70 px-4 py-1.5 text-center text-[11px] text-slate-200 ring-1 ring-white/10">
      ✈ <span className="font-bold text-sky-300">Fly around the base</span> — hold
      <span className="text-slate-100"> W</span> to cruise · drag to look around
    </div>
    <div className="pointer-events-auto flex gap-3">
      <Btn tone="primary" onClick={enterPoliWorld}>Enter town ▶</Btn>
    </div>
  </div>
);
