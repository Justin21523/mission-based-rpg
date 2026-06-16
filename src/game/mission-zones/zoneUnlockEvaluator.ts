import type { ZoneCompletionCondition, ZoneSegmentDefinition } from '../../types/missionZone';
import { getCondition } from './missionZoneRegistry';
import { useDebugStore } from '../../stores/debugStore';
import { useQuestStore } from '../../stores/questStore';
import { usePlayerStore } from '../../stores/playerStore';

// Pure-ish evaluation of zone completion conditions. Takes the runtime's completed-objective set as input (no
// import of the runtime store → no cycle). Respects the debug 'ignoreCompletionConditions' flag.

function questObjDone(questId?: string, objId?: string): boolean {
  if (!questId) return false;
  const q = useQuestStore.getState().getQuestById(questId);
  if (!q) return false;
  if (!objId) return q.status === 'Completed';
  return q.objectives.find((o) => o.id === objId)?.isCompleted ?? false;
}

function playerNear(pos?: [number, number, number], radius = 3): boolean {
  if (!pos) return false;
  const p = usePlayerStore.getState().position;
  if (!p) return false;
  return (p.x - pos[0]) ** 2 + (p.z - pos[2]) ** 2 <= radius * radius;
}

export function evaluateCondition(c: ZoneCompletionCondition, completed: Set<string>, segment?: ZoneSegmentDefinition): boolean {
  const targets = c.targetObjectiveIds ?? [];
  switch (c.conditionType) {
    case 'allObjectivesCompleted': return targets.length > 0 && targets.every((id) => completed.has(id));
    case 'anyObjectiveCompleted': return targets.some((id) => completed.has(id));
    case 'specificObjectiveCompleted': return targets.length > 0 && targets.every((id) => completed.has(id));
    case 'existingMissionObjectiveCompleted': return questObjDone(c.questId, c.questObjectiveId);
    case 'playerReachedExit': return playerNear(segment?.editModeMetadata.markerPosition);
    case 'timerFinished': return false; // no timer runtime in the skeleton batch
    case 'debugForceComplete': return false; // only via the Debug button
  }
}

// Are a segment's completion conditions met? (AND of its conditions; falls back to "all its objectives done".)
export function segmentCompletionMet(segment: ZoneSegmentDefinition, completed: Set<string>): boolean {
  if (useDebugStore.getState().ignoreCompletionConditions) return true;
  const conds = segment.completionConditionIds.map(getCondition).filter((c): c is ZoneCompletionCondition => !!c);
  if (conds.length === 0) return segment.objectiveIds.length > 0 && segment.objectiveIds.every((id) => completed.has(id));
  return conds.every((c) => evaluateCondition(c, completed, segment));
}
