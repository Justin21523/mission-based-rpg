import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Box3, Vector3, AnimationMixer, LoopRepeat, type AnimationAction, type Group } from 'three';
import { SkeletonUtils } from 'three-stdlib';
import { useTransformStore } from '../../stores/transformStore';
import { useEditorPoliCharacterStore } from '../../stores/editorPoliCharacterStore';
import { CORE_TEAM } from '../../data/characters/coreTeam';
import { EditableObject } from '../edit/EditableObject';
import { txFrame } from './transformationRuntime';
import { transformModelSlotKey } from './transformPartKey';
import { offsetForSlot, offsetBase } from './transformationSlotEdit';
import type { ModelSlot, TransformationDefinition } from '../../types/game/transformation';

// POLI presenter for the staged transformation: renders the active character's VEHICLE ("plane" slot) and ROBOT
// ("robot" slot) GLBs by PATH (PlayerMesh clone+Box3-normalise+mixer pattern). Each slot's authored placement
// (def.modelSlotOffsets) is applied, and in Edit-Mode AT REST the slot is wrapped in an EditableObject so the
// gizmo can drag it (baked back via the 🔁 Transform tab). In play / preview-playback the slot follows the
// runner snapshot (visibility + animated model-move motion ⊕ the authored offset).
const DEG = Math.PI / 180;
const CAR_HEIGHT = 1.4;
const ROBOT_HEIGHT = 1.9;

// Inner normalised model (clone + mixer + clip). Visibility + slot placement are handled by the wrapper.
const InnerModel = ({ path, height, slot }: { path: string; height: number; slot: ModelSlot }) => {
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
    const clipName = txFrame.snapshot?.activeModelClips.find((c) => c.modelSlot === slot)?.clipName ?? firstClip;
    if (clipName && current.current?.getClip().name !== clipName) {
      const next = actions.get(clipName);
      if (next) { next.reset().setLoop(LoopRepeat, Infinity).fadeIn(0.15).play(); current.current?.fadeOut(0.15); current.current = next; }
    }
  });

  return <group position={offset} scale={scale}><primitive object={clone} /></group>;
};

// Play / preview-playback slot: visibility + (authored offset ⊕ animated model-move motion) from the snapshot.
const PlaySlot = ({ def, slot, path, height }: { def: TransformationDefinition; slot: ModelSlot; path: string; height: number }) => {
  const g = useRef<Group>(null);
  const off = offsetForSlot(def, slot);
  useFrame(() => {
    const grp = g.current;
    if (!grp) return;
    const snap = txFrame.snapshot;
    grp.visible = snap?.modelVisible?.[slot] ?? false;
    const mo = snap?.modelMotion?.[slot];
    grp.position.set(off.position[0] + (mo?.position[0] ?? 0), off.position[1] + (mo?.position[1] ?? 0), off.position[2] + (mo?.position[2] ?? 0));
    grp.rotation.set((off.rotation[0] + (mo?.rotation[0] ?? 0)) * DEG, (off.rotation[1] + (mo?.rotation[1] ?? 0)) * DEG, (off.rotation[2] + (mo?.rotation[2] ?? 0)) * DEG);
    grp.scale.setScalar(off.scale * (mo?.scale ?? 1));
  });
  return <group ref={g} visible={false}><InnerModel path={path} height={height} slot={slot} /></group>;
};

// Edit-AT-REST slot: gizmo-draggable (EditableObject at the authored offset); both slots shown so you can place
// them. The drag override is baked into def.modelSlotOffsets via the 🔁 Transform tab's "Bake placement".
const EditSlot = ({ def, slot, path, height }: { def: TransformationDefinition; slot: ModelSlot; path: string; height: number }) => (
  <EditableObject objKey={transformModelSlotKey(def.id, slot)} base={offsetBase(offsetForSlot(def, slot))}>
    <group><InnerModel path={path} height={height} slot={slot} /></group>
  </EditableObject>
);

export const TransformationCharacterPresenter = ({ def, editMode = false, previewPlaying = false }: { def: TransformationDefinition; editMode?: boolean; previewPlaying?: boolean }) => {
  const root = useRef<Group>(null);
  const charId = useTransformStore((s) => s.charId);
  const override = useEditorPoliCharacterStore((s) => s.overrides[charId]);
  const base = CORE_TEAM.find((c) => c.id === charId);

  const carPath = override?.modelVehiclePath || base?.modelVehiclePath || '';
  const robotPath = override?.modelRobotPath || base?.modelRobotPath || '';
  const carH = override?.vehicleHeight ?? base?.vehicleHeight ?? CAR_HEIGHT;
  const robotH = override?.robotHeight ?? base?.robotHeight ?? ROBOT_HEIGHT;
  const yawRad = ((override?.modelYawDeg ?? base?.modelYawDeg ?? -90) * Math.PI) / 180;

  const editRest = editMode && !previewPlaying;

  useFrame(() => {
    const r = root.current;
    if (!r) return;
    const baseYaw = (def.baseYawDeg ?? 0) * DEG;
    r.rotation.set(0, yawRad + baseYaw + (editRest ? 0 : txFrame.showcaseYaw), 0);
    r.scale.setScalar(def.modelScale ?? 1);
  });

  const Slot = editRest ? EditSlot : PlaySlot;
  return (
    <group ref={root}>
      <Suspense fallback={null}>
        {carPath && <Slot def={def} slot="plane" path={carPath} height={carH} />}
        {robotPath && <Slot def={def} slot="robot" path={robotPath} height={robotH} />}
      </Suspense>
    </group>
  );
};
