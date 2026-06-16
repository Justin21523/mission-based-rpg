import { create } from 'zustand';
import type {
  MissionZoneDefinition, ZoneSegmentDefinition, ZoneObjectiveDefinition,
  ZoneCompletionCondition, ZoneUnlockRule,
} from '../types/missionZone';
import { MISSION_ZONE_SEED } from '../data/mission-zones';

// 🧭 Mission Zones — authoring data for the Advanced Mission Zone system. Flat, id-referenced collections (zones
// reference segments/objectives/conditions/unlock-rules by id, matching the spec). List store; localStorage.
const STORAGE_KEY = 'r3f-rpg-builder-poli-mission-zone-v1';
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

interface MZData {
  zones: MissionZoneDefinition[];
  segments: ZoneSegmentDefinition[];
  objectives: ZoneObjectiveDefinition[];
  conditions: ZoneCompletionCondition[];
  unlockRules: ZoneUnlockRule[];
}

interface EditorMissionZoneState extends MZData {
  selectedZoneId: string | null;
  selectedSegmentId: string | null;
  selectZone: (id: string | null) => void;
  selectSegment: (id: string | null) => void;
  addZone: (locationId: string) => string;
  updateZone: (id: string, patch: Partial<MissionZoneDefinition>) => void;
  duplicateZone: (id: string) => void;
  removeZone: (id: string) => void;
  addSegment: (missionZoneId: string) => string;
  updateSegment: (id: string, patch: Partial<ZoneSegmentDefinition>) => void;
  removeSegment: (id: string) => void;
  moveSegment: (id: string, dir: -1 | 1) => void;
  addObjective: () => string;
  updateObjective: (id: string, patch: Partial<ZoneObjectiveDefinition>) => void;
  removeObjective: (id: string) => void;
  importState: (data: Partial<MZData>) => void;
  mergeMissingFromSeed: () => void;
  reset: () => void;
}

function persist(d: MZData): void { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch { /* ignore */ } }
function load(): MZData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const p = JSON.parse(raw); if (Array.isArray(p.zones)) return { zones: p.zones, segments: p.segments ?? [], objectives: p.objectives ?? [], conditions: p.conditions ?? [], unlockRules: p.unlockRules ?? [] }; }
  } catch { /* ignore */ }
  return clone(MISSION_ZONE_SEED);
}

