import type { NpcReactionProfile } from '../../types/npcReaction';

// Phase A (data model) — starter NPC reaction profiles matching spec §18 (resident / police / medic / engineer /
// rescue). Authoring data only; no runtime reads these yet (Phase E/F wires them into reactionField + the
// incident director). Kept child-friendly: reactions are help / warn / move away — never violent.
export const NPC_REACTION_PROFILE_SEED: NpcReactionProfile[] = [
  // General townsfolk — keep clear and alert someone who can help.
  {
    id: 'nrp_resident',
    name: 'Resident',
    appliesToNpcTypes: ['student', 'child', 'elder', 'vendor', 'shopkeeper', 'chef', 'performer', 'traveler'],
    rules: [
      { maxDistance: 6, reaction: 'callRescue' },     // close by → call for rescue
      { maxDistance: 14, reaction: 'moveAway' },        // a bit further → step back to safety
      { maxDistance: 30, reaction: 'stopAndLook' },     // distant → just notice it
    ],
    defaultReaction: 'ignore',
  },

  // Police / patrol — secure the scene and warn others.
  {
    id: 'nrp_police',
    name: 'Police / Patrol',
    appliesToNpcTypes: ['officer', 'guard'],
    rules: [
      { maxDistance: 12, reaction: 'blockArea' },       // close → cordon off the area
      { maxDistance: 30, reaction: 'warnOthers' },      // further → warn approaching traffic/NPCs
    ],
    defaultReaction: 'stopAndLook',
  },

  // Medic — go help the victim when one is involved.
  {
    id: 'nrp_medic',
    name: 'Medic',
    appliesToNpcTypes: ['medic'],
    rules: [
      { incidentCategories: ['collision', 'rescue', 'hazard'], maxDistance: 25, requiresCapability: 'medical', reaction: 'helpVictim' },
      { maxDistance: 25, reaction: 'helpVictim' },
    ],
    defaultReaction: 'stopAndLook',
  },

  // Engineer — clear blockages / breakdowns by rerouting and tending the road.
  {
    id: 'nrp_engineer',
    name: 'Engineer',
    appliesToNpcTypes: ['engineer'],
    rules: [
      { incidentCategories: ['breakdown', 'cargoDrop', 'roadBlock', 'stuck', 'overheat'], maxDistance: 25, requiresCapability: 'engineering', reaction: 'helpVictim' },
      { maxDistance: 30, reaction: 'reroute' },
    ],
    defaultReaction: 'stopAndLook',
  },

  // Dedicated rescue characters (POLI team archetypes) — always respond, regardless of distance.
  {
    id: 'nrp_rescue',
    name: 'Rescue Responder',
    appliesToNpcTypes: ['guide', 'trainer'],
    appliesToTags: ['rescue'],
    rules: [
      { requiresCapability: 'rescue', reaction: 'helpVictim' },
      { reaction: 'helpVictim' },
    ],
    defaultReaction: 'helpVictim',
  },
];
