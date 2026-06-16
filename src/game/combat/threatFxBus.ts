// Combat game-feel — a light hit-FX event queue (no React, drained each frame), mirroring
// yokaiCombatStore.drainKills. threatStore pushes an event on every resolved hit / shield interaction / defeat,
// and on a player parry; ThreatFxLayer drains it to spawn pooled, billboarded floating popups + play SFX.
// Pure data + a bounded ring buffer → no per-frame allocation on the consumer side.

export type ThreatFxKind = 'damage' | 'blocked' | 'break' | 'defeat' | 'parry' | 'heal' | 'phase';

export interface ThreatFxEvent {
  kind: ThreatFxKind;
  x: number; y: number; z: number;
  amount?: number;  // integrity removed (for 'damage') / restored (for 'heal')
  label?: string;   // override text (e.g. 'PHASE 2' for 'phase')
}

const CAP = 32; // drop oldest beyond this (a hit spree never needs more on screen)
const queue: ThreatFxEvent[] = [];

export function pushThreatFx(ev: ThreatFxEvent): void {
  queue.push(ev);
  if (queue.length > CAP) queue.splice(0, queue.length - CAP);
}

// Move all pending events into `out` (reused array, cleared first) and return the count. Empties the queue.
export function drainThreatFx(out: ThreatFxEvent[]): number {
  const n = queue.length;
  out.length = 0;
  for (let i = 0; i < n; i++) out.push(queue[i]);
  queue.length = 0;
  return n;
}
