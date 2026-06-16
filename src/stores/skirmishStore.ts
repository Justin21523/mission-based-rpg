import { create } from 'zustand';
import { useThreatCombatStore, liveThreats } from './threatStore';
import { usePlayerStore } from './playerStore';
import { useEditorEnemyStore } from './editorEnemyStore';
import { isGodMode } from './debugStore';
import type { ThreatEntity, ThreatSpawnDef } from '../types/threat';

// Combat-depth slice — a lean, NO-DEATH skirmish: start spawns the seed threats around the player and runs a
// timer. Threat hits drain the timer; neutralizing all threats wins; the timer reaching 0 RETRIES (resets
// threats + clock) — the player never dies. This is the testable harness until the Zone model lands.
const DEFAULT_TIME_LIMIT = 60;
let uid = 0;

function stamp(def: ThreatSpawnDef): ThreatEntity {
  const p = usePlayerStore.getState().position ?? { x: 0, y: 0, z: 0 };
  return {
    id: `thr_${uid++}`,
    threatKind: def.threatKind,
    modelAssetId: def.modelAssetId,
    color: def.color,
    behavior: def.behavior,
    maxHp: def.hp,
    hp: def.hp,
    defense: def.defense,
    shielded: def.shielded,
    exposed: false,
    weakness: def.weakness,
    x: p.x + def.spawnOffset[0],
    y: p.y + def.spawnOffset[1],
    z: p.z + def.spawnOffset[2],
    vx: 0, vz: 0,
    moveSpeed: def.moveSpeed,
    aggroRange: def.aggroRange,
    attackRange: def.attackRange,
    attackRate: def.attackRate,
    nextAttackAt: 0,
    attackEffect: def.attackEffect,
    dyingAt: 0,
    // Catalogue extras + boss/heal runtime init.
    displayName: def.displayName,
    scale: def.scale,
    healRate: def.healRate,
    healRange: def.healRange,
    healAmount: def.healAmount,
    aoeRadius: def.aoeRadius,
    linkedEnvState: def.linkedEnvState,
    linkedIncidentId: def.linkedIncidentId,
    phases: def.phases,
    phaseIndex: 0,
    nextHealAt: 0,
    baseMoveSpeed: def.moveSpeed,
  };
}

// The threat list used for the current/last run (so retry re-spawns the same set). null → use the Enemy editor's
// full list (the standalone debug skirmish); a zone passes its own subset.
let currentList: ThreatSpawnDef[] | null = null;

function spawnAll(): void {
  const tc = useThreatCombatStore.getState();
  tc.clear();
  for (const def of currentList ?? useEditorEnemyStore.getState().threats) tc.spawn(stamp(def));
}

interface SkirmishState {
  active: boolean;
  outcome: 'none' | 'won';
  timeLeft: number;
  timeLimit: number;
  start: (threats?: ThreatSpawnDef[]) => void;
  stop: () => void;
  retry: () => void;
  tick: (dt: number) => void;
  drain: (sec: number) => void;
}

export const useSkirmishStore = create<SkirmishState>((set, get) => ({
  active: false,
  outcome: 'none',
  timeLeft: DEFAULT_TIME_LIMIT,
  timeLimit: DEFAULT_TIME_LIMIT,
  start: (threats) => { currentList = threats ?? null; set({ active: true, outcome: 'none', timeLeft: get().timeLimit }); spawnAll(); },
  stop: () => { currentList = null; set({ active: false, outcome: 'none' }); useThreatCombatStore.getState().clear(); },
  retry: () => { set({ outcome: 'none', timeLeft: get().timeLimit }); spawnAll(); },
  tick: (dt) => {
    const s = get();
    if (!s.active) return;
    // Win when every threat is neutralized (and at least one existed this run).
    if (useThreatCombatStore.getState().active === 0 && liveThreats.length === 0) {
      set({ active: false, outcome: 'won' });
      return;
    }
    if (isGodMode()) return; // God Mode: the timer never drains or fails
    const timeLeft = s.timeLeft - dt;
    if (timeLeft <= 0) { get().retry(); return; } // NO death — reset and try again
    set({ timeLeft });
  },
  drain: (sec) => set({ timeLeft: Math.max(0, get().timeLeft - sec) }),
}));
