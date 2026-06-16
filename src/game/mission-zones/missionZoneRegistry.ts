import { useEditorMissionZoneStore } from '../../stores/editorMissionZoneStore';
import type {
  MissionZoneDefinition, ZoneSegmentDefinition, ZoneObjectiveDefinition,
  ZoneCompletionCondition, ZoneUnlockRule,
} from '../../types/missionZone';

// Non-reactive resolvers over the authored mission-zone data (editorMissionZoneStore). Used by the runtime,
// markers, HUD and debug. Definitions are id-referenced + flat; these resolve them.
export function getMissionZone(id: string | null | undefined): MissionZoneDefinition | undefined {
  if (!id) return undefined;
  return useEditorMissionZoneStore.getState().zones.find((z) => z.id === id);
}
export function getAllMissionZones(): MissionZoneDefinition[] { return useEditorMissionZoneStore.getState().zones; }
export function getSegment(id: string | null | undefined): ZoneSegmentDefinition | undefined {
  if (!id) return undefined;
  return useEditorMissionZoneStore.getState().segments.find((s) => s.id === id);
}
export function getSegmentsForZone(missionZoneId: string): ZoneSegmentDefinition[] {
  return useEditorMissionZoneStore.getState().segments.filter((s) => s.missionZoneId === missionZoneId).sort((a, b) => a.order - b.order);
}
export function getObjective(id: string | null | undefined): ZoneObjectiveDefinition | undefined {
  if (!id) return undefined;
  return useEditorMissionZoneStore.getState().objectives.find((o) => o.id === id);
}
export function getCondition(id: string | null | undefined): ZoneCompletionCondition | undefined {
  if (!id) return undefined;
  return useEditorMissionZoneStore.getState().conditions.find((c) => c.id === id);
}
export function getUnlockRule(id: string | null | undefined): ZoneUnlockRule | undefined {
  if (!id) return undefined;
  return useEditorMissionZoneStore.getState().unlockRules.find((r) => r.id === id);
}
// The first enabled mission zone hosted in an area (for auto-start on enter).
export function getMissionZoneForArea(areaId: string): MissionZoneDefinition | undefined {
  return useEditorMissionZoneStore.getState().zones.find((z) => z.enabled && z.locationId === areaId);
}
