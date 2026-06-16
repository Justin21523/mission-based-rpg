// Co-op (scripted fusion) skill — the game has one active character (C/TAB switch), so "co-op" is a defined
// pair effect triggered by one key: a combined burst (FX + AoE damage to threats AND obstacles) plus the
// partner appearing briefly as an auto-helping ally. Data-driven + Edit-Mode-configurable. No player death.
export interface CoopSkillDef {
  id: string;
  name: string;
  enabled: boolean;
  partnerCharId: string;  // a CORE_TEAM id — the partner who joins for the fusion (drives the ally colour)
  energyCost: number;     // unified energy spent (bypassed in God Mode)
  damage: number;         // burst damage
  radius: number;         // burst AoE radius
  cooldownSec: number;
  color: string;          // burst VFX colour
}
