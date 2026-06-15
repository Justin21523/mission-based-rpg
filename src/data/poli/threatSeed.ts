import type { ThreatSpawnDef } from '../../types/threat';

// Combat-depth slice — the two starter threats spawned by the debug "Combat slice" skirmish. Authoring data
// only (no editor yet — that is the next batch). A runaway machine that chases and shoves the player (weak to
// any impact), and a stationary shielded core that must be exposed with a 'break' attack before it can be
// neutralized. Tuned for the no-death model: their attacks only knock back / drain the skirmish timer.
export const THREAT_SLICE_SEED: ThreatSpawnDef[] = [
  {
    id: 'thr_runaway',
    threatKind: 'runawayMachine',
    color: '#f97316',
    behavior: 'chaser',
    hp: 60,
    defense: 2,
    shielded: false,
    weakness: 'impact',
    moveSpeed: 3.2,
    aggroRange: 28,
    attackRange: 2.2,
    attackRate: 1.4,
    attackEffect: { type: 'knockback', strength: 9 },
    spawnOffset: [8, 0, 6],
  },
  {
    id: 'thr_shieldcore',
    threatKind: 'shieldCore',
    color: '#38bdf8',
    behavior: 'stationary',
    hp: 90,
    defense: 4,
    shielded: true,
    weakness: 'break',
    moveSpeed: 0,
    aggroRange: 22,
    attackRange: 9,
    attackRate: 2.2,
    attackEffect: { type: 'timerDrain', seconds: 2 },
    spawnOffset: [-9, 0, 10],
  },
];
