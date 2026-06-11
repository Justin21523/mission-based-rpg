import type { Vec3 } from './modelLibrary';

// Kit — authored GLB set-pieces per area (empty by default; the yokai game shipped hand-authored
// scenery here). In the kit you place models via Edit Mode (stored as sceneEdit "added" pieces).
export interface SceneSetPiece { assetId: string; position: Vec3; scale?: number; rotationY?: number; }

export const SCENE_SET_PIECES: Record<string, SceneSetPiece[]> = {
  // 室內機庫 HQ Hangar — the small interior the game opens in (onboarding). Built entirely from POLI's OWN
  // interior GLBs in public/models/interiors/. Everything here is a normal set-piece: movable / rotatable /
  // scalable with the Edit-Mode gizmo (F1), so the layout can be tuned without code. The player spawns near
  // the door (z≈6, facing the command center) and drives the chosen vehicle to the launch bay.
  area_hq_interior: [
    { assetId: 'interiors/rescue command center 3d model', position: [0, 0, -8], rotationY: 0, scale: 1 },
    { assetId: 'interiors/stylized vehicle platform 3d model', position: [0, 0, -1], rotationY: 0, scale: 1 },
    { assetId: 'interiors/rescue garage door 3d model', position: [0, 0, 11], rotationY: 0, scale: 1 },
    { assetId: 'interiors/lobby interior 3d model', position: [9, 0, 2], rotationY: -1.5708, scale: 1 },
  ],
};
export const SCENE_SPREAD = 0;
export function spreadOutward(position: Vec3): Vec3 { return position; }
