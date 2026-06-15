import { create } from 'zustand';
import type { ObstacleDef } from '../types/obstacle';
import { OBSTACLE_SEED } from '../data/poli/obstacleSeed';

// ⚔ Combat → Obstacles — authoring for placed destructible obstacles. List store (mirrors editorSurfaceStore).
const STORAGE_KEY = 'r3f-rpg-builder-poli-obstacle-v1';
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const uid = () => `obs_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

interface EditorObstacleState {
  obstacles: ObstacleDef[];
  addObstacle: (areaId: string) => string;
  updateObstacle: (id: string, patch: Partial<ObstacleDef>) => void;
  removeObstacle: (id: string) => void;
  importState: (data: { obstacles?: ObstacleDef[] }) => void;
  mergeMissingFromSeed: () => void;
  reset: () => void;
}

function persist(obstacles: ObstacleDef[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ obstacles })); } catch { /* ignore */ }
}
function load(): ObstacleDef[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const p = JSON.parse(raw); if (Array.isArray(p.obstacles)) return p.obstacles; }
  } catch { /* ignore */ }
  return clone(OBSTACLE_SEED);
}

export const useEditorObstacleStore = create<EditorObstacleState>((set, get) => {
  const save = () => persist(get().obstacles);
  return {
    obstacles: load(),
    addObstacle: (areaId) => {
      const id = uid();
      const o: ObstacleDef = { id, areaId, position: [0, 0, 0], hp: 40, defense: 1, shielded: false, weakness: 'impact', color: '#a16207', label: 'Obstacle', blocks: true, enabled: true };
      set({ obstacles: [...get().obstacles, o] }); save(); return id;
    },
    updateObstacle: (id, patch) => { set({ obstacles: get().obstacles.map((o) => (o.id === id ? { ...o, ...patch } : o)) }); save(); },
    removeObstacle: (id) => { set({ obstacles: get().obstacles.filter((o) => o.id !== id) }); save(); },
    importState: (data) => { if (Array.isArray(data.obstacles)) { set({ obstacles: data.obstacles }); save(); } },
    mergeMissingFromSeed: () => {
      const have = new Set(get().obstacles.map((o) => o.id));
      const add = OBSTACLE_SEED.filter((o) => !have.has(o.id));
      if (add.length) { set({ obstacles: [...get().obstacles, ...clone(add)] }); save(); }
    },
    reset: () => { set({ obstacles: clone(OBSTACLE_SEED) }); save(); },
  };
});
