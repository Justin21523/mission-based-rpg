import type { SupplyStationDef } from '../../types/supplyStation';

// Advanced phase — one starter supply pad in the HQ area. Authoring data only; edited in ⚔ Combat → Stations.
export const SUPPLY_STATION_SEED: SupplyStationDef[] = [
  {
    id: 'sup_hq', areaId: 'rescue_hq', position: [0, 0, -12], radius: 3,
    restoreEnergy: 0, resetSuperBoost: true, usesRemaining: -1, requiresUnlock: false,
    color: '#34d399', label: 'Supply Pad', enabled: true,
  },
];
