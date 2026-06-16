import type { ObstacleDef } from '../../types/obstacle';

// Advanced phase — starter obstacles in the HQ area: a cracked wall (break it with any attack) and a shielded
// core (needs B to expose first). Authoring data only; edited in ⚔ Combat → Obstacles.
export const OBSTACLE_SEED: ObstacleDef[] = [
  { id: 'obs_wall', areaId: 'rescue_hq', position: [10, 0, -6], hp: 40, defense: 1, shielded: false, weakness: 'impact', color: '#a16207', label: 'Cracked Wall', blocks: true, enabled: true },
  { id: 'obs_core', areaId: 'rescue_hq', position: [-10, 0, -6], hp: 70, defense: 3, shielded: true, weakness: 'break', color: '#7c3aed', label: 'Locked Core', blocks: true, enabled: true },
  // Bound to the Factory Floor combat segment — only present while that segment is active.
  { id: 'obs_factory', areaId: 'rescue_hq', position: [3, 0, 20], hp: 50, defense: 2, shielded: false, weakness: 'impact', color: '#b45309', label: 'Factory Debris', blocks: true, missionSegmentId: 'mzs_f_combat', enabled: true },
];
