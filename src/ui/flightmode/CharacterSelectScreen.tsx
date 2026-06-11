import { useMemo, useState } from 'react';
import { ScreenFrame, Btn, panel } from './screenChrome';
import { CORE_TEAM } from '../../data/characters/coreTeam';
import { getMergedPoliCharacter } from '../../stores/editorPoliCharacterStore';
import { useFlightModeStore } from '../../stores/flightModeStore';

// Onboarding character select — pick a CORE_TEAM character, then launch into the base flow (Batch A: straight
// into the world; later batches insert the hangar/launch/fly-around before 'done').
export const CharacterSelectScreen = () => {
  const roster = useMemo(() => CORE_TEAM.map((c) => getMergedPoliCharacter(c)), []);
  const [selId, setSelId] = useState<string | null>(roster[0]?.id ?? null);
  const pick = useFlightModeStore((s) => s.pick);
  const to = useFlightModeStore((s) => s.to);
  const skip = useFlightModeStore((s) => s.skip);
  const selected = roster.find((c) => c.id === selId) ?? null;

  const confirm = () => { if (selId) { pick(selId); to('done'); } }; // Batch B/C will route to 'hangar' instead

  return (
    <ScreenFrame title="Choose your rescuer" subtitle="dispatch crew">
      <div className="grid h-full grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid min-h-0 auto-rows-min grid-cols-2 gap-3 overflow-auto pr-1 sm:grid-cols-3">
          {roster.map((c) => {
            const sel = c.id === selId;
            return (
              <button
                key={c.id}
                onClick={() => setSelId(c.id)}
                className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${sel ? 'border-sky-400 bg-sky-500/10' : 'border-slate-700 bg-slate-900/50 hover:bg-slate-800/60'}`}
              >
                <span className="h-3 w-3 rounded-full ring-2 ring-white/40" style={{ background: c.color }} />
                <span className="text-sm font-bold text-slate-100">{c.name}</span>
                <span className="text-[11px] text-slate-400">{c.role}</span>
              </button>
            );
          })}
        </div>

        <div className={`flex min-h-0 flex-col ${panel} p-4`}>
          {selected ? (
            <>
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg font-black text-slate-100">{selected.name} <span className="text-xs text-slate-400">{selected.nameZhTW}</span></h2>
                <span className="h-4 w-4 rounded-full ring-2 ring-white/50" style={{ background: selected.color }} />
              </div>
              <p className="mt-2 text-xs text-slate-300">{selected.description}</p>
              <div className="mt-3 text-[11px] text-slate-400">Role: {selected.role}</div>
              {selected.abilityName && <div className="text-[11px] text-slate-400">Ability: {selected.abilityName}</div>}
              {selected.supers && <div className="text-[11px] text-slate-400">Super moves: {selected.supers.length}</div>}
              <div className="mt-auto flex justify-between pt-4">
                <Btn tone="ghost" onClick={skip}>Skip ▶ (dev)</Btn>
                <Btn tone="primary" disabled={!selId} onClick={confirm}>Dispatch →</Btn>
              </div>
            </>
          ) : (
            <div className="m-auto text-sm text-slate-400">Select a character.</div>
          )}
        </div>
      </div>
    </ScreenFrame>
  );
};
