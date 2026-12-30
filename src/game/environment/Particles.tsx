/** One instanced mesh of confetti cubes, burst around the player on wins and losses. */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Object3D, type InstancedMesh } from 'three';
import { useGame } from '../../store/gameStore';
import { world } from '../world';

const COUNT = 48;
const GOOD = ['#ffd166', '#80ed99', '#4cc9f0', '#f72585', '#ffffff'];
const BAD = ['#ff1133', '#7a0019', '#333333', '#ff6b35', '#555555'];

export function Particles() {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const bits = useMemo(() => Array.from({ length: COUNT }, () => ({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0 })), []);
  const seen = useRef(0);

  useEffect(() => {
    // create the per-instance colour buffer before the first frame is drawn
    for (let i = 0; i < COUNT; i++) mesh.current!.setColorAt(i, new Color('#fff'));
  }, []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const { burst } = useGame.getState();
    const m = mesh.current!;
    if (burst && burst.uid !== seen.current) {
      seen.current = burst.uid;
      const palette = burst.kind === 'good' ? GOOD : BAD;
      const color = new Color();
      bits.forEach((b, i) => {
        const a = Math.random() * Math.PI * 2;
        const r = 0.5 + Math.random() * 2;
        Object.assign(b, { x: world.player.x, y: 1.6, z: world.player.z, vx: Math.cos(a) * r, vz: Math.sin(a) * r, vy: 2 + Math.random() * 3.5, life: 1.2 });
        m.setColorAt(i, color.set(palette[i % palette.length]));
      });
      m.instanceColor!.needsUpdate = true;
    }
    let alive = false;
    bits.forEach((b, i) => {
      if (b.life > 0) {
        alive = true;
        b.life -= dt;
        b.vy -= 9 * dt;
        b.x += b.vx * dt;
        b.y = Math.max(0.05, b.y + b.vy * dt);
        b.z += b.vz * dt;
      }
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(b.life * 9, b.life * 7, 0);
      dummy.scale.setScalar(Math.max(0, Math.min(1, b.life * 2)));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.visible = alive;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} frustumCulled={false} visible={false}>
      <boxGeometry args={[0.11, 0.11, 0.03]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}
