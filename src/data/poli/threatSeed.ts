import type { ThreatSpawnDef } from '../../types/threat';

// Combat-depth slice — the full threat catalogue (ENEMY_AND_HAZARD_DESIGN) used to seed the Enemy editor and the
// debug "Combat slice" skirmish. Each kind reads as a distinct role: melee chaser, ranged kiter, shielded core,
// support healers (tower/unit), fast jammer, AoE disaster core, and a multi-phase boss. All attacks are
// recoverable (knockback / timer-drain / slow / energy-drain — never player health). New saves merge these in via
// editorEnemyStore.mergeMissingFromSeed.
export const THREAT_SLICE_SEED: ThreatSpawnDef[] = [
  {
    id: 'thr_runaway',
    threatKind: 'runawayMachine', color: '#f97316', behavior: 'chaser',
    hp: 60, defense: 2, shielded: false, weakness: 'impact',
    moveSpeed: 3.2, aggroRange: 28, attackRange: 2.2, attackRate: 1.4,
    attackEffect: { type: 'knockback', strength: 9 }, spawnOffset: [8, 0, 6],
  },
  {
    id: 'thr_shieldcore',
    threatKind: 'shieldCore', color: '#38bdf8', behavior: 'stationary',
    hp: 90, defense: 4, shielded: true, weakness: 'break',
    moveSpeed: 0, aggroRange: 22, attackRange: 9, attackRate: 2.2,
    attackEffect: { type: 'timerDrain', seconds: 2 }, spawnOffset: [-9, 0, 10],
  },
  {
    // Ranged kiter that keeps its distance and slows the player.
    id: 'thr_drone',
    threatKind: 'drone', color: '#a78bfa', behavior: 'kiter',
    hp: 45, defense: 1, shielded: false, weakness: 'wind',
    moveSpeed: 4.5, aggroRange: 32, attackRange: 10, attackRate: 2,
    attackEffect: { type: 'slow', factor: 0.5, seconds: 2 }, spawnOffset: [12, 0, -6],
  },
  {
    // Support tower: holds position and heals nearby threats — disable it first.
    id: 'thr_repairtower',
    threatKind: 'repairTower', color: '#34d399', behavior: 'stationary',
    hp: 75, defense: 3, shielded: false, weakness: 'impact',
    moveSpeed: 0, aggroRange: 16, attackRange: 7, attackRate: 3,
    attackEffect: { type: 'timerDrain', seconds: 1 }, spawnOffset: [-12, 0, -4],
    healRate: 3, healRange: 13, healAmount: 12,
  },
  {
    // Fast ambusher that dashes in and drains the clock.
    id: 'thr_jammer',
    threatKind: 'jammer', color: '#fbbf24', behavior: 'ambusher',
    hp: 40, defense: 1, shielded: false, weakness: 'control',
    moveSpeed: 7, aggroRange: 34, attackRange: 2.6, attackRate: 1.2,
    attackEffect: { type: 'timerDrain', seconds: 2.5 }, spawnOffset: [6, 0, -12],
  },
  {
    // Armored stationary core with a big telegraphed ground slam.
    id: 'thr_disastercore',
    threatKind: 'disasterCore', color: '#ef4444', behavior: 'stationary',
    hp: 120, defense: 5, shielded: false, weakness: 'fire',
    moveSpeed: 0, aggroRange: 20, attackRange: 7, attackRate: 3.2,
    attackEffect: { type: 'knockback', strength: 13 }, spawnOffset: [0, 0, 14], aoeRadius: 7,
  },
  {
    // Mobile support drone that orbits the pack and heals (weak alone).
    id: 'thr_repairunit',
    threatKind: 'repairUnit', color: '#22d3ee', behavior: 'swarmer',
    hp: 35, defense: 1, shielded: false, weakness: 'control',
    moveSpeed: 5, aggroRange: 28, attackRange: 6, attackRate: 3,
    attackEffect: { type: 'energyDrain', amount: 10 }, spawnOffset: [-6, 0, -12],
    healRate: 2.5, healRange: 9, healAmount: 8,
  },
  {
    // Multi-phase boss: starts shielded (break it), speeds up + re-arms its shield as it loses integrity.
    id: 'thr_boss',
    threatKind: 'bossCore', color: '#e879f9', behavior: 'chaser',
    hp: 320, defense: 4, shielded: true, weakness: 'break',
    moveSpeed: 2.6, aggroRange: 42, attackRange: 3.6, attackRate: 1.6,
    attackEffect: { type: 'knockback', strength: 14 }, spawnOffset: [0, 0, 16],
    displayName: 'Crisis Core', scale: 2.3,
    phases: [
      { atHpPct: 0.66, statMult: 1.3, newBehavior: 'chaser' },
      { atHpPct: 0.4, statMult: 1.6, newBehavior: 'ambusher', addShield: true },
      { atHpPct: 0.2, statMult: 2, newBehavior: 'chaser', addShield: true },
    ],
  },
];
