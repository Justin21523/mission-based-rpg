import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { usePlayerStore } from '../../stores/playerStore';
import { useFlightModeStore } from '../../stores/flightModeStore';
import { PAD_POS, PAD_RADIUS, useHangarPadStore } from './hangarPad';

// Non-visual hangar controller: each frame, flag whether the player's vehicle is parked on the launch pad (the
// HUD + launch button react to it); pressing Enter while on the pad dispatches (→ the in-room lift).
export const HangarDispatchController = () => {
  useFrame(() => {
    const p = usePlayerStore.getState().position;
    let on = false;
    if (p) {
      const dx = p.x - PAD_POS[0];
      const dz = p.z - PAD_POS[2];
      on = dx * dx + dz * dz <= PAD_RADIUS * PAD_RADIUS;
    }
    useHangarPadStore.getState().setOnPad(on);
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'Enter' && !e.repeat && useHangarPadStore.getState().onPad && useFlightModeStore.getState().phase === 'hangar') {
        useFlightModeStore.getState().to('dispatch');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); useHangarPadStore.getState().setOnPad(false); };
  }, []);

  return null;
};
