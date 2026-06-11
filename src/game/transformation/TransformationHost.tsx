import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTransformStore } from '../../stores/transformStore';
import { useEditorPoliCharacterStore } from '../../stores/editorPoliCharacterStore';
import { CORE_TEAM } from '../../data/characters/coreTeam';
import { usePlayerStore } from '../../stores/playerStore';
import { useTransformShowStore } from '../../stores/transformShowStore';
import { TransformationTimelineRunner } from './TransformationTimelineRunner';
import { txFrame, useTxVersion, resetTransformationRuntime } from './transformationRuntime';
import { getEditorTransformations } from '../../stores/editorTransformationStore';
import { DEFAULT_TRANSFORMATION } from '../../data/transformations';
import { TransformationBackdrop } from './TransformationBackdrop';
import { TransformationCharacterPresenter } from './TransformationCharacterPresenter';
import { TransformationEffects } from './TransformationEffects';
import { TransformationCameraController } from './TransformationCameraController';

// In-world staged transformation "director" (mounted by the Scene only while transformShowStore.active). Runs
// the timeline at the player's spot: vehicle→robot plays the swap forward; robot→vehicle plays it in reverse
// (descending playhead). On finish it flips transformStore.form and clears the flag (Scene unmounts this).
const GROUND_OFFSET = 0.95; // POLI capsule centre height → drop the anchor so the character's feet sit on ground

export const TransformationHost = () => {
  const mode = useTransformShowStore((s) => s.mode);
  const runner = useRef<TransformationTimelineRunner | null>(null);
  const reverse = useRef(false);
  const revT = useRef(0);
  const done = useRef(false);
  const keys = useRef<Record<string, boolean>>({});

  const anchor = useMemo<[number, number, number]>(() => {
    const p = usePlayerStore.getState().position;
    return p ? [p.x, p.y - GROUND_OFFSET, p.z] : [0, 0, 0];
  }, []);
  // Use the authored/editable timeline (first in the store) so Edit-Mode edits drive the G showcase.
  const def = useMemo(() => getEditorTransformations()[0] ?? DEFAULT_TRANSFORMATION, []);

  useEffect(() => {
    const tf = useTransformStore.getState();
    const base = CORE_TEAM.find((c) => c.id === tf.charId);
    const override = useEditorPoliCharacterStore.getState().overrides[tf.charId];
    txFrame.def = def;
    txFrame.charModelId = override?.modelRobotPath || base?.modelRobotPath || undefined; // ghost-burst clone path
    txFrame.showcaseYaw = 0;
    txFrame.anchor = anchor;
    reverse.current = tf.form === 'robot'; // robot → reverse fold back to vehicle
    const r = new TransformationTimelineRunner(def, mode);
    runner.current = r;
    revT.current = r.duration;
    if (reverse.current) r.seek(r.duration);
    done.current = false;

    const downKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      keys.current[e.code] = true;
      if (e.code === 'Escape') r.fastForward();
      if ((e.code === 'Enter' || e.code === 'Space') && r.getPhase() === 'showcase') r.confirm();
    };
    const upKey = (e: KeyboardEvent) => { keys.current[e.code] = false; };
    window.addEventListener('keydown', downKey);
    window.addEventListener('keyup', upKey);
    return () => {
      window.removeEventListener('keydown', downKey);
      window.removeEventListener('keyup', upKey);
      keys.current = {};
      resetTransformationRuntime();
    };
  }, [mode, anchor, def]);

  useFrame((_, dtRaw) => {
    const r = runner.current;
    if (!r) return;
    const dt = Math.min(dtRaw, 0.05);
    if (r.getPhase() === 'showcase') {
      const dir = (keys.current['KeyD'] ? 1 : 0) - (keys.current['KeyA'] ? 1 : 0);
      txFrame.showcaseYaw += dir * (txFrame.def?.interactionShowcase?.rotateSpeedDeg ?? 90) * (Math.PI / 180) * dt;
    }
    if (reverse.current) { revT.current = Math.max(0, revT.current - dt); r.seek(revT.current); }
    else r.tick(dt);

    const snap = r.getSnapshot();
    txFrame.snapshot = snap;
    useTxVersion.getState().bump(`${snap.activeEffects.map((e) => e.id).join(',')}|${snap.activeModelRef ?? ''}`);

    const finished = reverse.current ? revT.current <= 0 : r.isDone();
    if (finished && !done.current) {
      done.current = true;
      useTransformStore.getState().toggleForm(); // commit the new form (instant swap on the live mesh)
      useTransformShowStore.getState().finish();
    }
  });

  return (
    <>
      <TransformationBackdrop backdropColor={def.backdropColor} glowColor={def.particleColor} />
      <group position={anchor}>
        <TransformationCharacterPresenter def={def} />
        <TransformationEffects />
      </group>
      <TransformationCameraController />
    </>
  );
};
