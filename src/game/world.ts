/**
 * Per-frame mutable state (positions, camera yaw). Kept outside React/zustand so
 * 60fps updates never trigger re-renders.
 */
import { MANAGER_HOME, SPAWN } from './environment/layout';

export const world = {
  player: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI, moving: false },
  manager: { x: MANAGER_HOME.x, z: MANAGER_HOME.z, heading: Math.PI, moving: false },
  camera: { yaw: 0, zoom: 1 },
};

export function resetWorld() {
  Object.assign(world.player, { x: SPAWN.x, z: SPAWN.z, heading: Math.PI, moving: false });
  Object.assign(world.manager, { x: MANAGER_HOME.x, z: MANAGER_HOME.z, heading: Math.PI, moving: false });
  world.camera.yaw = 0;
  world.camera.zoom = 1;
}
