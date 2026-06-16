import type { IncidentDefinition, RescueStage } from '../../types/incident';
import type { RescueIncidentTemplate, RescueStageRecipe } from '../../types/rescueTemplate';
import { getRescueTemplates } from '../../stores/editorRescueTemplateStore';
import { usePlayerStore } from '../../stores/playerStore';
import { makeRng, randInt, type Rng } from './seededRng';

// Rule-based RESCUE incident generator — picks an enabled template (weighted), rolls its stages with a seeded
// RNG, and emits an IncidentDefinition that runs through the EXISTING rescue runtime. The marker is placed a
// short, spaced distance from the player so it is reachable. A given seed reproduces the same incident.

function weightedPick(rng: Rng, templates: RescueIncidentTemplate[]): RescueIncidentTemplate | null {
  const enabled = templates.filter((t) => t.enabled && t.weight > 0);
  if (enabled.length === 0) return null;
  const total = enabled.reduce((s, t) => s + t.weight, 0);
  let r = rng() * total;
  for (const t of enabled) { r -= t.weight; if (r <= 0) return t; }
  return enabled[enabled.length - 1];
}

function buildStage(rng: Rng, r: RescueStageRecipe, seed: number, i: number, center: [number, number, number]): RescueStage {
  const count = randInt(rng, r.countRange[0], r.countRange[1]);
  const timeLimitSeconds = randInt(rng, r.timeLimitRange[0], r.timeLimitRange[1]);
  const base: RescueStage = { id: `genrs_${seed}_${i}`, type: r.kind, title: r.title, description: r.description, timeLimitSeconds, retryHint: r.retryHint };
  if (r.kind === 'action') return { ...base, actionCount: count };
  // waypoints — scatter `count` spots in a ring around the marker.
  const pts: [number, number, number][] = [];
  for (let k = 0; k < count; k++) {
    const ang = rng() * Math.PI * 2;
    const rad = 4 + rng() * 4;
    pts.push([center[0] + Math.cos(ang) * rad, center[1], center[2] + Math.sin(ang) * rad]);
  }
  return { ...base, waypointPositions: pts };
}

export function generateRescueIncident(seed: number): IncidentDefinition | null {
  const rng = makeRng(seed);
  const tpl = weightedPick(rng, getRescueTemplates());
  if (!tpl) return null;

  // Marker: a spaced point around the player (so it is near + reachable, not on top of them).
  const pp = usePlayerStore.getState().position ?? { x: 0, y: 1, z: 0 };
  const ang = rng() * Math.PI * 2;
  const dist = 10 + rng() * 8;
  const marker: [number, number, number] = [pp.x + Math.cos(ang) * dist, 1, pp.z + Math.sin(ang) * dist];
  const areaId = usePlayerStore.getState().currentAreaId;

  return {
    id: `genr_${seed}`,
    type: tpl.type,
    title: tpl.flavour,
    description: tpl.safetyLesson.lesson,
    spawnAreaId: areaId,
    markerPosition: marker,
    stages: tpl.stageRecipes.map((r, i) => buildStage(rng, r, seed, i, marker)),
    safetyLesson: tpl.safetyLesson,
    reward: { exp: tpl.rewardExpBase, coins: 5 + tpl.stageRecipes.length * 3 },
    sourceConfidence: 'GameAdaptation',
  };
}
