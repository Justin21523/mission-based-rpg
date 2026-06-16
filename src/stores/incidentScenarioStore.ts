import { create } from 'zustand';
import type { IncidentScenarioDefinition } from '../types/trafficIncident';
import { getScenarios } from './editorTrafficScenarioStore';

// Phase F — RUNTIME state for staged traffic-incident scenario instances (not persisted). The director starts /
// advances / ends instances; TrafficIncidentLayer subscribes to render their spawned entities. (Authoring data
// lives in editorTrafficScenarioStore.)
export type ScenarioEntityKind = 'vehicle' | 'obstacle' | 'hazard';
export interface SpawnedEntity {
  id: string;
  kind: ScenarioEntityKind;
  position: [number, number, number];
  color: string;
  label: string;
  state?: string; // setVehicleState tag (breakdown/overheat/…)
}
export interface ScenarioInstance {
  instanceId: string;
  scenarioId: string;
  name: string;
  areaId: string;
  pathId: string;
  position: [number, number, number];
  startTime: number;       // seconds (performance.now/1000)
  ranSteps: number[];      // timeline step indices already executed
  entities: SpawnedEntity[];
  blockedPaths: string[];
  rescueStarted?: boolean;  // K2: the on-scene rescue mini-game has been handed off (awaiting completion)
  seed?: number;            // set when this instance came from the rule generator (for display / replay)
}

interface IncidentScenarioState {
  instances: ScenarioInstance[];
  start: (instance: ScenarioInstance) => void;
  update: (instanceId: string, patch: Partial<ScenarioInstance>) => void;
  addEntity: (instanceId: string, e: SpawnedEntity) => void;
  end: (instanceId: string) => void;
}

export const useIncidentScenarioStore = create<IncidentScenarioState>((set, get) => ({
  instances: [],
  start: (instance) => set({ instances: [...get().instances, instance] }),
  update: (instanceId, patch) => set({ instances: get().instances.map((x) => (x.instanceId === instanceId ? { ...x, ...patch } : x)) }),
  addEntity: (instanceId, e) => set({ instances: get().instances.map((x) => (x.instanceId === instanceId ? { ...x, entities: [...x.entities, e] } : x)) }),
  end: (instanceId) => set({ instances: get().instances.filter((x) => x.instanceId !== instanceId) }),
}));

export function getScenarioInstances(): ScenarioInstance[] { return useIncidentScenarioStore.getState().instances; }
export function countActive(scenarioId: string): number { return useIncidentScenarioStore.getState().instances.filter((x) => x.scenarioId === scenarioId).length; }

// Ephemeral generated scenario defs (rule generator) — not persisted, resolved alongside authored scenarios so
// the existing runner stages/advances/cleans them up unchanged.
const generatedDefs = new Map<string, IncidentScenarioDefinition>();
export function registerGeneratedDef(def: IncidentScenarioDefinition): void { generatedDefs.set(def.id, def); }
export function removeGeneratedDef(id: string): void { generatedDefs.delete(id); }
export function getScenarioDef(id: string): IncidentScenarioDefinition | undefined {
  return getScenarios().find((d) => d.id === id) ?? generatedDefs.get(id);
}
