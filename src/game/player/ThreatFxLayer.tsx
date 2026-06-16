import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { type Group, type Mesh, type MeshBasicMaterial } from 'three';
import { playSfx } from '../audio/sfx';
import { drainThreatFx, type ThreatFxEvent, type ThreatFxKind } from '../combat/threatFxBus';

// Combat game-feel — floating hit popups + a parry ring, driven by threatFxBus. Pooled + billboarded (reuses the
// KillFxLayer popup pattern: rise + shrink-out, quaternion copied from the camera). Mounted once in Scene; reads a
// module queue, so it works for every area/skirmish without per-area wiring. SFX play once per drain batch (no spam).

const POPUPS = 14;     // text popup pool
const RINGS = 4;       // parry-ring pool
const POPUP_LIFE = 0.9;
const RING_LIFE = 0.5;

// Per-kind label + colour. 'damage' fills in the number at activation.
const STYLE: Record<ThreatFxKind, { color: string; label?: string; size: number }> = {
  damage: { color: '#e0f2fe', size: 0.5 },
  blocked: { color: '#7dd3fc', label: 'BLOCK', size: 0.42 },
  break: { color: '#fb923c', label: 'BREAK!', size: 0.5 },
  defeat: { color: '#fde047', label: '✦', size: 0.8 },
  parry: { color: '#a5f3fc', label: 'PARRY!', size: 0.6 },
  heal: { color: '#86efac', size: 0.42 },
  phase: { color: '#f0abfc', label: 'PHASE', size: 0.7 },
};

interface PopupSlot { active: boolean; t: number; x: number; y: number; z: number; size: number }
interface RingSlot { active: boolean; t: number; x: number; y: number; z: number }
type TextHandle = { text: string; color: string; fontSize: number; sync: () => void };

const _events: ThreatFxEvent[] = [];

export const ThreatFxLayer = () => {
  const camera = useThree((s) => s.camera);

  const popupGroups = useRef<(Group | null)[]>(Array.from({ length: POPUPS }, () => null));
  const popupTexts = useRef<(TextHandle | null)[]>(Array.from({ length: POPUPS }, () => null));
  const popupSlots = useRef<PopupSlot[]>(Array.from({ length: POPUPS }, () => ({ active: false, t: 0, x: 0, y: 0, z: 0, size: 0.5 })));
  const popupHead = useRef(0);

  const ringMeshes = useRef<(Mesh | null)[]>(Array.from({ length: RINGS }, () => null));
  const ringSlots = useRef<RingSlot[]>(Array.from({ length: RINGS }, () => ({ active: false, t: 0, x: 0, y: 0, z: 0 })));
  const ringHead = useRef(0);

  const activatePopup = (x: number, y: number, z: number, label: string, color: string, size: number) => {
    const i = popupHead.current % POPUPS; popupHead.current++;
    const s = popupSlots.current[i];
    s.active = true; s.t = 0; s.size = size;
    s.x = x + (Math.random() - 0.5) * 0.6; s.y = y; s.z = z + (Math.random() - 0.5) * 0.4;
    const txt = popupTexts.current[i];
    if (txt) { txt.text = label; txt.color = color; txt.fontSize = size; txt.sync(); }
  };

  const activateRing = (x: number, y: number, z: number) => {
    const i = ringHead.current % RINGS; ringHead.current++;
    const s = ringSlots.current[i];
    s.active = true; s.t = 0; s.x = x; s.y = y; s.z = z;
  };

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);

    // Drain new events → activate popups/rings + batched SFX.
    const n = drainThreatFx(_events);
    if (n > 0) {
      let hitSfx = false, parrySfx = false, defeatSfx = false;
      for (let k = 0; k < n; k++) {
        const ev = _events[k];
        const st = STYLE[ev.kind];
        const label = ev.kind === 'damage' ? `-${ev.amount ?? 0}`
          : ev.kind === 'heal' ? `+${ev.amount ?? 0}`
          : ev.kind === 'phase' ? (ev.label ?? st.label ?? 'PHASE')
          : (st.label ?? '');
        activatePopup(ev.x, ev.y, ev.z, label, st.color, st.size);
        if (ev.kind === 'parry') { activateRing(ev.x, ev.y, ev.z); parrySfx = true; }
        else if (ev.kind === 'defeat') defeatSfx = true;
        else if (ev.kind === 'damage' || ev.kind === 'blocked' || ev.kind === 'break') hitSfx = true;
        // heal / phase: visual only (no SFX — heal pulses repeat).
      }
      if (parrySfx) playSfx('parry');
      if (hitSfx) playSfx('hit');
      if (defeatSfx) playSfx('rescueSuccess');
    }

    // Popups: rise + shrink-out, billboard the camera.
    for (let i = 0; i < POPUPS; i++) {
      const g = popupGroups.current[i]; const s = popupSlots.current[i];
      if (!g) continue;
      if (!s.active) { if (g.visible) g.visible = false; continue; }
      s.t += dt;
      if (s.t >= POPUP_LIFE) { s.active = false; g.visible = false; continue; }
      const k = s.t / POPUP_LIFE;
      g.visible = true;
      g.position.set(s.x, s.y + k * 1.4, s.z);
      g.quaternion.copy(camera.quaternion);
      const pop = k < 0.15 ? 0.7 + (k / 0.15) * 0.3 : 1;             // quick pop-in
      const fade = k > 0.6 ? Math.max(0, 1 - (k - 0.6) / 0.4) : 1;    // fade-out
      g.scale.setScalar(pop * fade);
    }

    // Parry rings: expand outward + fade on the ground.
    for (let i = 0; i < RINGS; i++) {
      const m = ringMeshes.current[i]; const s = ringSlots.current[i];
      if (!m) continue;
      if (!s.active) { if (m.visible) m.visible = false; continue; }
      s.t += dt;
      if (s.t >= RING_LIFE) { s.active = false; m.visible = false; continue; }
      const k = s.t / RING_LIFE;
      m.visible = true;
      m.position.set(s.x, s.y + 0.1, s.z);
      const sc = 0.6 + k * 2.6;
      m.scale.set(sc, sc, sc);
      (m.material as MeshBasicMaterial).opacity = Math.max(0, 0.7 * (1 - k));
    }
  });

  return (
    <>
      {Array.from({ length: POPUPS }, (_, i) => (
        <group key={`fx${i}`} ref={(el) => { popupGroups.current[i] = el; }} visible={false}>
          <Text ref={(el) => { popupTexts.current[i] = el as unknown as TextHandle | null; }}
            position={[0, 0, 0]} fontSize={0.5} color="#ffffff" anchorX="center" anchorY="middle"
            outlineWidth={0.045} outlineColor="#0a0a0a" renderOrder={4}>-
          </Text>
        </group>
      ))}
      {Array.from({ length: RINGS }, (_, i) => (
        <mesh key={`ring${i}`} ref={(el) => { ringMeshes.current[i] = el; }} rotation-x={-Math.PI / 2} visible={false}>
          <ringGeometry args={[0.9, 1.15, 36]} />
          <meshBasicMaterial color="#a5f3fc" transparent opacity={0.7} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
};
