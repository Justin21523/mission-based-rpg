import { create } from 'zustand';

// HQ Hangar launch pad — where the player drives the vehicle to dispatch. Position/size are constants here
// (gizmo-tuning can come later); the dispatch controller sets `onPad` reactively so the HUD + the launch button
// react to whether the vehicle is parked on the pad. Lift height = how far the craft rises in the room.
export const PAD_POS: [number, number, number] = [0, 0, -1]; // under the vehicle-platform GLB, mid-room
export const PAD_RADIUS = 3.2;
export const ROOM_HALF = 13; // playable half-extent of the room (walls sit here)
export const ROOM_HEIGHT = 8; // ceiling height
export const LIFT_RISE = 7; // how far the craft lifts in the room during dispatch

interface HangarPadState {
  onPad: boolean;
  setOnPad: (v: boolean) => void;
}
export const useHangarPadStore = create<HangarPadState>((set) => ({
  onPad: false,
  setOnPad: (onPad) => set((s) => (s.onPad === onPad ? s : { onPad })),
}));
