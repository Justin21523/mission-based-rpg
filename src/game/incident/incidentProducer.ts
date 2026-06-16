import { create } from 'zustand';
import type { IncidentScenarioDefinition } from '../../types/trafficIncident';
import type { IncidentDefinition } from '../../types/incident';
import { generateScenario } from './incidentGenerator';
import { generateRescueIncident } from './rescueGenerator';

// Incident PRODUCER seam — the pluggable source of incident candidates. The deterministic engine always
// validates a producer's output (incidentValidator) before staging, so producers are interchangeable behind one
// contract. Two producers:
//   • 'rule'  — the in-game rule-based generators (active by default).
//   • 'llm'   — a FUTURE producer that POSTs the schema + a world snapshot to a BACKEND PROXY and returns a
//               candidate JSON. It is a stub here: this is a keyless front-end, so we never call an LLM API from
//               the browser. available()===false until a proxy is wired; generate returns null (no-op).
export type ProducerId = 'rule' | 'llm';

interface ProducerState {
  producer: ProducerId;
  setProducer: (p: ProducerId) => void;
}
export const useProducerStore = create<ProducerState>((set) => ({
  producer: 'rule',
  setProducer: (p) => set({ producer: p }),
}));

export function getProducerId(): ProducerId { return useProducerStore.getState().producer; }

// Whether a producer can currently produce. 'rule' is always available; 'llm' needs a backend proxy (not wired).
export function isProducerAvailable(id: ProducerId = getProducerId()): boolean {
  return id === 'rule'; // 'llm' → false until a server proxy exists
}

export function produceTrafficScenario(seed: number): IncidentScenarioDefinition | null {
  switch (getProducerId()) {
    case 'rule': return generateScenario(seed);
    case 'llm': return null; // stub — see header; a proxy impl would fetch + return a candidate (then validated)
  }
}

export function produceRescueIncident(seed: number): IncidentDefinition | null {
  switch (getProducerId()) {
    case 'rule': return generateRescueIncident(seed);
    case 'llm': return null; // stub — same contract; validated identically before staging
  }
}
