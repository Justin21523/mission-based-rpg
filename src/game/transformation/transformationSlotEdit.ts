import { asScaleNum, type BaseTransform, type EditOverride } from '../edit/sceneEditMerge';
import { transformModelSlotKey } from './transformPartKey';
import { MODEL_SLOTS, type ModelSlot, type TransformationDefinition, type TransformationTransformOffset } from '../../types/game/transformation';

// Pure edit-merge helpers for the gizmo-draggable model SLOTS (plane/robot) of a transformation. The slot's
// authored offset (def.modelSlotOffsets[slot], rotation in DEGREES) ⊕ a sceneEditStore gizmo override (rotation
// in RADIANS) → the live placement; baking writes it back into the def so Play honours the drag.
const RAD2DEG = 180 / Math.PI;
const DEG2RAD = Math.PI / 180;
export const DEFAULT_OFFSET: TransformationTransformOffset = { position: [0, 0, 0], rotation: [0, 0, 0], scale: 1 };

export function offsetForSlot(def: TransformationDefinition, slot: ModelSlot): TransformationTransformOffset {
  return def.modelSlotOffsets?.[slot] ?? DEFAULT_OFFSET;
}

// BaseTransform for EditableObject — its rotation is RADIANS, the authored offset is DEGREES.
export function offsetBase(o: TransformationTransformOffset): BaseTransform {
  return { position: o.position, rotation: [o.rotation[0] * DEG2RAD, o.rotation[1] * DEG2RAD, o.rotation[2] * DEG2RAD], scale: o.scale };
}

// authored base (deg) ⊕ override (rad) → offset (deg).
export function liveOffset(base: TransformationTransformOffset, override: EditOverride | undefined): TransformationTransformOffset {
  return {
    position: override?.position ?? base.position,
    rotation: override?.rotation ? [override.rotation[0] * RAD2DEG, override.rotation[1] * RAD2DEG, override.rotation[2] * RAD2DEG] : base.rotation,
    scale: override?.scale !== undefined ? asScaleNum(override.scale) : base.scale,
  };
}

// Bake any pending slot-gizmo overrides into a modelSlotOffsets patch + the keys to clear afterwards.
export function bakeSlots(def: TransformationDefinition, overrides: Record<string, EditOverride>): { modelSlotOffsets: Partial<Record<ModelSlot, TransformationTransformOffset>>; clearKeys: string[] } | null {
  const next: Partial<Record<ModelSlot, TransformationTransformOffset>> = { ...(def.modelSlotOffsets ?? {}) };
  const clearKeys: string[] = [];
  let any = false;
  for (const slot of MODEL_SLOTS) {
    const key = transformModelSlotKey(def.id, slot);
    const ov = overrides[key];
    if (ov && (ov.position || ov.rotation || ov.scale !== undefined)) {
      next[slot] = liveOffset(offsetForSlot(def, slot), ov);
      clearKeys.push(key);
      any = true;
    }
  }
  return any ? { modelSlotOffsets: next, clearKeys } : null;
}
