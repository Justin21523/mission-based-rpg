// Advanced phase — a placed supply / repair station. Standing on it restores ENERGY (the unified boost meter)
// and optionally ends an active super-boost cooldown; it never restores "HP" (there is none — no-death model).
// Area-resident (absolute position), authored in ⚔ Combat → Stations.
export interface SupplyStationDef {
  id: string;
  areaId: string;
  position: [number, number, number];
  radius: number;             // proximity radius that triggers a restock
  restoreEnergy: number;      // energy granted per use (0 = fill to max)
  resetSuperBoost: boolean;   // also end an active super-boost (frees it to re-trigger)
  usesRemaining: number;      // -1 = infinite
  requiresUnlock: boolean;    // disabled while threats are live nearby (must clear first)
  zoneId?: string;            // gate: only active during this level zone (empty = area-resident, always on)
  missionSegmentId?: string;  // gate: only active during this mission-zone segment (empty = not segment-gated)
  color: string;
  label?: string;
  enabled: boolean;
}
