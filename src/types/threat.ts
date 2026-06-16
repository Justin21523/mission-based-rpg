// Combat-depth slice — ThreatEntity: a non-creature hazard (runaway machine / shield core / drone …) the player
// neutralizes. This is the slice-level subset of the full design in docs/design/ENEMY_AND_HAZARD_DESIGN.md
// (REFACTOR of the yokai-hunt Yokai). Threats have integrity (hp), optional defense + shield, a weakness, and a
// recoverable attack effect on the player (knockback / timer-drain — NEVER player health, which does not exist).

// Full threat catalogue (ENEMY_AND_HAZARD_DESIGN): melee machine, ranged drone, shielded core, support healers
// (tower/unit), fast jammer, AoE disaster core, and the multi-phase boss crisis core.
export type ThreatKind =
  | 'runawayMachine' | 'drone' | 'shieldCore' | 'repairTower'
  | 'jammer' | 'disasterCore' | 'repairUnit' | 'bossCore';
export const THREAT_KINDS: ThreatKind[] = [
  'runawayMachine', 'drone', 'shieldCore', 'repairTower', 'jammer', 'disasterCore', 'repairUnit', 'bossCore',
];

// Movement/aggro behaviour. chaser→melee, kiter→ranged standoff, ambusher→dash bursts, swarmer→orbits allies,
// patrol→oscillate around spawn, stationary→holds.
export type ThreatBehavior = 'chaser' | 'stationary' | 'kiter' | 'ambusher' | 'swarmer' | 'patrol';
export const THREAT_BEHAVIORS: ThreatBehavior[] = ['chaser', 'stationary', 'kiter', 'ambusher', 'swarmer', 'patrol'];

// How the threat hurts the player — all recoverable, no health. knockback is defendable (parry/block/dodge);
// the rest are avoided by repositioning out of range during the telegraph.
export type ThreatAttackEffect =
  | { type: 'knockback'; strength: number }
  | { type: 'timerDrain'; seconds: number }
  | { type: 'slow'; factor: number; seconds: number }
  | { type: 'energyDrain'; amount: number };
export const ATTACK_EFFECT_TYPES: ThreatAttackEffect['type'][] = ['knockback', 'timerDrain', 'slow', 'energyDrain'];

// What it takes to damage the threat. 'break' is mechanical (shield must be exposed first); the rest are tactical
// hints (which character/approach is intended) shown in the editor/HUD.
export type ThreatWeakness = 'impact' | 'break' | 'control' | 'wind' | 'fire';
export const THREAT_WEAKNESSES: ThreatWeakness[] = ['impact', 'break', 'control', 'wind', 'fire'];

// Boss phase: when integrity drops to/below atHpPct, multiply move speed by statMult, optionally switch behaviour
// and/or re-arm the shield (forces another Break).
export interface ThreatPhase {
  atHpPct: number;            // 0..1 integrity fraction that triggers this phase
  statMult: number;           // move-speed multiplier applied on entering the phase
  newBehavior?: ThreatBehavior;
  addShield?: boolean;
}

export interface ThreatEntity {
  id: string;
  threatKind: ThreatKind;
  modelAssetId?: string;     // optional GLB; falls back to a tinted capsule
  color: string;
  behavior: ThreatBehavior;
  maxHp: number;
  hp: number;                // integrity; 0 = neutralized
  defense: number;           // flat damage reduction (min 1 dmg always lands)
  shielded: boolean;         // true → integrity is immune until `exposed`
  exposed: boolean;          // set true by a 'break' hit (only meaningful when shielded)
  weakness: ThreatWeakness;
  // Position / motion (mutated in place by the layer; no per-frame store writes).
  x: number; y: number; z: number;
  vx: number; vz: number;
  moveSpeed: number;
  aggroRange: number;
  attackRange: number;
  attackRate: number;        // seconds between attacks
  nextAttackAt: number;      // perf-time the next attack is allowed
  attackEffect: ThreatAttackEffect;
  dyingAt: number;           // 0 = alive; else perf-time the neutralize poof started
  // Catalogue extras (optional authoring fields carried through from the spawn def).
  displayName?: string;      // shown on the boss HP bar
  scale?: number;            // visual size multiplier (bosses read large)
  healRate?: number;         // seconds between heal pulses (repairTower/repairUnit)
  healRange?: number;        // radius it heals allies within
  healAmount?: number;       // integrity restored per pulse
  aoeRadius?: number;        // disasterCore ground-slam radius
  linkedEnvState?: string;   // optional env state set on defeat
  linkedIncidentId?: string; // optional incident hook on defeat
  phases?: ThreatPhase[];    // boss phase machine
  // Game-feel + runtime fields (set by the layer/store; not authored, so stamping is unchanged).
  lastHitAt?: number;        // perf-time of the last landed hit — drives the white hit-flash shell
  windUpUntil?: number;      // perf-time a telegraphed attack lands (0/undefined = not winding up)
  knockUntil?: number;       // perf-time the hit-knockback shove ends
  knockX?: number;           // knockback velocity (decays to knockUntil)
  knockZ?: number;
  phaseIndex?: number;       // next boss phase to apply
  nextHealAt?: number;       // perf-time the next heal pulse is allowed
  baseMoveSpeed?: number;    // snapshot of authored moveSpeed (phase statMult multiplies this)
}

// Authoring template a seed/editor produces; the layer stamps a live ThreatEntity from it at spawn.
export interface ThreatSpawnDef {
  id: string;
  threatKind: ThreatKind;
  modelAssetId?: string;
  color: string;
  behavior: ThreatBehavior;
  hp: number;
  defense: number;
  shielded: boolean;
  weakness: ThreatWeakness;
  moveSpeed: number;
  aggroRange: number;
  attackRange: number;
  attackRate: number;
  attackEffect: ThreatAttackEffect;
  spawnOffset: [number, number, number]; // spawn position relative to the player when the skirmish starts
  // Catalogue extras (optional).
  displayName?: string;
  scale?: number;
  healRate?: number;
  healRange?: number;
  healAmount?: number;
  aoeRadius?: number;
  linkedEnvState?: string;
  linkedIncidentId?: string;
  phases?: ThreatPhase[];
}
