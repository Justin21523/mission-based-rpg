import { useEffect, useMemo } from 'react';
import { useTransformStore } from '../../stores/transformStore';
import { useEditorPoliCharacterStore } from '../../stores/editorPoliCharacterStore';
import { CORE_TEAM } from '../../data/characters/coreTeam';
import { usePlayerStore } from '../../stores/playerStore';
import { useTransformationPreviewStore } from '../../stores/transformationPreviewStore';
import { useEditorTransformationStore } from '../../stores/editorTransformationStore';
import { txFrame, resetTransformationRuntime } from './transformationRuntime';
import { TransformationCharacterPresenter } from './TransformationCharacterPresenter';
import { TransformationEffects } from './TransformationEffects';
import { TransformationBackdrop } from './TransformationBackdrop';
import { TransformationCameraController } from './TransformationCameraController';
import { TransformationPreviewController } from './TransformationPreviewController';

// Edit-Mode live preview of the selected transformation timeline (🔁 Transform tab). Renders the SAME visuals as
// the play host at the player's spot, driven by the preview controls (scrub/play) — but does NOT take over the
// camera (FollowCamera's OrbitControls stays, so authoring/gizmos work). Reflects store edits live (the def is
// read reactively, so changing a stage/effect/colour updates the preview).
export const TransformationEditPreview = () => {
  const timelineId = useTransformationPreviewStore((s) => s.timelineId);
  const playing = useTransformationPreviewStore((s) => s.playing);
  const items = useEditorTransformationStore((s) => s.items);
  const def = timelineId ? items.find((t) => t.id === timelineId) : undefined;
  const charId = useTransformStore((s) => s.charId);

  const anchor = useMemo<[number, number, number]>(() => {
    const p = usePlayerStore.getState().position;
    return p ? [p.x, p.y - 0.95, p.z] : [0, 0, 0];
  }, []);

  useEffect(() => {
    if (!def) return;
    const base = CORE_TEAM.find((c) => c.id === charId);
    const override = useEditorPoliCharacterStore.getState().overrides[charId];
    txFrame.charModelId = override?.modelRobotPath || base?.modelRobotPath || undefined;
    txFrame.anchor = anchor;
    return () => resetTransformationRuntime();
  }, [def, charId, anchor]);

  if (!def) return null;
  return (
    <>
      <TransformationBackdrop backdropColor={def.backdropColor} glowColor={def.particleColor} />
      <group position={anchor}>
        <TransformationCharacterPresenter def={def} editMode previewPlaying={playing} />
        <TransformationEffects />
      </group>
      <TransformationPreviewController def={def} />
      {/* While PLAYING the preview, the cinematic camera takes over (so you can author the shots); paused/at
          rest keeps OrbitControls so the slot gizmos are draggable. */}
      {playing && <TransformationCameraController />}
    </>
  );
};
