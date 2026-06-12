import { create } from 'zustand';

// Onboarding flow (ported from the aero spine): the game opens in this flow instead of straight into the world.
// select → hangar → dispatch (in-room lift) → launch (sprint) → flyaround → done. At 'done' the normal POLI
// world takes over. Per-run (no persist).
export type FlightModePhase = 'select' | 'hangar' | 'dispatch' | 'launch' | 'flyaround' | 'done';
export const FLIGHT_MODE_PHASES: readonly FlightModePhase[] = ['select', 'hangar', 'dispatch', 'launch', 'flyaround', 'done'];

interface FlightModeState {
  phase: FlightModePhase;
  selectedCharacterId: string | null;
  pick: (id: string) => void;
  to: (phase: FlightModePhase) => void;
  skip: () => void; // dev: jump straight into the existing POLI world
}

export const useFlightModeStore = create<FlightModeState>((set) => ({
  phase: 'select',
  selectedCharacterId: null,
  pick: (selectedCharacterId) => set({ selectedCharacterId }),
  to: (phase) => set({ phase }),
  skip: () => set({ phase: 'done' }),
}));
