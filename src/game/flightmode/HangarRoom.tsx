import { RigidBody, CuboidCollider } from '@react-three/rapier';
import { Text } from '@react-three/drei';
import { useFlightModeStore } from '../../stores/flightModeStore';
import { CORE_TEAM } from '../../data/characters/coreTeam';
import { PAD_POS, PAD_RADIUS, ROOM_HALF, ROOM_HEIGHT } from './hangarPad';

// The bounded HQ Hangar shell — a reliable, readable room rendered during the hangar/dispatch phases INSIDE the
// Scene's Physics: a floor + four collidable walls + a ceiling (so the vehicle stays in and it reads as a room
// regardless of how the decorative interior GLBs fit), plus a glowing LAUNCH PAD you drive onto to dispatch.
const WALL_T = 0.5; // wall thickness

export const HangarRoom = () => {
  const selId = useFlightModeStore((s) => s.selectedCharacterId);
  const padColor = CORE_TEAM.find((c) => c.id === selId)?.color ?? '#38bdf8';

  return (
    <group>
      {/* Static shell — floor + 4 walls + ceiling, all collidable so the car can't drive out. */}
      <RigidBody type="fixed" colliders={false}>
        {/* floor */}
        <CuboidCollider args={[ROOM_HALF, 0.2, ROOM_HALF]} position={[0, -0.2, 0]} />
        {/* ceiling */}
        <CuboidCollider args={[ROOM_HALF, 0.2, ROOM_HALF]} position={[0, ROOM_HEIGHT, 0]} />
        {/* walls (N/S/E/W) */}
        <CuboidCollider args={[ROOM_HALF, ROOM_HEIGHT / 2, WALL_T]} position={[0, ROOM_HEIGHT / 2, -ROOM_HALF]} />
        <CuboidCollider args={[ROOM_HALF, ROOM_HEIGHT / 2, WALL_T]} position={[0, ROOM_HEIGHT / 2, ROOM_HALF]} />
        <CuboidCollider args={[WALL_T, ROOM_HEIGHT / 2, ROOM_HALF]} position={[-ROOM_HALF, ROOM_HEIGHT / 2, 0]} />
        <CuboidCollider args={[WALL_T, ROOM_HEIGHT / 2, ROOM_HALF]} position={[ROOM_HALF, ROOM_HEIGHT / 2, 0]} />
      </RigidBody>

      {/* Visible shell — soft floor + low walls so the space is legible (decor GLBs sit on top). */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM_HALF * 2, ROOM_HALF * 2]} />
        <meshStandardMaterial color="#2b3346" roughness={0.9} metalness={0.1} />
      </mesh>
      {[
        { p: [0, ROOM_HEIGHT / 2, -ROOM_HALF] as [number, number, number], s: [ROOM_HALF * 2, ROOM_HEIGHT, WALL_T] as [number, number, number] },
        { p: [0, ROOM_HEIGHT / 2, ROOM_HALF] as [number, number, number], s: [ROOM_HALF * 2, ROOM_HEIGHT, WALL_T] as [number, number, number] },
        { p: [-ROOM_HALF, ROOM_HEIGHT / 2, 0] as [number, number, number], s: [WALL_T, ROOM_HEIGHT, ROOM_HALF * 2] as [number, number, number] },
        { p: [ROOM_HALF, ROOM_HEIGHT / 2, 0] as [number, number, number], s: [WALL_T, ROOM_HEIGHT, ROOM_HALF * 2] as [number, number, number] },
      ].map((w, i) => (
        <mesh key={i} position={w.p}>
          <boxGeometry args={w.s} />
          <meshStandardMaterial color="#39435c" roughness={0.85} />
        </mesh>
      ))}

      {/* LAUNCH PAD — glowing disc + ring + light shaft + sign. Drive onto it to dispatch. */}
      <group position={PAD_POS}>
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[PAD_RADIUS, 40]} />
          <meshStandardMaterial color={padColor} emissive={padColor} emissiveIntensity={0.6} transparent opacity={0.55} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[PAD_RADIUS - 0.25, PAD_RADIUS, 40]} />
          <meshBasicMaterial color={padColor} toneMapped={false} />
        </mesh>
        <mesh position={[0, ROOM_HEIGHT / 2, 0]}>
          <cylinderGeometry args={[PAD_RADIUS * 0.85, PAD_RADIUS * 0.85, ROOM_HEIGHT, 24, 1, true]} />
          <meshBasicMaterial color={padColor} toneMapped={false} transparent opacity={0.08} side={2} depthWrite={false} />
        </mesh>
        <pointLight position={[0, 2.5, 0]} color={padColor} intensity={1.2} distance={14} />
        <Text position={[0, 3.4, 0]} rotation={[0, 0, 0]} fontSize={0.7} color={padColor} anchorX="center" anchorY="middle" outlineWidth={0.04} outlineColor="#000" raycast={() => null}>
          LAUNCH BAY
        </Text>
      </group>
    </group>
  );
};
