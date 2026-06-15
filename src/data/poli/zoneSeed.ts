import type { LevelDefinition } from '../../types/zone';

// Advanced phase — a starter demo level showing the zone progression: explore → combat → boss. Combat/boss
// zones reference threat ids from the Enemy editor (threatSeed.ts ids). Authoring data only; played via
// 🧪 Debug → ▶ Start level.
export const ZONE_SEED: LevelDefinition[] = [
  {
    id: 'lvl_demo',
    name: 'Old Town Drill',
    areaId: 'rescue_hq',
    zones: [
      { id: 'z_explore', name: 'Approach', kind: 'explore', exitPoint: [14, 0, 0], exitRadius: 3 },
      { id: 'z_combat', name: 'Clear the Machines', kind: 'combat', threatIds: ['thr_runaway'] },
      { id: 'z_boss', name: 'Hazard Core', kind: 'boss', threatIds: ['thr_shieldcore'] },
    ],
  },
];
