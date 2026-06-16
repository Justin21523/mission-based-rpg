import type { SupplyStationDef } from '../../types/supplyStation';

// Advanced phase — one starter supply pad in the HQ area. Authoring data only; edited in ⚔ Combat → Stations.
export const SUPPLY_STATION_SEED: SupplyStationDef[] = [
  {
    id: 'sup_hq', areaId: 'rescue_hq', position: [0, 0, -12], radius: 3,
    restoreEnergy: 0, resetSuperBoost: true, usesRemaining: -1, requiresUnlock: false,
    color: '#34d399', label: 'Supply Pad', enabled: true,
  },
  // Bound to the Factory Floor combat segment — only available while that segment is active.
  {
    id: 'sup_factory', areaId: 'rescue_hq', position: [-3, 0, 20], radius: 3,
    restoreEnergy: 0, resetSuperBoost: true, usesRemaining: -1, requiresUnlock: false,
    missionSegmentId: 'mzs_f_combat', color: '#34d399', label: 'Field Resupply', enabled: true,
  },
];
