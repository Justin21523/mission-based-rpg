import { usePoll } from './usePoll';
import { usePlayerStore } from '../stores/playerStore';
import { useDebugStore } from '../stores/debugStore';
import { surfaceField } from '../game/path/surfaceField';
import { pathFollow } from '../game/combat/pathFollow';
import { useLevelRunStore, currentZone } from '../stores/levelRunStore';
import { useEditorZoneStore } from '../stores/editorZoneStore';
import { useSkirmishStore } from '../stores/skirmishStore';
import { useThreatCombatStore } from '../stores/threatStore';
import { liveObstacles } from '../stores/obstacleStore';
import { useIncidentStore } from '../stores/incidentStore';
import { useIncidentScenarioStore } from '../stores/incidentScenarioStore';
import { getGeneratorLastSeed } from '../stores/editorIncidentTemplateStore';
import { getRescueLastSeed } from '../stores/editorRescueTemplateStore';
import { lastReaction } from '../game/collision/reactionEngine';

// §22 Debug state overlay — a live read-out of the runtime systems (polled, no per-frame React). Toggle from
// 🧪 Debug → 📊 State overlay; visible during play to make testing the combat / zone / incident systems easy.
const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between gap-3"><span className="text-slate-400">{k}</span><span className="font-mono text-slate-100">{v}</span></div>
);

export const DebugOverlay = () => {
  usePoll(150);
  const pp = usePlayerStore.getState().position;
  const area = usePlayerStore.getState().currentAreaId;
  const god = useDebugStore.getState().godMode;

  const run = useLevelRunStore.getState();
  const lvl = run.levelId ? useEditorZoneStore.getState().levels.find((l) => l.id === run.levelId) : undefined;
  const zone = run.status === 'active' ? currentZone() : null;

  const sk = useSkirmishStore.getState();
  const threats = useThreatCombatStore.getState().active;
  const insts = useIncidentScenarioStore.getState().instances;

  return (
    <div className="pointer-events-none fixed left-2 top-2 z-[70] w-64 select-none rounded-lg border border-violet-700/40 bg-slate-950/80 p-2 text-[11px] leading-relaxed text-slate-200 shadow-2xl backdrop-blur-sm">
      <div className="mb-1 flex items-center justify-between border-b border-slate-700/50 pb-1 text-[10px] font-bold uppercase tracking-wider text-violet-300">
        <span>📊 Debug State</span>{god && <span className="rounded bg-amber-500/30 px-1 text-amber-200">GOD</span>}
      </div>
      <Row k="area" v={area} />
      <Row k="pos" v={pp ? `${pp.x.toFixed(1)}, ${pp.z.toFixed(1)}` : '—'} />
      <Row k="surface" v={surfaceField.currentType || 'ground'} />
      <Row k="pathFollow" v={pathFollow.active ? `${pathFollow.pathId} · ${pathFollow.mode} · ${Math.round(pathFollow.u * 100)}%` : 'off'} />
      <Row k="level" v={run.status === 'idle' ? 'idle' : run.status === 'complete' ? `${lvl?.name ?? ''} ✓` : `${lvl?.name ?? ''}`} />
      <Row k="zone" v={zone ? `${run.zoneIndex + 1}/${lvl?.zones.length ?? 0} · ${zone.name} · ${zone.kind}` : '—'} />
      <Row k="skirmish" v={sk.active ? `${threats} threat(s) · ${Math.ceil(sk.timeLeft)}s${sk.outcome === 'won' ? ' WON' : ''}` : 'off'} />
      <Row k="obstacles" v={String(liveObstacles.filter((o) => !o.dyingAt).length)} />
      <Row k="incidents" v={`${useIncidentStore.getState().activeIds.length} rescue · ${insts.length} traffic`} />
      <Row k="gen seed" v={`T:${getGeneratorLastSeed() || '—'} R:${getRescueLastSeed() || '—'}`} />
      <Row k="last rule" v={lastReaction.ruleName ? `${lastReaction.ruleName} (${lastReaction.sourceType}→${lastReaction.targetType})` : '—'} />
    </div>
  );
};
