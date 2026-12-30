import { Builder } from './builder';
import { DESKS } from './layout';

const WOOD = '#c98f5a';
const DARK = '#2b2d42';
const METAL = '#8d99ae';

function chair(b: Builder, x: number, z: number, color: string, back: 1 | -1 = 1) {
  b.box(color, [0.6, 0.1, 0.6], [x, 0.48, z]);
  b.box(color, [0.6, 0.65, 0.1], [x, 0.85, z + back * 0.3]);
  b.cyl(DARK, 0.05, 0.05, 0.4, [x, 0.25, z]);
  b.cyl(DARK, 0.3, 0.32, 0.07, [x, 0.05, z]);
}

function plant(b: Builder, x: number, z: number) {
  b.cyl('#e76f51', 0.3, 0.22, 0.45, [x, 0.22, z]);
  b.blob('#2d9d5f', 0.42, [x, 0.75, z]);
  b.blob('#52b788', 0.3, [x + 0.15, 1.1, z - 0.05]);
}

/** Lit surfaces (receives light and shadows). */
export function buildSolid() {
  const b = new Builder();
  // floor and zone carpets
  b.box('#e9d8c4', [22.4, 0.2, 16.4], [0, -0.1, 0]);
  b.box('#5e548e', [6.5, 0.02, 5.8], [-7.7, 0.01, -5.1]);
  b.box('#1f4e5f', [6.3, 0.02, 5.8], [7.8, 0.01, -5.1]);
  b.box('#d9b48f', [8.4, 0.02, 5.6], [-0.5, 0.01, 0.2]);
  b.box('#f6bd60', [5, 0.02, 2.2], [-0.4, 0.015, -6.4]);
  b.box('#f7a1b5', [4.6, 0.02, 3.4], [7, 0.015, 3.8]);
  b.box('#90be6d', [4, 0.02, 3], [-8.6, 0.015, 5.2]);
  b.box('#ef476f', [2.4, 0.03, 0.8], [0, 0.02, 7.5]);
  // plank lines
  for (let z = -7; z <= 7; z += 1) b.box('#dcc7ae', [22, 0.004, 0.03], [0, 0.003, z]);

  // outer walls: tall at the back and sides, a low ledge at the front
  b.box('#3d348b', [22.4, 3, 0.3], [0, 1.5, -8.15]);
  b.box('#4a40a0', [0.3, 2.2, 16.4], [-11.15, 1.1, 0]);
  b.box('#4a40a0', [0.3, 2.2, 16.4], [11.15, 1.1, 0]);
  b.box('#3d348b', [9.7, 0.35, 0.3], [-6.35, 0.17, 8.15]);
  b.box('#3d348b', [9.7, 0.35, 0.3], [6.35, 0.17, 8.15]);
  // windows with a skyline
  for (const x of [-9.3, -6, 1.3, 9.6]) {
    b.box('#f1faee', [1.9, 1.35, 0.06], [x, 1.75, -7.98]);
    b.box('#90e0ef', [1.7, 1.15, 0.06], [x, 1.75, -7.95]);
    [0.35, 0.65, 0.45, 0.8].forEach((h, i) => b.box('#577590', [0.3, h, 0.04], [x - 0.6 + i * 0.4, 1.18 + h / 2, -7.91]));
  }

  // glass-room frames
  const frame = (w: number, d: number, x: number, z: number) => {
    b.box(METAL, [w, 0.14, d], [x, 0.07, z]);
    b.box(METAL, [w, 0.08, d], [x, 1.7, z]);
  };
  frame(2.4, 0.2, -9.8, -2.2);
  frame(1.8, 0.2, -5.3, -2.2);
  frame(0.2, 5.8, -4.4, -5.1);
  frame(0.2, 5.8, 4.6, -5.1);
  frame(1.8, 0.2, 5.5, -2.2);
  frame(2, 0.2, 10, -2.2);
  for (const [x, z] of [[-11, -2.2], [-8.6, -2.2], [-6.2, -2.2], [-4.4, -2.2], [-4.4, -5], [4.6, -2.2], [4.6, -5], [6.4, -2.2], [9, -2.2]])
    b.box(METAL, [0.12, 1.7, 0.12], [x, 0.85, z]);

  // developer desks
  for (const d of DESKS) {
    b.box(d.mine ? '#f4a261' : WOOD, [2, 0.09, 0.9], [d.x, 0.78, d.z]);
    for (const lx of [-0.9, 0.9]) b.box(DARK, [0.08, 0.75, 0.8], [d.x + lx, 0.38, d.z]);
    for (const m of [-0.45, 0.45]) {
      b.box(DARK, [0.78, 0.48, 0.06], [d.x + m, 1.21, d.z - 0.22], [0, -m * 0.35, 0]);
      b.box(DARK, [0.08, 0.16, 0.08], [d.x + m, 0.9, d.z - 0.25]);
    }
    b.box('#edf2f4', [0.7, 0.03, 0.24], [d.x, 0.84, d.z + 0.18]);
    b.box('#edf2f4', [0.12, 0.04, 0.17], [d.x + 0.55, 0.85, d.z + 0.18]);
    b.cyl(d.mine ? '#ef233c' : '#ffd166', 0.08, 0.07, 0.17, [d.x - 0.75, 0.91, d.z + 0.15]);
    chair(b, d.x, d.z + 0.9, d.mine ? '#ef476f' : '#457b9d');
  }

  // meeting room: table, chairs, whiteboard
  b.box('#f1faee', [3.4, 0.12, 1.6], [-7.6, 0.8, -5.2]);
  b.cyl(DARK, 0.25, 0.5, 0.75, [-8.6, 0.38, -5.2]);
  b.cyl(DARK, 0.25, 0.5, 0.75, [-6.6, 0.38, -5.2]);
  for (const x of [-8.6, -7.6, -6.6]) chair(b, x, -6.4, '#ff9f1c', -1);
  for (const x of [-8.8, -5.9]) chair(b, x, -4.1, '#ff9f1c');
  b.box('#222', [0.5, 0.06, 0.35], [-7.2, 0.89, -5]);
  b.box('#ffffff', [2.6, 1.3, 0.08], [-7.6, 1.6, -7.95]);
  [['#ef476f', 1.2, 0.35], ['#118ab2', 1.8, 0.05], ['#06d6a0', 0.9, -0.25]].forEach(([c, w, y]) =>
    b.box(c as string, [w as number, 0.06, 0.03], [-8, 1.6 + (y as number), -7.9]));

  // server room racks
  for (const x of [6, 7.4, 8.8]) {
    b.box('#14213d', [1.1, 2.2, 1], [x, 1.1, -6.6]);
    for (let y = 0.35; y < 2; y += 0.32) b.box('#1f2f52', [0.95, 0.22, 0.05], [x, y, -6.09]);
  }
  b.box('#14213d', [1, 1.6, 1.1], [10.3, 0.8, -4.5]);
  b.cyl('#ef233c', 0.12, 0.12, 0.5, [10.9, 1.2, -3]);

  // coffee station
  b.box('#6f4e37', [3.2, 0.9, 0.9], [-0.4, 0.45, -7.3]);
  b.box('#f1faee', [3.3, 0.08, 1], [-0.4, 0.94, -7.3]);
  b.box('#e63946', [0.9, 0.85, 0.6], [-0.4, 1.4, -7.4]);
  b.box(DARK, [0.7, 0.3, 0.1], [-0.4, 1.3, -7.08]);
  b.cyl('#fff', 0.09, 0.07, 0.18, [-0.4, 1.07, -6.98]);
  for (const x of [0.4, 0.65, 0.9]) b.cyl('#ffd166', 0.09, 0.07, 0.16, [x, 1.06, -7.2]);
  b.cyl('#caf0f8', 0.22, 0.22, 0.5, [-1.6, 1.24, -7.35]);

  // sprint board
  b.box('#f1faee', [2, 1.4, 0.08], [2.6, 1.55, -7.95]);
  const notes = ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0'];
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3 - c; r++)
    b.box(notes[(c + r) % 4], [0.38, 0.28, 0.03], [2 + c * 0.6, 1.95 - r * 0.38, -7.89]);

  // HR desk
  b.box('#b5838d', [2.4, 0.9, 1], [7, 0.45, 4.1]);
  b.box('#ffcdb2', [2.5, 0.08, 1.1], [7, 0.94, 4.1]);
  for (let i = 0; i < 4; i++) b.box('#fff', [0.45, 0.05, 0.32], [6.3, 1.01 + i * 0.055, 4.1], [0, i * 0.12, 0]);
  b.box(DARK, [0.7, 0.45, 0.06], [7.5, 1.3, 4.2]);
  chair(b, 7, 5.3, '#9d4edd');

  // manager desk
  b.box('#7f4f24', [2.2, 0.1, 0.9], [-8.6, 0.82, 5.6]);
  b.box('#6c3f1c', [2.1, 0.75, 0.1], [-8.6, 0.4, 5.25]);
  b.box(DARK, [0.8, 0.5, 0.06], [-8.6, 1.25, 5.8]);
  b.box('#ffd700', [0.5, 0.12, 0.12], [-9.3, 0.93, 5.3]);

  // lounge and greenery
  b.box('#118ab2', [1.2, 0.45, 2.6], [9.9, 0.25, 6.2]);
  b.box('#0b7a9f', [0.3, 0.7, 2.6], [10.4, 0.7, 6.2]);
  b.box('#ffd166', [0.7, 0.18, 0.7], [9.8, 0.57, 5.5]);
  plant(b, -10.4, 7.4);
  plant(b, 10.4, 1.5);
  plant(b, 3.9, -7.4);
  plant(b, -3.6, -7.4);
  return b.build();
}

