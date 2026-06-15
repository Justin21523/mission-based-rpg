import { create } from 'zustand';
import type { SupplyStationDef } from '../types/supplyStation';
import { SUPPLY_STATION_SEED } from '../data/poli/supplyStationSeed';

// ⚔ Combat → Stations — authoring for placed supply/repair stations. List store (mirrors editorSurfaceStore).
const STORAGE_KEY = 'r3f-rpg-builder-poli-supply-v1';
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const uid = () => `sup_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

interface EditorSupplyStationState {
  stations: SupplyStationDef[];
  addStation: (areaId: string) => string;
  updateStation: (id: string, patch: Partial<SupplyStationDef>) => void;
  removeStation: (id: string) => void;
  importState: (data: { stations?: SupplyStationDef[] }) => void;
  mergeMissingFromSeed: () => void;
  reset: () => void;
}

function persist(stations: SupplyStationDef[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ stations })); } catch { /* ignore */ }
}
function load(): SupplyStationDef[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const p = JSON.parse(raw); if (Array.isArray(p.stations)) return p.stations; }
  } catch { /* ignore */ }
  return clone(SUPPLY_STATION_SEED);
}

export const useEditorSupplyStationStore = create<EditorSupplyStationState>((set, get) => {
  const save = () => persist(get().stations);
  return {
    stations: load(),
    addStation: (areaId) => {
      const id = uid();
      const s: SupplyStationDef = { id, areaId, position: [0, 0, 0], radius: 3, restoreEnergy: 0, resetSuperBoost: true, usesRemaining: -1, requiresUnlock: false, color: '#34d399', label: 'Supply Pad', enabled: true };
      set({ stations: [...get().stations, s] }); save(); return id;
    },
    updateStation: (id, patch) => { set({ stations: get().stations.map((s) => (s.id === id ? { ...s, ...patch } : s)) }); save(); },
    removeStation: (id) => { set({ stations: get().stations.filter((s) => s.id !== id) }); save(); },
    importState: (data) => { if (Array.isArray(data.stations)) { set({ stations: data.stations }); save(); } },
    mergeMissingFromSeed: () => {
      const have = new Set(get().stations.map((s) => s.id));
      const add = SUPPLY_STATION_SEED.filter((s) => !have.has(s.id));
      if (add.length) { set({ stations: [...get().stations, ...clone(add)] }); save(); }
    },
    reset: () => { set({ stations: clone(SUPPLY_STATION_SEED) }); save(); },
  };
});
