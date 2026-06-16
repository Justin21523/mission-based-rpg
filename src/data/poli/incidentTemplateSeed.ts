import type { IncidentTemplateRule } from '../../types/incidentTemplate';

// Rule-based incident generator templates — child-friendly, recoverable (severity ≤ 3), mirroring the authored
// trafficScenarioSeed flavours (stall / cargo drop / gentle bump). Edited in the 🚨 Incidents → Generator UI.
export const INCIDENT_TEMPLATE_SEED: IncidentTemplateRule[] = [
  {
    id: 'gtpl_breakdown', flavour: 'Stalled car', category: 'breakdown', enabled: true, weight: 1,
    severityRange: [1, 2], participantsRange: [1, 1], resolutionWindowSec: [55, 70],
    setupRecipe: [
      { kind: 'spawnVehicle', vehicleType: 'sedan' },
      { kind: 'blockRoad' },
      { kind: 'npcReaction', reaction: 'stopAndLook' },
    ],
    timelineRecipe: [
      { atSeconds: 1, actions: [{ kind: 'setVehicleState', participant: 'v0', state: 'breakdown' }] },
      { atSeconds: 3, actions: [{ kind: 'emitEvent', event: 'breakdown_smoke' }] },
    ],
    cleanupEvent: 'breakdown_cleared',
  },
  {
    id: 'gtpl_cargo', flavour: 'Dropped cargo', category: 'cargoDrop', enabled: true, weight: 1,
    severityRange: [2, 3], participantsRange: [1, 1], resolutionWindowSec: [55, 75],
    setupRecipe: [
      { kind: 'spawnVehicle', vehicleType: 'truck' },
      { kind: 'spawnObstacle', obstacleId: 'crate' },
      { kind: 'blockRoad' },
      { kind: 'npcReaction', reaction: 'warnOthers' },
    ],
    timelineRecipe: [
      { atSeconds: 2, actions: [{ kind: 'spawnObstacle', obstacleId: 'crate2' }] },
      { atSeconds: 4, actions: [{ kind: 'emitEvent', event: 'cargo_scattered' }] },
    ],
    cleanupEvent: 'cargo_cleared',
  },
  {
    id: 'gtpl_bump', flavour: 'Gentle bump', category: 'collision', enabled: true, weight: 1,
    severityRange: [2, 3], participantsRange: [2, 2], resolutionWindowSec: [60, 80],
    rescueIncidentId: 'incident_harbor_brake',
    setupRecipe: [
      { kind: 'spawnVehicle', vehicleType: 'sedan' },
      { kind: 'spawnVehicle', vehicleType: 'sedan' },
      { kind: 'blockRoad' },
      { kind: 'npcReaction', reaction: 'stopAndLook' },
    ],
    timelineRecipe: [
      { atSeconds: 1, actions: [{ kind: 'setVehicleState', participant: 'v0', state: 'stopped' }, { kind: 'setVehicleState', participant: 'v1', state: 'stopped' }] },
      { atSeconds: 3, actions: [{ kind: 'npcReaction', reaction: 'callRescue' }, { kind: 'notifyRescue' }] },
    ],
    cleanupEvent: 'collision_cleared',
  },
];
