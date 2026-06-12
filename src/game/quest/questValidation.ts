import type { EditorQuest, EditorObjective } from '../../types/editorQuest';
import type { QuestPools } from './questPools';

// The gate that guarantees a generated quest is PLAYABLE: every referenced id (npc/area/item) exists in the
// live pools and each objective is well-formed for its kind. Pure → unit-testable; the generator only emits
// quests that return [] here.
function validateObjective(o: EditorObjective, npcIds: Set<string>, areaIds: Set<string>, itemIds: Set<string>): string[] {
  const errs: string[] = [];
  const t = o.targetId;
  switch (o.type) {
    case 'talkToNPC':
      if (!t || !npcIds.has(t)) errs.push(`objective ${o.id}: talkToNPC needs a valid NPC`);
      break;
    case 'visitArea':
    case 'reachLocation':
      if (!t || !areaIds.has(t)) errs.push(`objective ${o.id}: ${o.type} needs a valid area`);
      break;
    case 'collectItem':
      if (!t || !itemIds.has(t)) errs.push(`objective ${o.id}: collectItem needs a valid item`);
      if (!((o.requiredCount ?? 1) > 0)) errs.push(`objective ${o.id}: requiredCount must be > 0`);
      break;
    default:
      // other kinds (reachLevel/earnCoins/custom…) are not generated; accept if present.
      break;
  }
  return errs;
}

export function validateGeneratedQuest(q: EditorQuest, pools: QuestPools): string[] {
  const errs: string[] = [];
  if (!q.title?.trim()) errs.push('quest: empty title');
  if (q.objectives.length === 0) errs.push('quest: no objectives');

  const npcIds = new Set(pools.npcs.map((n) => n.id));
  const areaIds = new Set(pools.areas.map((a) => a.id));
  const itemIds = new Set(pools.items.map((i) => i.id));

  if (q.startingNPCId && !npcIds.has(q.startingNPCId)) errs.push(`quest: unknown startingNPCId ${q.startingNPCId}`);
  for (const o of q.objectives) errs.push(...validateObjective(o, npcIds, areaIds, itemIds));
  for (const r of q.rewards) if (r.type === 'item' && (!r.targetId || !itemIds.has(r.targetId))) errs.push(`reward ${r.id}: unknown item`);

  return errs;
}
