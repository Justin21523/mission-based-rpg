import { useMemo, useState } from 'react';
import { ScreenFrame, Btn, panel } from './screenChrome';
import { CORE_TEAM } from '../../data/characters/coreTeam';
import { getMergedPoliCharacter } from '../../stores/editorPoliCharacterStore';
import { useFlightModeStore } from '../../stores/flightModeStore';
import { useTransformStore, POLI_ROSTER } from '../../stores/transformStore';
import { usePlayerStore } from '../../stores/playerStore';
import { getWorldArea } from '../../stores/editorWorldStore';
import { enterPoliWorld } from './onboardingFlow';

const HANGAR_AREA = 'area_hq_interior';

// Onboarding character select — pick a playable character, become it, then drive into the HQ Hangar (the
// small indoor start space). Only fully-playable roster members (vehicle + robot models) are selectable.
export const CharacterSelectScreen = () => {
  const roster = useMemo(
    () => CORE_TEAM.filter((c) => POLI_ROSTER.includes(c.id)).map((c) => getMergedPoliCharacter(c)),
    [],
  );
  const [selId, setSelId] = useState<string | null>(roster[0]?.id ?? null);
  const to = useFlightModeStore((s) => s.to);
  const selected = roster.find((c) => c.id === selId) ?? null;

  const confirm = () => {
    if (!selId) return;
    useFlightModeStore.getState().pick(selId);
    useTransformStore.getState().setCharacter(selId);
    // Reliably drop the player INSIDE the HQ Hangar (don't depend only on the App mount effect).
    const sp = getWorldArea(HANGAR_AREA)?.spawnPoint ?? { x: 0, y: 1.5, z: 6 };
    usePlayerStore.getState().travelToArea(HANGAR_AREA, sp);
    to('hangar'); // into the indoor HQ Hangar; drive onto the launch pad to dispatch
  };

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
                <Btn tone="ghost" onClick={enterPoliWorld}>Skip ▶ (dev)</Btn>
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
