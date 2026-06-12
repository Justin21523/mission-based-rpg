import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';
import { useFlightModeStore } from '../../stores/flightModeStore';
import { usePlayerStore } from '../../stores/playerStore';
import { flightCraftHandle } from './flightCraftHandle';
import { FlightCraft } from './FlightCraft';
import { PAD_POS, LIFT_RISE } from './hangarPad';

// The in-room dispatch LIFT (phase 'dispatch'): the chosen craft rises on a platform from the launch pad toward
// the ceiling over a short beat, the camera following it up, then hands off to the sprint (LaunchScene). Reuses
// FlightCraft (driven by flightCraftHandle) + drives playerStore.position so the reused FollowCamera rises too.
const LIFT_TIME = 1.6;

export const HangarLiftSequence = () => {
  const t = useRef(0);
  const done = useRef(false);
  const platform = useRef<Mesh>(null);
  const startY = useMemo(() => usePlayerStore.getState().position?.y ?? 0.5, []);

  useEffect(() => {
    flightCraftHandle.quat.identity();
    flightCraftHandle.speedNorm = 0.2;
    t.current = 0;
    done.current = false;
    return () => { flightCraftHandle.speedNorm = 0; };
  }, []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    t.current += dt;
    const k = Math.min(1, t.current / LIFT_TIME);
    const ease = k * k * (3 - 2 * k);
    const y = startY + ease * LIFT_RISE;
    flightCraftHandle.pos.set(PAD_POS[0], y, PAD_POS[2]);
    usePlayerStore.getState().setPosition({ x: PAD_POS[0], y, z: PAD_POS[2] }); // FollowCamera rises with the craft
    if (platform.current) platform.current.position.set(PAD_POS[0], y - 0.45, PAD_POS[2]);
    if (k >= 1 && !done.current) { done.current = true; useFlightModeStore.getState().to('launch'); }
  });

  return (
    <>
      <FlightCraft />
      <mesh ref={platform}>
        <cylinderGeometry args={[2.4, 2.4, 0.4, 24]} />
        <meshStandardMaterial color="#4a5a76" metalness={0.5} roughness={0.5} emissive="#1b2436" emissiveIntensity={0.4} />
      </mesh>
    </>
  );
};
