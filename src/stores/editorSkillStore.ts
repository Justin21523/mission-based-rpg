import { create } from 'zustand';

// ⚔ Combat → Skill — combat-tuning config for the slice's NEW attack mechanics (super energy cost, the
// hold-to-charge curve, and the Break shield-strip attack). Per-character supers stay in the 🤖 POLI tab; this
// only tunes the new cross-character combat layer. Config-singleton (mirrors editorBoostStore). Auto-persisted.
export interface SkillConfig {
  defaultSuperCost: number; // energy a super costs when its move has no explicit energyCost
  chargeMaxSec: number;     // hold time for a full charge
  chargeMaxMult: number;    // full-charge damage/radius multiplier
  breakCost: number;        // energy cost of the Break attack (B)
  breakDamage: number;      // Break attack damage
  breakRange: number;       // Break attack forward reach
  abilityDamage: number;    // base damage/strength of a character's Q combat ability
}

interface EditorSkillState extends SkillConfig {
  set: (patch: Partial<SkillConfig>) => void;
  importState: (data: Partial<SkillConfig>) => void;
  reset: () => void;
}

const STORAGE_KEY = 'r3f-rpg-builder-poli-skill-v1';
const DEFAULTS: SkillConfig = {
  defaultSuperCost: 25,
  chargeMaxSec: 1.1,
  chargeMaxMult: 2,
  breakCost: 20,
  breakDamage: 30,
  breakRange: 7,
  abilityDamage: 35,
};

function persist(s: SkillConfig): void { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* ignore */ } }
function load(): SkillConfig {
  try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) return { ...DEFAULTS, ...JSON.parse(raw) }; } catch { /* ignore */ }
  return { ...DEFAULTS };
}
const pick = (s: EditorSkillState): SkillConfig => ({
  defaultSuperCost: s.defaultSuperCost, chargeMaxSec: s.chargeMaxSec, chargeMaxMult: s.chargeMaxMult,
  breakCost: s.breakCost, breakDamage: s.breakDamage, breakRange: s.breakRange, abilityDamage: s.abilityDamage,
});

export const useEditorSkillStore = create<EditorSkillState>((set, get) => ({
  ...load(),
  set: (patch) => { set(patch); persist(pick(get())); },
  importState: (data) => { set({ ...DEFAULTS, ...data }); persist(pick(get())); },
  reset: () => { set({ ...DEFAULTS }); persist(DEFAULTS); },
}));

export function getSkillConfig(): SkillConfig { return pick(useEditorSkillStore.getState()); }
