import { getAllAreas } from '../../data/areas';
import { isAreaIndoor } from '../../stores/editorWorldStore';
import { useEditorNpcStore } from '../../stores/editorNpcStore';
import { getEditorItems } from '../../stores/editorQuestStore';
import { SEED_ITEMS } from '../../data/items';

// The live world pools the quest generator draws from. Collected per run from the editor/world stores so
// authoring changes flow straight into generation. Pure data — no React, no per-frame use.
export interface QuestPools {
  areas: { id: string; name: string }[]; // outdoor, non-base districts (visitArea / reachLocation targets)
  npcs: { id: string; displayName: string }[]; // editable NPCs (givers + talkToNPC targets)
  items: { id: string; name: string }[]; // collectItem targets
}

export function collectQuestPools(): QuestPools {
  const areas = getAllAreas().filter((a) => !isAreaIndoor(a.id)).map((a) => ({ id: a.id, name: a.name }));
  const npcs = useEditorNpcStore.getState().addedNpcs.map((n) => ({ id: n.id, displayName: n.displayName }));
  const byId = new Map<string, { id: string; name: string }>();
  for (const i of [...SEED_ITEMS, ...getEditorItems()]) byId.set(i.id, { id: i.id, name: i.name });
  return { areas, npcs, items: [...byId.values()] };
}
