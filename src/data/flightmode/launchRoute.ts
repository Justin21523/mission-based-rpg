import type { PathDefinition, PathNodeData } from '../../types/path';

// Launch sequence geometry (tunable in one place; the controller reads these). The sequence is its own little
// world rendered by LaunchScene — base center at the origin.

// Lift: the in-room dispatch lift already raised the craft, so LaunchScene only does a quick settle at the top
// before the sprint (a short y0 → y1 hand-off).
export const LIFT_Y0 = 7;
export const LIFT_Y1 = 9;
export const LIFT_SEC = 0.3;

// Launch sprint: accelerate along −z through the tunnel over SPRINT_SEC, at the lift-top altitude. A touch
// slower/longer than before so the sprint reads clearly.
export const TUNNEL_LEN = 70;
export const SPRINT_SEC = 2.2;
export const TUNNEL_RADIUS = 3.2;
export const TUNNEL_RINGS = 9;

// Base fly-around: a closed circular route the craft auto-follows after the sprint.
export const FLY_ALT = 24; // cruise altitude
const FLY_RADIUS = 46;
const FLY_CENTER_Z = -TUNNEL_LEN; // centred near the tunnel exit so the craft eases into the loop
const FLY_NODES = 12;
export const FLY_CRUISE_SPEED = 26; // m/s along the route when holding W

function flyNodes(): PathNodeData[] {
  const nodes: PathNodeData[] = [];
  for (let i = 0; i < FLY_NODES; i += 1) {
    // Start at angle π (far −z side, straight ahead of the tunnel exit) and sweep around.
    const a = Math.PI + (i / FLY_NODES) * Math.PI * 2;
    nodes.push({
      id: `fly_n${i}`,
      position: [Math.sin(a) * FLY_RADIUS, FLY_ALT, FLY_CENTER_Z + Math.cos(a) * FLY_RADIUS],
      tangentMode: 'automatic',
      speedMultiplier: 1,
      width: 6,
    });
  }
  return nodes;
}

// Edit-Mode scoping: the fly-around route is a normal POLI editable path (PATH_SEED). It lives in this synthetic
// area so PathDebugLayer shows its draggable node handles only inside the LaunchScene (not in rescue_hq).
export const FLY_AROUND_AREA = 'flightmode_launch';
export const FLY_AROUND_PATH_ID = 'flightmode_fly_around';

const FLY_AROUND_NODES = flyNodes();

export const FLY_AROUND_PATH: PathDefinition = {
  id: FLY_AROUND_PATH_ID,
  name: 'Base Fly-Around',
  areaId: FLY_AROUND_AREA,
  nodeIds: FLY_AROUND_NODES.map((n) => n.id),
  nodes: FLY_AROUND_NODES,
  curveType: 'catmullRom',
  closed: true,
  defaultSpeed: FLY_CRUISE_SPEED,
  laneWidth: 6,
  directionMode: 'oneWay',
  entryNodeIds: [],
  exitNodeIds: [],
};
