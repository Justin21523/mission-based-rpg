import { useState } from 'react';
import { usePoll } from './usePoll';
import { useT } from '../i18n/useT';
import { useLevelRunStore } from '../stores/levelRunStore';
import { useEditorZoneStore } from '../stores/editorZoneStore';

// Mission launcher (top-right) — lets the player start an authored staged level in normal play, without the
// F1 Debug panel. Hidden while a level run is active (CombatStatusHud takes over). Interactive (pointer-events).
export const MissionLauncherHud = () => {
  usePoll(200);
  const t = useT();
  const [open, setOpen] = useState(false);
  const levels = useEditorZoneStore((s) => s.levels);
  const status = useLevelRunStore.getState().status;
  if (status === 'active' || levels.length === 0) return null;

  return (
    <div className="pointer-events-auto absolute right-3 top-16 z-[60] select-none text-right">
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-lg border border-violet-500/60 bg-violet-700/40 px-3 py-1 text-sm font-semibold text-violet-50 shadow-lg backdrop-blur-sm hover:bg-violet-700/60"
      >🎯 {t('missions', 'Missions')}</button>
      {open && (
        <div className="mt-1 w-52 rounded-lg border border-slate-600/70 bg-slate-950/85 p-1 shadow-2xl backdrop-blur-sm">
          {levels.map((l) => (
            <button
              key={l.id}
              onClick={() => { useLevelRunStore.getState().start(l.id); setOpen(false); }}
              className="block w-full rounded px-2 py-1 text-left text-xs font-medium text-slate-200 hover:bg-violet-600/30"
            >▶ {l.name} <span className="text-[10px] text-slate-500">· {l.zones.length} zones</span></button>
          ))}
        </div>
      )}
    </div>
  );
};
