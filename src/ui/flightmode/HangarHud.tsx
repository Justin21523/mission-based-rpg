import { useFlightModeStore } from '../../stores/flightModeStore';
import { getMergedPoliCharacter } from '../../stores/editorPoliCharacterStore';
import { CORE_TEAM } from '../../data/characters/coreTeam';
import { useHangarPadStore } from '../../game/flightmode/hangarPad';
import { Btn } from './screenChrome';
import { launchFromHangar } from './onboardingFlow';

// HQ Hangar HUD — shown while phase==='hangar'. A compact bottom strip whose prompt reacts to whether the
// vehicle is parked on the glowing launch pad: drive onto the pad, then Enter (or the enabled button) dispatches.
export const HangarHud = () => {
  const charId = useFlightModeStore((s) => s.selectedCharacterId);
  const onPad = useHangarPadStore((s) => s.onPad);
  const ch = charId ? getMergedPoliCharacter(CORE_TEAM.find((c) => c.id === charId) ?? CORE_TEAM[0]) : null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex flex-col items-center gap-2 px-4">
      <div className="rounded-full bg-black/70 px-4 py-1.5 text-center text-[11px] text-slate-200 ring-1 ring-white/10">
        🏠 <span className="font-bold text-sky-300">HQ Hangar</span> — drive
        {ch ? <> <span className="font-semibold" style={{ color: ch.color }}>{ch.name}</span></> : ' your vehicle'}
        {onPad
          ? <> onto the <span className="font-bold text-emerald-300">launch pad</span> · press <span className="font-bold">Enter</span> to dispatch</>
          : <> to the <span className="font-bold" style={{ color: ch?.color }}>glowing launch pad</span></>}
        <span className="text-slate-400"> · WASD move · Shift sprint · F1 edit</span>
      </div>
      <div className="pointer-events-auto flex gap-3">
        <Btn tone="primary" disabled={!onPad} onClick={launchFromHangar}>{onPad ? 'Dispatch ▶' : 'Drive onto the pad…'}</Btn>
      </div>
    </div>
  );
};
