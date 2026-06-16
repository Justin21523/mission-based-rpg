import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide } from 'three';
import { useUiStore } from '../../stores/uiStore';
import { usePlayerStore } from '../../stores/playerStore';
import { useDebugStore } from '../../stores/debugStore';
import { useMissionZoneRuntimeStore } from '../../stores/missionZoneRuntimeStore';
import { useEditorMissionZoneStore } from '../../stores/editorMissionZoneStore';
import { getMissionZone, getSegment, getObjective } from './missionZoneRegistry';
import { completeObjective, syncWrappedObjectives } from './zoneObjectiveRuntime';
import type { ZoneSegmentRuntimeState } from '../../types/missionZone';

// 3D markers for Advanced Mission Zone segments + objectives (placeholder geometry — no downloaded assets).
// Play mode: shows the active zone's markers, completes reach/inspect/activate/clear objectives on proximity,
// and renders placeholder props (cargo box / emergency device). Edit mode: shows all segment markers for the
// area; clicking one selects it in the 🧭 Mission Zones tab.
const STATE_COLOR: Record<ZoneSegmentRuntimeState, string> = {
  locked: '#64748b', available: '#22d3ee', active: '#fbbf24', completed: '#34d399', failed: '#ef4444', skipped: '#475569',
};

export const MissionZoneMarkerLayer = ({ areaId }: { areaId: string }) => {
  const editMode = useUiStore((s) => s.editMode);
  const showMarkers = useDebugStore((s) => s.showZoneMarkers);
  const rtZoneId = useMissionZoneRuntimeStore((s) => s.missionZoneId);
  const segVersion = useMissionZoneRuntimeStore((s) => s.updatedAt);
  void segVersion;

  // Proximity completion + wrapped-objective sync (play mode only).
  useFrame(() => {
    if (editMode) return;
    const rt = useMissionZoneRuntimeStore.getState();
    if (!rt.missionZoneId || rt.isMissionZoneCompleted) return;
    const seg = getSegment(rt.activeSegmentId);
    if (!seg || getMissionZone(rt.missionZoneId)?.locationId !== areaId) return;
    const pp = usePlayerStore.getState().position;
    if (pp) {
      for (const id of rt.activeObjectiveIds) {
        const o = getObjective(id);
        if (!o) continue;
        if (o.objectiveType === 'completeExistingObjective') continue; // handled by syncWrappedObjectives
        const pos = o.markerPosition ?? seg.editModeMetadata.markerPosition;
        const r = o.triggerRadius ?? 3;
        if (pos && (pp.x - pos[0]) ** 2 + (pp.z - pos[2]) ** 2 <= r * r) completeObjective(id);
      }
    }
    syncWrappedObjectives();
  });

  // ── Edit mode: all segment markers for zones hosted in this area; click selects. ──
  if (editMode) {
    if (!showMarkers && !editMode) return null;
    const segs = useEditorMissionZoneStore.getState().segments.filter((s) => getMissionZone(s.missionZoneId)?.locationId === areaId);
    return (
      <>{segs.map((s) => {
        const p = s.editModeMetadata.markerPosition ?? [0, 0, 0];
        return (
          <mesh key={s.id} position={[p[0], 1, p[2]]} onClick={(e) => { e.stopPropagation(); useEditorMissionZoneStore.getState().selectSegment(s.id); }}>
            <sphereGeometry args={[0.8, 16, 12]} />
            <meshStandardMaterial color={s.editModeMetadata.color ?? '#38bdf8'} emissive={s.editModeMetadata.color ?? '#38bdf8'} emissiveIntensity={0.4} transparent opacity={0.7} />
          </mesh>
        );
      })}</>
    );
  }

  // ── Play mode: active zone markers (segment + objective markers + placeholder props). ──
  const rt = useMissionZoneRuntimeStore.getState();
  if (!rtZoneId || rt.isMissionZoneCompleted) return null;
  const zone = getMissionZone(rtZoneId);
  if (!zone || zone.locationId !== areaId) return null;
  const seg = getSegment(rt.activeSegmentId);

  return (
    <>
      {/* Segment markers (state-coloured rings). */}
      {zone.segmentIds.map((sid) => {
        const sg = getSegment(sid); if (!sg) return null;
        const p = sg.editModeMetadata.markerPosition ?? [0, 0, 0];
        const st = rt.segmentStates[sid] ?? 'locked';
        return (
          <mesh key={sid} position={[p[0], 0.06, p[2]]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.4, 1.9, 28]} />
            <meshBasicMaterial color={STATE_COLOR[st]} transparent opacity={0.6} side={DoubleSide} />
          </mesh>
        );
      })}
      {/* Active segment's objective markers + placeholder props. */}
      {seg && (seg.objectiveIds.map(getObjective).filter((o): o is NonNullable<typeof o> => !!o && !rt.completedObjectiveIds.includes(o.id)).map((o) => {
        const p = o.markerPosition; if (!p) return null;
        const isCargo = o.targetId === 'mz_cargo';
        const isDevice = o.targetId === 'mz_device';
        return (
          <group key={o.id} position={[p[0], 0, p[2]]}>
            {isCargo ? (
              <mesh position={[0, 0.6, 0]} castShadow><boxGeometry args={[1.6, 1.2, 1.6]} /><meshStandardMaterial color="#a16207" /></mesh>
            ) : isDevice ? (
              <mesh position={[0, 0.8, 0]} castShadow><cylinderGeometry args={[0.5, 0.7, 1.6, 12]} /><meshStandardMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={0.4} /></mesh>
            ) : (
              <SpinRing />
            )}
          </group>
        );
      }))}
    </>
  );
};

const SpinRing = () => {
  const ref = useRef<import('three').Mesh>(null);
  useFrame(() => { if (ref.current) ref.current.rotation.z += 0.03; });
  return (
    <mesh ref={ref} position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.7, 1.0, 24]} />
      <meshBasicMaterial color="#22d3ee" transparent opacity={0.7} side={DoubleSide} />
    </mesh>
  );
};
