import type {
  MissionZoneDefinition, ZoneSegmentDefinition, ZoneObjectiveDefinition,
  ZoneCompletionCondition, ZoneUnlockRule,
} from '../../types/missionZone';

// Test Mission Zone — "Brooms Town Harbor Emergency Route". A 3-segment skeleton (entry → repair → final) using
// placeholder markers/objects (no combat). Hosted in rescue_hq so it's reachable; autoStartOnEnter is off (start
// via 🧪 Debug → Mission Zone or the launcher). Markers are spread around the HQ area.
const AREA = 'rescue_hq';

export const HARBOR_OBJECTIVES: ZoneObjectiveDefinition[] = [
  // Segment 1 — Harbor Entrance
  { id: 'mzo_s1_reach', title: 'Reach the harbor entrance', description: 'Move to the entrance marker.', objectiveType: 'reachMarker', isOptional: false, showOnHUD: true, markerPosition: [14, 0, 0], triggerRadius: 3, editModeMetadata: { tags: ['entry'] } },
  { id: 'mzo_s1_talk', title: 'Meet the guide', description: 'Talk to the guide (placeholder).', objectiveType: 'talkToNpc', isOptional: false, showOnHUD: true, editModeMetadata: { tags: ['entry'] } },
  { id: 'mzo_s1_inspect', title: 'Inspect the blocked road', description: 'Inspect the blockage marker.', objectiveType: 'inspectObject', isOptional: false, showOnHUD: true, markerPosition: [18, 0, 4], triggerRadius: 2.5, editModeMetadata: { tags: ['entry'] } },
  // Segment 2 — Cargo Blockage
  { id: 'mzo_s2_inspect', title: 'Inspect the cargo spill', description: 'Inspect the spilled cargo.', objectiveType: 'inspectObject', isOptional: false, showOnHUD: true, markerPosition: [10, 0, -8], triggerRadius: 2.5, editModeMetadata: { tags: ['repair'] } },
  { id: 'mzo_s2_clear', title: 'Clear the cargo', description: 'Clear the placeholder obstacle.', objectiveType: 'clearObstacle', targetId: 'mz_cargo', isOptional: false, showOnHUD: true, markerPosition: [10, 0, -12], triggerRadius: 2.5, editModeMetadata: { tags: ['repair'] } },
  { id: 'mzo_s2_activate', title: 'Activate the route marker', description: 'Activate the reopened route.', objectiveType: 'activateDevice', isOptional: false, showOnHUD: true, markerPosition: [6, 0, -12], triggerRadius: 2.5, editModeMetadata: { tags: ['repair'] } },
  // Segment 3 — Emergency Core Area (final)
  { id: 'mzo_s3_reach', title: 'Reach the core area', description: 'Move to the final marker.', objectiveType: 'reachMarker', isOptional: false, showOnHUD: true, markerPosition: [-10, 0, -10], triggerRadius: 3, editModeMetadata: { tags: ['final'] } },
  { id: 'mzo_s3_device', title: 'Activate the emergency device', description: 'Activate the emergency device (placeholder).', objectiveType: 'activateDevice', targetId: 'mz_device', isOptional: false, showOnHUD: true, markerPosition: [-12, 0, -12], triggerRadius: 2.5, editModeMetadata: { tags: ['final'] } },
];

export const HARBOR_CONDITIONS: ZoneCompletionCondition[] = [
  { id: 'mzc_s1', conditionType: 'allObjectivesCompleted', targetObjectiveIds: ['mzo_s1_reach', 'mzo_s1_talk', 'mzo_s1_inspect'] },
  { id: 'mzc_s2', conditionType: 'specificObjectiveCompleted', targetObjectiveIds: ['mzo_s2_clear'] },
  { id: 'mzc_s3', conditionType: 'specificObjectiveCompleted', targetObjectiveIds: ['mzo_s3_device'] },
];

export const HARBOR_UNLOCK_RULES: ZoneUnlockRule[] = [
  { id: 'mzu_1to2', fromSegmentId: 'mzs_entrance', toSegmentId: 'mzs_cargo', conditionIds: ['mzc_s1'], unlockMode: 'auto', showUnlockMessage: true, unlockMessage: 'Next Area Unlocked' },
  { id: 'mzu_2to3', fromSegmentId: 'mzs_cargo', toSegmentId: 'mzs_core', conditionIds: ['mzc_s2'], unlockMode: 'auto', showUnlockMessage: true, unlockMessage: 'Final Area Unlocked' },
];

export const HARBOR_SEGMENTS: ZoneSegmentDefinition[] = [
  {
    id: 'mzs_entrance', missionZoneId: 'mz_harbor', title: 'Harbor Entrance', description: 'Arrive and assess the blocked road.',
    segmentType: 'entry', order: 0, exitPointIds: [], objectiveIds: ['mzo_s1_reach', 'mzo_s1_talk', 'mzo_s1_inspect'],
    completionConditionIds: ['mzc_s1'], unlocksSegmentIds: ['mzs_cargo'], isOptional: false, canReturnToPrevious: false,
    debugAutoComplete: false, obstacleIds: [], editModeMetadata: { markerPosition: [14, 0, 0], color: '#22d3ee', tags: ['entry'] },
  },
  {
    id: 'mzs_cargo', missionZoneId: 'mz_harbor', title: 'Cargo Blockage', description: 'Clear the spilled cargo and reopen the route.',
    segmentType: 'repair', order: 1, exitPointIds: [], objectiveIds: ['mzo_s2_inspect', 'mzo_s2_clear', 'mzo_s2_activate'],
    completionConditionIds: ['mzc_s2'], unlocksSegmentIds: ['mzs_core'], isOptional: false, canReturnToPrevious: true,
    debugAutoComplete: false, obstacleIds: ['mz_cargo'], editModeMetadata: { markerPosition: [9, 0, -10], color: '#f59e0b', tags: ['repair'] },
  },
  {
    id: 'mzs_core', missionZoneId: 'mz_harbor', title: 'Emergency Core Area', description: 'Reach the core and activate the emergency device.',
    segmentType: 'final', order: 2, exitPointIds: [], objectiveIds: ['mzo_s3_reach', 'mzo_s3_device'],
    completionConditionIds: ['mzc_s3'], unlocksSegmentIds: [], isOptional: false, canReturnToPrevious: false,
    debugAutoComplete: false, editModeMetadata: { markerPosition: [-11, 0, -11], color: '#a855f7', tags: ['final'] },
  },
];

export const HARBOR_ZONE: MissionZoneDefinition = {
  id: 'mz_harbor', title: 'Brooms Town Harbor Emergency Route',
  description: 'A staged harbor emergency: arrive, clear a cargo blockage, and stabilise the emergency core.',
  zoneType: 'mixed', locationId: AREA,
  entrySegmentId: 'mzs_entrance', finalSegmentId: 'mzs_core', segmentIds: ['mzs_entrance', 'mzs_cargo', 'mzs_core'],
  recommendedCharacters: ['poli', 'roy', 'amber'], introObjectiveIds: ['mzo_s1_reach'],
  completionConditionIds: ['mzc_s3'], unlockRules: HARBOR_UNLOCK_RULES, enabled: true, autoStartOnEnter: false,
  editModeMetadata: { tags: ['harbor', 'test'], createdFrom: 'manual' },
};

export const MISSION_ZONE_SEED = {
  zones: [HARBOR_ZONE],
  segments: HARBOR_SEGMENTS,
  objectives: HARBOR_OBJECTIVES,
  conditions: HARBOR_CONDITIONS,
  unlockRules: HARBOR_UNLOCK_RULES,
};
