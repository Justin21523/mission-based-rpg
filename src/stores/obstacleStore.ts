import { create } from 'zustand';
import type { DamageRequest } from '../game/combat/applySuperDamage';
import type { ObstacleDef, ObstacleWeakness } from '../types/obstacle';
import { useBoostStore } from './boostStore';

// Advanced phase — runtime live obstacles. Independent of the skirmish/threat system (its own array + its own
// damage sink, enabled by the multi-sink applySuperDamage). Obstacles never move or attack; "clearing" one is
// reducing its integrity to 0 (a 'break' attack must expose a shielded obstacle first).
export interface LiveObstacle {
  id: string;
  x: number; y: number; z: number;
  maxHp: number; hp: number;
  defense: number;
  shielded: boolean; exposed: boolean;
  weakness: ObstacleWeakness;
  color: string;
  dyingAt: number; // 0 = intact; else perf-time the clear poof started
}

export const liveObstacles: LiveObstacle[] = [];
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;

interface ObstacleState {
  version: number;
  spawnFromDefs: (defs: ObstacleDef[]) => void;
  clear: () => void;
  removeDead: () => void;
  damage: (req: DamageRequest) => void;
}

export const useObstacleStore = create<ObstacleState>((set, get) => ({
  version: 0,
  spawnFromDefs: (defs) => {
    liveObstacles.length = 0;
    for (const d of defs) {
      liveObstacles.push({
        id: d.id, x: d.position[0], y: d.position[1], z: d.position[2],
        maxHp: d.hp, hp: d.hp, defense: d.defense, shielded: d.shielded, exposed: false,
        weakness: d.weakness, color: d.color, dyingAt: 0,
      });
    }
    set({ version: get().version + 1 });
  },
  clear: () => { liveObstacles.length = 0; set({ version: get().version + 1 }); },
  removeDead: () => {
    const t = now();
    let changed = false;
    for (let i = liveObstacles.length - 1; i >= 0; i--) {
      if (liveObstacles[i].dyingAt && t - liveObstacles[i].dyingAt > 0.4) { liveObstacles.splice(i, 1); changed = true; }
    }
    if (changed) set({ version: get().version + 1 });
  },
  damage: (req) => {
    const facing = req.kind === 'beam' || req.kind === 'bolt' || req.kind === 'dash' || req.kind === 'boomerang' || req.kind === 'break';
    const halfWidth = 2.2;
    for (const o of liveObstacles) {
      if (o.dyingAt) continue;
      const dx = o.x - req.x, dz = o.z - req.z;
      let hit: boolean;
      if (facing) {
        const along = dx * req.dirX + dz * req.dirZ;
        const perp = Math.abs(dx * req.dirZ - dz * req.dirX);
        hit = along > -1 && along < req.range && perp < halfWidth;
      } else {
        hit = dx * dx + dz * dz < req.radius * req.radius;
      }
      if (!hit) continue;
      if (req.kind === 'break') {
        if (o.shielded && !o.exposed) { o.exposed = true; useBoostStore.getState().gainEnergy(8); continue; }
      }
      if (o.shielded && !o.exposed) continue; // shield holds against non-break hits
      o.hp -= Math.max(1, req.damage - o.defense);
      useBoostStore.getState().gainEnergy(6);
      if (o.hp <= 0) { o.dyingAt = now(); useBoostStore.getState().gainEnergy(16); }
    }
  },
}));
