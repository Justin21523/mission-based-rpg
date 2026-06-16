import { create } from 'zustand';
import type { MissionZonePhase, ZoneSegmentRuntimeState } from '../types/missionZone';
import { getMissionZone, getSegment, getSegmentsForZone, getCondition } from '../game/mission-zones/missionZoneRegistry';
import { segmentCompletionMet, evaluateCondition } from '../game/mission-zones/zoneUnlockEvaluator';

// Advanced Mission Zone RUNTIME (session-only; never persisted). Holds ZoneProgressRuntime + the compat phase,
// and the controller API (start / complete segment / unlock / jump / complete zone / reset). Segment states
// move locked → available → active → completed; the phase tracks the spec's ADVANCED_MISSION_ZONE etc.
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;

interface MissionZoneRuntimeState {
  missionZoneId: string | null;
  activeSegmentId: string | null;
  segmentStates: Record<string, ZoneSegmentRuntimeState>;
  completedObjectiveIds: string[];
  activeObjectiveIds: string[];
  unlockedSegmentIds: string[];
  visitedSegmentIds: string[];
  startedAt: number;
  updatedAt: number;
  isMissionZoneCompleted: boolean;
  phase: MissionZonePhase;

  start: (missionZoneId: string) => void;
  completeObjective: (objectiveId: string) => void;
  completeSegment: (segmentId: string) => void;
  unlockNext: (fromSegmentId: string) => void;
  jumpToSegment: (segmentId: string) => void;
  completeMissionZone: () => void;
  resetMissionZone: () => void;
  reloadDefinitions: () => void;
  returnToBase: () => void;
}

const IDLE = {
  missionZoneId: null, activeSegmentId: null, segmentStates: {}, completedObjectiveIds: [], activeObjectiveIds: [],
  unlockedSegmentIds: [], visitedSegmentIds: [], startedAt: 0, updatedAt: 0, isMissionZoneCompleted: false,
  phase: 'inactive' as MissionZonePhase,
};

export const useMissionZoneRuntimeStore = create<MissionZoneRuntimeState>((set, get) => {
  // Activate a segment: mark active, set its objectives as the live list, update the phase.
  const activate = (segmentId: string) => {
    const seg = getSegment(segmentId);
    if (!seg) return;
    const completed = new Set(get().completedObjectiveIds);
    set((s) => ({
      activeSegmentId: segmentId,
      segmentStates: { ...s.segmentStates, [segmentId]: 'active' },
      visitedSegmentIds: s.visitedSegmentIds.includes(segmentId) ? s.visitedSegmentIds : [...s.visitedSegmentIds, segmentId],
      activeObjectiveIds: seg.objectiveIds.filter((id) => !completed.has(id)),
      phase: seg.segmentType === 'final' ? 'finalZoneOrCoreObjective' : 'zoneSegmentGameplay',
      updatedAt: now(),
    }));
  };

  return {
    ...IDLE,

    start: (missionZoneId) => {
      const zone = getMissionZone(missionZoneId);
      if (!zone) return;
      const segs = getSegmentsForZone(missionZoneId);
      const states: Record<string, ZoneSegmentRuntimeState> = {};
      for (const s of segs) states[s.id] = s.id === zone.entrySegmentId ? 'available' : 'locked';
      set({
        ...IDLE, missionZoneId, segmentStates: states, unlockedSegmentIds: [zone.entrySegmentId],
        startedAt: now(), updatedAt: now(), phase: 'advancedMissionZone',
      });
      activate(zone.entrySegmentId);
    },

    completeObjective: (objectiveId) => {
      if (get().completedObjectiveIds.includes(objectiveId)) return;
      set((s) => ({
        completedObjectiveIds: [...s.completedObjectiveIds, objectiveId],
        activeObjectiveIds: s.activeObjectiveIds.filter((id) => id !== objectiveId),
        updatedAt: now(),
      }));
      // Re-evaluate the active segment — auto-complete when its conditions are met.
      const activeId = get().activeSegmentId;
      const seg = getSegment(activeId);
      if (seg && segmentCompletionMet(seg, new Set(get().completedObjectiveIds))) get().completeSegment(seg.id);
    },

    completeSegment: (segmentId) => {
      const seg = getSegment(segmentId);
      if (!seg || get().segmentStates[segmentId] === 'completed') return;
      set((s) => ({ segmentStates: { ...s.segmentStates, [segmentId]: 'completed' }, updatedAt: now() }));
      // Final segment (or no onward unlocks) → mission zone complete.
      if (seg.segmentType === 'final' || seg.unlocksSegmentIds.length === 0) { get().completeMissionZone(); return; }
      get().unlockNext(segmentId);
    },

    unlockNext: (fromSegmentId) => {
      const zone = getMissionZone(get().missionZoneId);
      const completed = new Set(get().completedObjectiveIds);
      const makeAvailable = (to: string) => set((s) => ({
        segmentStates: { ...s.segmentStates, [to]: s.segmentStates[to] === 'completed' ? 'completed' : 'available' },
        unlockedSegmentIds: s.unlockedSegmentIds.includes(to) ? s.unlockedSegmentIds : [...s.unlockedSegmentIds, to],
      }));
      const rules = (zone?.unlockRules ?? []).filter((r) => r.fromSegmentId === fromSegmentId);
      let activatedOne = false;
      for (const r of rules) {
        const condsMet = r.conditionIds.length === 0 || r.conditionIds.every((cid) => { const c = getCondition(cid); return c ? evaluateCondition(c, completed, getSegment(fromSegmentId)) : true; });
        if (!condsMet) continue;
        makeAvailable(r.toSegmentId);
        if ((r.unlockMode === 'auto' || r.unlockMode === 'debugOnly') && !activatedOne) { activate(r.toSegmentId); activatedOne = true; }
      }
      // Fallback: no rule for this segment → use its unlocksSegmentIds and auto-activate the first.
      if (rules.length === 0) {
        const ups = getSegment(fromSegmentId)?.unlocksSegmentIds ?? [];
        ups.forEach(makeAvailable);
        if (ups[0]) activate(ups[0]);
      }
    },

    jumpToSegment: (segmentId) => {
      const seg = getSegment(segmentId);
      if (!seg) return;
      set((s) => ({ segmentStates: { ...s.segmentStates, [segmentId]: 'available' } }));
      activate(segmentId);
    },

    completeMissionZone: () => {
      set({ isMissionZoneCompleted: true, activeSegmentId: null, activeObjectiveIds: [], phase: 'missionComplete', updatedAt: now() });
    },

    resetMissionZone: () => set({ ...IDLE }),

    reloadDefinitions: () => { const id = get().missionZoneId; if (id) get().start(id); },

    returnToBase: () => set({ ...IDLE }),
  };
});

export function isMissionZoneActive(): boolean {
  const s = useMissionZoneRuntimeStore.getState();
  return s.missionZoneId !== null && !s.isMissionZoneCompleted;
}
