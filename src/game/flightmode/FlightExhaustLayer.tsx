import { useCallback, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Vector3, type Mesh, type MeshBasicMaterial } from 'three';
import { flightCraftHandle } from './flightCraftHandle';

// Pooled additive exhaust trail streamed behind the launch craft (reads flightCraftHandle — no store reads, no
// per-frame allocation). Stronger during the launch sprint (speedNorm high). Gives the lift/launch/fly-around
// a thruster feel without any postprocessing (POLI has no Bloom).
const POOL = 26;
const SPAWN_INTERVAL = 0.025;
const LIFE = 0.6;
const BASE_OPACITY = 0.7;

interface Puff { t: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; }

const _fwd = new Vector3();

export const FlightExhaustLayer = ({ color = '#bfe9ff' }: { color?: string }) => {
  const meshes = useRef<(Mesh | null)[]>(Array.from({ length: POOL }, () => null));
  const mats = useRef<(MeshBasicMaterial | null)[]>(Array.from({ length: POOL }, () => null));
  const puffs = useRef<Puff[]>(Array.from({ length: POOL }, () => ({ t: -99, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 })));
  const head = useRef(0);
  const lastSpawn = useRef(0);

  const setMesh = useCallback((i: number, el: Mesh | null) => { meshes.current[i] = el; }, []);
  const setMat = useCallback((i: number, m: MeshBasicMaterial | null) => { mats.current[i] = m; }, []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const now = performance.now() / 1000;
    const intensity = flightCraftHandle.speedNorm;

    if (intensity > 0.05 && now - lastSpawn.current >= SPAWN_INTERVAL) {
      lastSpawn.current = now;
      // World-space forward = craft local +Z through its quaternion; emit just behind it.
      _fwd.set(0, 0, 1).applyQuaternion(flightCraftHandle.quat).normalize();
      const p = flightCraftHandle.pos;
      const puff = puffs.current[head.current % POOL];
      puff.t = now;
      puff.x = p.x - _fwd.x * 1.0 + (Math.random() - 0.5) * 0.3;
      puff.y = p.y - _fwd.y * 1.0 + (Math.random() - 0.5) * 0.3;
      puff.z = p.z - _fwd.z * 1.0 + (Math.random() - 0.5) * 0.3;
      const back = 4 + intensity * 10;
      puff.vx = -_fwd.x * back + (Math.random() - 0.5) * 1.2;
      puff.vy = -_fwd.y * back + (Math.random() - 0.5) * 1.2;
      puff.vz = -_fwd.z * back + (Math.random() - 0.5) * 1.2;
      head.current += 1;
    }

    for (let i = 0; i < POOL; i += 1) {
      const mesh = meshes.current[i];
      const puff = puffs.current[i];
      if (!mesh) continue;
      const age = now - puff.t;
      if (age < 0 || age > LIFE) { mesh.visible = false; continue; }
      const k = 1 - age / LIFE;
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.z += puff.vz * dt;
      mesh.visible = true;
      mesh.position.set(puff.x, puff.y, puff.z);
      mesh.scale.setScalar(0.3 + 0.7 * (1 - k));
      const mat = mats.current[i];
      if (mat) mat.opacity = BASE_OPACITY * k;
    }
  });

  return (
    <>
      {Array.from({ length: POOL }).map((_, i) => (
        <mesh key={i} ref={(el) => setMesh(i, el)} visible={false}>
          <sphereGeometry args={[0.5, 8, 8]} />
          <meshBasicMaterial
            ref={(el) => setMat(i, el as MeshBasicMaterial | null)}
            color={color}
            transparent
            opacity={0}
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </mesh>
      ))}
    </>
  );
};
