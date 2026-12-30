/** Keyboard and virtual-joystick movement input. */
const keys = new Set<string>();
export const joystick = { x: 0, y: 0 };

const MOVE: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

export function pressKey(code: string) { if (code in MOVE) keys.add(code); }
export function releaseKey(code: string) { keys.delete(code); }
export function clearInput() { keys.clear(); joystick.x = 0; joystick.y = 0; }
export const isMoveKey = (code: string) => code in MOVE;

/** Screen-space movement vector, length <= 1. */
export function inputVector(): { x: number; y: number } {
  let x = joystick.x;
  let y = joystick.y;
  for (const k of keys) { x += MOVE[k][0]; y += MOVE[k][1]; }
  const len = Math.hypot(x, y);
  return len > 1 ? { x: x / len, y: y / len } : { x, y };
}
