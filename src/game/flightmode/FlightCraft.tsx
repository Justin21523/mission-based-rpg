import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Box3, Vector3, AnimationMixer, type Group } from 'three';
import { SkeletonUtils } from 'three-stdlib';
import { useFlightModeStore } from '../../stores/flightModeStore';
import { useTransformStore } from '../../stores/transformStore';
import { useEditorPoliCharacterStore } from '../../stores/editorPoliCharacterStore';
import { CORE_TEAM } from '../../data/characters/coreTeam';
import { flightCraftHandle } from './flightCraftHandle';

// The launch craft = the chosen character's VEHICLE model (POLI model path), cloned + Box3-normalised like the
// player mesh, but driven purely by flightCraftHandle (set by LaunchController). Plays its first clip looping.
const VEHICLE_HEIGHT = 1.6;

const VehicleModel = ({ path, height, yawRad }: { path: string; height: number; yawRad: number }) => {
  const { scene, animations } = useGLTF(path);
  const { clone, scale, offset } = useMemo(() => {
    const c = SkeletonUtils.clone(scene);
    const box = new Box3().setFromObject(c);
    const size = new Vector3();
    const center = new Vector3();
    box.getSize(size);
    box.getCenter(center);
    const nativeH = Number.isFinite(size.y) && size.y > 1e-4 ? size.y : 1;
    const s = height / nativeH;
    const ox = Number.isFinite(center.x) ? -center.x * s : 0;
    const oy = Number.isFinite(box.min.y) ? -box.min.y * s : 0;
    const oz = Number.isFinite(center.z) ? -center.z * s : 0;
    return { clone: c, scale: s, offset: [ox, oy, oz] as [number, number, number] };
  }, [scene, height]);

  const mixer = useMemo(() => new AnimationMixer(clone), [clone]);
  useEffect(() => {
    const clip = animations?.[0];
    if (clip) { const a = mixer.clipAction(clip); a.play(); }
    return () => { mixer.stopAllAction(); };
  }, [animations, mixer]);
  useFrame((_, dt) => mixer.update(dt));

  return (
    <group rotation={[0, yawRad, 0]}>
      <primitive object={clone} scale={scale} position={offset} />
    </group>
  );
};

const Fallback = ({ color }: { color: string }) => (
  <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
    <coneGeometry args={[0.6, 2, 8]} />
    <meshStandardMaterial color={color} />
  </mesh>
);

export const FlightCraft = () => {
  const craftRef = useRef<Group>(null);
  const selId = useFlightModeStore((s) => s.selectedCharacterId);
  const activeId = useTransformStore((s) => s.charId);
  const charId = selId ?? activeId;
  const override = useEditorPoliCharacterStore((s) => s.overrides[charId]);
  const base = CORE_TEAM.find((c) => c.id === charId);

  const path = override?.modelVehiclePath || base?.modelVehiclePath || '';
  const height = override?.vehicleHeight ?? base?.vehicleHeight ?? VEHICLE_HEIGHT;
  const yawRad = ((override?.modelYawDeg ?? base?.modelYawDeg ?? -90) * Math.PI) / 180;
  const color = base?.color ?? '#38bdf8';

  useFrame(() => {
    const g = craftRef.current;
    if (!g) return;
    g.position.copy(flightCraftHandle.pos);
    g.quaternion.copy(flightCraftHandle.quat);
  });

  return (
    <group ref={craftRef}>
      <Suspense fallback={<Fallback color={color} />}>
        {path ? <VehicleModel path={path} height={height} yawRad={yawRad} /> : <Fallback color={color} />}
      </Suspense>
    </group>
  );
};
