import { create } from 'zustand';
import type { NpcReactionProfile } from '../types/npcReaction';
import { NPC_REACTION_PROFILE_SEED } from '../data/poli/npcReactionSeed';

// 💥 Reactions → NPC Profiles — authoring for NpcReactionProfiles: per-archetype rules mapping an incident's
// distance / category / capability → which IncidentReaction an NPC takes. List store (mirrors editorSurfaceStore).
const STORAGE_KEY = 'r3f-rpg-builder-poli-npcreaction-v1';
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const uid = () => `nrp_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

interface EditorNpcReactionState {
  profiles: NpcReactionProfile[];
  addProfile: () => string;
  updateProfile: (id: string, patch: Partial<NpcReactionProfile>) => void;
  removeProfile: (id: string) => void;
  importState: (data: { profiles?: NpcReactionProfile[] }) => void;
  mergeMissingFromSeed: () => void;
  reset: () => void;
}

function persist(profiles: NpcReactionProfile[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ profiles })); } catch { /* ignore */ }
}
function load(): NpcReactionProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const p = JSON.parse(raw); if (Array.isArray(p.profiles)) return p.profiles; }
  } catch { /* ignore */ }
  return clone(NPC_REACTION_PROFILE_SEED);
}

export const useEditorNpcReactionStore = create<EditorNpcReactionState>((set, get) => {
  const save = () => persist(get().profiles);
  return {
    profiles: load(),
    addProfile: () => {
      const id = uid();
      const p: NpcReactionProfile = { id, name: 'New Profile', appliesToNpcTypes: [], rules: [], defaultReaction: 'stopAndLook' };
      set({ profiles: [...get().profiles, p] }); save(); return id;
    },
    updateProfile: (id, patch) => { set({ profiles: get().profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)) }); save(); },
    removeProfile: (id) => { set({ profiles: get().profiles.filter((p) => p.id !== id) }); save(); },
    importState: (data) => { if (Array.isArray(data.profiles)) { set({ profiles: data.profiles }); save(); } },
    mergeMissingFromSeed: () => {
      const have = new Set(get().profiles.map((p) => p.id));
      const add = NPC_REACTION_PROFILE_SEED.filter((p) => !have.has(p.id));
      if (add.length) { set({ profiles: [...get().profiles, ...clone(add)] }); save(); }
    },
    reset: () => { set({ profiles: clone(NPC_REACTION_PROFILE_SEED) }); save(); },
  };
});

export function getNpcReactionProfiles(): NpcReactionProfile[] { return useEditorNpcReactionStore.getState().profiles; }
