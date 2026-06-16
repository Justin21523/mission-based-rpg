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
// Resolve a list of threat ids → ThreatSpawnDefs from the Enemy editor.
function resolveThreats(ids: string[]): import('../../types/threat').ThreatSpawnDef[] {
  return useEditorEnemyStore.getState().threats.filter((t) => ids.includes(t.id));
}
// The wave lists for a combat segment (combatWaves, else a single wave from spawnGroupIds).
function wavesFor(seg: { combatWaves?: string[][]; spawnGroupIds?: string[] }): string[][] {
  if (seg.combatWaves && seg.combatWaves.length > 0) return seg.combatWaves;
  return seg.spawnGroupIds && seg.spawnGroupIds.length > 0 ? [seg.spawnGroupIds] : [];
}

export const MissionZoneCombatBridge = () => {
  const prevSegId = useRef<string | null>(null);
  const wonHandled = useRef(false);
  const waveIndex = useRef(0);

  useFrame(() => {
    const rt = useMissionZoneRuntimeStore.getState();
    const activeId = rt.missionZoneId && !rt.isMissionZoneCompleted ? rt.activeSegmentId : null;

    // Segment changed → stop a finished combat skirmish, start the first wave of a new combat segment.
    if (activeId !== prevSegId.current) {
      const prevSeg = getSegment(prevSegId.current);
      if (prevSeg?.segmentType === 'combatPlaceholder') useSkirmishStore.getState().stop();
      waveIndex.current = 0;
      wonHandled.current = false;
      const seg = getSegment(activeId);
      if (seg?.segmentType === 'combatPlaceholder') {
        const waves = wavesFor(seg);
        const defs = resolveThreats(waves[0] ?? []);
        if (defs.length > 0) useSkirmishStore.getState().start(defs);
      }
      prevSegId.current = activeId;
    }

    // Win detection — advance to the next wave, or (last wave) complete the defeat objective(s) + stop.
    const seg = getSegment(activeId);
    if (seg?.segmentType === 'combatPlaceholder' && !wonHandled.current && useSkirmishStore.getState().outcome === 'won') {
      const waves = wavesFor(seg);
      const next = waveIndex.current + 1;
      if (next < waves.length) {
        waveIndex.current = next;
        const defs = resolveThreats(waves[next]);
        if (defs.length > 0) useSkirmishStore.getState().start(defs); // next wave (start() resets outcome)
        else { useSkirmishStore.getState().stop(); wonHandled.current = true; }
      } else {
        wonHandled.current = true;
        for (const oid of seg.objectiveIds) {
          if (getObjective(oid)?.objectiveType === 'defeatThreatPlaceholder') useMissionZoneRuntimeStore.getState().completeObjective(oid);
        }
        useSkirmishStore.getState().stop();
      }
    }
  });

  // Cleanup: never leave a mission-zone skirmish running if this unmounts mid-combat.
  useEffect(() => () => {
    if (getSegment(prevSegId.current)?.segmentType === 'combatPlaceholder') useSkirmishStore.getState().stop();
  }, []);

  return null;
};
