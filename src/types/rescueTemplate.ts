import type { IncidentType, RescueStageType, SafetyLesson } from './incident';

// Rule-based RESCUE incident generator templates — generation RULES (not authored incidents). The rescue
// generator picks a template, rolls its ranges with a seeded RNG, and emits a validated IncidentDefinition that
// runs through the EXISTING rescue runtime (markers, staged mini-game, debrief). Mirrors incidentTemplate.ts
// (which targets the traffic IncidentScenarioDefinition family).
export interface RescueStageRecipe {
  kind: RescueStageType;        // 'action' (press E) | 'waypoints' (visit spots)
  title: string;
  description: string;
  countRange: [number, number]; // action → actionCount; waypoints → number of spots
  timeLimitRange: [number, number];
  retryHint: string;
}

export interface RescueIncidentTemplate {
  id: string;
  flavour: string;              // human label (e.g. "Flat tyre")
  type: IncidentType;           // fire | flat_tire | lost_pet | road_water | …
  enabled: boolean;
  weight: number;               // weighted pick across enabled templates
  stageRecipes: RescueStageRecipe[];
  rewardExpBase: number;        // base exp (the generator may scale it)
  safetyLesson: SafetyLesson;
}