export const useEditorMissionZoneStore = create<EditorMissionZoneState>((set, get) => {
  const snap = (): MZData => { const s = get(); return { zones: s.zones, segments: s.segments, objectives: s.objectives, conditions: s.conditions, unlockRules: s.unlockRules }; };
  const save = () => persist(snap());
  return {
    ...load(),
    selectedZoneId: null,
    selectedSegmentId: null,
    selectZone: (id) => set({ selectedZoneId: id }),
    selectSegment: (id) => { const seg = id ? get().segments.find((s) => s.id === id) : null; set({ selectedSegmentId: id, selectedZoneId: seg ? seg.missionZoneId : get().selectedZoneId }); },
    addZone: (locationId) => {
      const id = uid('mz'); const entry = uid('mzs');
      const seg: ZoneSegmentDefinition = { id: entry, missionZoneId: id, title: 'Entry', description: '', segmentType: 'entry', order: 0, exitPointIds: [], objectiveIds: [], completionConditionIds: [], unlocksSegmentIds: [], isOptional: false, canReturnToPrevious: false, debugAutoComplete: false, editModeMetadata: { markerPosition: [0, 0, 6], color: '#22d3ee', tags: [] } };
      const z: MissionZoneDefinition = { id, title: 'New Mission Zone', description: '', zoneType: 'mixed', locationId, entrySegmentId: entry, finalSegmentId: entry, segmentIds: [entry], recommendedCharacters: [], introObjectiveIds: [], completionConditionIds: [], unlockRules: [], enabled: true, autoStartOnEnter: false, editModeMetadata: { tags: [], createdFrom: 'manual' } };
      set({ zones: [...get().zones, z], segments: [...get().segments, seg] }); save(); return id;
    },
    updateZone: (id, patch) => { set({ zones: get().zones.map((z) => (z.id === id ? { ...z, ...patch } : z)) }); save(); },
    duplicateZone: (id) => {
      const src = get().zones.find((z) => z.id === id); if (!src) return;
      const nid = uid('mz');
      set({ zones: [...get().zones, { ...clone(src), id: nid, title: `${src.title} (copy)` }] }); save();
    },
    removeZone: (id) => { set({ zones: get().zones.filter((z) => z.id !== id), segments: get().segments.filter((s) => s.missionZoneId !== id) }); save(); },
    addSegment: (missionZoneId) => {
      const id = uid('mzs');
      const order = get().segments.filter((s) => s.missionZoneId === missionZoneId).length;
      const seg: ZoneSegmentDefinition = { id, missionZoneId, title: 'New Segment', description: '', segmentType: 'navigation', order, exitPointIds: [], objectiveIds: [], completionConditionIds: [], unlocksSegmentIds: [], isOptional: false, canReturnToPrevious: true, debugAutoComplete: false, editModeMetadata: { markerPosition: [0, 0, 0], color: '#38bdf8', tags: [] } };
      set({ segments: [...get().segments, seg], zones: get().zones.map((z) => (z.id === missionZoneId ? { ...z, segmentIds: [...z.segmentIds, id] } : z)) }); save(); return id;
    },
    updateSegment: (id, patch) => { set({ segments: get().segments.map((s) => (s.id === id ? { ...s, ...patch } : s)) }); save(); },
    removeSegment: (id) => {
      const seg = get().segments.find((s) => s.id === id);
      set({ segments: get().segments.filter((s) => s.id !== id), zones: seg ? get().zones.map((z) => (z.id === seg.missionZoneId ? { ...z, segmentIds: z.segmentIds.filter((x) => x !== id) } : z)) : get().zones }); save();
    },
    moveSegment: (id, dir) => {
      const seg = get().segments.find((s) => s.id === id); if (!seg) return;
      const sibs = get().segments.filter((s) => s.missionZoneId === seg.missionZoneId).sort((a, b) => a.order - b.order);
      const i = sibs.findIndex((s) => s.id === id); const j = i + dir;
      if (j < 0 || j >= sibs.length) return;
      const a = sibs[i], b = sibs[j];
      set({ segments: get().segments.map((s) => (s.id === a.id ? { ...s, order: b.order } : s.id === b.id ? { ...s, order: a.order } : s)) }); save();
    },
    addObjective: () => {
      const id = uid('mzo');
      const o: ZoneObjectiveDefinition = { id, title: 'New Objective', description: '', objectiveType: 'reachMarker', isOptional: false, showOnHUD: true, markerPosition: [0, 0, 0], triggerRadius: 3, editModeMetadata: { tags: [] } };
      set({ objectives: [...get().objectives, o] }); save(); return id;
    },
    updateObjective: (id, patch) => { set({ objectives: get().objectives.map((o) => (o.id === id ? { ...o, ...patch } : o)) }); save(); },
    removeObjective: (id) => { set({ objectives: get().objectives.filter((o) => o.id !== id) }); save(); },
    importState: (data) => {
      set({
        zones: data.zones ?? get().zones, segments: data.segments ?? get().segments,
        objectives: data.objectives ?? get().objectives, conditions: data.conditions ?? get().conditions,
        unlockRules: data.unlockRules ?? get().unlockRules,
      }); save();
    },
    mergeMissingFromSeed: () => {
      // Add any seed zone not present (by id) + union its segments/objectives/conditions/unlock-rules by id.
      const s = MISSION_ZONE_SEED;
      const haveZones = new Set(get().zones.map((z) => z.id));
      const missingZones = s.zones.filter((z) => !haveZones.has(z.id));
      if (missingZones.length === 0) return;
      const union = <T extends { id: string }>(cur: T[], seed: T[]): T[] => {
        const have = new Set(cur.map((x) => x.id));
        return [...cur, ...clone(seed.filter((x) => !have.has(x.id)))];
      };
      set({
        zones: [...get().zones, ...clone(missingZones)],
        segments: union(get().segments, s.segments),
        objectives: union(get().objectives, s.objectives),
        conditions: union(get().conditions, s.conditions),
        unlockRules: union(get().unlockRules, s.unlockRules),
      }); save();
    },
    reset: () => { const s = clone(MISSION_ZONE_SEED); set({ ...s }); save(); },
  };
});
