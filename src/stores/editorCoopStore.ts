import { create } from 'zustand';
import type { CoopSkillDef } from '../types/coopSkill';
import { COOP_SKILL_SEED } from '../data/poli/coopSkillSeed';

// 🛡 Combat → Co-op — authoring for co-op (fusion) skills. List store (mirrors editorSurfaceStore).
const STORAGE_KEY = 'r3f-rpg-builder-poli-coop-v1';
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const uid = () => `coop_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

interface EditorCoopState {
  skills: CoopSkillDef[];
  addSkill: () => string;
  updateSkill: (id: string, patch: Partial<CoopSkillDef>) => void;
  removeSkill: (id: string) => void;
  importState: (data: { skills?: CoopSkillDef[] }) => void;
  mergeMissingFromSeed: () => void;
  reset: () => void;
}

function persist(skills: CoopSkillDef[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ skills })); } catch { /* ignore */ }
}
function load(): CoopSkillDef[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const p = JSON.parse(raw); if (Array.isArray(p.skills)) return p.skills; }
  } catch { /* ignore */ }
  return clone(COOP_SKILL_SEED);
}

export const useEditorCoopStore = create<EditorCoopState>((set, get) => {
  const save = () => persist(get().skills);
  return {
    skills: load(),
    addSkill: () => {
      const id = uid();
      const s: CoopSkillDef = { id, name: 'New Co-op', enabled: true, partnerCharId: 'roy', energyCost: 40, damage: 50, radius: 9, cooldownSec: 8, color: '#f97316' };
      set({ skills: [...get().skills, s] }); save(); return id;
    },
    updateSkill: (id, patch) => { set({ skills: get().skills.map((s) => (s.id === id ? { ...s, ...patch } : s)) }); save(); },
    removeSkill: (id) => { set({ skills: get().skills.filter((s) => s.id !== id) }); save(); },
    importState: (data) => { if (Array.isArray(data.skills)) { set({ skills: data.skills }); save(); } },
    mergeMissingFromSeed: () => {
      const have = new Set(get().skills.map((s) => s.id));
      const add = COOP_SKILL_SEED.filter((s) => !have.has(s.id));
      if (add.length) { set({ skills: [...get().skills, ...clone(add)] }); save(); }
    },
    reset: () => { set({ skills: clone(COOP_SKILL_SEED) }); save(); },
  };
});

export function getCoopSkills(): CoopSkillDef[] { return useEditorCoopStore.getState().skills; }
