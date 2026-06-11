import { create } from 'zustand';

// Runtime flag for the staged in-world transformation showcase (triggered by G). Read by the Scene (mounts the
// TransformationHost), the Player (suspends control + hides the live mesh), and FollowCamera (yields the camera
// to the cinematic controller while active). Not persisted — purely a per-run runtime flag.
export type TxMode = 'full' | 'interactive' | 'quick';

interface TransformShowState {
  active: boolean;
  mode: TxMode;
  start: (mode?: TxMode) => void;
  finish: () => void;
}

export const useTransformShowStore = create<TransformShowState>((set) => ({
  active: false,
  mode: 'full',
  start: (mode = 'full') => set({ active: true, mode }),
  finish: () => set({ active: false }),
}));
