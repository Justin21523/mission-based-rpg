// Advanced phase — staged level → ordered zones. A level plays out as a sequence of zones the player clears in
// order. Combat/boss zones delegate to the existing skirmish (threats referenced by id from editorEnemyStore);
// explore zones clear by reaching an exit point. No player death — see the combat slice. (Supply + obstacles are
// separate area-resident placed entities; see supplyStation.ts / obstacle.ts.)
export type ZoneKind = 'combat' | 'explore' | 'boss';
export const ZONE_KINDS: ZoneKind[] = ['combat', 'explore', 'boss'];

export interface LevelZone {
  id: string;
  name: string;
  kind: ZoneKind;
  threatIds?: string[];                  // combat/boss: editorEnemyStore threat ids spawned for this zone
  exitPoint?: [number, number, number];  // explore: reach this point to clear
  exitRadius?: number;                   // explore: reach distance (default 3)
}

export interface LevelDefinition {
  id: string;
  name: string;
  areaId: string;          // single host area (multi-area deferred)
  zones: LevelZone[];      // ordered; cleared front-to-back
}
