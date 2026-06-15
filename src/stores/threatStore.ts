import { create } from 'zustand';
import type { DamageRequest } from '../game/combat/applySuperDamage';
import type { ThreatEntity } from '../types/threat';
import { useBoostStore } from './boostStore';

// Combat-depth slice — runtime state for live ThreatEntities (REFACTOR of yokaiCombatStore, minus the
// activity/exp/coin coupling). Per-entity mutable data (position, hp) lives in a module array updated in
// useFrame; the store carries a `version` bumped when the SET changes so the layer re-renders the mesh list.
// Super attacks call `damage()` (registered as the super-damage sink by ThreatLayer).

export const liveThreats: ThreatEntity[] = [];

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;

interface ThreatCombatState {
  version: number;
  active: number;          // count of alive threats (for win detection)
  spawn: (t: ThreatEntity) => void;
  clear: () => void;
  removeDead: () => void;
  recount: () => void;
  damage: (req: DamageRequest) => void;
}

function aliveCount(): number { return liveThreats.reduce((n, t) => n + (t.dyingAt ? 0 : 1), 0); }

// Apply integrity damage to one threat. Shielded threats take none until `exposed` (set by a 'break' hit).
// A neutralized threat poofs and rewards energy.
function applyHit(t: ThreatEntity, damage: number): void {
  if (t.dyingAt) return;
  if (t.shielded && !t.exposed) return;       // shield holds — only a 'break' hit gets through (handled below)
  t.hp -= Math.max(1, damage - t.defense);
  useBoostStore.getState().gainEnergy(6);     // landing a hit builds energy
  if (t.hp <= 0) { t.dyingAt = now(); useBoostStore.getState().gainEnergy(24); } // neutralized bonus
}

export const useThreatCombatStore = create<ThreatCombatState>((set, get) => ({
  version: 0,
  active: 0,
  spawn: (t) => { liveThreats.push(t); set({ version: get().version + 1, active: aliveCount() }); },
  clear: () => { liveThreats.length = 0; set({ version: get().version + 1, active: 0 }); },
  removeDead: () => {
    const t = now();
    let changed = false;
    for (let i = liveThreats.length - 1; i >= 0; i--) {
      if (liveThreats[i].dyingAt && t - liveThreats[i].dyingAt > 0.4) { liveThreats.splice(i, 1); changed = true; }
    }
    if (changed) set({ version: get().version + 1, active: aliveCount() });
  },
  recount: () => set({ active: aliveCount() }),
  damage: (req) => {
    const facing = req.kind === 'beam' || req.kind === 'bolt' || req.kind === 'dash' || req.kind === 'boomerang' || req.kind === 'break';
    const halfWidth = 2.2;
    for (const t of liveThreats) {
      if (t.dyingAt) continue;
      const dx = t.x - req.x, dz = t.z - req.z;
      let hit: boolean;
      if (facing) {
        const along = dx * req.dirX + dz * req.dirZ;
        const perp = Math.abs(dx * req.dirZ - dz * req.dirX);
        hit = along > -1 && along < req.range && perp < halfWidth;
      } else {
        hit = dx * dx + dz * dz < req.radius * req.radius;
      }
      if (!hit) continue;
      // 'break' kind strips a shield (exposes the core) instead of dealing integrity damage.
      if (req.kind === 'break') {
        if (t.shielded && !t.exposed) { t.exposed = true; useBoostStore.getState().gainEnergy(8); continue; }
      }
      applyHit(t, req.damage);
    }
    get().recount();
  },
}));
