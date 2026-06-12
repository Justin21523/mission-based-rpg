import type { Vec3 } from './modelLibrary';

// Kit — authored GLB set-pieces per area (empty by default; the yokai game shipped hand-authored
// scenery here). In the kit you place models via Edit Mode (stored as sceneEdit "added" pieces).
export interface SceneSetPiece { assetId: string; position: Vec3; scale?: number; rotationY?: number; }

export const SCENE_SET_PIECES: Record<string, SceneSetPiece[]> = {
  // 室內機庫 HQ Hangar — the small interior the game opens in (onboarding). Built entirely from POLI's OWN
  // interior GLBs in public/models/interiors/. Everything here is a normal set-piece: movable / rotatable /
  // scalable with the Edit-Mode gizmo (F1), so the layout can be tuned without code. The player spawns near
  // the door (z≈6, facing the command center) and drives the chosen vehicle to the launch bay.
  // Decor only (non-collidable) — the bounded primitive room (HangarRoom) is the reliable readable shell; these
  // sit against the walls. Conservative scales; fine-tune with the F1 gizmo. Command center on the back wall,
  // garage door on the exit wall, the vehicle platform near the pad, lobby tucked in a corner.
  area_hq_interior: [
    { assetId: 'interiors/rescue command center 3d model', position: [0, 0, -11.5], rotationY: 0, scale: 0.6 },
    { assetId: 'interiors/stylized vehicle platform 3d model', position: [0, 0, -1], rotationY: 0, scale: 0.7 },
    { assetId: 'interiors/rescue garage door 3d model', position: [0, 0, 12], rotationY: 0, scale: 0.8 },
    { assetId: 'interiors/lobby interior 3d model', position: [-9.5, 0, 9], rotationY: 0, scale: 0.5 },
  ],
};
export const SCENE_SPREAD = 0;
export function spreadOutward(position: Vec3): Vec3 { return position; }
