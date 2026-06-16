import { create } from 'zustand';

// ⚔ Combat → Defense — tuning for the no-death defense layer (parry / block / dodge). Read by defenseState.ts
// and the player hit-resolution. Config-singleton (mirrors editorBoostStore). Auto-persisted.
export interface DefenseConfig {
  parryWindowSec: number;     // how long a tap-parry stays active
  dodgeIFramesSec: number;    // invulnerability window of a dodge
  counterWindowSec: number;   // counter window opened by a successful parry
  blockKnockbackMult: number; // knockback multiplier while blocking (0 = none, 1 = full)
  parryEnergyReward: number;  // energy gained on a clean parry
  telegraphSec: number;       // threat attack wind-up time (the red-ring tell before a hit lands)
  parrySlowmoSec: number;     // brief slow-mo "moment" granted by a clean parry
  parryCounterDamage: number; // damage of the auto counter-burst on a clean parry
}

interface EditorDefenseState extends DefenseConfig {
  set: (patch: Partial<DefenseConfig>) => void;
  importState: (data: Partial<DefenseConfig>) => void;
  reset: () => void;
}

const STORAGE_KEY = 'r3f-rpg-builder-poli-defense-v1';
const DEFAULTS: DefenseConfig = {
  parryWindowSec: 0.22,
  dodgeIFramesSec: 0.3,
  counterWindowSec: 0.6,
  blockKnockbackMult: 0.35,
  parryEnergyReward: 20,
  telegraphSec: 0.5,
  parrySlowmoSec: 0.45,
  parryCounterDamage: 40,
};

function persist(s: DefenseConfig): void { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* ignore */ } }
function load(): DefenseConfig {
  try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) return { ...DEFAULTS, ...JSON.parse(raw) }; } catch { /* ignore */ }
  return { ...DEFAULTS };
}
const pick = (s: EditorDefenseState): DefenseConfig => ({
  parryWindowSec: s.parryWindowSec, dodgeIFramesSec: s.dodgeIFramesSec, counterWindowSec: s.counterWindowSec,
  blockKnockbackMult: s.blockKnockbackMult, parryEnergyReward: s.parryEnergyReward,
  telegraphSec: s.telegraphSec, parrySlowmoSec: s.parrySlowmoSec, parryCounterDamage: s.parryCounterDamage,
});

export const useEditorDefenseStore = create<EditorDefenseState>((set, get) => ({
  ...load(),
  set: (patch) => { set(patch); persist(pick(get())); },
  importState: (data) => { set({ ...DEFAULTS, ...data }); persist(pick(get())); },
  reset: () => { set({ ...DEFAULTS }); persist(DEFAULTS); },
}));

export function getDefenseConfig(): DefenseConfig { return pick(useEditorDefenseStore.getState()); }
