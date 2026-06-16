import type { CoopSkillDef } from '../../types/coopSkill';

// Starter co-op fusion skills. Press N to fire the first enabled one. Edited in 🛡 Combat → Co-op.
export const COOP_SKILL_SEED: CoopSkillDef[] = [
  { id: 'coop_cordon_blast', name: 'Cordon Blast', enabled: true, partnerCharId: 'roy', energyCost: 40, damage: 55, radius: 9, cooldownSec: 8, color: '#f97316' },
  { id: 'coop_care_lift', name: 'Care Lift', enabled: true, partnerCharId: 'amber', energyCost: 35, damage: 40, radius: 8, cooldownSec: 7, color: '#f472b6' },
];
