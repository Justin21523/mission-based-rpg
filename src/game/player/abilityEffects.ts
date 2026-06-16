import { playerMotion } from './playerMotion';
import { useBoostStore } from '../../stores/boostStore';
import { applySuperDamage } from '../combat/applySuperDamage';
import { getSkillConfig } from '../../stores/editorSkillStore';
import { useSkirmishStore } from '../../stores/skirmishStore';
import type { AbilityType } from '../../types/character';

// POLI — per-character Q ability. Each keeps its original (child-friendly) helper effect AND now applies a real
// rescue-COMBAT effect on threats/obstacles via the multi-sink applySuperDamage (Phase 3.x). Effect kind maps to
// the character's design role: Roy=suppress(AoE) · Helly=mark(expose) · Poli=control(AoE) · Amber=stabilize.
// Damage is data-driven (editorSkillStore.abilityDamage); radius from the character's editable abilityRadius.
export interface ActiveAbility {
  type: AbilityType;
  radius: number;
  duration: number;
  strength: number;
}

let boostToken = 0;

export function applyAbility(a: ActiveAbility, origin?: { x: number; y: number; z: number }, headingRad = 0): void {
  const dmg = getSkillConfig().abilityDamage;
  const dirX = Math.sin(headingRad), dirZ = Math.cos(headingRad);
  const radius = a.radius > 0 ? a.radius : 8;
  // Emit a combat DamageRequest at the player (no-op until a sink is registered, e.g. threats/obstacles present).
  const hit = (kind: 'nova' | 'break', damage: number) => {
    if (!origin) return;
    applySuperDamage({ kind, x: origin.x, y: origin.y, z: origin.z, dirX, dirZ, damage, radius, range: radius, count: 1 });
  };

  switch (a.type) {
    case 'speed_boost': {
      const mult = a.strength > 1 ? a.strength : 1.8;
      playerMotion.speedMult = mult;
      const token = ++boostToken;
      window.setTimeout(() => { if (boostToken === token) playerMotion.speedMult = 1; }, Math.max(500, a.duration * 1000));
      break;
    }
    case 'heal_aura':
      // Stabilise (Amber): recharge energy + ease an active skirmish timer (negative drain adds time).
      useBoostStore.getState().addMeter(a.strength > 0 ? a.strength : 25);
      if (useSkirmishStore.getState().active) useSkirmishStore.getState().drain(-(a.duration > 0 ? a.duration : 4));
      break;
    case 'water_spray':
      // Suppress (Roy): AoE damage to nearby threats/obstacles + sweep pickups in.
      hit('nova', dmg);
      useBoostStore.getState().attractPickups(a.radius);
      break;
    case 'wind_gust':
      // Mark (Helly): a forward "break" pulse exposes shielded threats/obstacles (+ light damage) + sweep pickups.
      hit('break', dmg * 0.5);
      useBoostStore.getState().attractPickups(a.radius);
      break;
    case 'scan_pulse':
      // Control (Poli): a softer AoE pulse on nearby threats + reveal on the radar.
      hit('nova', dmg * 0.6);
      useBoostStore.getState().pulseScan(a.duration);
      break;
  }
}
