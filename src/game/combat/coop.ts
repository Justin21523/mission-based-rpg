import type { CoopSkillDef } from '../../types/coopSkill';
import { useBoostStore } from '../../stores/boostStore';
import { useTransformStore } from '../../stores/transformStore';
import { spawnSummon } from '../../stores/summonStore';
import { isGodMode } from '../../stores/debugStore';
import { getCoopSkills } from '../../stores/editorCoopStore';
import { CORE_TEAM } from '../../data/characters/coreTeam';

// Co-op fusion trigger — spends energy, fires a combined burst (FX + AoE damage to threats AND obstacles via the
// multi-sink applySuperDamage, routed through triggerSuperMove kind 'nova'), and summons the partner as a brief
// auto-helping ally. Per-skill cooldown (skipped in God Mode). Called from the player's co-op key.
const coopCdUntil: Record<string, number> = {};
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;

export function triggerCoop(skill: CoopSkillDef, origin: { x: number; y: number; z: number }, headingRad: number): boolean {
  if (!isGodMode() && now() < (coopCdUntil[skill.id] ?? 0)) return false; // cooling down
  if (!useBoostStore.getState().spend(skill.energyCost)) return false;     // not enough energy (bypassed in God Mode)
  coopCdUntil[skill.id] = isGodMode() ? 0 : now() + skill.cooldownSec;

  // Fusion burst: a nova super (FX + AoE damage) at the player.
  useTransformStore.getState().triggerSuperMove(
    { id: `coop_${skill.id}`, name: skill.name, kind: 'nova', color: skill.color, damage: skill.damage, radius: skill.radius, cooldownSec: 0 },
    origin, headingRad,
  );
  // The partner joins for a few seconds as an auto-attacking ally (tinted to their colour).
  const partner = CORE_TEAM.find((c) => c.id === skill.partnerCharId);
  spawnSummon('sentry', origin.x, origin.y, origin.z, partner?.color ?? skill.color, skill.damage * 0.5, skill.radius * 0.7, 6);
  return true;
}

// Fire the first enabled co-op skill (the co-op key). Returns true if one fired.
export function triggerFirstCoop(origin: { x: number; y: number; z: number }, headingRad: number): boolean {
  const skill = getCoopSkills().find((s) => s.enabled);
  return skill ? triggerCoop(skill, origin, headingRad) : false;
}
