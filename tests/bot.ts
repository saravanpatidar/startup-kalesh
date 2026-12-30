/** A simulated player with human-like walking and reaction times. */
import { useGame, type StartOptions } from '../src/store/gameStore';
import { STATIONS, OBSTACLES, PLAYER_RADIUS, type StationId } from '../src/game/environment/layout';
import { findPath } from '../src/game/physics/collision';
import { taskById } from '../src/game/tasks/taskDefs';
import { EVENTS } from '../src/game/events/eventDefs';
import { CHARACTERS } from '../src/game/player/characters';
import { DIFFICULTIES } from '../src/game/systems/difficulty';
import { world } from '../src/game/world';

export interface Skill { pace: number; lag: number; success: number }
/** pace multiplies the fastest human time; lag is added thinking time. */
export const SKILLS = {
  expert: { pace: 1.05, lag: 0.3, success: 0.96 },
  average: { pace: 1.45, lag: 0.8, success: 0.84 },
  weak: { pace: 1.9, lag: 1.4, success: 0.65 },
} satisfies Record<string, Skill>;

const g = () => useGame.getState();
export const DT = 0.1;

const walkCache = new Map<string, number>();
function walkSeconds(to: StationId, speed: number) {
  const from = { x: Math.round(world.player.x), z: Math.round(world.player.z) };
  const key = `${from.x},${from.z},${to}`;
  let len = walkCache.get(key);
  if (len === undefined) {
    let prev = world.player as { x: number; z: number };
    len = 0;
    for (const p of findPath(prev, STATIONS[to].spot, PLAYER_RADIUS, OBSTACLES)) { len += Math.hypot(p.x - prev.x, p.z - prev.z); prev = p; }
    walkCache.set(key, len);
  }
  return len / speed;
}

/** Play one full shift; skill null = do nothing. */
export function simulate(options: StartOptions, skill: Skill | null, useAbilities = false) {
  g().start(options);
  let roll = (options.seed ?? 1) * 7919 + 17;
  const luck = () => ((roll = (roll * 16807) % 2147483647) / 2147483647);
  let job: { kind: string; left: number; done: () => void } | null = null;
  /** Progress on a task survives an event popup, as it does in the game. */
  let paused: { uid: number; left: number } | null = null;
  const go = (kind: string, left: number, done: () => void) => { job = { kind, left, done }; };

  for (let i = 0; i < 4000 && g().screen === 'playing'; i++) {
    g().tick(DT);
    const s = g();
    if (!skill || s.outcome || s.screen !== 'playing') continue;
    const who = CHARACTERS[s.character];
    const level = DIFFICULTIES[s.difficulty].level;
    const ev = s.event;
    const def = ev && EVENTS[ev.id];

    if (useAbilities && s.abilityCooldown === 0) {
      if (s.character === 'junior' ? s.stress > 40 : s.character === 'qa' ? s.openBugs > 0 || s.queue.length > 1 : s.character === 'intern' ? s.energy < 30 : true) g().useAbility();
    }
    if (g().stackCharges && g().openBugs) g().useStack();

    // an emergency pre-empts whatever the bot was doing
    if (ev && def && job && !job.kind.startsWith('event') && (ev.phase === 'popup' || def.station)) {
      const j = job as { kind: string; left: number };
      if (j.kind === 'task' && s.active) paused = { uid: s.active.attempt, left: j.left };
      job = null;
    }
    if (job) {
      const j = job as { kind: string; left: number; done: () => void };
      j.left -= DT;
      if (j.left <= 0) { job = null; j.done(); }
      continue;
    }
    if (ev && def) {
      if (def.walker && ev.phase === 'alert') Object.assign(world.manager, world.player);
      if (ev.phase === 'popup') {
        go('event', def.floor[level] * skill.pace + skill.lag, () => {
          if (g().event?.uid === ev.uid) g().resolveEvent(luck() < skill.success, ev.id === 'manager' ? { reply: luck() < skill.success ? 1 : 0 } : undefined);
        });
        continue;
      }
      if (def.station) {
        const station = def.station;
        go('eventWalk', walkSeconds(station, who.moveSpeed) + skill.lag, () => { Object.assign(world.player, STATIONS[station].spot); g().tick(0.001); g().interact(); });
        continue;
      }
    }
    if (s.active) {
      const q = s.queue.find((t) => t.uid === s.active!.uid)!;
      const task = taskById(q.defId);
      const need = paused?.uid === s.active.attempt ? paused!.left : task.floor[level] * skill.pace + skill.lag;
      paused = null;
      go('task', need, () => {
        if (g().active?.uid !== q.uid) return;
        if (luck() < skill.success) g().completeTask(); else g().failTask();
      });
      continue;
    }
    const target: StationId | undefined = s.energy < 45 && s.coffeeCooldown === 0 ? 'coffee' : s.queue[0] && taskById(s.queue[0].defId).station;
    if (target) go('walk', walkSeconds(target, who.moveSpeed) + skill.lag, () => { Object.assign(world.player, STATIONS[target].spot); g().tick(0.001); g().interact(); });
  }
  return g();
}
