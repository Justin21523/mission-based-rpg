import { usePoll } from './usePoll';
import { useT } from '../i18n/useT';
import { useSkirmishStore } from '../stores/skirmishStore';
import { useThreatCombatStore, liveThreats } from '../stores/threatStore';
import { useLevelRunStore } from '../stores/levelRunStore';
import { useEditorZoneStore } from '../stores/editorZoneStore';
import { isGodMode } from '../stores/debugStore';
import { inCounterWindow } from '../game/combat/defenseState';

// Combat / zone status HUD (top-centre) — surfaces the skirmish + level-run state in normal play (no Debug
// panel needed). Polled like BoostMeterHud. Shows threats + timer during a fight, the current zone + objective
// during a level run, and a completion banner with a Return button. Renders nothing when nothing is active.
export const CombatStatusHud = () => {
  usePoll(150);
  const t = useT();
  const sk = useSkirmishStore.getState();
  const threats = useThreatCombatStore.getState().active;
  const run = useLevelRunStore.getState();
  const levels = useEditorZoneStore.getState().levels;
  const runLevel = run.levelId ? levels.find((l) => l.id === run.levelId) : undefined;

  // Level complete banner.
  if (run.status === 'complete') {
    return (
      <div className="pointer-events-none absolute left-1/2 top-24 z-[60] -translate-x-1/2 select-none text-center">
        <div className="rounded-xl border border-emerald-500/60 bg-emerald-900/70 px-6 py-3 shadow-2xl backdrop-blur-sm">
          <div className="text-lg font-bold text-emerald-100">✅ {runLevel?.name ?? ''} — {t('levelComplete', 'Complete!')}</div>
          <button
            onClick={() => useLevelRunStore.getState().abort()}
            className="pointer-events-auto mt-2 rounded-lg border border-emerald-400/60 bg-emerald-600/40 px-4 py-1 text-sm font-semibold text-emerald-50 hover:bg-emerald-600/60"
          >{t('returnToPlay', 'Return')}</button>
        </div>
      </div>
    );
  }

  const levelActive = run.status === 'active' && !!runLevel;
  const zone = levelActive ? runLevel!.zones[run.zoneIndex] : undefined;
  const counter = sk.active && inCounterWindow(); // parry just succeeded — bonus window open
  // A live boss (bossCore) gets a dedicated bar at the bottom of the screen.
  const boss = sk.active ? liveThreats.find((b) => b.threatKind === 'bossCore' && !b.dyingAt) : undefined;
  if (!sk.active && !levelActive) return null;

  const objective = zone
    ? (zone.kind === 'explore' ? t('zoneObjReach', 'Reach the marker') : t('zoneObjClear', 'Clear the threats'))
    : '';

  return (
   <>
    {boss && (
      <div className="pointer-events-none absolute bottom-24 left-1/2 z-[60] w-[min(620px,80vw)] -translate-x-1/2 select-none text-center">
        <div className="mb-1 flex items-center justify-center gap-2 text-sm font-extrabold tracking-wide text-fuchsia-100 drop-shadow-[0_0_6px_rgba(232,121,249,0.7)]">
          <span>☣ {boss.displayName ?? t('bossLabel', 'Crisis Core')}</span>
          {!!boss.phases?.length && <span className="text-[11px] font-semibold text-fuchsia-300">{t('bossPhase', 'Phase')} {Math.min((boss.phaseIndex ?? 0) + 1, boss.phases.length)}/{boss.phases.length}</span>}
        </div>
        <div className="h-3 overflow-hidden rounded-full border border-fuchsia-400/50 bg-slate-950/80 shadow-lg">
          <div className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-rose-500 transition-[width] duration-150" style={{ width: `${Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100))}%` }} />
        </div>
      </div>
    )}
    <div className="pointer-events-none absolute left-1/2 top-16 z-[60] -translate-x-1/2 select-none text-center">
      <div className="rounded-lg border border-slate-600/70 bg-slate-950/70 px-4 py-1.5 text-sm shadow-lg backdrop-blur-sm">
        {zone && (
          <div className="font-bold text-violet-100">
            {t('zoneLabel', 'Zone')} {run.zoneIndex + 1}/{runLevel!.zones.length} · {zone.name}
            <span className="ml-2 text-[11px] font-normal text-slate-300">{objective}</span>
          </div>
        )}
        {sk.active && (
          <div className="mt-0.5 flex items-center justify-center gap-3 text-[12px]">
            <span className="font-semibold text-rose-200">⚔ {t('combatThreats', 'Threats')}: {threats}</span>
            {!isGodMode() && <span className="font-mono text-amber-200">⏱ {Math.max(0, Math.ceil(sk.timeLeft))}s</span>}
          </div>
        )}
      </div>
      {counter && (
        <div className="mt-2 animate-pulse text-base font-extrabold tracking-wide text-cyan-200 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]">
          ✦ {t('combatCounter', 'COUNTER!')}
        </div>
      )}
    </div>
   </>
  );
};
