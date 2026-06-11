import { FollowCamera } from '../camera/FollowCamera';
import { useFlightModeStore } from '../../stores/flightModeStore';
import { useUiStore } from '../../stores/uiStore';
import { CORE_TEAM } from '../../data/characters/coreTeam';
import { PathDebugLayer } from '../poli/PathDebugLayer';
import { LaunchController } from './LaunchController';
import { FlightCraft } from './FlightCraft';
import { FlightExhaustLayer } from './FlightExhaustLayer';
import { LIFT_Y1, TUNNEL_LEN, TUNNEL_RADIUS, TUNNEL_RINGS, FLY_AROUND_AREA } from '../../data/flightmode/launchRoute';

// The launch sequence world (phases 'launch' + 'flyaround'): a self-lit sky (no postprocessing), a base launch
// pad, a glowing sprint tunnel, the chosen craft auto-driven by LaunchController, an exhaust trail, and the
// reused third-person FollowCamera. Rendered by App instead of <Scene/> during the launch phases.
export const LaunchScene = () => {
  const selId = useFlightModeStore((s) => s.selectedCharacterId);
  const editMode = useUiStore((s) => s.editMode);
  const craftColor = CORE_TEAM.find((c) => c.id === selId)?.color ?? '#bfe9ff';

  return (
    <>
      <color attach="background" args={['#bcdcff']} />
      <hemisphereLight args={['#eaf4ff', '#5b7a9a', 1.0]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[20, 40, 20]} intensity={1.4} castShadow />

      {/* Launch pad at the origin. */}
      <mesh position={[0, 0, 0]} receiveShadow>
        <cylinderGeometry args={[7, 7, 0.6, 24]} />
        <meshStandardMaterial color="#3a4a63" metalness={0.4} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[5.2, 5.2, 0.1, 24]} />
        <meshStandardMaterial color={craftColor} emissive={craftColor} emissiveIntensity={0.5} />
      </mesh>

      {/* Glowing sprint tunnel: rings from the pad top out along −z. */}
      {Array.from({ length: TUNNEL_RINGS }).map((_, i) => {
        const z = -((i + 0.5) / TUNNEL_RINGS) * TUNNEL_LEN;
        return (
          <mesh key={i} position={[0, LIFT_Y1, z]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[TUNNEL_RADIUS, 0.18, 8, 24]} />
            <meshStandardMaterial color={craftColor} emissive={craftColor} emissiveIntensity={1.2} />
          </mesh>
        );
      })}

      <LaunchController />
      <FlightCraft />
      <FlightExhaustLayer color={craftColor} />

      {/* Edit Mode (F1 during the launch flow): drag the fly-around route's node handles; the craft parks on
          the route start and the curve rebuilds live. */}
      {editMode && <PathDebugLayer areaId={FLY_AROUND_AREA} />}

      <FollowCamera />
    </>
  );
};
