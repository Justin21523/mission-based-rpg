import type { IncidentScenarioDefinition } from '../../types/trafficIncident';
import { INCIDENT_CATEGORIES } from '../../types/trafficIncident';
import { getEditorIncident } from '../../stores/editorIncidentStore';
import type { IncidentDefinition } from '../../types/incident';

// Validate a (generated or authored) IncidentScenarioDefinition before it is staged: schema/enum checks, sane
// ranges, ≥1 resolution condition, monotonic timeline, and existence of a linked rescue incident. Deterministic
// game logic NEVER stages an invalid definition — this is the guard the spec requires between the producer
// (rule engine now, LLM later) and the world.
export function validateScenario(def: IncidentScenarioDefinition): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!def.id) errors.push('missing id');
  if (!def.name) errors.push('missing name');
  if (!INCIDENT_CATEGORIES.includes(def.category)) errors.push(`unknown category "${def.category}"`);
  if (!(def.severity >= 1 && def.severity <= 5)) errors.push(`severity ${def.severity} out of range 1..5`);
  if (def.minParticipants < 0 || def.maxParticipants < def.minParticipants) errors.push('bad participant range');
  if (!Array.isArray(def.setupActions)) errors.push('setupActions not an array');
  if (!Array.isArray(def.resolutionConditions) || def.resolutionConditions.length === 0) errors.push('needs ≥1 resolution condition');

  let prev = -1;
  for (const step of def.timeline ?? []) {
    if (step.atSeconds < 0) errors.push('timeline atSeconds < 0');
    if (step.atSeconds < prev) errors.push('timeline not in ascending order');
    prev = step.atSeconds;
  }

  if (def.rescueIncidentId && !getEditorIncident(def.rescueIncidentId)) {
    errors.push(`rescueIncidentId "${def.rescueIncidentId}" does not resolve`);
  }

  return { ok: errors.length === 0, errors };
}

// Validate a (generated or authored) rescue IncidentDefinition before it is spawned.
export function validateRescueIncident(def: IncidentDefinition): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!def.id) errors.push('missing id');
  if (!def.title) errors.push('missing title');
  if (!def.spawnAreaId) errors.push('missing spawnAreaId');
  if (!Array.isArray(def.markerPosition) || def.markerPosition.length !== 3) errors.push('markerPosition must be [x,y,z]');
  if (!Array.isArray(def.stages) || def.stages.length === 0) errors.push('needs ≥1 stage');
  for (const s of def.stages ?? []) {
    if (s.type !== 'action' && s.type !== 'waypoints') errors.push(`bad stage type "${s.type}"`);
    if (s.type === 'action' && !(s.actionCount && s.actionCount > 0)) errors.push('action stage needs actionCount > 0');
    if (s.type === 'waypoints' && !(s.waypointPositions && s.waypointPositions.length > 0)) errors.push('waypoints stage needs ≥1 waypoint');
  }
  if (!def.reward || def.reward.exp < 0) errors.push('reward.exp must be ≥ 0');
  return { ok: errors.length === 0, errors };
}
