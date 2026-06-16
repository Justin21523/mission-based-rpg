// Combat-depth slice — ThreatEntity: a non-creature hazard (runaway machine / shield core / drone …) the player
// neutralizes. This is the slice-level subset of the full design in docs/design/ENEMY_AND_HAZARD_DESIGN.md
// (REFACTOR of the yokai-hunt Yokai). Threats have integrity (hp), optional defense + shield, a weakness, and a
// recoverable attack effect on the player (knockback / timer-drain — NEVER player health, which does not exist).

// Slice kinds (the full catalogue has more): a melee runaway machine + a stationary shielded core.
export type ThreatKind = 'runawayMachine' | 'shieldCore';
export const THREAT_KINDS: ThreatKind[] = ['runawayMachine', 'shieldCore'];

// Movement/aggro behaviour (reuses the yokai behaviour names; slice uses chaser + stationary).
export type ThreatBehavior = 'chaser' | 'stationary';

// How the threat hurts the player — all recoverable, no health.
export type ThreatAttackEffect =
  | { type: 'knockback'; strength: number }
  | { type: 'timerDrain'; seconds: number };

// What it takes to damage the threat. 'impact' = any hit; 'break' = must be exposed by a 'break'-kind attack
// before its integrity can be reduced (shield cores).
export type ThreatWeakness = 'impact' | 'break';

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
  // Game-feel runtime fields (set by the layer/store; not authored in ThreatSpawnDef, so stamping is unchanged).
  lastHitAt?: number;        // perf-time of the last landed hit — drives the white hit-flash shell
  windUpUntil?: number;      // perf-time a telegraphed attack lands (0/undefined = not winding up)
  knockUntil?: number;       // perf-time the hit-knockback shove ends
  knockX?: number;           // knockback velocity (decays to knockUntil)
  knockZ?: number;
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
}
