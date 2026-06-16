import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Box3, Vector3, AnimationMixer, LoopRepeat, type Group, type Mesh, type MeshBasicMaterial, type AnimationAction } from 'three';
import { SkeletonUtils } from 'three-stdlib';
import { useUiStore } from '../../stores/uiStore';
import { usePlayerStore } from '../../stores/playerStore';
import { useThreatCombatStore, liveThreats } from '../../stores/threatStore';
import { useSkirmishStore } from '../../stores/skirmishStore';
import { addSuperDamageSink } from '../combat/applySuperDamage';
import { triggerPlayerHit } from '../combat/playerHitBus';
import { getCombatTimeScale } from '../combat/combatTime';
import { pushThreatFx } from '../combat/threatFxBus';
import { getDefenseConfig } from '../../stores/editorDefenseStore';
import { useBoostStore } from '../../stores/boostStore';
import { playerMotion } from '../player/playerMotion';
import { getModelAsset } from '../../data/modelLibrary';
import { getEffectiveAreaSize } from '../world/areaExtent';
import type { ThreatEntity } from '../../types/threat';

// Combat-depth slice — renders + drives live ThreatEntities while a skirmish runs (REFACTOR of YokaiCombatLayer,
// trimmed to the slice). Registers the super-damage sink for its lifetime, advances the no-death skirmish timer,
// moves threats (chaser → player, stationary holds) and lands recoverable attacks (knockback / timer-drain).
// Game-feel: attacks telegraph (a red ground ring wind-up) before landing; hits flash + shove the threat and the
// combat clock briefly freezes (hitstop, threat-side only); a head HP bar + shield/exposed cues read state at a
// glance. Mounted in AreaRenderer; renders nothing in Edit Mode or when no skirmish is active.
const THREAT_HEIGHT = 2.4;
const KNOCK_SEC = 0.18; // hit-knockback ramp window (matches threatStore)
const FLASH_SEC = 0.12; // white hit-flash duration

// Land a telegraphed attack's recoverable effect on the player. knockback is defendable (parry/block/dodge via the
// hit bus); the rest are direct (avoided by repositioning out of range during the wind-up). No player health.
function landAttack(e: ThreatEntity, dist: number, ux: number, uz: number, tnow: number): void {
  if (e.threatKind === 'disasterCore' && dist > (e.aoeRadius ?? e.attackRange)) return; // stepped out of the AoE
  const eff = e.attackEffect;
  switch (eff.type) {
    case 'knockback': triggerPlayerHit(ux, uz, eff.strength); break;
    case 'timerDrain': useSkirmishStore.getState().drain(eff.seconds); break;
    case 'slow':
      playerMotion.slowUntil = tnow + eff.seconds;
      playerMotion.slowMult = Math.max(0.1, Math.min(1, eff.factor));
      break;
    case 'energyDrain': useBoostStore.getState().addMeter(-Math.abs(eff.amount)); break;
  }
}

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

