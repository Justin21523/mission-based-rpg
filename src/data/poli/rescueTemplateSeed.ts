import type { RescueIncidentTemplate } from '../../types/rescueTemplate';

// Rule-based rescue incident generator templates — child-friendly, recoverable, mirroring POLI_INCIDENTS
// flavours. Edited in 🚨 Incidents → Generator. The generator rolls counts/time-limits with a seeded RNG.
export const RESCUE_TEMPLATE_SEED: RescueIncidentTemplate[] = [
  {
    id: 'rtpl_flat_tire', flavour: 'Flat tyre', type: 'flat_tire', enabled: true, weight: 1,
    rewardExpBase: 50,
    safetyLesson: { title: 'Check your tyres', lesson: 'Pull over safely and ask for help if a tyre goes flat.' },
    stageRecipes: [
      { kind: 'action', title: 'Loosen the bolts', description: 'Press [E] rapidly to help!', countRange: [6, 9], timeLimitRange: [18, 24], retryHint: 'Keep going — try again!' },
      { kind: 'action', title: 'Fit the spare', description: 'Press [E] rapidly to fit the wheel!', countRange: [6, 9], timeLimitRange: [18, 24], retryHint: 'Almost there!' },
    ],
  },
  {
    id: 'rtpl_lost_pet', flavour: 'Lost pet', type: 'lost_pet', enabled: true, weight: 1,
    rewardExpBase: 45,
    safetyLesson: { title: 'Stay calm', lesson: 'If a pet runs off, look carefully and call for help.' },
    stageRecipes: [
      { kind: 'waypoints', title: 'Search the area', description: 'Visit the marked spots to look.', countRange: [2, 3], timeLimitRange: [40, 55], retryHint: 'Check the other spots!' },
      { kind: 'action', title: 'Coax it out', description: 'Press [E] gently to coax the pet.', countRange: [5, 7], timeLimitRange: [16, 22], retryHint: 'Be patient — try again!' },
    ],
  },
  {
    id: 'rtpl_road_water', flavour: 'Water on the road', type: 'road_water', enabled: true, weight: 1,
    rewardExpBase: 55,
    safetyLesson: { title: 'Watch for water', lesson: 'Slow down near water on the road and warn others.' },
    stageRecipes: [
      { kind: 'action', title: 'Place warning signs', description: 'Press [E] to set out signs!', countRange: [4, 6], timeLimitRange: [16, 22], retryHint: 'Set out the rest!' },
      { kind: 'action', title: 'Pump the water', description: 'Press [E] rapidly to drain it!', countRange: [8, 11], timeLimitRange: [20, 26], retryHint: 'Keep pumping!' },
    ],
  },
];
