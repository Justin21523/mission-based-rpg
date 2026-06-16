import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide } from 'three';
import { useUiStore } from '../../stores/uiStore';
import { usePlayerStore } from '../../stores/playerStore';
import { useEditorSupplyStationStore } from '../../stores/editorSupplyStationStore';
import { useThreatCombatStore } from '../../stores/threatStore';
import { useLevelRunStore, currentZone } from '../../stores/levelRunStore';
import { useMissionZoneRuntimeStore } from '../../stores/missionZoneRuntimeStore';
import { useBoostStore } from '../../stores/boostStore';
import { getBoostConfig } from '../../stores/editorBoostStore';
import { playSfx } from '../audio/sfx';
import type { SupplyStationDef } from '../../types/supplyStation';

// Advanced phase — area-resident supply/repair pads. Standing on one restores ENERGY (no HP — no-death model)
// and optionally fills to max so the super-boost is ready; tracks per-station uses (runtime only, never mutates
// authored data) with a re-trigger cooldown. Renders nothing in Edit Mode.
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
const usesLeft: Record<string, number> = {};   // runtime use counter (def.usesRemaining is the authored start)
const nextOkAt: Record<string, number> = {};   // re-trigger guard so a pad doesn't fire every frame

export const SupplyStationLayer = ({ areaId }: { areaId: string }) => {
  const editMode = useUiStore((s) => s.editMode);
  const stations = useEditorSupplyStationStore((s) => s.stations);
  // Zone + mission-segment gate: recompute as the active level zone / mission segment changes.
  const runStatus = useLevelRunStore((s) => s.status);
  const runZoneIndex = useLevelRunStore((s) => s.zoneIndex);
  const activeMissionSeg = useMissionZoneRuntimeStore((s) => s.activeSegmentId);
  void runStatus; void runZoneIndex; void activeMissionSeg;
  const curZoneId = currentZone()?.id ?? null;
  const here = stations.filter((s) => s.areaId === areaId && s.enabled
    && (!s.zoneId || s.zoneId === curZoneId)
    && (!s.missionSegmentId || s.missionSegmentId === activeMissionSeg));

  useFrame(() => {
    if (editMode || here.length === 0) return;
    const pp = usePlayerStore.getState().position;
    if (!pp) return;
    const t = now();
    const threatsLive = useThreatCombatStore.getState().active > 0;
    for (const s of here) {
      const dx = pp.x - s.position[0], dz = pp.z - s.position[2];
      if (dx * dx + dz * dz > s.radius * s.radius) continue;
      if (t < (nextOkAt[s.id] ?? 0)) continue;
      if (s.requiresUnlock && threatsLive) continue;            // must clear nearby threats first
      if (usesLeft[s.id] === undefined) usesLeft[s.id] = s.usesRemaining;
      if (usesLeft[s.id] === 0) continue;                       // exhausted (only when finite)
      // Restock energy.
      const max = getBoostConfig().meterMax;
      if (s.resetSuperBoost || s.restoreEnergy <= 0) useBoostStore.getState().addMeter(max);
      else useBoostStore.getState().gainEnergy(s.restoreEnergy);
      if (usesLeft[s.id] > 0) usesLeft[s.id] -= 1;
      nextOkAt[s.id] = t + 1.5;
      playSfx('ability');
    }
  });

  if (editMode) return null;
  return <>{here.map((s) => <StationPad key={s.id} s={s} />)}</>;
};

const StationPad = ({ s }: { s: SupplyStationDef }) => {
  const ringRef = useRef<import('three').Mesh>(null);
  useFrame(() => { if (ringRef.current) ringRef.current.rotation.z += 0.01; });
  return (
    <group position={[s.position[0], 0.04, s.position[2]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[s.radius * 0.6, 28]} />
        <meshBasicMaterial color={s.color} transparent opacity={0.3} side={DoubleSide} />
      </mesh>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[s.radius * 0.78, s.radius, 28]} />
        <meshBasicMaterial color={s.color} transparent opacity={0.6} side={DoubleSide} />
      </mesh>
    </group>
  );
};
