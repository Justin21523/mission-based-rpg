import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, type PerspectiveCamera } from 'three';
import { txFrame } from './transformationRuntime';

// Drives the camera from the runner's active camera shot (orbit / close-up / low-angle / top-down / side-pan
// / pull-back / finish-hero). Positions around the character at the origin by angle/distance/height, sets fov,
// adds optional shake. Smoothly restores a sane camera on unmount so the next scene's camera is unaffected.
const _pos = new Vector3();
const _look = new Vector3();
const DEG = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, t);

export const TransformationCameraController = () => {
  const { camera } = useThree();
  useEffect(() => {
    const cam = camera as PerspectiveCamera;
    return () => { cam.up.set(0, 1, 0); cam.fov = 50; cam.updateProjectionMatrix(); };
  }, [camera]);

  useFrame((state, dtRaw) => {
    const cam = state.camera as PerspectiveCamera;
    const dt = Math.min(dtRaw, 0.05);
    const k = 1 - Math.exp(-6 * dt);
    const shot = txFrame.snapshot?.activeCameraShot;
    const t = state.clock.elapsedTime;

    let distance = 7, height = 2, fov = 55, shake = 0;
    let angle = t * 0.3; // gentle default orbit when no shot is active
    const off = shot?.lookAtOffset ?? [0, 0.4, 0];
    if (shot) {
      angle = shot.angle * DEG + (shot.type === 'orbit' || shot.type === 'finish-hero-shot' ? t * 0.4 : 0);
      distance = shot.distance;
      height = shot.height;
      fov = shot.fov;
      shake = shot.shakeIntensity ?? 0;
    }

    // POLI: the transform plays IN the world at the player's spot — frame the camera around that anchor.
    const [ax, ay, az] = txFrame.anchor;
    _pos.set(ax + Math.sin(angle) * distance, ay + height, az + Math.cos(angle) * distance);
    if (shake > 0) { _pos.x += (Math.random() - 0.5) * shake; _pos.y += (Math.random() - 0.5) * shake; }
    cam.position.lerp(_pos, k);
    _look.set(ax + off[0], ay + off[1], az + off[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(_look);
    cam.fov = lerp(cam.fov, fov, k);
    cam.updateProjectionMatrix();
  });

  return null;
};
