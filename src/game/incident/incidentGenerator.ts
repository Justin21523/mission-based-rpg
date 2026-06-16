import type { IncidentScenarioDefinition, IncidentAction, IncidentReaction } from '../../types/trafficIncident';
import type { IncidentRecipeAction, IncidentTemplateRule } from '../../types/incidentTemplate';
import { getIncidentTemplates } from '../../stores/editorIncidentTemplateStore';
import { makeRng, randInt, type Rng } from './seededRng';

// Rule-based incident generator — picks an enabled template (weighted), rolls its ranges with a seeded RNG, and
// emits an IncidentScenarioDefinition that runs through the EXISTING traffic-incident director/runner. A given
// seed reproduces the same scenario (replay). Location is picked by the runner (as for authored scenarios).

function expand(a: IncidentRecipeAction): IncidentAction {
  switch (a.kind) {
    case 'spawnVehicle': return { type: 'spawnVehicle', vehicleType: a.vehicleType };
    case 'spawnObstacle': return { type: 'spawnObstacle', obstacleId: a.obstacleId };
    case 'blockRoad': return { type: 'blockRoad', pathId: '', partial: true };
    case 'setVehicleState': return { type: 'setVehicleState', participant: a.participant, state: a.state };
    case 'npcReaction': return { type: 'npcReaction', npcSelector: 'nearby', reaction: a.reaction as IncidentReaction };
    case 'notifyRescue': return { type: 'notifyRescue' };
    case 'emitEvent': return { type: 'emitEvent', event: a.event };
  }
}

function weightedPick(rng: Rng, templates: IncidentTemplateRule[]): IncidentTemplateRule | null {
  const enabled = templates.filter((t) => t.enabled && t.weight > 0);
  if (enabled.length === 0) return null;
  const total = enabled.reduce((s, t) => s + t.weight, 0);
  let r = rng() * total;
  for (const t of enabled) { r -= t.weight; if (r <= 0) return t; }
  return enabled[enabled.length - 1];
}

// Build a scenario from a template + seed. Returns null when no enabled template exists.
export function generateScenario(seed: number): IncidentScenarioDefinition | null {
  const rng = makeRng(seed);
  const tpl = weightedPick(rng, getIncidentTemplates());
  if (!tpl) return null;

  const severity = randInt(rng, tpl.severityRange[0], tpl.severityRange[1]);
  const window = randInt(rng, tpl.resolutionWindowSec[0], tpl.resolutionWindowSec[1]);
  const setupActions = tpl.setupRecipe.map(expand);
  const participants = setupActions.filter((a) => a.type === 'spawnVehicle').length || 1;

  return {
    id: `gen_${seed}`,
    name: `${tpl.flavour}`,
    enabled: true,
    category: tpl.category,
    severity,
    sourceConfidence: 'GameAdaptation',
    requiredLocationTags: [],
    minParticipants: participants,
    maxParticipants: participants,
    cooldown: 30,
    globalCooldown: 10,
    maxConcurrentInstances: 1,
    triggerMode: 'randomWeighted',
    weight: 1,
    rewardCoins: tpl.rewardCoinsBase,
    rescueIncidentId: tpl.rescueIncidentId,
    setupActions,
    timeline: tpl.timelineRecipe.map((step) => ({ atSeconds: step.atSeconds, actions: step.actions.map(expand) })),
    resolutionConditions: [{ type: 'playerReached', radius: 4 + severity }, { type: 'timeout', seconds: window }],
    cleanupActions: tpl.cleanupEvent ? [{ type: 'emitEvent', event: tpl.cleanupEvent }] : [],
  };
}
