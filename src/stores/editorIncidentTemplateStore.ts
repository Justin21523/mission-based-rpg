import { create } from 'zustand';
import type { IncidentTemplateRule } from '../types/incidentTemplate';
import { INCIDENT_TEMPLATE_SEED } from '../data/poli/incidentTemplateSeed';

// 🚨 Incidents → Generator — authoring for the rule-based incident generator: the template list + a small
// generator config (lastSeed for replay). List store (mirrors editorSurfaceStore) + JSON import/export +
// seed-merge. The generator (incidentGenerator) reads templates via getIncidentTemplates().
const STORAGE_KEY = 'r3f-rpg-builder-poli-incident-template-v1';
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const uid = () => `gtpl_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

interface EditorIncidentTemplateState {
  templates: IncidentTemplateRule[];
  lastSeed: number;
  addTemplate: () => string;
  updateTemplate: (id: string, patch: Partial<IncidentTemplateRule>) => void;
  removeTemplate: (id: string) => void;
  setLastSeed: (seed: number) => void;
  importState: (data: { templates?: IncidentTemplateRule[]; lastSeed?: number }) => void;
  mergeMissingFromSeed: () => void;
  reset: () => void;
}

function persist(s: { templates: IncidentTemplateRule[]; lastSeed: number }): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}
function load(): { templates: IncidentTemplateRule[]; lastSeed: number } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const p = JSON.parse(raw); if (Array.isArray(p.templates)) return { templates: p.templates, lastSeed: p.lastSeed ?? 0 }; }
  } catch { /* ignore */ }
  return { templates: clone(INCIDENT_TEMPLATE_SEED), lastSeed: 0 };
}
function blank(): IncidentTemplateRule {
  return {
    id: uid(), flavour: 'New incident', category: 'breakdown', enabled: true, weight: 1,
    severityRange: [1, 2], participantsRange: [1, 1], resolutionWindowSec: [55, 70],
    setupRecipe: [{ kind: 'spawnVehicle', vehicleType: 'sedan' }, { kind: 'blockRoad' }, { kind: 'npcReaction', reaction: 'stopAndLook' }],
    timelineRecipe: [{ atSeconds: 1, actions: [{ kind: 'setVehicleState', participant: 'v0', state: 'breakdown' }] }],
    cleanupEvent: 'incident_cleared',
  };
}

export const useEditorIncidentTemplateStore = create<EditorIncidentTemplateState>((set, get) => {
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
      const add = INCIDENT_TEMPLATE_SEED.filter((t) => !have.has(t.id));
      if (add.length) { set({ templates: [...get().templates, ...clone(add)] }); save(); }
    },
    reset: () => { set({ templates: clone(INCIDENT_TEMPLATE_SEED), lastSeed: 0 }); save(); },
  };
});

// Non-reactive helpers for the generator/runner.
export function getIncidentTemplates(): IncidentTemplateRule[] { return useEditorIncidentTemplateStore.getState().templates; }
export function getGeneratorLastSeed(): number { return useEditorIncidentTemplateStore.getState().lastSeed; }
export function setGeneratorLastSeed(seed: number): void { useEditorIncidentTemplateStore.getState().setLastSeed(seed); }
