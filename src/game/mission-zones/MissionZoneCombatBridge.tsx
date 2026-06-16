import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useMissionZoneRuntimeStore } from '../../stores/missionZoneRuntimeStore';
import { useSkirmishStore } from '../../stores/skirmishStore';
import { useEditorEnemyStore } from '../../stores/editorEnemyStore';
import { getSegment, getObjective } from './missionZoneRegistry';

// Combat Runtime bridge — connects mission-zone `combatPlaceholder` segments to the existing skirmish/threat
// layer, WITHOUT either store importing the other. Entering a combat segment starts a skirmish with the
// segment's spawnGroupIds; winning it completes the segment's defeatThreatPlaceholder objective(s) (which the
// runtime turns into segment completion + progression). Non-visual; mounted inside the Canvas (AreaRenderer).
export const MissionZoneCombatBridge = () => {
  const prevSegId = useRef<string | null>(null);
  const wonHandled = useRef(false);

  useFrame(() => {
    const rt = useMissionZoneRuntimeStore.getState();
    const activeId = rt.missionZoneId && !rt.isMissionZoneCompleted ? rt.activeSegmentId : null;

    // Segment changed → stop a finished combat skirmish, start a new one for a combat segment.
    if (activeId !== prevSegId.current) {
      const prevSeg = getSegment(prevSegId.current);
      if (prevSeg?.segmentType === 'combatPlaceholder') useSkirmishStore.getState().stop();
      const seg = getSegment(activeId);
      if (seg?.segmentType === 'combatPlaceholder') {
        const defs = useEditorEnemyStore.getState().threats.filter((t) => seg.spawnGroupIds?.includes(t.id));
        if (defs.length > 0) useSkirmishStore.getState().start(defs);
      }
      prevSegId.current = activeId;
      wonHandled.current = false;
    }

    // Win detection → complete the combat segment's defeat objective(s) once, then stop the skirmish.
    const seg = getSegment(activeId);
    if (seg?.segmentType === 'combatPlaceholder' && !wonHandled.current && useSkirmishStore.getState().outcome === 'won') {
      wonHandled.current = true;
      for (const oid of seg.objectiveIds) {
        if (getObjective(oid)?.objectiveType === 'defeatThreatPlaceholder') useMissionZoneRuntimeStore.getState().completeObjective(oid);
      }
      useSkirmishStore.getState().stop();
    }
  });

  // Cleanup: never leave a mission-zone skirmish running if this unmounts mid-combat.
  useEffect(() => () => {
    if (getSegment(prevSegId.current)?.segmentType === 'combatPlaceholder') useSkirmishStore.getState().stop();
  }, []);

  return null;
};
