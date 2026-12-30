import type { Box, Vec2 } from '../physics/collision';

export type StationId = 'desk' | 'coffee' | 'server' | 'meeting' | 'hr' | 'board';

export interface Station {
  id: StationId;
  label: string;
  icon: string;
  /** Where the player must stand. */
  spot: Vec2;
  /** Direction the player faces while using it. */
  face: number;
  color: string;
}

export const STATIONS: Record<StationId, Station> = {
  desk: { id: 'desk', label: 'Your Computer', icon: '💻', spot: { x: -3.5, z: 2.5 }, face: Math.PI, color: '#4cc9f0' },
  coffee: { id: 'coffee', label: 'Coffee Machine', icon: '☕', spot: { x: -0.4, z: -6 }, face: Math.PI, color: '#ffb703' },
  server: { id: 'server', label: 'Server Rack', icon: '🖥️', spot: { x: 7.4, z: -5.2 }, face: Math.PI, color: '#80ed99' },
  meeting: { id: 'meeting', label: 'Meeting Table', icon: '🗣️', spot: { x: -7, z: -3.2 }, face: Math.PI, color: '#c77dff' },
  hr: { id: 'hr', label: 'HR Desk', icon: '📋', spot: { x: 7, z: 2.9 }, face: 0, color: '#ff70a6' },
  board: { id: 'board', label: 'Sprint Board', icon: '📌', spot: { x: 2.6, z: -6.9 }, face: Math.PI, color: '#f4845f' },
};

export const SPAWN: Vec2 = { x: 0, z: 6.5 };
export const MANAGER_HOME: Vec2 = { x: -8.6, z: 4.4 };

export const DESKS: { x: number; z: number; mine?: boolean; coworker?: string; turned?: boolean }[] = [
  { x: -3.5, z: 1.5, mine: true },
  { x: -0.5, z: 1.5, coworker: '#f72585' },
  { x: 2.5, z: 1.5 },
  { x: -3.5, z: -1.9, coworker: '#06d6a0' },
  { x: -0.5, z: -1.9 },
  { x: 2.5, z: -1.9, coworker: '#ffd166' },
];

export const POWERUP_SPOTS: Vec2[] = [
  { x: 0, z: 4 }, { x: -6, z: 0.5 }, { x: 5, z: 0 }, { x: 1, z: -4 }, { x: -2.5, z: -4.8 },
  { x: 4, z: 5.5 }, { x: -5, z: 5.5 }, { x: 9, z: 0.5 }, { x: -9.5, z: 0 }, { x: 9, z: -4 },
];

/** Solid furniture and walls. Wall boxes match the meshes built in Office.tsx. */
export const OBSTACLES: Box[] = [
  ...DESKS.map((d) => ({ x: d.x, z: d.z, w: 2, d: 0.9 })),
  // meeting room glass (door gap on the south side)
  { x: -9.8, z: -2.2, w: 2.4, d: 0.2 },
  { x: -5.3, z: -2.2, w: 1.8, d: 0.2 },
  { x: -4.4, z: -5.1, w: 0.2, d: 5.8 },
  { x: -7.6, z: -5.2, w: 3.4, d: 1.6 }, // table
  // server room
  { x: 4.6, z: -5.1, w: 0.2, d: 5.8 },
  { x: 5.5, z: -2.2, w: 1.8, d: 0.2 },
  { x: 10, z: -2.2, w: 2, d: 0.2 },
  { x: 6, z: -6.6, w: 1.1, d: 1 }, { x: 7.4, z: -6.6, w: 1.1, d: 1 }, { x: 8.8, z: -6.6, w: 1.1, d: 1 },
  { x: 10.3, z: -4.5, w: 1, d: 1.1 },
  // coffee counter
  { x: -0.4, z: -7.3, w: 3.2, d: 0.9 },
  // HR desk
  { x: 7, z: 4.1, w: 2.4, d: 1 },
  // manager desk
  { x: -8.6, z: 5.6, w: 2.2, d: 0.9 },
  // sofa and plants
  { x: 9.9, z: 6.2, w: 1.2, d: 2.6 },
  { x: -10.4, z: 7.4, w: 0.8, d: 0.8 }, { x: 10.4, z: 1.5, w: 0.8, d: 0.8 }, { x: 3.9, z: -7.4, w: 0.7, d: 0.7 }, { x: -3.6, z: -7.4, w: 0.7, d: 0.7 },
];

export const PLAYER_RADIUS = 0.32;
