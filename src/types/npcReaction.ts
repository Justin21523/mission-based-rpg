import type { IncidentReaction, IncidentCategory } from './trafficIncident';
import type { NpcType } from './editorNPC';

// Phase A (data model) — NPC reaction profiles: data mapping an NPC's archetype / capability / relationship /
// distance / incident category → which IncidentReaction they take near an active incident (spec §18, §20).
// The IncidentReaction enum + the per-action `{ type: 'npcReaction', reaction }` already exist; this is the
// missing per-archetype profile layer so reactions can be authored once per NPC kind instead of hard-coded
// per incident step. Runtime consumption (reactionField / incident director) is Phase E/F — nothing reads this yet.

// One conditional reaction choice within a profile. The director/reactionField evaluates rules in order and
// picks the first match (or a weighted pick among matches), falling back to the profile's defaultReaction.
export interface NpcReactionRule {
  incidentCategories?: IncidentCategory[]; // only applies to these incident kinds (omit = any)
  minDistance?: number;                    // metres from the incident at/above which this rule applies
  maxDistance?: number;                    // metres from the incident at/below which this rule applies
  requiresCapability?: string;             // NPC must carry this capability tag (e.g. 'rescue', 'medical', 'engineering')
  relationshipAtLeast?: number;            // NPC's trust/relationship with the victim must be ≥ this
  reaction: IncidentReaction;
  weight?: number;                         // for weighted random among equally-matching rules (default 1)
}

// A reusable reaction profile attached to NPC archetypes and/or tags.
export interface NpcReactionProfile {
  id: string;
  name: string;
  appliesToNpcTypes?: NpcType[];   // archetypes this profile governs (e.g. ['officer'])
  appliesToTags?: string[];        // alternative match: any NPC carrying one of these tags
  rules: NpcReactionRule[];        // evaluated in order; first/weighted match wins
  defaultReaction: IncidentReaction; // used when no rule matches
}
