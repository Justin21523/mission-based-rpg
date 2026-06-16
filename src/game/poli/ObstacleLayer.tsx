import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { useUiStore } from '../../stores/uiStore';
import { useEditorObstacleStore } from '../../stores/editorObstacleStore';
import { useObstacleStore, liveObstacles, type LiveObstacle } from '../../stores/obstacleStore';
import { addSuperDamageSink } from '../combat/applySuperDamage';
import { useLevelRunStore, currentZone } from '../../stores/levelRunStore';
import { useMissionZoneRuntimeStore } from '../../stores/missionZoneRuntimeStore';

// Advanced phase — area-resident destructible obstacles. Spawns the current area's obstacle defs into the
// obstacle runtime, registers its OWN super-damage sink (multi-sink bus), renders each + a shield bubble, and
// poofs on clear. Independent of the skirmish (obstacles + threats can both be damaged at once).
export const ObstacleLayer = ({ areaId }: { areaId: string }) => {
  const editMode = useUiStore((s) => s.editMode);
  const defs = useEditorObstacleStore((s) => s.obstacles);
  const version = useObstacleStore((s) => s.version);
  // Zone gate: re-spawn the active set when the level zone OR mission-zone segment changes (an obstacle with a
  // zoneId / missionSegmentId only appears during that zone / segment).
  const runStatus = useLevelRunStore((s) => s.status);
  const runZoneIndex = useLevelRunStore((s) => s.zoneIndex);
  const activeMissionSeg = useMissionZoneRuntimeStore((s) => s.activeSegmentId);
  const curZoneId = currentZone()?.id ?? null;
  const here = defs.filter((o) => o.areaId === areaId && o.enabled
    && (!o.zoneId || o.zoneId === curZoneId)
    && (!o.missionSegmentId || o.missionSegmentId === activeMissionSeg));

  // (Re)spawn this area's obstacles + register the damage sink for the layer's lifetime / area / zone / segment.
  useEffect(() => {
    if (editMode) { useObstacleStore.getState().clear(); return; }
    useObstacleStore.getState().spawnFromDefs(here);
    const off = addSuperDamageSink(useObstacleStore.getState().damage);
    return () => { off(); useObstacleStore.getState().clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaId, editMode, defs, runStatus, runZoneIndex, activeMissionSeg]);

  useFrame(() => { if (!editMode) useObstacleStore.getState().removeDead(); });

  if (editMode) return null;
  void version;
  return <>{liveObstacles.map((o) => <ObstacleMesh key={o.id} o={o} />)}</>;
};

const ObstacleMesh = ({ o }: { o: LiveObstacle }) => {
  const groupRef = useRef<Group>(null);
  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    const e = liveObstacles.find((x) => x.id === o.id);
    if (!e) return;
    if (e.dyingAt) {
      const k = Math.max(0, 1 - (performance.now() / 1000 - e.dyingAt) / 0.4);
      g.scale.setScalar(k);
    }
  });
  return (
    <group ref={groupRef} position={[o.x, o.y, o.z]}>
      <mesh castShadow position={[0, 1, 0]}>
        <boxGeometry args={[2, 2, 2]} />
        <meshStandardMaterial color={o.color} metalness={0.3} roughness={0.6} />
      </mesh>
      {o.shielded && !o.exposed && (
        <mesh position={[0, 1, 0]}>
          <sphereGeometry args={[1.7, 18, 14]} />
          <meshStandardMaterial color="#c4b5fd" emissive="#7c3aed" emissiveIntensity={0.5} transparent opacity={0.28} />
        </mesh>
      )}
    </group>
  );
};
