// Combat game-feel — a tiny module-level THREAT time-scale (no React, read each frame, like playerHitBus).
// Two effects share one scale: a very short hitstop (near-freeze "impact pause" on every landed hit) and a
// brief parry slow-mo (the reward "moment" after a clean parry). ThreatLayer multiplies its movement / attack-
// progress / animation dt by getCombatTimeScale(); the player's Rapier physics and the no-death skirmish clock
// are deliberately NOT scaled (global physics slow is invasive, and the timer must not be gameable by hitstop).

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;

const combatTime = {
  hitstopUntil: 0, // perf-time the freeze-frame ends (overrides slow-mo while active)
  slowUntil: 0,    // perf-time the slow-mo window ends
  slowScale: 0.35, // dt multiplier during slow-mo
};

const HITSTOP_SCALE = 0.04; // near-freeze (not a hard 0, so anims/poses don't visually lock)

// Freeze threats for a beat on impact. Stacks by taking the later end-time so rapid hits keep the pause alive.
export function triggerHitstop(sec = 0.06): void {
  combatTime.hitstopUntil = Math.max(combatTime.hitstopUntil, now() + sec);
}

// Brief slow-mo "moment" (e.g. on a clean parry).
export function triggerSlowmo(sec: number, scale = 0.35): void {
  combatTime.slowUntil = Math.max(combatTime.slowUntil, now() + Math.max(0, sec));
  combatTime.slowScale = scale;
}

// dt multiplier for threats this frame: hitstop wins, then slow-mo, else normal.
export function getCombatTimeScale(): number {
  const t = now();
  if (t < combatTime.hitstopUntil) return HITSTOP_SCALE;
  if (t < combatTime.slowUntil) return combatTime.slowScale;
  return 1;
}
