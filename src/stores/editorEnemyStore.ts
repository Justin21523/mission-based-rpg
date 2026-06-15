import { create } from 'zustand';
import type { ThreatSpawnDef } from '../types/threat';
import { THREAT_SLICE_SEED } from '../data/poli/threatSeed';

// ⚔ Combat → Enemies — authoring data for ThreatEntity spawns used by the skirmish (combat slice). List store
// (mirrors editorSurfaceStore): CRUD + JSON import/export + seed-merge. The skirmish reads `threats` at start.
const STORAGE_KEY = 'r3f-rpg-builder-poli-enemy-v1';
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const uid = () => `thr_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

interface EditorEnemyState {
  threats: ThreatSpawnDef[];
  addThreat: () => string;
  updateThreat: (id: string, patch: Partial<ThreatSpawnDef>) => void;
  removeThreat: (id: string) => void;
  duplicateThreat: (id: string) => void;
  importState: (data: { threats?: ThreatSpawnDef[] }) => void;
  mergeMissingFromSeed: () => void;
  reset: () => void;
}

function persist(threats: ThreatSpawnDef[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ threats })); } catch { /* ignore */ }
}
function load(): ThreatSpawnDef[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const p = JSON.parse(raw); if (Array.isArray(p.threats)) return p.threats; }
  } catch { /* ignore */ }
  return clone(THREAT_SLICE_SEED);
}

function blank(): ThreatSpawnDef {
  return {
    id: uid(), threatKind: 'runawayMachine', color: '#f97316', behavior: 'chaser',
    hp: 50, defense: 2, shielded: false, weakness: 'impact',
    moveSpeed: 3, aggroRange: 26, attackRange: 2.2, attackRate: 1.4,
    attackEffect: { type: 'knockback', strength: 8 }, spawnOffset: [8, 0, 6],
  };
}

export const useEditorEnemyStore = create<EditorEnemyState>((set, get) => {
  const save = () => persist(get().threats);
  return {
    threats: load(),
    addThreat: () => { const t = blank(); set({ threats: [...get().threats, t] }); save(); return t.id; },
    updateThreat: (id, patch) => { set({ threats: get().threats.map((t) => (t.id === id ? { ...t, ...patch } : t)) }); save(); },
    removeThreat: (id) => { set({ threats: get().threats.filter((t) => t.id !== id) }); save(); },
    duplicateThreat: (id) => {
      const src = get().threats.find((t) => t.id === id);
      if (!src) return;
      set({ threats: [...get().threats, { ...clone(src), id: uid() }] });
      save();
    },
    importState: (data) => { if (Array.isArray(data.threats)) { set({ threats: data.threats }); save(); } },
    mergeMissingFromSeed: () => {
      const have = new Set(get().threats.map((t) => t.id));
      const add = THREAT_SLICE_SEED.filter((t) => !have.has(t.id));
      if (add.length) { set({ threats: [...get().threats, ...clone(add)] }); save(); }
    },
    reset: () => { set({ threats: clone(THREAT_SLICE_SEED) }); save(); },
  };
});
