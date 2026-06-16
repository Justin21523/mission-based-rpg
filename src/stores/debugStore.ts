import { create } from 'zustand';

// God Mode / Debug flags — deliberately ISOLATED from the editor content system: this store is NOT registered
// in editorContentRegistry, so god-mode never leaks into project/domain JSON exports and can never pollute the
// authored balance. Persisted to its own key. Defaults to god mode ON (preserves the prior hardcoded
// DEBUG_UNLIMITED_ABILITY testing behaviour); toggle it OFF in the 🧪 Debug tab to playtest real balance.
//
// When ON: infinite energy (attacks/supers never blocked by cost), no ability/super cooldowns, and the skirmish
// timer never drains/fails. When OFF: the authored energy / cooldown / fail rules apply.

const STORAGE_KEY = 'r3f-rpg-builder-debug-v1';

interface DebugState {
  godMode: boolean;
  setGodMode: (b: boolean) => void;
  toggleGodMode: () => void;
  showOverlay: boolean;          // live state read-out (DebugOverlay) — visible during play
  toggleOverlay: () => void;
  // Mission Zone debug toggles (session-only).
  ignoreCompletionConditions: boolean; // segments complete freely (zone testing)
  showZoneMarkers: boolean;            // force-show mission-zone segment markers
  godModeZoneTesting: boolean;         // god-mode for zone testing
  toggleIgnoreConditions: () => void;
  toggleZoneMarkers: () => void;
  toggleGodModeZone: () => void;
}

function load(): boolean {
  try { const raw = localStorage.getItem(STORAGE_KEY); if (raw != null) return JSON.parse(raw) === true; } catch { /* ignore */ }
  return true; // default ON
}
function persist(b: boolean): void { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(b)); } catch { /* ignore */ } }

export const useDebugStore = create<DebugState>((set, get) => ({
  godMode: load(),
  setGodMode: (b) => { set({ godMode: b }); persist(b); },
  toggleGodMode: () => { const b = !get().godMode; set({ godMode: b }); persist(b); },
  showOverlay: false, // session-only (not persisted)
  toggleOverlay: () => set({ showOverlay: !get().showOverlay }),
  ignoreCompletionConditions: false,
  showZoneMarkers: false,
  godModeZoneTesting: false,
  toggleIgnoreConditions: () => set({ ignoreCompletionConditions: !get().ignoreCompletionConditions }),
  toggleZoneMarkers: () => set({ showZoneMarkers: !get().showZoneMarkers }),
  toggleGodModeZone: () => set({ godModeZoneTesting: !get().godModeZoneTesting }),
}));

// Non-reactive read for runtime use-sites (cooldown / energy / fail gates).
export function isGodMode(): boolean { return useDebugStore.getState().godMode; }
