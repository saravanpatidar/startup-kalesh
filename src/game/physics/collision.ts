/** Lightweight 2D physics on the floor plane: circle-vs-box collision and grid A*. */
export interface Box { x: number; z: number; w: number; d: number }
export interface Vec2 { x: number; z: number }

export const BOUNDS = { minX: -11, maxX: 11, minZ: -8, maxZ: 8 };

export function blocked(x: number, z: number, r: number, boxes: Box[]): boolean {
  if (x - r < BOUNDS.minX || x + r > BOUNDS.maxX || z - r < BOUNDS.minZ || z + r > BOUNDS.maxZ) return true;
  for (const b of boxes) {
    const dx = x - Math.max(b.x - b.w / 2, Math.min(x, b.x + b.w / 2));
    const dz = z - Math.max(b.z - b.d / 2, Math.min(z, b.z + b.d / 2));
    if (dx * dx + dz * dz < r * r) return true;
  }
  return false;
}

/** Move with wall sliding: each axis is resolved separately, in small steps. */
export function moveWithCollision(pos: Vec2, dx: number, dz: number, r: number, boxes: Box[]) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1));
  const sx = dx / steps;
  const sz = dz / steps;
  for (let i = 0; i < steps; i++) {
    const freeX = !blocked(pos.x + sx, pos.z, r, boxes);
    if (freeX) pos.x += sx;
    const freeZ = !blocked(pos.x, pos.z + sz, r, boxes);
    if (freeZ) pos.z += sz;
    // clipping a corner head-on: nudge sideways around it instead of stopping dead
    if (!freeX && Math.abs(sz) < Math.abs(sx) * 0.3) pos.z += nudge(pos.x + sx, pos.z, Math.abs(sx), r, boxes, true);
    if (!freeZ && Math.abs(sx) < Math.abs(sz) * 0.3) pos.x += nudge(pos.x, pos.z + sz, Math.abs(sz), r, boxes, false);
  }
}

/** Sideways step that would clear an obstacle within a short reach, or 0 for a flat wall. */
function nudge(x: number, z: number, step: number, r: number, boxes: Box[], alongZ: boolean): number {
  for (const reach of [0.1, 0.2, 0.3]) for (const sign of [1, -1]) {
    if (!blocked(alongZ ? x : x + sign * reach, alongZ ? z + sign * reach : z, r, boxes)) return sign * step;
  }
  return 0;
}

const CELL = 0.4;
const COLS = Math.round((BOUNDS.maxX - BOUNDS.minX) / CELL);
const ROWS = Math.round((BOUNDS.maxZ - BOUNDS.minZ) / CELL);
const cx = (c: number) => BOUNDS.minX + (c + 0.5) * CELL;
const cz = (r: number) => BOUNDS.minZ + (r + 0.5) * CELL;

/** A* over the floor grid; returns world-space waypoints (empty if unreachable). */
export function findPath(from: Vec2, to: Vec2, radius: number, boxes: Box[]): Vec2[] {
  const toCell = (p: Vec2) => {
    const c = Math.min(COLS - 1, Math.max(0, Math.floor((p.x - BOUNDS.minX) / CELL)));
    const r = Math.min(ROWS - 1, Math.max(0, Math.floor((p.z - BOUNDS.minZ) / CELL)));
    return r * COLS + c;
  };
  const start = toCell(from);
  const goal = toCell(to);
  const open = new Set<number>([start]);
  const came = new Map<number, number>();
  const g = new Map<number, number>([[start, 0]]);
  const h = (i: number) => Math.hypot((i % COLS) - (goal % COLS), Math.floor(i / COLS) - Math.floor(goal / COLS));
  const closed = new Set<number>();
  while (open.size) {
    let cur = -1;
    let best = Infinity;
    for (const i of open) {
      const f = g.get(i)! + h(i);
      if (f < best) { best = f; cur = i; }
    }
    if (cur === goal) {
      const path: Vec2[] = [{ x: to.x, z: to.z }];
      let n = came.get(cur);
      while (n !== undefined && n !== start) {
        path.unshift({ x: cx(n % COLS), z: cz(Math.floor(n / COLS)) });
        n = came.get(n);
      }
      return path;
    }
    open.delete(cur);
    closed.add(cur);
    const c = cur % COLS;
    const r = Math.floor(cur / COLS);
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
      const n = nr * COLS + nc;
      if (closed.has(n)) continue;
      if (n !== goal && blocked(cx(nc), cz(nr), radius, boxes)) continue;
      if (dr && dc && (blocked(cx(nc), cz(r), radius, boxes) || blocked(cx(c), cz(nr), radius, boxes))) continue;
      const cost = g.get(cur)! + (dr && dc ? 1.414 : 1);
      if (cost < (g.get(n) ?? Infinity)) {
        g.set(n, cost);
        came.set(n, cur);
        open.add(n);
      }
    }
  }
  return [];
}
