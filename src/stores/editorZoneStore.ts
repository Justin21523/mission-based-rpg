import { create } from 'zustand';
import type { LevelDefinition, LevelZone, ZoneKind } from '../types/zone';
import { ZONE_SEED } from '../data/poli/zoneSeed';

// ⚔ Combat → Levels — authoring for staged levels (each with ordered zones). List store (mirrors
// editorSurfaceStore) + JSON import/export + seed-merge. levelRunStore reads a level to play it.
const STORAGE_KEY = 'r3f-rpg-builder-poli-zone-v1';
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const lid = () => `lvl_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
const zid = () => `z_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

interface EditorZoneState {
  levels: LevelDefinition[];
  addLevel: (areaId: string) => string;
  updateLevel: (id: string, patch: Partial<LevelDefinition>) => void;
  removeLevel: (id: string) => void;
  addZone: (levelId: string, kind?: ZoneKind) => void;
  updateZone: (levelId: string, zoneId: string, patch: Partial<LevelZone>) => void;
  removeZone: (levelId: string, zoneId: string) => void;
  moveZone: (levelId: string, zoneId: string, dir: -1 | 1) => void;
  importState: (data: { levels?: LevelDefinition[] }) => void;
  mergeMissingFromSeed: () => void;
  reset: () => void;
}

function persist(levels: LevelDefinition[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ levels })); } catch { /* ignore */ }
}
function load(): LevelDefinition[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const p = JSON.parse(raw); if (Array.isArray(p.levels)) return p.levels; }
  } catch { /* ignore */ }
  return clone(ZONE_SEED);
}
function newZone(kind: ZoneKind): LevelZone {
  return kind === 'explore'
    ? { id: zid(), name: 'New Zone', kind, exitPoint: [10, 0, 0], exitRadius: 3 }
    : { id: zid(), name: 'New Zone', kind, threatIds: [] };
}

export const useEditorZoneStore = create<EditorZoneState>((set, get) => {
  const save = () => persist(get().levels);
  const patchLevel = (id: string, fn: (l: LevelDefinition) => LevelDefinition) => {
    set({ levels: get().levels.map((l) => (l.id === id ? fn(l) : l)) }); save();
  };
  return {
    levels: load(),
    addLevel: (areaId) => { const id = lid(); set({ levels: [...get().levels, { id, name: 'New Level', areaId, zones: [] }] }); save(); return id; },
    updateLevel: (id, patch) => patchLevel(id, (l) => ({ ...l, ...patch })),
    removeLevel: (id) => { set({ levels: get().levels.filter((l) => l.id !== id) }); save(); },
    addZone: (levelId, kind = 'combat') => patchLevel(levelId, (l) => ({ ...l, zones: [...l.zones, newZone(kind)] })),
    updateZone: (levelId, zoneId, patch) => patchLevel(levelId, (l) => ({ ...l, zones: l.zones.map((z) => (z.id === zoneId ? { ...z, ...patch } : z)) })),
    removeZone: (levelId, zoneId) => patchLevel(levelId, (l) => ({ ...l, zones: l.zones.filter((z) => z.id !== zoneId) })),
    moveZone: (levelId, zoneId, dir) => patchLevel(levelId, (l) => {
      const i = l.zones.findIndex((z) => z.id === zoneId);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= l.zones.length) return l;
      const zones = [...l.zones]; const [z] = zones.splice(i, 1); zones.splice(j, 0, z);
      return { ...l, zones };
    }),
    importState: (data) => { if (Array.isArray(data.levels)) { set({ levels: data.levels }); save(); } },
    mergeMissingFromSeed: () => {
      const have = new Set(get().levels.map((l) => l.id));
      const add = ZONE_SEED.filter((l) => !have.has(l.id));
      if (add.length) { set({ levels: [...get().levels, ...clone(add)] }); save(); }
    },
    reset: () => { set({ levels: clone(ZONE_SEED) }); save(); },
  };
});
