import type { IncidentScenarioDefinition } from '../../types/trafficIncident';
import { INCIDENT_CATEGORIES } from '../../types/trafficIncident';
import { getEditorIncident } from '../../stores/editorIncidentStore';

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
