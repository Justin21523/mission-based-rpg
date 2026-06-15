import { create } from 'zustand';
import { useEditorZoneStore } from './editorZoneStore';
import { useEditorEnemyStore } from './editorEnemyStore';
import { useSkirmishStore } from './skirmishStore';
import type { LevelDefinition, LevelZone } from '../types/zone';

// Advanced phase — runtime progression through a level's ordered zones. NOT a content domain (no JSON export):
// it just plays an authored LevelDefinition. Combat/boss zones delegate to the skirmish (resolving the zone's
// threatIds → enemy defs); explore zones are advanced by LevelZoneLayer when the player reaches the exit.
interface LevelRunState {
  levelId: string | null;
  zoneIndex: number;
  status: 'idle' | 'active' | 'complete';
  start: (levelId: string) => void;
  advance: () => void;
  abort: () => void;
}

function level(id: string | null): LevelDefinition | undefined {
  if (!id) return undefined;
  return useEditorZoneStore.getState().levels.find((l) => l.id === id);
}

function enterZone(zone: LevelZone): void {
  if (zone.kind === 'combat' || zone.kind === 'boss') {
    const all = useEditorEnemyStore.getState().threats;
    const defs = (zone.threatIds ?? []).map((tid) => all.find((t) => t.id === tid)).filter((d): d is NonNullable<typeof d> => !!d);
    useSkirmishStore.getState().start(defs);
  }
  // explore: nothing to set up — LevelZoneLayer detects the player reaching the exit point.
}

export const useLevelRunStore = create<LevelRunState>((set, get) => ({
  levelId: null,
  zoneIndex: 0,
  status: 'idle',
  start: (levelId) => {
    const lv = level(levelId);
    if (!lv || lv.zones.length === 0) return;
    set({ levelId, zoneIndex: 0, status: 'active' });
    enterZone(lv.zones[0]);
  },
  advance: () => {
    const s = get();
    const lv = level(s.levelId);
    if (!lv || s.status !== 'active') return;
    useSkirmishStore.getState().stop(); // clear any combat from the zone just finished
    const next = s.zoneIndex + 1;
    if (next >= lv.zones.length) { set({ status: 'complete' }); return; }
    set({ zoneIndex: next });
    enterZone(lv.zones[next]);
  },
  abort: () => { useSkirmishStore.getState().stop(); set({ levelId: null, zoneIndex: 0, status: 'idle' }); },
}));

// Non-reactive helper for the layer.
export function currentZone(): LevelZone | null {
  const s = useLevelRunStore.getState();
  if (s.status !== 'active') return null;
  const lv = level(s.levelId);
  return lv?.zones[s.zoneIndex] ?? null;
}
