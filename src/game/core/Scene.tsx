import { Physics } from '@react-three/rapier';
import { PerformanceMonitor } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useUiStore } from '../../stores/uiStore';
import { useEditorEnvironmentStore } from '../../stores/editorEnvironmentStore';
import { useEditorWorldStore } from '../../stores/editorWorldStore';
import { usePlayerStore } from '../../stores/playerStore';
import { DynamicAmbience } from '../world/DynamicAmbience';
import { EditModeAmbience } from '../edit/EditModeAmbience';
import { AreaRenderer } from '../world/AreaRenderer';
import { WeatherParticles } from '../world/WeatherParticles';
import { BiomeParticles } from '../world/BiomeParticles';
import { SceneEditorGizmo } from '../edit/SceneEditorGizmo';
import { FollowCamera } from '../camera/FollowCamera';
import { Player } from '../player/Player';
import { TransformSmoke } from '../player/TransformSmoke';
import { FlightJet } from '../player/FlightJet';
import { SkidMarks } from '../player/SkidMarks';
import { AbilityFx } from '../player/AbilityFx';
import { SuperAbilityFx } from '../player/SuperAbilityFx';
import { KillFxLayer } from '../player/KillFxLayer';
import { ThreatFxLayer } from '../player/ThreatFxLayer';
import { SummonLayer } from '../poli/SummonLayer';
import { AfterimageLayer } from '../player/AfterimageLayer';
import { TransformationHost } from '../transformation/TransformationHost';
import { TransformationEditPreview } from '../transformation/TransformationEditPreview';
import { useTransformShowStore } from '../../stores/transformShowStore';
import { useFlightModeStore } from '../../stores/flightModeStore';
import { HangarRoom } from '../flightmode/HangarRoom';
import { HangarDispatchController } from '../flightmode/HangarDispatchController';
import { HangarLiftSequence } from '../flightmode/HangarLiftSequence';

// Kit — the 3D scene: ambience (day/night or flat-bright edit lighting + sky backdrop), the current
// area (ground + set-pieces + travel gates via AreaRenderer), weather/biome particles, the player, and
// the camera. Switching areas (walk through a gate) just re-renders AreaRenderer with the new id.
// Adaptive resolution: when FPS drops, render at a lower device-pixel-ratio (the biggest fill-bound win
// with 4K textures / shadows); recover it when there's headroom. Bounds keep it readable.
const AdaptiveDpr = () => {
  const setDpr = useThree((s) => s.setDpr);
  return <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} flipflops={3} onFallback={() => setDpr(1)} />;
};

export const Scene = () => {
  const editMode = useUiStore((s) => s.editMode);
  const txActive = useTransformShowStore((s) => s.active);
  const fmPhase = useFlightModeStore((s) => s.phase);
  const hangarPhase = fmPhase === 'hangar';
  const dispatchPhase = fmPhase === 'dispatch';
  const areaId = usePlayerStore((s) => s.currentAreaId);
  // Subscribe so the world reacts to environment edits.
  useEditorEnvironmentStore((s) => s.overrides);
  useEditorEnvironmentStore((s) => s.defaultMode);
  // Indoor areas have no sky/weather — subscribe so toggling indoor in the 🗺 World tab applies live.
  const indoor = useEditorWorldStore((s) => s.areas.find((a) => a.id === areaId)?.indoor === true);

  return (
    <>
      <AdaptiveDpr />
      {editMode ? <EditModeAmbience /> : <DynamicAmbience />}

      <Physics gravity={[0, -9.81, 0]}>
        <AreaRenderer areaId={areaId} />
        <Player />
        {/* Bounded HQ Hangar shell (collidable walls + launch pad) during the hangar/dispatch onboarding beats. */}
        {(hangarPhase || dispatchPhase) && <HangarRoom />}
      </Physics>

      {/* Onboarding hangar: drive-onto-pad dispatch + the in-room lift beat. */}
      {!editMode && hangarPhase && <HangarDispatchController />}
      {!editMode && dispatchPhase && <HangarLiftSequence />}

      {/* Sky-driven ambient particles — outdoor only (indoor areas have no weather). */}
      {!editMode && !indoor && (
        <>
          <WeatherParticles />
          <BiomeParticles />
        </>
      )}
      {/* Player VFX — always on in play mode (indoor or outdoor). */}
      {!editMode && (
        <>
          <TransformSmoke />
          <FlightJet />
          <SkidMarks />
          <AbilityFx />
          <SuperAbilityFx />
          <KillFxLayer />
          <ThreatFxLayer />
          <SummonLayer />
          <AfterimageLayer />
        </>
      )}

      {/* Staged in-world transformation showcase (G) — director + presenter + effects + cinematic camera. */}
      {!editMode && txActive && <TransformationHost />}
      {/* Edit-Mode live preview of the selected timeline (🔁 Transform tab) — no camera takeover. */}
      {editMode && <TransformationEditPreview />}

      <FollowCamera />
      {editMode && <SceneEditorGizmo />}
    </>
  );
};
