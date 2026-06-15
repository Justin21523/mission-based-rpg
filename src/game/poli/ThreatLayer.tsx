import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Box3, Vector3, AnimationMixer, LoopRepeat, type Group, type AnimationAction } from 'three';
import { SkeletonUtils } from 'three-stdlib';
import { useUiStore } from '../../stores/uiStore';
import { usePlayerStore } from '../../stores/playerStore';
import { useThreatCombatStore, liveThreats } from '../../stores/threatStore';
import { useSkirmishStore } from '../../stores/skirmishStore';
import { addSuperDamageSink } from '../combat/applySuperDamage';
import { triggerPlayerHit } from '../combat/playerHitBus';
import { getModelAsset } from '../../data/modelLibrary';
import { getEffectiveAreaSize } from '../world/areaExtent';
import type { ThreatEntity } from '../../types/threat';

// Combat-depth slice — renders + drives live ThreatEntities while a skirmish runs (REFACTOR of YokaiCombatLayer,
// trimmed to the slice). Registers the super-damage sink for its lifetime, advances the no-death skirmish timer,
// moves threats (chaser → player, stationary holds) and lands recoverable attacks (knockback / timer-drain).
// Mounted in AreaRenderer; renders nothing in Edit Mode or when no skirmish is active.
const THREAT_HEIGHT = 2.4;

export const ThreatLayer = ({ areaId }: { areaId: string }) => {
  const editMode = useUiStore((s) => s.editMode);
  const active = useSkirmishStore((s) => s.active);
  const version = useThreatCombatStore((s) => s.version);

  // Register the damage sink while a skirmish is live; remove it on unmount/stop.
  useEffect(() => {
    if (!active) return;
    return addSuperDamageSink(useThreatCombatStore.getState().damage);
  }, [active]);

  useFrame((_, dtRaw) => {
    if (!active) return;
    const dt = Math.min(dtRaw, 0.05);
    useThreatCombatStore.getState().removeDead();
    useSkirmishStore.getState().tick(dt);
  });

  if (editMode || !active) return null;
  void version; // keep the mesh list in sync with spawns/removals
  return <>{liveThreats.map((t) => <ThreatMesh key={t.id} t={t} areaId={areaId} />)}</>;
};

// One live threat: behaviour movement + recoverable attack + neutralize poof.
const ThreatMesh = ({ t, areaId }: { t: ThreatEntity; areaId: string }) => {
  const groupRef = useRef<Group>(null);

  useFrame((_, dtRaw) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(dtRaw, 0.05);
    const e = liveThreats.find((o) => o.id === t.id);
    if (!e) return;

    if (e.dyingAt) { // neutralize poof — shrink out
      const k = Math.max(0, 1 - (performance.now() / 1000 - e.dyingAt) / 0.4);
      g.scale.setScalar(k);
      return;
    }

    const pp = usePlayerStore.getState().position;
    if (pp) {
      const dx = pp.x - e.x, dz = pp.z - e.z;
      const dist = Math.hypot(dx, dz) || 1;
      const ux = dx / dist, uz = dz / dist;

      if (e.behavior === 'chaser' && dist < e.aggroRange && dist > e.attackRange) {
        const half = getEffectiveAreaSize(areaId);
        e.x = Math.max(-half, Math.min(half, e.x + ux * e.moveSpeed * dt));
        e.z = Math.max(-half, Math.min(half, e.z + uz * e.moveSpeed * dt));
        g.rotation.y = Math.atan2(ux, uz);
      }

      // Attack when in range + off cooldown. knockback → recoverable shove (defense can parry/block/dodge);
      // timerDrain → bleed the skirmish clock (no death).
      const tnow = performance.now() / 1000;
      if (dist < e.attackRange + 0.6 && tnow >= e.nextAttackAt) {
        e.nextAttackAt = tnow + Math.max(0.3, e.attackRate);
        if (e.attackEffect.type === 'knockback') triggerPlayerHit(ux, uz, e.attackEffect.strength);
        else useSkirmishStore.getState().drain(e.attackEffect.seconds);
      }
    }
    g.position.set(e.x, e.y, e.z);
    g.scale.setScalar(1);
  });

  return (
    <group ref={groupRef} position={[t.x, t.y, t.z]}>
      <Suspense fallback={<ThreatCapsule color={t.color} />}>
        {t.modelAssetId ? <ThreatModel assetId={t.modelAssetId} color={t.color} /> : <ThreatCapsule color={t.color} />}
      </Suspense>
      {t.shielded && !t.exposed && <ShieldBubble />}
    </group>
  );
};

const ThreatModel = ({ assetId, color }: { assetId: string; color: string }) => {
  const asset = getModelAsset(assetId);
  const path = asset ? encodeURI(asset.path) : '';
  if (!path) return <ThreatCapsule color={color} />;
  return <ThreatGlb path={path} />;
};

const ThreatGlb = ({ path }: { path: string }) => {
  const { scene, animations } = useGLTF(path);
  const { clone, scale, offset } = useMemo(() => {
    const c = SkeletonUtils.clone(scene);
    const box = new Box3().setFromObject(c);
    const size = new Vector3();
    const center = new Vector3();
    box.getSize(size); box.getCenter(center);
    const nativeH = Number.isFinite(size.y) && size.y > 1e-4 ? size.y : 1;
    const s = THREAT_HEIGHT / nativeH;
    const ox = Number.isFinite(center.x) ? -center.x * s : 0;
    const oy = Number.isFinite(box.min.y) ? -box.min.y * s : 0;
    const oz = Number.isFinite(center.z) ? -center.z * s : 0;
    return { clone: c, scale: s, offset: [ox, oy, oz] as [number, number, number] };
  }, [scene]);
  const mixer = useMemo(() => new AnimationMixer(clone), [clone]);
  useEffect(() => {
    const clips = animations ?? [];
    if (clips.length === 0) return;
    const a: AnimationAction = mixer.clipAction(clips[0]);
    a.setLoop(LoopRepeat, Infinity); a.play();
    return () => { mixer.stopAllAction(); };
  }, [mixer, animations]);
  useFrame((_, dt) => mixer.update(Math.min(dt, 0.05)));
  return <primitive object={clone} scale={scale} position={offset} />;
};

const ThreatCapsule = ({ color }: { color: string }) => (
  <mesh castShadow position={[0, 1.0, 0]}>
    <capsuleGeometry args={[0.55, 1.1, 4, 12]} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} metalness={0.4} roughness={0.5} />
  </mesh>
);

// Translucent shield shell shown until a 'break' attack exposes the core.
const ShieldBubble = () => (
  <mesh position={[0, 1.1, 0]}>
    <sphereGeometry args={[1.5, 20, 16]} />
    <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.5} transparent opacity={0.28} />
  </mesh>
);
