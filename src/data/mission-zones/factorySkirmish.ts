import type {
  MissionZoneDefinition, ZoneSegmentDefinition, ZoneObjectiveDefinition,
  ZoneCompletionCondition, ZoneUnlockRule,
} from '../../types/missionZone';

// Combat-runtime demo Mission Zone — "Factory Floor Skirmish". Entry → combat (combatPlaceholder, wired to the
// existing skirmish/threat layer via spawnGroupIds) → final. Hosted in rescue_hq; markers placed clear of the
// harbor zone. spawnGroupIds reference the Enemy editor's threat ids (threatSeed).
const AREA = 'rescue_hq';

export const FACTORY_OBJECTIVES: ZoneObjectiveDefinition[] = [
  { id: 'mzo_f_reach', title: 'Reach the factory floor', description: 'Move to the entry marker.', objectiveType: 'reachMarker', isOptional: false, showOnHUD: true, markerPosition: [0, 0, 14], triggerRadius: 3, editModeMetadata: { tags: ['entry'] } },
  { id: 'mzo_f_defeat', title: 'Neutralise the runaway machines', description: 'Clear all hostile machines in the area.', objectiveType: 'defeatThreatPlaceholder', isOptional: false, showOnHUD: true, editModeMetadata: { tags: ['combat'] } },
  { id: 'mzo_f_core', title: 'Stabilise the core', description: 'Reach and activate the core device.', objectiveType: 'activateDevice', targetId: 'mz_device', isOptional: false, showOnHUD: true, markerPosition: [0, 0, 26], triggerRadius: 2.5, editModeMetadata: { tags: ['final'] } },
];

export const FACTORY_CONDITIONS: ZoneCompletionCondition[] = [
  { id: 'mzc_f_entry', conditionType: 'specificObjectiveCompleted', targetObjectiveIds: ['mzo_f_reach'] },
  { id: 'mzc_f_combat', conditionType: 'specificObjectiveCompleted', targetObjectiveIds: ['mzo_f_defeat'] },
  { id: 'mzc_f_core', conditionType: 'specificObjectiveCompleted', targetObjectiveIds: ['mzo_f_core'] },
];

export const FACTORY_UNLOCK_RULES: ZoneUnlockRule[] = [
  { id: 'mzu_f_1to2', fromSegmentId: 'mzs_f_entry', toSegmentId: 'mzs_f_combat', conditionIds: ['mzc_f_entry'], unlockMode: 'auto', showUnlockMessage: true, unlockMessage: 'Hostiles Detected' },
  { id: 'mzu_f_2to3', fromSegmentId: 'mzs_f_combat', toSegmentId: 'mzs_f_core', conditionIds: ['mzc_f_combat'], unlockMode: 'auto', showUnlockMessage: true, unlockMessage: 'Core Access Unlocked' },
];

export const FACTORY_SEGMENTS: ZoneSegmentDefinition[] = [
  {
    id: 'mzs_f_entry', missionZoneId: 'mz_factory', title: 'Factory Approach', description: 'Move onto the factory floor.',
    segmentType: 'entry', order: 0, exitPointIds: [], objectiveIds: ['mzo_f_reach'], completionConditionIds: ['mzc_f_entry'],
    unlocksSegmentIds: ['mzs_f_combat'], isOptional: false, canReturnToPrevious: false, debugAutoComplete: false,
    editModeMetadata: { markerPosition: [0, 0, 14], color: '#22d3ee', tags: ['entry'] },
  },
  {
    id: 'mzs_f_combat', missionZoneId: 'mz_factory', title: 'Hostile Machines', description: 'Neutralise the runaway machines.',
    segmentType: 'combatPlaceholder', order: 1, exitPointIds: [], objectiveIds: ['mzo_f_defeat'], completionConditionIds: ['mzc_f_combat'],
    unlocksSegmentIds: ['mzs_f_core'], spawnGroupIds: ['thr_runaway', 'thr_shieldcore'],
    // wave 1: runaway · wave 2: drone + jammer (ranged/ambush) · wave 3: shield core + repair tower (kill the
    // healer first) · wave 4: the multi-phase boss.
    combatWaves: [['thr_runaway'], ['thr_drone', 'thr_jammer'], ['thr_shieldcore', 'thr_repairtower'], ['thr_boss']],
    obstacleIds: ['obs_factory'], supplyStationIds: ['sup_factory'],
    isOptional: false, canReturnToPrevious: false,
    debugAutoComplete: false, editModeMetadata: { markerPosition: [0, 0, 20], color: '#ef4444', tags: ['combat'] },
  },
  {
    id: 'mzs_f_core', missionZoneId: 'mz_factory', title: 'Reactor Core', description: 'Stabilise the core device.',
    segmentType: 'final', order: 2, exitPointIds: [], objectiveIds: ['mzo_f_core'], completionConditionIds: ['mzc_f_core'],
    unlocksSegmentIds: [], isOptional: false, canReturnToPrevious: false, debugAutoComplete: false,
    editModeMetadata: { markerPosition: [0, 0, 26], color: '#a855f7', tags: ['final'] },
  },
];

export const FACTORY_ZONE: MissionZoneDefinition = {
  id: 'mz_factory', title: 'Factory Floor Skirmish',
  description: 'Push onto the factory floor, neutralise the runaway machines, and stabilise the reactor core.',
  zoneType: 'combatExploration', locationId: AREA,
  entrySegmentId: 'mzs_f_entry', finalSegmentId: 'mzs_f_core', segmentIds: ['mzs_f_entry', 'mzs_f_combat', 'mzs_f_core'],
  recommendedCharacters: ['roy', 'poli'], introObjectiveIds: ['mzo_f_reach'], completionConditionIds: ['mzc_f_core'],
  unlockRules: FACTORY_UNLOCK_RULES, enabled: true, autoStartOnEnter: false,
  editModeMetadata: { tags: ['factory', 'combat', 'test'], createdFrom: 'manual' },
};
