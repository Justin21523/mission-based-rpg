// Per-frame player motion, shared as a plain mutable singleton (like the kit's editorSpawn) so the
// rotor + flight-jet + skid-marks can read it inside their own useFrame WITHOUT subscribing (no
// re-renders). Player / applyMovement write it every frame.
export const playerMotion = {
  heading: 0,     // current facing yaw (radians), movement direction
  moving: false,  // true while flying AND a movement key is held (drives the rotor spin)
  skidding: false, // true while the vehicle is braking/coasting fast (drives skid marks)
  speed: 0,        // current horizontal speed (m/s)
  speedMult: 1,    // transient multiplier from the speed_boost ability (abilityEffects sets/resets it)
  slowUntil: 0,    // perf-time a threat 'slow' debuff expires (ThreatLayer sets it; recoverable, no death)
  slowMult: 1,     // speed multiplier while slowed (<1)
  superMult: 1,    // multiplier from super-boost mode (Part C); 1 when inactive
  surfaceSpeedMult: 1, // current surface's max-speed multiplier (surfaceField sets it; 1 = default ground)
  surfaceAccelMult: 1, // current surface's acceleration multiplier
  surfaceBrakeMult: 1, // current surface's braking multiplier (lower = slidey, e.g. ice)
};
