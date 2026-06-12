import { useState } from 'react';
import { inp, lbl, Field } from './editorShared';
import { QUEST_CATEGORIES, type QuestCategory } from '../../types/editorQuest';
import { QUEST_TEMPLATES } from '../../data/questTemplates';
import { collectQuestPools } from '../../game/quest/questPools';
import { generateQuests, type GenerateQuestResult } from '../../game/quest/questGenerator';
import { useEditorQuestStore } from '../../stores/editorQuestStore';
import { useEditorNpcStore } from '../../stores/editorNpcStore';

// 🎲 Quest Generator — the rule-based generator UI. A fixed seed + count + category filter deterministically
// produces validated, playable EditorQuests from the templates and the live world pools (NPCs / areas / items).
// Preview, then Add them into the editable quest store (editable in 📜 Quest; the giver NPC offers them in 🧑 NPC).
export const QuestGeneratorTab = () => {
  const questCount = useEditorQuestStore((s) => s.quests.length);
  const [seed, setSeed] = useState('daily-001');
  const [count, setCount] = useState(4);
  const [cats, setCats] = useState<QuestCategory[]>([...QUEST_CATEGORIES]);
  const [result, setResult] = useState<GenerateQuestResult | null>(null);

  const toggle = (c: QuestCategory) => setCats((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));

  const generate = () => setResult(generateQuests({ seed, count, categories: cats.length ? cats : undefined }, QUEST_TEMPLATES, collectQuestPools()));

  const addAll = () => {
    if (!result) return;
    const qStore = useEditorQuestStore.getState();
    for (const q of result.quests) qStore.upsertQuest(q);
    // Wire each giver NPC to offer its generated quests (append to startsQuestIds, deduped).
    const byGiver = new Map<string, string[]>();
    for (const q of result.quests) if (q.startingNPCId) byGiver.set(q.startingNPCId, [...(byGiver.get(q.startingNPCId) ?? []), q.id]);
    const npcStore = useEditorNpcStore.getState();
    for (const [npcId, ids] of byGiver) {
      const npc = npcStore.addedNpcs.find((n) => n.id === npcId);
      if (npc) npcStore.updateNpc(npcId, { startsQuestIds: [...new Set([...(npc.startsQuestIds ?? []), ...ids])] });
    }
  };

  return (
    <div className="flex flex-col gap-3 p-1 text-xs text-slate-200">
      <div className="text-[11px] text-slate-400">
        Deterministic from the seed (same seed → same quests). Generated quests are validated against the live
        world (NPCs / areas / items), added to the editable quest store, and offered by their giver NPC.
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Seed"><input className={inp} value={seed} onChange={(e) => setSeed(e.target.value)} /></Field>
        <Field label="Count"><input type="number" min={1} max={20} className={inp} value={count} onChange={(e) => setCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} /></Field>
      </div>

      <div>
        <div className={lbl}>Categories</div>
        <div className="mt-1 flex flex-wrap gap-1">
          {QUEST_CATEGORIES.map((c) => (
            <button key={c} onClick={() => toggle(c)} className={`rounded-full border px-2 py-0.5 text-[11px] ${cats.includes(c) ? 'border-sky-400 bg-sky-500/15 text-sky-100' : 'border-slate-600 text-slate-400'}`}>{c}</button>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <button onClick={generate} className="rounded bg-sky-700 px-3 py-1 text-xs font-bold text-white hover:bg-sky-600">🎲 Generate</button>
        <button onClick={addAll} disabled={!result || result.quests.length === 0} className="rounded bg-emerald-700 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-40">
          ＋ Add {result?.quests.length ?? 0} to quests
        </button>
        <span className="ml-auto self-center text-[10px] text-slate-500">{questCount} quests total</span>
      </div>

      {result && (
        <div className="flex flex-col gap-2">
          <div className={lbl}>Preview — {result.quests.length} valid · {result.rejected.length} rejected</div>
          <div className="flex max-h-[40vh] flex-col gap-1 overflow-auto">
            {result.quests.map((q) => (
              <div key={q.id} className="rounded border border-slate-700 bg-slate-900/60 p-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-100">{q.title}</span>
                  <span className="rounded-full border border-slate-600 px-2 py-0.5 text-[10px] text-slate-300">{q.category} · Lv{q.recommendedLevel}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">{q.description}</div>
                <div className="mt-0.5 text-[10px] text-slate-500">{q.objectives.length} objective(s) · 🪙 {q.rewards.find((r) => r.type === 'currency')?.amount ?? 0} · ✨ {q.rewards.find((r) => r.type === 'exp')?.amount ?? 0} exp</div>
              </div>
            ))}
            {result.rejected.map((r, i) => (
              <div key={`rej-${i}`} className="rounded border border-rose-800/50 bg-rose-950/30 p-1.5 text-[10px] text-rose-300">✗ {r.reason}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
