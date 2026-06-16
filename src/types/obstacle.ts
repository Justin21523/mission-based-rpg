// Advanced phase — a destructible obstacle / blocker. Area-resident (absolute position). Takes attack damage
// like a threat but never moves or attacks; "clearing" it (hp → 0) removes the blocker. Shielded obstacles must
// be exposed with a Break (B) attack first. Authored in ⚔ Combat → Obstacles.
export type ObstacleWeakness = 'impact' | 'break';

export interface ObstacleDef {
  id: string;
  areaId: string;
  position: [number, number, number];
  hp: number;
  defense: number;
  shielded: boolean;       // integrity immune until exposed by a 'break' hit
  weakness: ObstacleWeakness;
  color: string;
  label?: string;
  blocks: boolean;         // authoring intent flag (a solid collider hookup is a later step)
  zoneId?: string;         // gate: only present during this level zone (empty = area-resident, always on)
  missionSegmentId?: string; // gate: only present during this mission-zone segment (empty = not segment-gated)
  enabled: boolean;
}
