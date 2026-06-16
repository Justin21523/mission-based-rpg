import { HARBOR_ZONE, HARBOR_SEGMENTS, HARBOR_OBJECTIVES, HARBOR_CONDITIONS, HARBOR_UNLOCK_RULES } from './harborEmergencyRoute';
import { FACTORY_ZONE, FACTORY_SEGMENTS, FACTORY_OBJECTIVES, FACTORY_CONDITIONS, FACTORY_UNLOCK_RULES } from './factorySkirmish';

// Merged seed for all built-in mission zones (harbor emergency route + factory combat skirmish).
export const MISSION_ZONE_SEED = {
  zones: [HARBOR_ZONE, FACTORY_ZONE],
  segments: [...HARBOR_SEGMENTS, ...FACTORY_SEGMENTS],
  objectives: [...HARBOR_OBJECTIVES, ...FACTORY_OBJECTIVES],
  conditions: [...HARBOR_CONDITIONS, ...FACTORY_CONDITIONS],
  unlockRules: [...HARBOR_UNLOCK_RULES, ...FACTORY_UNLOCK_RULES],
};
