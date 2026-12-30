import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { Humanoid, type Pose } from './Humanoid';
import { inputVector } from './input';
import { CHARACTERS } from './characters';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settingsStore';
import { moveWithCollision } from '../physics/collision';
import { OBSTACLES, PLAYER_RADIUS } from '../environment/layout';
import { world } from '../world';

/** Turn toward an angle along the shortest arc. */
export function turn(from: number, to: number, k: number) {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k);
}

interface Props {
  /** True when movement input should be ignored (menus, mini-games, pause). */
  frozen: () => boolean;
  /** Overrides the walk/idle pose when the game wants a reaction. */
  mood: () => Pose | null;
}

export function Player({ frozen, mood }: Props) {
  const group = useRef<Group>(null);
  const running = useGame((s) => s.screen !== 'start');
  const current = useGame((s) => s.character);
  const chosen = useSettings((s) => s.character);
  // on the menu, show whoever is selected
  const def = CHARACTERS[running ? current : chosen];

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1); // same clamp as the game clock
    const p = world.player;
    const v = frozen() ? { x: 0, y: 0 } : inputVector();
    p.moving = Math.hypot(v.x, v.y) > 0.08;
    if (p.moving) {
      const yaw = world.camera.yaw;
      const dx = v.x * Math.cos(yaw) + v.y * Math.sin(yaw);
      const dz = -v.x * Math.sin(yaw) + v.y * Math.cos(yaw);
      moveWithCollision(p, dx * def.moveSpeed * dt, dz * def.moveSpeed * dt, PLAYER_RADIUS, OBSTACLES);
      p.heading = turn(p.heading, Math.atan2(dx, dz), dt * 14);
    }
    group.current!.position.set(p.x, 0, p.z);
    group.current!.rotation.y = p.heading;
  });

  return (
    <group ref={group}>
      <Humanoid key={def.id} {...def.look} pose={() => mood() ?? (world.player.moving ? 'walk' : 'idle')} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.45, 0.55, 24]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
      </mesh>
    </group>
  );
}
