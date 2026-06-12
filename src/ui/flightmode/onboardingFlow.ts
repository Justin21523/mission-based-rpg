import { useFlightModeStore } from '../../stores/flightModeStore';
import { usePlayerStore } from '../../stores/playerStore';

// Onboarding flow transitions shared by the select screen (Skip) and the HQ Hangar (Launch). Kept out of the
// store so the store stays data-only; these compose the player-travel + phase change in one place.

// The outdoor area the onboarding hands off to (POLI's existing world entry).
export const WORLD_ENTRY_AREA = 'rescue_hq';
const WORLD_ENTRY_SPAWN = { x: 0, y: 3, z: 0 };

// Enter POLI's normal world: leave the indoor hangar, drop at the world entry area, end the onboarding.
export function enterPoliWorld(): void {
  usePlayerStore.getState().travelToArea(WORLD_ENTRY_AREA, WORLD_ENTRY_SPAWN);
  useFlightModeStore.getState().to('done');
}

// Dispatch from the hangar launch pad → the in-room lift (phase 'dispatch'), which then hands off to the sprint
// (LaunchScene) and the base fly-around. Only meaningful when the vehicle is on the pad (the HUD/Enter gate it).
export function launchFromHangar(): void {
  useFlightModeStore.getState().to('dispatch');
}
