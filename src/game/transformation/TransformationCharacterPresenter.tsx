import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Box3, Vector3, AnimationMixer, LoopRepeat, type AnimationAction, type Group } from 'three';
import { SkeletonUtils } from 'three-stdlib';
import { useTransformStore } from '../../stores/transformStore';
import { useEditorPoliCharacterStore } from '../../stores/editorPoliCharacterStore';
import { CORE_TEAM } from '../../data/characters/coreTeam';
import { txFrame } from './transformationRuntime';
import type { ModelSlot } from '../../types/game/transformation';

// POLI presenter for the staged transformation: renders the active character's VEHICLE ("plane" slot) and ROBOT
// ("robot" slot) GLBs by PATH (the same clone+Box3-normalise+mixer pattern as PlayerMesh), with per-slot
// visibility + animated motion driven by the runner snapshot (txFrame.snapshot). The dual-model-swap timeline
// shows the vehicle, then reveals the robot at the model-swap stage. No procedural parts (POLI models aren't
// part-rigged). The host wraps this in a group at the player's world anchor.
const DEG = Math.PI / 180;
const CAR_HEIGHT = 1.4;
const ROBOT_HEIGHT = 1.9;

const SlotModel = ({ path, height, slot }: { path: string; height: number; slot: ModelSlot }) => {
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

  const grp = useRef<Group>(null);
  const mixer = useMemo(() => new AnimationMixer(clone), [clone]);
  const actions = useMemo(() => {
    const m = new Map<string, AnimationAction>();
    for (const c of animations ?? []) m.set(c.name, mixer.clipAction(c));
    return m;
  }, [animations, mixer]);
  const current = useRef<AnimationAction | null>(null);
  const firstClip = animations?.[0]?.name;
  useEffect(() => () => { mixer.stopAllAction(); }, [mixer]);

  useFrame((_, dt) => {
    mixer.update(dt);
    const snap = txFrame.snapshot;
    const g = grp.current;
    if (!g) return;
    g.visible = snap?.modelVisible?.[slot] ?? false;
    // animated per-slot offset (model-move stages) on top of the normalisation offset
    const mo = snap?.modelMotion?.[slot];
    g.position.set(offset[0] + (mo?.position[0] ?? 0), offset[1] + (mo?.position[1] ?? 0), offset[2] + (mo?.position[2] ?? 0));
    g.rotation.set((mo?.rotation[0] ?? 0) * DEG, (mo?.rotation[1] ?? 0) * DEG, (mo?.rotation[2] ?? 0) * DEG);
    g.scale.setScalar(scale * (mo?.scale ?? 1));
    if (!g.visible) return;
    // pick the slot's authored clip (animation-clip stage) else the model's first clip (idle)
    const clipName = snap?.activeModelClips.find((c) => c.modelSlot === slot)?.clipName ?? firstClip;
    if (clipName && current.current?.getClip().name !== clipName) {
      const next = actions.get(clipName);
      if (next) {
        next.reset().setLoop(LoopRepeat, Infinity).fadeIn(0.15).play();
        current.current?.fadeOut(0.15);
        current.current = next;
      }
    }
  });

  return <group ref={grp} visible={false}><primitive object={clone} /></group>;
};

export const TransformationCharacterPresenter = () => {
  const root = useRef<Group>(null);
  const charId = useTransformStore((s) => s.charId);
  const override = useEditorPoliCharacterStore((s) => s.overrides[charId]);
  const base = CORE_TEAM.find((c) => c.id === charId);

  const carPath = override?.modelVehiclePath || base?.modelVehiclePath || '';
  const robotPath = override?.modelRobotPath || base?.modelRobotPath || '';
  const carH = override?.vehicleHeight ?? base?.vehicleHeight ?? CAR_HEIGHT;
  const robotH = override?.robotHeight ?? base?.robotHeight ?? ROBOT_HEIGHT;
  const yawRad = ((override?.modelYawDeg ?? base?.modelYawDeg ?? -90) * Math.PI) / 180;

  useFrame(() => {
    const r = root.current;
    if (!r) return;
    const def = txFrame.def;
    const baseYaw = (def?.baseYawDeg ?? 0) * DEG;
    r.rotation.set(0, yawRad + baseYaw + txFrame.showcaseYaw, 0); // model facing + showcase spin
    r.scale.setScalar(def?.modelScale ?? 1);
  });

  return (
    <group ref={root}>
      <Suspense fallback={null}>
        {carPath && <SlotModel path={carPath} height={carH} slot="plane" />}
        {robotPath && <SlotModel path={robotPath} height={robotH} slot="robot" />}
      </Suspense>
    </group>
  );
};