/** Unlit surfaces that look like they glow: screens, neon strips, LEDs. */
export function buildGlow() {
  const b = new Builder();
  for (const d of DESKS) for (const m of [-0.45, 0.45]) {
    b.box(m < 0 ? '#1b2a41' : '#112d32', [0.7, 0.4, 0.02], [d.x + m, 1.21, d.z - 0.18], [0, -m * 0.35, 0]);
    const colors = ['#4cc9f0', '#80ed99', '#f72585', '#ffd166'];
    for (let i = 0; i < 4; i++)
      b.box(colors[(i + (m > 0 ? 1 : 0)) % 4], [0.18 + ((i * 7) % 4) * 0.09, 0.03, 0.005], [d.x + m - 0.1, 1.34 - i * 0.085, d.z - 0.15], [0, -m * 0.35, 0]);
  }
  // neon trims
  b.box('#f72585', [22, 0.07, 0.05], [0, 2.85, -7.97]);
  b.box('#4cc9f0', [0.05, 0.07, 16], [-10.98, 2.05, 0]);
  b.box('#4cc9f0', [0.05, 0.07, 16], [10.98, 2.05, 0]);
  b.box('#c77dff', [0.06, 0.05, 5.8], [-4.4, 1.77, -5.1]);
  b.box('#80ed99', [0.06, 0.05, 5.8], [4.6, 1.77, -5.1]);
  for (let i = 0; i < 4; i++) b.box('#ffffff', [0.03, 0.03, 0.02], [6.9 + i * 0.1, 0.1, -6]);
  b.box('#4cc9f0', [0.6, 0.35, 0.02], [7.5, 1.3, 4.16]);
  return b.build();
}

export const GLASS_PANES: { size: [number, number, number]; pos: [number, number, number] }[] = [
  { size: [2.4, 1.5, 0.05], pos: [-9.8, 0.9, -2.2] },
  { size: [1.8, 1.5, 0.05], pos: [-5.3, 0.9, -2.2] },
  { size: [0.05, 1.5, 5.8], pos: [-4.4, 0.9, -5.1] },
  { size: [0.05, 1.5, 5.8], pos: [4.6, 0.9, -5.1] },
  { size: [1.8, 1.5, 0.05], pos: [5.5, 0.9, -2.2] },
  { size: [2, 1.5, 0.05], pos: [10, 0.9, -2.2] },
];
