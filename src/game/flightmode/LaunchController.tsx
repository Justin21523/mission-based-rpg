import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Object3D, Vector3 } from 'three';
import { useFlightModeStore } from '../../stores/flightModeStore';
import { usePlayerStore } from '../../stores/playerStore';
import { useUiStore } from '../../stores/uiStore';
import { getPath } from '../../stores/editorPathStore';
import { getCurve, samplePos, sampleTangent } from '../path/pathCurve';
import { flightCraftHandle } from './flightCraftHandle';
import {
  LIFT_Y0, LIFT_Y1, LIFT_SEC, TUNNEL_LEN, SPRINT_SEC, FLY_CRUISE_SPEED, FLY_AROUND_PATH, FLY_AROUND_PATH_ID,
} from '../../data/flightmode/launchRoute';

// Pure-integration launch sim (no Rapier): lift rise → tunnel sprint → auto-follow the base fly-around route.
// Writes flightCraftHandle (craft visual + exhaust read it) and playerStore.position (FollowCamera follows it).
// The fly-around never ends on its own — the player exits via FlightHud's "Enter town".
const _dummy = new Object3D();
const _pos = new Vector3();
const _tan = new Vector3();
const _target = new Vector3();
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, t);

export const LaunchController = () => {
  const keys = useRef<Record<string, boolean>>({});
  const launchT = useRef(0);
  const pathU = useRef(0);
  const prevPhase = useRef('');

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      keys.current[e.code] = true;
    };
    const up = (e: KeyboardEvent) => { keys.current[e.code] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      keys.current = {};
    };
  }, []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const phase = useFlightModeStore.getState().phase;
    // The fly-around route is a live editable POLI path (PATH_SEED → editorPathStore); fall back to the seed
    // constant if the store hasn't merged it yet. Dragging its nodes in Edit Mode rebuilds the curve live.
    const routeDef = getPath(FLY_AROUND_PATH_ID) ?? FLY_AROUND_PATH;

    // Edit Mode: suspend the sim so the user can orbit + drag the route nodes; park the craft on the route
    // start as a visual reference. FollowCamera uses OrbitControls here, so we don't touch the player/camera.
    if (useUiStore.getState().editMode) {
      const cc = getCurve(routeDef);
      if (cc) { samplePos(cc.curve, 0, _pos); flightCraftHandle.pos.copy(_pos); }
      flightCraftHandle.speedNorm = 0;
      return;
    }

    // phase edges
    if (phase !== prevPhase.current) {
      if (phase === 'launch') launchT.current = 0;
      if (phase === 'flyaround') pathU.current = 0;
      prevPhase.current = phase;
    }

    let fx = 0, fy = 0, fz = -1; // forward direction for orientation (default: into the tunnel, −z)

    if (phase === 'launch') {
      launchT.current += dt;
      if (launchT.current <= LIFT_SEC) {
        // Lift: rise on the platform.
        const k = launchT.current / LIFT_SEC;
        _pos.set(0, lerp(LIFT_Y0, LIFT_Y1, k), 0);
        flightCraftHandle.speedNorm = 0.15 * k;
      } else {
        // Sprint: accelerate along −z through the tunnel; pop out at the far end.
        const st = launchT.current - LIFT_SEC;
        const k = clamp(st / SPRINT_SEC, 0, 1);
        const ease = k * k;
        _pos.set(0, LIFT_Y1, -TUNNEL_LEN * ease);
        flightCraftHandle.speedNorm = k;
        if (k >= 1) useFlightModeStore.getState().to('flyaround');
      }
    } else if (phase === 'flyaround') {
      const cc = getCurve(routeDef);
      if (cc) {
        const kk = keys.current;
        const fwdIn = kk['KeyW'] ? 1 : kk['KeyS'] ? -0.5 : 0.25; // hold W to cruise; idle drifts slowly
        const speed = FLY_CRUISE_SPEED * (kk['KeyW'] ? 1.3 : 1);
        let u = pathU.current + (fwdIn * speed * dt) / Math.max(1, cc.length);
        u = ((u % 1) + 1) % 1; // closed loop
        pathU.current = u;
        samplePos(cc.curve, u, _pos);
        sampleTangent(cc.curve, u, _tan);
        if (_tan.lengthSq() > 1e-6) { _tan.normalize(); fx = _tan.x; fy = _tan.y; fz = _tan.z; }
        flightCraftHandle.speedNorm = kk['KeyW'] ? 0.9 : 0.4;
      }
    }

    // commit position + orientation (craft +Z faces forward, matching the player model's yaw correction)
    flightCraftHandle.pos.copy(_pos);
    _dummy.position.copy(_pos);
    _dummy.up.set(0, 1, 0);
    _target.set(_pos.x + fx, _pos.y + fy, _pos.z + fz);
    _dummy.lookAt(_target);
    flightCraftHandle.quat.copy(_dummy.quaternion);
    usePlayerStore.getState().setPosition({ x: _pos.x, y: _pos.y, z: _pos.z });
  });

  return null;
};
