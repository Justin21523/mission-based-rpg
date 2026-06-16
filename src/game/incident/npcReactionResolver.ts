import type { IncidentReaction, IncidentCategory } from '../../types/trafficIncident';
import type { NpcType } from '../../types/editorNPC';
import { getNpcReactionProfiles } from '../../stores/editorNpcReactionStore';

// Resolve which IncidentReaction an NPC takes near an incident, from its NpcReactionProfile (archetype/distance/
// category/capability). Returns null when no profile matches → the caller falls back to the incident's own
// reaction (so un-profiled NPCs are unchanged). The §18 behaviour the dead Phase-A data was meant to drive.

// Implicit capabilities by archetype, so the seed profiles work without re-tagging every NPC.
const NPC_TYPE_CAPABILITY: Partial<Record<NpcType, string[]>> = {
  medic: ['medical'], engineer: ['engineering'],
  guide: ['rescue'], trainer: ['rescue'], officer: ['rescue'], guard: ['rescue'],
};

function hasCapability(npc: { npcType?: NpcType; tags?: string[] }, cap: string): boolean {
  if (npc.tags?.includes(cap)) return true;
  return !!(npc.npcType && NPC_TYPE_CAPABILITY[npc.npcType]?.includes(cap));
}

export function resolveReaction(
  npc: { npcType?: NpcType; tags?: string[] },
  ctx: { category?: IncidentCategory; distance: number },
): IncidentReaction | null {
  for (const profile of getNpcReactionProfiles()) {
    const matchesType = !!npc.npcType && (profile.appliesToNpcTypes?.includes(npc.npcType) ?? false);
    const matchesTag = !!profile.appliesToTags?.some((t) => npc.tags?.includes(t));
    if (!matchesType && !matchesTag) continue;

    for (const rule of profile.rules) {
      if (rule.incidentCategories && (!ctx.category || !rule.incidentCategories.includes(ctx.category))) continue;
      if (rule.minDistance != null && ctx.distance < rule.minDistance) continue;
      if (rule.maxDistance != null && ctx.distance > rule.maxDistance) continue;
      if (rule.requiresCapability && !hasCapability(npc, rule.requiresCapability)) continue;
      // relationshipAtLeast is not enforced here (no victim-relationship context at this site).
      return rule.reaction;
    }
    return profile.defaultReaction;
  }
  return null; // no profile for this NPC → caller uses the incident's default reaction
}
