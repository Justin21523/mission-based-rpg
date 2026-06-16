import { getMissionZoneForArea } from './missionZoneRegistry';
import { useMissionZoneRuntimeStore, isMissionZoneActive } from '../../stores/missionZoneRuntimeStore';

// Mission-flow integration (compat layer). On entering an area, auto-start a mission zone bound to it ONLY when
// it is flagged autoStartOnEnter — otherwise the player free-roams as before (fallback preserved). Called from
// enterPoliWorld() (onboardingFlow). No flight phases are added; flightModeStore is untouched.
export function maybeAutoStartForArea(areaId: string): void {
  if (isMissionZoneActive()) return;
  const zone = getMissionZoneForArea(areaId);
  if (zone && zone.autoStartOnEnter) useMissionZoneRuntimeStore.getState().start(zone.id);
}
