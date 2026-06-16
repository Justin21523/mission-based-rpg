// Advanced Mission Zone — data-driven, segment-based mission progression. A mission location (area) is split
// into ordered segments the player clears (entry → … → final → complete). Skeleton only: combat/skills/boss are
// placeholders this batch. Authored in the 🧭 Mission Zones editor; run by missionZoneRuntimeStore.

export type MissionZoneType =
  | 'rescueIncident'
  | 'combatExploration'
  | 'repairOperation'
  | 'trafficControl'
  | 'environmentHazard'
  | 'mixed';

export interface MissionZoneDefinition {
  id: string;
  title: string;
  description: string;
  zoneType: MissionZoneType;

  locationId: string;          // host area id (mission location)
  destinationId?: string;

  entrySegmentId: string;
  finalSegmentId: string;
  segmentIds: string[];

  recommendedCharacters: string[];
  requiredCharacters?: string[];

  allowedSupportCharacters?: string[];

  introObjectiveIds: string[];
  completionConditionIds: string[];

  unlockRules: ZoneUnlockRule[];

  enabled: boolean;            // disabled zones are ignored at runtime
  autoStartOnEnter?: boolean;  // auto-start when the player enters locationId (else start via Debug/launcher)

  editModeMetadata: {
    designerNote?: string;
    tags: string[];
    createdFrom?: 'manual' | 'aiIncident' | 'template';
    sourceIncidentId?: string;
  };
}

export type ZoneSegmentType =
  | 'entry'
  | 'navigation'
  | 'rescue'
  | 'repair'
  | 'combatPlaceholder'
  | 'hazard'
  | 'supply'
  | 'final';

export interface ZoneSegmentDefinition {
  id: string;
  missionZoneId: string;

  title: string;
  description: string;
  segmentType: ZoneSegmentType;

  order: number;

  entryPointId?: string;
  exitPointIds: string[];

  objectiveIds: string[];
  completionConditionIds: string[];

  unlocksSegmentIds: string[];

  spawnGroupIds?: string[];
  combatWaves?: string[][];   // combatPlaceholder: ordered waves of threat ids (absent → single wave = spawnGroupIds)
  obstacleIds?: string[];
  supplyStationIds?: string[];
  npcIds?: string[];

  cameraHint?: string;
  hudHint?: string;

  isOptional: boolean;
  canReturnToPrevious: boolean;

  debugAutoComplete: boolean;

  editModeMetadata: {
    markerPosition?: [number, number, number];
    color?: string;
    tags: string[];
    designerNote?: string;
  };
}

export type ZoneSegmentRuntimeState =
  | 'locked'
  | 'available'
  | 'active'
  | 'completed'
  | 'failed'
  | 'skipped';

export interface ZoneProgressRuntime {
  missionZoneId: string;
  activeSegmentId: string | null;

  segmentStates: Record<string, ZoneSegmentRuntimeState>;

  completedObjectiveIds: string[];
  activeObjectiveIds: string[];

  unlockedSegmentIds: string[];
  visitedSegmentIds: string[];

  startedAt: number;
  updatedAt: number;

  isMissionZoneCompleted: boolean;
}

export type ZoneObjectiveType =
  | 'reachMarker'
  | 'talkToNpc'
  | 'inspectObject'
  | 'rescueNpc'
  | 'repairObject'
  | 'clearObstacle'
  | 'activateDevice'
  | 'surviveTimer'
  | 'defeatThreatPlaceholder'
  | 'useSupport'
  | 'completeExistingObjective'
  | 'custom';

export interface ZoneObjectiveDefinition {
  id: string;
  title: string;
  description: string;
  objectiveType: ZoneObjectiveType;

  targetId?: string;           // marker / object / npc / quest id depending on type
  targetTags?: string[];

  requiredCount?: number;
  timeLimit?: number;

  isOptional: boolean;
  showOnHUD: boolean;

  completionEvents?: string[];

  // For 'completeExistingObjective': the wrapped quest + objective id.
  questId?: string;

  // For marker-based objectives: where the marker sits + its trigger radius (placeholder geometry).
  markerPosition?: [number, number, number];
  triggerRadius?: number;

  editModeMetadata: {
    tags: string[];
    designerNote?: string;
  };
}

export type ZoneCompletionConditionType =
  | 'allObjectivesCompleted'
  | 'anyObjectiveCompleted'
  | 'specificObjectiveCompleted'
  | 'timerFinished'
  | 'playerReachedExit'
  | 'existingMissionObjectiveCompleted'
  | 'debugForceComplete';

export interface ZoneCompletionCondition {
  id: string;
  conditionType: ZoneCompletionConditionType;
  targetObjectiveIds?: string[];
  targetSegmentId?: string;
  requiredValue?: number;
  // For 'existingMissionObjectiveCompleted'.
  questId?: string;
  questObjectiveId?: string;
}

export interface ZoneUnlockRule {
  id: string;
  fromSegmentId: string;
  toSegmentId: string;

  conditionIds: string[];

  unlockMode: 'auto' | 'manualConfirm' | 'afterDialogue' | 'debugOnly';

  showUnlockMessage: boolean;
  unlockMessage?: string;
}

// Compat-layer phase (the spec's ADVANCED_MISSION_ZONE / ZONE_SEGMENT_GAMEPLAY / …) — lives on the runtime store,
// NOT shoved into the onboarding flightModeStore.
export type MissionZonePhase =
  | 'inactive'
  | 'advancedMissionZone'
  | 'zoneSegmentGameplay'
  | 'zoneComplete'
  | 'finalZoneOrCoreObjective'
  | 'missionComplete';
