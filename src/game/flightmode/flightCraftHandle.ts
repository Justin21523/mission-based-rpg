import { Quaternion, Vector3 } from 'three';

// Non-reactive handle to the launch craft's live transform — written by LaunchController (the sim) and read by
// FlightCraft (the visual), the exhaust trail and the camera follow. No per-frame store writes / re-renders.
export const flightCraftHandle = {
  pos: new Vector3(0, 0, 0),
  quat: new Quaternion(),
  speedNorm: 0, // 0..1 launch/cruise intensity (drives exhaust strength)
};
