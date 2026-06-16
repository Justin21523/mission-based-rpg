import { usePoll } from '../usePoll';
import { useMissionZoneRuntimeStore } from '../../stores/missionZoneRuntimeStore';
import { useDebugStore } from '../../stores/debugStore';
import { getMissionZone, getSegment, getSegmentsForZone, getObjective } from '../../game/mission-zones/missionZoneRegistry';

// Advanced Mission Zone HUD — shown while a mission zone runs. Mission title, current segment + progress, active
// and completed objectives, next-segment locked/unlocked, final progress, and the complete / return messages.
export const MissionZoneHud = () => {
  usePoll(150);
  const rt = useMissionZoneRuntimeStore.getState();
  const debugOn = useDebugStore.getState().showZoneMarkers || useDebugStore.getState().godModeZoneTesting;
  if (!rt.missionZoneId) return null;
  const zone = getMissionZone(rt.missionZoneId);
  if (!zone) return null;
  const segs = getSegmentsForZone(zone.id);
  const idx = segs.findIndex((s) => s.id === rt.activeSegmentId);
  const seg = getSegment(rt.activeSegmentId);
  const completedSegs = segs.filter((s) => rt.segmentStates[s.id] === 'completed').length;

  if (rt.isMissionZoneCompleted) {
    return (
      <div className="pointer-events-none absolute left-1/2 top-24 z-[62] -translate-x-1/2 select-none text-center">
        <div className="rounded-xl border border-emerald-500/60 bg-emerald-900/75 px-6 py-3 shadow-2xl backdrop-blur-sm">
          <div className="text-lg font-bold text-emerald-100">✅ Mission Zone Complete</div>
          <button onClick={() => useMissionZoneRuntimeStore.getState().returnToBase()} className="pointer-events-auto mt-2 rounded-lg border border-emerald-400/60 bg-emerald-600/40 px-4 py-1 text-sm font-semibold text-emerald-50 hover:bg-emerald-600/60">Return to Base</button>
        </div>
      </div>
    );
  }

  const actives = (seg?.objectiveIds ?? []).map(getObjective).filter((o): o is NonNullable<typeof o> => !!o && o.showOnHUD);

  return (
    <div className="pointer-events-none absolute left-2 top-28 z-[62] w-72 select-none rounded-lg border border-sky-700/50 bg-slate-950/75 p-3 text-xs shadow-xl backdrop-blur-sm">
      <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">Mission Zone</div>
      <div className="text-sm font-bold text-slate-100">{zone.title}</div>
      <div className="mt-1 font-semibold text-violet-100">Segment {Math.max(1, idx + 1)} / {segs.length}: {seg?.title ?? '—'}</div>
      <div className="mt-1.5 space-y-0.5">
        {actives.map((o) => {
          const done = rt.completedObjectiveIds.includes(o.id);
          return <div key={o.id} className={done ? 'text-emerald-300' : 'text-slate-300'}>{done ? '✓' : '○'} {o.title}</div>;
        })}
        {actives.length === 0 && <div className="text-slate-500">No objectives.</div>}
      </div>
      <div className="mt-1.5 border-t border-slate-700/50 pt-1 text-[10px] text-slate-400">
        Final progress: {completedSegs}/{segs.length} · Next: {segs[idx + 1] ? (rt.unlockedSegmentIds.includes(segs[idx + 1].id) ? 'Unlocked' : 'Locked') : '—'}
      </div>
      {debugOn && <div className="mt-1 text-[9px] text-amber-300/80">Debug: see 🧪 Debug → Mission Zone panel</div>}
    </div>
  );
};
