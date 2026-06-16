import { useIncidentStore } from '../../stores/incidentStore';
import { useEditorRandomEventStore, incidentCfg } from '../../stores/editorRandomEventStore';
import { getEditorIncidents, registerGeneratedIncident } from '../../stores/editorIncidentStore';
import { useWorldClockStore } from '../../stores/worldClockStore';
import { useRescueLicenseStore } from '../../stores/rescueLicenseStore';
import { usePlayerStore } from '../../stores/playerStore';
import { playSfx } from '../audio/sfx';
import { notifyIncident } from './incidentNotify';
import { produceRescueIncident } from './incidentProducer';
import { validateRescueIncident } from './incidentValidator';
import { randSeed } from './seededRng';
import { setRescueLastSeed } from '../../stores/editorRescueTemplateStore';

const MIN_PLAYER_SPACING = 10; // don't drop a rescue incident right on top of the player

// Pick + spawn one eligible incident now (weighted-random; respects enabled/active/resolved + cap, plus
// each incident's spawn conditions: time-of-day, weather, and required-rescues license gate).
// Returns the spawned id or null. Used by the IncidentDirector loop + traffic AI + "Spawn now".
export function spawnRandomIncident(): string | null {
  const incident = useIncidentStore.getState();
  const cfg = useEditorRandomEventStore.getState();
  if (incident.activeIds.length >= cfg.maxConcurrent) return null;

  const clock = useWorldClockStore.getState();
  const rescues = useRescueLicenseStore.getState().rescuesCompleted;
  const pp = usePlayerStore.getState().position;
  const matches = (cond: string | undefined, current: string) => !cond || cond === 'any' || cond === current;
  const notOnPlayer = (m: [number, number, number]) => !pp || Math.hypot(pp.x - m[0], pp.z - m[2]) >= MIN_PLAYER_SPACING;

  const eligible = getEditorIncidents().filter((d) =>
    incidentCfg(d.id).enabled
    && !incident.activeIds.includes(d.id)
    && !incident.isResolved(d.id)
    && matches(d.spawnTimeOfDay, clock.timeOfDay)
    && matches(d.spawnWeather, clock.weather)
    && rescues >= (d.requiredRescues ?? 0)
    && notOnPlayer(d.markerPosition));
  if (eligible.length === 0) return null;

  const total = eligible.reduce((s, d) => s + Math.max(0, incidentCfg(d.id).weight), 0);
  if (total <= 0) return null;
  let r = Math.random() * total;
  let chosen = eligible[0];
  for (const d of eligible) { r -= Math.max(0, incidentCfg(d.id).weight); if (r <= 0) { chosen = d; break; } }
  incident.spawn(chosen.id);
  playSfx('incident');
  notifyIncident('new', chosen.title);
  return chosen.id;
}

// Rule generator → spawn a RESCUE incident. Produce (active producer) → validate → register the ephemeral def →
// spawn it through the normal rescue runtime. Returns the seed (for display / replay), or null on failure.
export function startGeneratedRescue(seedArg?: number): number | null {
  const seed = (seedArg ?? randSeed()) >>> 0;
  const def = produceRescueIncident(seed);
  if (!def) return null;
  const v = validateRescueIncident(def);
  if (!v.ok) { if (import.meta.env.DEV) console.warn('[incident] generated rescue invalid:', v.errors); return null; }
  registerGeneratedIncident(def);
  setRescueLastSeed(seed);
  useIncidentStore.getState().spawn(def.id);
  playSfx('incident');
  notifyIncident('new', def.title);
  return seed;
}
