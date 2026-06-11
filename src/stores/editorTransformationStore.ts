import { create } from 'zustand';
import type { TransformationDefinition } from '../types/game/transformation';
import { TRANSFORMATIONS } from '../data/transformations';

// Editable transformation timelines (🔁 Transform tab). Seeded from TRANSFORMATIONS; localStorage-backed and
// seed-merged on load so new built-ins reach existing saves. Hand-rolled like POLI's other editor stores.
const STORAGE_KEY = 'r3f-rpg-builder-poli-transform-v1';
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const uid = () => `xf_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

interface EditorTransformationState {
  items: TransformationDefinition[];
  upsert: (item: TransformationDefinition) => void;
  update: (id: string, patch: Partial<TransformationDefinition>) => void;
  duplicate: (id: string) => string | null;
  remove: (id: string) => void;
  importState: (data: { items?: TransformationDefinition[] }) => void;
  reset: () => void;
}

function persist(items: TransformationDefinition[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ items })); } catch { /* ignore */ }
}
function load(): TransformationDefinition[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p.items)) {
        const items = p.items as TransformationDefinition[];
        const have = new Set(items.map((i) => i.id));
        for (const seed of TRANSFORMATIONS) if (!have.has(seed.id)) items.push(clone(seed)); // seed-merge new built-ins
        return items;
      }
    }
  } catch { /* ignore */ }
  return clone(TRANSFORMATIONS);
}

export const useEditorTransformationStore = create<EditorTransformationState>((set, get) => {
  const save = () => persist(get().items);
  return {
    items: load(),
    upsert: (item) => {
      const exists = get().items.some((i) => i.id === item.id);
      set({ items: exists ? get().items.map((i) => (i.id === item.id ? item : i)) : [...get().items, item] });
      save();
    },
    update: (id, patch) => { set({ items: get().items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }); save(); },
    duplicate: (id) => {
      const src = get().items.find((i) => i.id === id);
      if (!src) return null;
      const copy = { ...clone(src), id: uid(), name: `${src.name} copy` };
      set({ items: [...get().items, copy] }); save();
      return copy.id;
    },
    remove: (id) => { set({ items: get().items.filter((i) => i.id !== id) }); save(); },
    importState: (data) => { if (Array.isArray(data.items)) { set({ items: data.items }); save(); } },
    reset: () => { set({ items: clone(TRANSFORMATIONS) }); save(); },
  };
});

export function getEditorTransformations(): TransformationDefinition[] { return useEditorTransformationStore.getState().items; }
export function getEditorTransformation(id: string): TransformationDefinition | undefined {
  return useEditorTransformationStore.getState().items.find((t) => t.id === id);
}
export const newTransformationId = uid;
