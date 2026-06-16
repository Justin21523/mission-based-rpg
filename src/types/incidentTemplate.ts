import type { IncidentCategory } from './trafficIncident';

// Rule-based incident generator TEMPLATES (generation RULES, not authored scenarios). The generator picks a
// template, rolls its ranges with a seeded RNG, and emits a validated IncidentScenarioDefinition that flows
// through the EXISTING traffic-incident director/runner (timeline, resolve, cleanup). Mirrors questTemplates.ts.

// A small action descriptor the generator expands into IncidentAction[] (kept minimal + child-friendly).
export type IncidentRecipeAction =
  | { kind: 'spawnVehicle'; vehicleType: string }
  | { kind: 'spawnObstacle'; obstacleId: string }
  | { kind: 'blockRoad' }                               // partial block (followers reroute)
  | { kind: 'setVehicleState'; participant: string; state: 'breakdown' | 'overheat' | 'stopped' | 'distracted' }
  | { kind: 'npcReaction'; reaction: string }           // an IncidentReaction value
  | { kind: 'notifyRescue' }
  | { kind: 'emitEvent'; event: string };

export interface IncidentTimelineRecipe {
  atSeconds: number;
  actions: IncidentRecipeAction[];
}

export interface IncidentTemplateRule {
  id: string;
  flavour: string;                 // human label (e.g. "Stalled car")
  category: IncidentCategory;      // breakdown | cargoDrop | collision | …
  enabled: boolean;
  weight: number;                  // weighted pick across enabled templates
  severityRange: [number, number]; // rolled 1..5
  participantsRange: [number, number];
  resolutionWindowSec: [number, number]; // timeout window rolled in this range
  rewardCoinsBase?: number;        // optional base coins (else severity×10 in the runner)
  rescueIncidentId?: string;       // optional hand-off to a real rescue incident on player-reach
  setupRecipe: IncidentRecipeAction[];
  timelineRecipe: IncidentTimelineRecipe[];
  cleanupEvent?: string;           // emitEvent on cleanup
}

export interface IncidentGeneratorConfig {
  enabled: boolean;
  lastSeed: number;                // the seed of the most recent generation (for replay)
}
