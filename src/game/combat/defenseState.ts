// Combat-depth slice — player defense state (module-level, like playerHitBus: no React, read each frame).
// Parry = a brief timing window opened by a Z-tap; block = hold Z (softens hits, no window); dodge = X, opens
// i-frames (a short hop). An incoming threat hit calls resolveIncomingHit() to decide the outcome. NO player
// health anywhere — defense only changes knockback/energy, never "damage". Timing windows are Edit-Mode-tunable
// (⚔ Combat → Defense, via editorDefenseStore).
import { getDefenseConfig } from '../../stores/editorDefenseStore';

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;

export const defense = {
  parryUntil: 0,        // perf-time the parry window closes
  blocking: false,      // Z held
  dodgeUntil: 0,        // perf-time the dodge i-frames end
  counterUntil: 0,      // perf-time a parry-counter window closes (read by attack code later)
};

export function startParry(): void { defense.parryUntil = now() + getDefenseConfig().parryWindowSec; }
export function setBlocking(b: boolean): void { defense.blocking = b; }
export function startDodge(): void { defense.dodgeUntil = now() + getDefenseConfig().dodgeIFramesSec; }

export function isParrying(): boolean { return now() < defense.parryUntil; }
export function isDodging(): boolean { return now() < defense.dodgeUntil; }
export function inCounterWindow(): boolean { return now() < defense.counterUntil; }

export type HitOutcome = 'parried' | 'blocked' | 'dodged' | 'hit';

// Resolve one incoming threat hit against the current defense state. A successful parry consumes the window and
// opens a short counter window; a dodge negates while i-frames are up; a held block softens (handled by caller).
export function resolveIncomingHit(): HitOutcome {
  const t = now();
  if (t < defense.dodgeUntil) return 'dodged';
  if (t < defense.parryUntil) { defense.parryUntil = 0; defense.counterUntil = t + getDefenseConfig().counterWindowSec; return 'parried'; }
  if (defense.blocking) return 'blocked';
  return 'hit';
}
