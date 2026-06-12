import type { EditorQuest, EditorObjective, EditorReward, QuestCategory } from '../../types/editorQuest';
import type { QuestTemplate, QuestObjectiveRecipe } from '../../data/questTemplates';
import { mulberry32, type Rng } from './questRng';
import { validateGeneratedQuest } from './questValidation';
import type { QuestPools } from './questPools';

// Pure, deterministic rule-based quest generator. Same seed + same pools → identical quests. Builds each quest
// best-effort from a template + the live pools, then gates it through validateGeneratedQuest; anything that
// can't be made playable (e.g. no items for a fetch quest) is reported in `rejected` with a reason. The emitted
// quests are normal EditorQuests (upsert them into editorQuestStore → they flow through the runtime untouched).
export interface GenerateQuestInput {
  seed: string | number;
  count: number;
  categories?: QuestCategory[]; // restrict to these quest categories (default: all)
}
export interface GenerateQuestResult {
  quests: EditorQuest[];
  rejected: { reason: string }[];
}

interface Slots { npc: string; area: string; item: string }
const fill = (p: string, s: Slots): string => p.replace(/\{npc\}/g, s.npc).replace(/\{area\}/g, s.area).replace(/\{item\}/g, s.item);

function pickLevel(rng: Rng, weights: Partial<Record<number, number>>): number {
  const entries = Object.entries(weights) as [string, number][];
  if (entries.length === 0) return 1;
  return rng.weighted(entries.map((e) => Number(e[0])), entries.map((e) => e[1]));
}

function buildObjectives(rng: Rng, recipes: QuestObjectiveRecipe[], pools: QuestPools, questId: string): EditorObjective[] {
  const objs: EditorObjective[] = [];
  let oi = 0;
  for (const recipe of recipes) {
    const want = rng.range(recipe.countRange[0], recipe.countRange[1]);
    if (recipe.pool === 'item') {
      if (pools.items.length === 0) continue;
      const it = rng.pick(pools.items);
      objs.push({ id: `${questId}_o${oi++}`, type: 'collectItem', targetId: it.id, requiredCount: Math.max(1, want), description: `Collect ${it.name} ×${Math.max(1, want)}`, isOptional: recipe.optional });
    } else if (recipe.pool === 'area') {
      for (const a of rng.shuffle(pools.areas).slice(0, Math.min(want, pools.areas.length))) {
        objs.push({ id: `${questId}_o${oi++}`, type: recipe.type, targetId: a.id, requiredCount: 1, description: `${recipe.type === 'visitArea' ? 'Visit' : 'Reach'} ${a.name}`, isOptional: recipe.optional });
      }
    } else {
      for (const n of rng.shuffle(pools.npcs).slice(0, Math.min(want, pools.npcs.length))) {
        objs.push({ id: `${questId}_o${oi++}`, type: 'talkToNPC', targetId: n.id, requiredCount: 1, description: `Talk to ${n.displayName}`, isOptional: recipe.optional });
      }
    }
  }
  return objs;
}

function buildQuest(rng: Rng, template: QuestTemplate, pools: QuestPools, id: string): EditorQuest {
  const giver = pools.npcs.length ? rng.pick(pools.npcs) : null;
  const area = pools.areas.length ? rng.pick(pools.areas) : null;
  const item0 = pools.items.length ? rng.pick(pools.items) : null;
  const slots: Slots = { npc: giver?.displayName ?? 'a resident', area: area?.name ?? 'town', item: item0?.name ?? 'supplies' };
  const level = pickLevel(rng, template.levelWeights);
  const objectives = buildObjectives(rng, template.objectives, pools, id);

  const rewards: EditorReward[] = [
    { id: `${id}_rexp`, type: 'exp', amount: Math.round(template.reward.exp * level) },
    { id: `${id}_rcoin`, type: 'currency', amount: Math.round(template.reward.coins * level) },
  ];
  if (template.reward.giveItem && item0) rewards.push({ id: `${id}_ritem`, type: 'item', amount: 1, targetId: item0.id });

  return {
    id,
    code: id.toUpperCase(),
    title: fill(rng.pick(template.titlePatterns), slots),
    description: fill(rng.pick(template.descPatterns), slots),
    category: template.category,
    recommendedLevel: level,
    startingNPCId: giver?.id,
    prerequisiteQuestIds: [],
    relatedAreaIds: area ? [area.id] : [],
    relatedNPCIds: giver ? [giver.id] : [],
    objectives,
    rewards,
    unlocksAreaIds: [],
    unlocksQuestIds: [],
    setsWorldFlags: [],
    tags: ['generated', ...(template.tags ?? [])],
    isEnabled: true,
  };
}

export function generateQuests(input: GenerateQuestInput, templates: QuestTemplate[], pools: QuestPools): GenerateQuestResult {
  const rng = mulberry32(input.seed);
  const pool = input.categories?.length ? templates.filter((t) => input.categories!.includes(t.category)) : templates;
  const quests: EditorQuest[] = [];
  const rejected: { reason: string }[] = [];

  if (pool.length === 0) return { quests, rejected: [{ reason: 'no templates for the selected categories' }] };

  for (let i = 0; i < Math.max(0, input.count); i += 1) {
    const template = rng.weighted(pool, pool.map((t) => t.weight));
    const id = `gen_q_${String(input.seed)}_${i}`;
    const q = buildQuest(rng, template, pools, id);
    const errs = validateGeneratedQuest(q, pools);
    if (errs.length === 0) quests.push(q);
    else rejected.push({ reason: `${q.title}: ${errs[0]}` });
  }
  return { quests, rejected };
}
