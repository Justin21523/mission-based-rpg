import { useMissionZoneRuntimeStore } from '../../stores/missionZoneRuntimeStore';
import { useQuestStore } from '../../stores/questStore';
import { getObjective } from './missionZoneRegistry';

// Thin helpers over the mission-zone runtime for objective completion. Marker/interaction code calls
// completeObjective; syncWrappedObjectives bridges existing quest objectives into the zone (for the
// 'completeExistingObjective' type) without bypassing the quest system.
export function completeObjective(objectiveId: string): void {
  useMissionZoneRuntimeStore.getState().completeObjective(objectiveId);
}

export function isObjectiveComplete(objectiveId: string): boolean {
  return useMissionZoneRuntimeStore.getState().completedObjectiveIds.includes(objectiveId);
}

// Auto-complete any active 'completeExistingObjective' zone objectives whose wrapped quest objective is done.
// Called from a light tick (the marker layer) — no per-frame cost beyond the active list.
export function syncWrappedObjectives(): void {
  const rt = useMissionZoneRuntimeStore.getState();
  for (const id of rt.activeObjectiveIds) {
    const obj = getObjective(id);
    if (obj?.objectiveType !== 'completeExistingObjective' || !obj.questId) continue;
    const q = useQuestStore.getState().getQuestById(obj.questId);
    const done = obj.targetId ? q?.objectives.find((o) => o.id === obj.targetId)?.isCompleted : q?.status === 'Completed';
    if (done) completeObjective(id);
  }
}
