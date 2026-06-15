import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, type Mesh } from 'three';
import { useUiStore } from '../../stores/uiStore';
import { usePlayerStore } from '../../stores/playerStore';
import { useLevelRunStore, currentZone } from '../../stores/levelRunStore';
import { useSkirmishStore } from '../../stores/skirmishStore';

// Advanced phase — drives + visualises the current level zone. Combat/boss zones are handled by the skirmish
// (ThreatLayer); this advances the run when the skirmish is won, and for explore zones renders an exit ring +
// advances when the player reaches it. Renders nothing in Edit Mode / when no run is active.
export const LevelZoneLayer = ({ areaId }: { areaId: string }) => {
  const editMode = useUiStore((s) => s.editMode);
  const status = useLevelRunStore((s) => s.status);
  const zoneIndex = useLevelRunStore((s) => s.zoneIndex);
  const ringRef = useRef<Mesh>(null);

  useFrame(() => {
    if (status !== 'active') return;
    const zone = currentZone();
    if (!zone) return;

    if (zone.kind === 'combat' || zone.kind === 'boss') {
      if (useSkirmishStore.getState().outcome === 'won') useLevelRunStore.getState().advance();
      return;
    }
    // explore — advance when the player reaches the exit point.
    if (zone.kind === 'explore' && zone.exitPoint) {
      const pp = usePlayerStore.getState().position;
      if (pp) {
        const dx = pp.x - zone.exitPoint[0], dz = pp.z - zone.exitPoint[2];
        const r = zone.exitRadius ?? 3;
        if (dx * dx + dz * dz <= r * r) useLevelRunStore.getState().advance();
      }
      if (ringRef.current) ringRef.current.rotation.z += 0.02; // gentle spin to draw the eye
    }
  });

  if (editMode || status !== 'active') return null;
  const zone = currentZone();
  void zoneIndex; // re-render on zone change
  if (!zone || zone.kind !== 'explore' || !zone.exitPoint) return null;
  void areaId;
  const r = zone.exitRadius ?? 3;
  return (
    <mesh ref={ringRef} position={[zone.exitPoint[0], 0.05, zone.exitPoint[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[r * 0.7, r, 32]} />
      <meshBasicMaterial color="#22d3ee" transparent opacity={0.55} side={DoubleSide} />
    </mesh>
  );
};
