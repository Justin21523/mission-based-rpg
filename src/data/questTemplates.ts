import type { EditorObjectiveType, QuestCategory } from '../types/editorQuest';

// Rule-based quest generator TEMPLATES (generation RULES, not authored quests). The generator picks a template,
// fills it from the live world pools (NPCs / areas / items), and emits a validated EditorQuest that flows
// through the normal quest runtime (tracker / NPC giver / rewards). Tunable here; a template editor is a later
// option.
export type QuestPool = 'npc' | 'area' | 'item';

export interface QuestObjectiveRecipe {
  type: EditorObjectiveType; // talkToNPC | visitArea | reachLocation | collectItem
  pool: QuestPool; // which world pool the objective binds to
  countRange: [number, number]; // area/npc → number of distinct targets; item → requiredCount of one item
  optional?: boolean;
}

export interface QuestRewardRecipe {
  exp: number; // base exp (× recommendedLevel)
  coins: number; // base coins (× recommendedLevel)
  giveItem?: boolean; // also reward a random item from the pool
}

export interface QuestTemplate {
  id: string;
  flavour: string;
  category: QuestCategory;
  weight: number;
  titlePatterns: string[]; // {npc} / {area} / {item}
  descPatterns: string[];
  levelWeights: Partial<Record<number, number>>; // recommendedLevel (1..5) weights
  objectives: QuestObjectiveRecipe[];
  reward: QuestRewardRecipe;
  tags?: string[];
}

export const QUEST_TEMPLATES: QuestTemplate[] = [
  {
    id: 'tpl_fetch',
    flavour: 'fetch',
    category: 'side',
    weight: 1,
    titlePatterns: ['Gather for {npc}', "{npc}'s Errand", 'A Hand for {npc}'],
    descPatterns: ['{npc} needs some supplies collected, then brought back.', 'Help {npc} by gathering what they need and returning it.'],
    levelWeights: { 1: 3, 2: 3, 3: 1 },
    objectives: [
      { type: 'collectItem', pool: 'item', countRange: [1, 3] },
      { type: 'talkToNPC', pool: 'npc', countRange: [1, 1] },
    ],
    reward: { exp: 40, coins: 15, giveItem: false },
  },
  {
    id: 'tpl_visit',
    flavour: 'visit',
    category: 'exploration',
    weight: 1,
    titlePatterns: ['Tour of {area}', 'Check on {area}', 'Rounds near {area}'],
    descPatterns: ['Take a look around the town and report what you see.', 'Make the rounds across a few districts.'],
    levelWeights: { 1: 2, 2: 3, 3: 2 },
    objectives: [
      { type: 'visitArea', pool: 'area', countRange: [2, 3] },
    ],
    reward: { exp: 35, coins: 10 },
  },
  {
    id: 'tpl_talk',
    flavour: 'talk',
    category: 'side',
    weight: 1,
    titlePatterns: ['Word Around Town', 'Friendly Faces', 'Ask Around for {npc}'],
    descPatterns: ['Catch up with a few residents around town.', 'Have a chat with the locals.'],
    levelWeights: { 1: 3, 2: 2, 3: 1 },
    objectives: [
      { type: 'talkToNPC', pool: 'npc', countRange: [2, 3] },
    ],
    reward: { exp: 30, coins: 8 },
  },
  {
    id: 'tpl_patrol',
    flavour: 'patrol',
    category: 'daily',
    weight: 1,
    titlePatterns: ['Daily Patrol', 'Keep the Peace', 'Sweep the Districts'],
    descPatterns: ['Patrol the districts and make sure all is well.', 'Do a sweep of the town today.'],
    levelWeights: { 2: 2, 3: 3, 4: 2 },
    objectives: [
      { type: 'reachLocation', pool: 'area', countRange: [2, 4] },
    ],
    reward: { exp: 50, coins: 20, giveItem: true },
    tags: ['daily'],
  },
  {
    id: 'tpl_collect',
    flavour: 'collect',
    category: 'side',
    weight: 1,
    titlePatterns: ['Stock Up on {item}', 'Collect {item}', 'Find Some {item}'],
    descPatterns: ['Collect a batch of {item} from around town.', 'The town could use more {item} — gather some.'],
    levelWeights: { 1: 2, 2: 3, 3: 2 },
    objectives: [
      { type: 'collectItem', pool: 'item', countRange: [2, 4] },
    ],
    reward: { exp: 35, coins: 12 },
  },
];
