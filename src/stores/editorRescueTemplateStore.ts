import { create } from 'zustand';
import type { RescueIncidentTemplate } from '../types/rescueTemplate';
import { RESCUE_TEMPLATE_SEED } from '../data/poli/rescueTemplateSeed';

// 🚨 Incidents → Generator (rescue) — authoring for the rule-based rescue incident generator: template list +
// a generator config (lastSeed for replay). List store (mirrors editorIncidentTemplateStore).
const STORAGE_KEY = 'r3f-rpg-builder-poli-rescue-template-v1';
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const uid = () => `rtpl_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

interface EditorRescueTemplateState {
  templates: RescueIncidentTemplate[];
  lastSeed: number;
  addTemplate: () => string;
  updateTemplate: (id: string, patch: Partial<RescueIncidentTemplate>) => void;
  removeTemplate: (id: string) => void;
  setLastSeed: (seed: number) => void;
  importState: (data: { templates?: RescueIncidentTemplate[]; lastSeed?: number }) => void;
  mergeMissingFromSeed: () => void;
  reset: () => void;
}

function persist(s: { templates: RescueIncidentTemplate[]; lastSeed: number }): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}
function load(): { templates: RescueIncidentTemplate[]; lastSeed: number } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const p = JSON.parse(raw); if (Array.isArray(p.templates)) return { templates: p.templates, lastSeed: p.lastSeed ?? 0 }; }
  } catch { /* ignore */ }
  return { templates: clone(RESCUE_TEMPLATE_SEED), lastSeed: 0 };
}
function blank(): RescueIncidentTemplate {
  return {
    id: uid(), flavour: 'New rescue', type: 'flat_tire', enabled: true, weight: 1, rewardExpBase: 50,
    safetyLesson: { title: 'Safety Tip', lesson: 'Stay safe and call for help.' },
    stageRecipes: [{ kind: 'action', title: 'Help out', description: 'Press [E] rapidly!', countRange: [6, 9], timeLimitRange: [18, 24], retryHint: 'Try again!' }],
  };
}

export const useEditorRescueTemplateStore = create<EditorRescueTemplateState>((set, get) => {
  const save = () => persist({ templates: get().templates, lastSeed: get().lastSeed });
  return {
    ...load(),
    addTemplate: () => { const t = blank(); set({ templates: [...get().templates, t] }); save(); return t.id; },
    updateTemplate: (id, patch) => { set({ templates: get().templates.map((t) => (t.id === id ? { ...t, ...patch } : t)) }); save(); },
    removeTemplate: (id) => { set({ templates: get().templates.filter((t) => t.id !== id) }); save(); },
    setLastSeed: (seed) => { set({ lastSeed: seed }); save(); },
    importState: (data) => {
      set({ templates: Array.isArray(data.templates) ? data.templates : get().templates, lastSeed: typeof data.lastSeed === 'number' ? data.lastSeed : get().lastSeed });
      save();
    },
    mergeMissingFromSeed: () => {
      const have = new Set(get().templates.map((t) => t.id));
      const add = RESCUE_TEMPLATE_SEED.filter((t) => !have.has(t.id));
      if (add.length) { set({ templates: [...get().templates, ...clone(add)] }); save(); }
    },
    reset: () => { set({ templates: clone(RESCUE_TEMPLATE_SEED), lastSeed: 0 }); save(); },
  };
});

export function getRescueTemplates(): RescueIncidentTemplate[] { return useEditorRescueTemplateStore.getState().templates; }
export function getRescueLastSeed(): number { return useEditorRescueTemplateStore.getState().lastSeed; }
export function setRescueLastSeed(seed: number): void { useEditorRescueTemplateStore.getState().setLastSeed(seed); }