// One live threat: behaviour movement + telegraphed recoverable attack + readability cues + neutralize poof.
const ThreatMesh = ({ t, areaId }: { t: ThreatEntity; areaId: string }) => {
  const groupRef = useRef<Group>(null);
  const modelRef = useRef<Group>(null);  // facing rotation lives here (root stays unrotated so the HP bar billboards)
  const ringRef = useRef<Mesh>(null);    // red ground telegraph ring
  const flashRef = useRef<Mesh>(null);   // white hit-flash shell
  const exposedRef = useRef<Mesh>(null); // orange "breakable now" glow ring
  const hpRef = useRef<Group>(null);     // billboarded head HP bar
  const hpFillRef = useRef<Mesh>(null);
  const camera = useThree((s) => s.camera);

  useFrame((_, dtRaw) => {
    const g = groupRef.current;
    if (!g) return;
    const e = liveThreats.find((o) => o.id === t.id);
    if (!e) return;
    const tnow = performance.now() / 1000;

    if (e.dyingAt) { // neutralize poof — shrink out, hide cues
      const k = Math.max(0, 1 - (tnow - e.dyingAt) / 0.4);
      g.scale.setScalar(k * (e.scale ?? 1));
      if (ringRef.current) ringRef.current.visible = false;
      if (hpRef.current) hpRef.current.visible = false;
      if (exposedRef.current) exposedRef.current.visible = false;
      return;
    }

    const dt = Math.min(dtRaw, 0.05) * getCombatTimeScale(); // threat-side hitstop / slow-mo
    const knocked = !!e.knockUntil && tnow < e.knockUntil;

    // Boss phase machine: each crossed threshold speeds it up / switches behaviour / re-arms the shield.
    while (e.phases && (e.phaseIndex ?? 0) < e.phases.length && e.hp / e.maxHp <= e.phases[e.phaseIndex ?? 0].atHpPct) {
      const ph = e.phases[e.phaseIndex ?? 0];
      e.moveSpeed = (e.baseMoveSpeed ?? e.moveSpeed) * ph.statMult;
      if (ph.newBehavior) e.behavior = ph.newBehavior;
      if (ph.addShield) { e.shielded = true; e.exposed = false; }
      e.phaseIndex = (e.phaseIndex ?? 0) + 1;
      pushThreatFx({ kind: 'phase', x: e.x, y: e.y + 3, z: e.z, label: `PHASE ${(e.phaseIndex ?? 0) + 1}` });
    }

    // Healer role (repairTower / repairUnit): periodically restore integrity to nearby live threats.
    if (e.healRate && e.healRate > 0 && tnow >= (e.nextHealAt ?? 0)) {
      e.nextHealAt = tnow + e.healRate;
      const range = e.healRange ?? 8, amount = e.healAmount ?? 10;
      for (const o of liveThreats) {
        if (o === e || o.dyingAt || o.hp >= o.maxHp) continue;
        if (Math.hypot(o.x - e.x, o.z - e.z) > range) continue;
        o.hp = Math.min(o.maxHp, o.hp + amount);
        pushThreatFx({ kind: 'heal', x: o.x, y: o.y + 2.2, z: o.z, amount });
      }
    }

    const pp = usePlayerStore.getState().position;
    if (pp) {
      const dx = pp.x - e.x, dz = pp.z - e.z;
      const dist = Math.hypot(dx, dz) || 1;
      const ux = dx / dist, uz = dz / dist;
      const half = getEffectiveAreaSize(areaId);
      const step = (mx: number, mz: number, sp: number) => {
        e.x = Math.max(-half, Math.min(half, e.x + mx * sp * dt));
        e.z = Math.max(-half, Math.min(half, e.z + mz * sp * dt));
      };

      if (knocked) { // shoved back by a hit — decaying velocity, can't advance this frame
        const k = (e.knockUntil! - tnow) / KNOCK_SEC;
        step(e.knockX ?? 0, e.knockZ ?? 0, k);
      } else {
        switch (e.behavior) {
          case 'chaser':
            if (dist < e.aggroRange && dist > e.attackRange) step(ux, uz, e.moveSpeed);
            break;
          case 'kiter': { // ranged standoff: back off if too close, close in if too far, else hold
            if (dist > e.aggroRange) break;
            if (dist < e.attackRange * 0.9) step(-ux, -uz, e.moveSpeed);
            else if (dist > e.aggroRange * 0.6) step(ux, uz, e.moveSpeed);
            break;
          }
          case 'ambusher': { // alternating fast dash-lunges toward the player, slow drift between
            if (dist > e.aggroRange) break;
            const bursting = Math.floor(tnow / Math.max(0.4, e.attackRate)) % 2 === 0;
            if (dist > e.attackRange) step(ux, uz, e.moveSpeed * (bursting ? 3 : 0.5));
            break;
          }
          case 'swarmer': { // orbit/protect the pack: steer to the nearest other live threat, keep off the player
            let best: ThreatEntity | null = null, bestD = Infinity;
            for (const o of liveThreats) {
              if (o === e || o.dyingAt) continue;
              const d = Math.hypot(o.x - e.x, o.z - e.z);
              if (d < bestD) { bestD = d; best = o; }
            }
            if (best && bestD > (e.healRange ?? 8) * 0.6) {
              const ax = (best.x - e.x) / (bestD || 1), az = (best.z - e.z) / (bestD || 1);
              step(ax, az, e.moveSpeed);
            } else if (dist < e.attackRange * 1.5) {
              step(-ux, -uz, e.moveSpeed * 0.6); // edge away from the player
            }
            break;
          }
          case 'patrol': // bounded oscillation around the spawn area
            step(Math.cos(tnow * 1.2), Math.sin(tnow * 0.8), e.moveSpeed * 0.6);
            break;
          case 'stationary':
          default:
            break;
        }
      }
      if (modelRef.current && dist > 0.01) modelRef.current.rotation.y = Math.atan2(ux, uz);

      // Telegraphed attack: when in range + off cooldown, START a wind-up (red ring). When the wind-up elapses the
      // recoverable effect LANDS (so the player has a real window to parry/dodge/reposition). Leaving range cancels.
      const reach = e.threatKind === 'disasterCore' ? (e.aoeRadius ?? e.attackRange) : e.attackRange + 0.6;
      const inRange = dist < reach;
      if (e.windUpUntil) {
        if (!inRange && e.threatKind !== 'disasterCore') e.windUpUntil = 0; // AoE commits once started
        else if (tnow >= e.windUpUntil) {
          landAttack(e, dist, ux, uz, tnow);
          e.windUpUntil = 0;
          e.nextAttackAt = tnow + Math.max(0.3, e.attackRate);
        }
      } else if (inRange && tnow >= e.nextAttackAt && !knocked) {
        e.windUpUntil = tnow + (getDefenseConfig().telegraphSec || 0.5);
      }
    }
    g.position.set(e.x, e.y, e.z);
    g.scale.setScalar(e.scale ?? 1);

    // ── Readability cues ──────────────────────────────────────────────────────────────────────────────────
    // Telegraph ring: visible during wind-up, shrinking inward + brightening as the hit approaches.
    if (ringRef.current) {
      const winding = !!e.windUpUntil && tnow < e.windUpUntil;
      ringRef.current.visible = winding;
      if (winding) {
        const tele = getDefenseConfig().telegraphSec || 0.5;
        const p = Math.min(1, Math.max(0, 1 - (e.windUpUntil! - tnow) / tele)); // 0 → 1
        // disasterCore shows its full AoE footprint (the ring base radius is ~1.6 local units).
        const aoeMul = e.threatKind === 'disasterCore' && e.aoeRadius ? e.aoeRadius / 1.6 : 1;
        const s = (1.7 - 0.7 * p) * aoeMul;
        ringRef.current.scale.set(s, s, s);
        (ringRef.current.material as MeshBasicMaterial).opacity = 0.3 + 0.55 * p;
      }
    }
    // White hit-flash shell.
    if (flashRef.current) {
      const f = e.lastHitAt ? Math.max(0, 1 - (tnow - e.lastHitAt) / FLASH_SEC) : 0;
      flashRef.current.visible = f > 0;
      if (f > 0) (flashRef.current.material as MeshBasicMaterial).opacity = 0.85 * f;
    }
    // Exposed glow: shielded core after a Break — pulses to say "hit it now".
    if (exposedRef.current) {
      const show = e.shielded && e.exposed;
      exposedRef.current.visible = show;
      if (show) {
        const pulse = 0.55 + 0.3 * Math.sin(tnow * 6);
        (exposedRef.current.material as MeshBasicMaterial).opacity = pulse;
        const sc = 1 + 0.12 * Math.sin(tnow * 6);
        exposedRef.current.scale.set(sc, sc, sc);
      }
    }
    // Head HP bar (billboarded) — only once damaged. Fill shrinks from the right.
    if (hpRef.current) {
      const show = e.hp < e.maxHp;
      hpRef.current.visible = show;
      if (show) {
        hpRef.current.quaternion.copy(camera.quaternion);
        const ratio = Math.max(0, Math.min(1, e.hp / e.maxHp));
        if (hpFillRef.current) { hpFillRef.current.scale.x = ratio || 0.001; hpFillRef.current.position.x = -(1 - ratio) * 0.68; }
      }
    }
  });

  return (
    <group ref={groupRef} position={[t.x, t.y, t.z]}>
      <group ref={modelRef}>
        <Suspense fallback={<ThreatCapsule color={t.color} />}>
          {t.modelAssetId ? <ThreatModel assetId={t.modelAssetId} color={t.color} /> : <ThreatCapsule color={t.color} />}
        </Suspense>
        {t.shielded && !t.exposed && <ShieldBubble />}
      </group>

      {/* Telegraph: growing red ground ring during a wind-up. */}
      <mesh ref={ringRef} rotation-x={-Math.PI / 2} position={[0, 0.06, 0]} visible={false}>
        <ringGeometry args={[1.35, 1.85, 32]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.5} depthWrite={false} />
      </mesh>
      {/* Exposed: pulsing orange ring when a shielded core is broken open. */}
      <mesh ref={exposedRef} rotation-x={-Math.PI / 2} position={[0, 0.09, 0]} visible={false}>
        <ringGeometry args={[1.0, 1.45, 32]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.6} depthWrite={false} />
      </mesh>
      {/* Hit-flash: brief additive white shell (model-agnostic). */}
      <mesh ref={flashRef} position={[0, 1.1, 0]} visible={false}>
        <sphereGeometry args={[1.05, 16, 12]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.85} depthWrite={false} />
      </mesh>
      {/* Head HP bar (billboarded in useFrame). */}
      <group ref={hpRef} position={[0, THREAT_HEIGHT + 0.5, 0]} visible={false}>
        <mesh position={[0, 0, -0.01]}>
          <planeGeometry args={[1.44, 0.2]} />
          <meshBasicMaterial color="#111827" transparent opacity={0.8} depthWrite={false} />
        </mesh>
        <mesh ref={hpFillRef} position={[0, 0, 0]}>
          <planeGeometry args={[1.36, 0.13]} />
          <meshBasicMaterial color="#4ade80" depthWrite={false} />
        </mesh>
      </group>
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
  useFrame((_, dt) => mixer.update(Math.min(dt, 0.05) * getCombatTimeScale()));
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
