/** One shared challenge per calendar day: same seed, character, theme and goal for everyone. */
import { dailySeed, makeRng, pick } from '../../utils/rng';
import { CHARACTER_IDS } from '../player/characters';
import { MODIFIERS } from './modifiers';
import type { ShiftStats } from './scoring';

export const GOALS = [
  { id: 'tasks', text: 'Finish 8 tasks', met: (s: ShiftStats) => s.tasksDone >= 8 },
  { id: 'calm', text: 'End with stress below 65', met: (s: ShiftStats) => s.stress < 65 },
  { id: 'chaos', text: 'Handle 5 chaos events', met: (s: ShiftStats) => s.eventsWon >= 5 },
  { id: 'clean', text: 'Fail at most 1 task (finish 5+)', met: (s: ShiftStats) => s.tasksFailed <= 1 && s.tasksDone >= 5 },
];

export function dailyChallenge(date = new Date()) {
  const key = dailySeed(date);
  const rng = makeRng(key * 7 + 3);
  return { key, seed: key, difficulty: 'normal' as const, character: pick(rng, CHARACTER_IDS), modifier: pick(rng, MODIFIERS).id, goal: pick(rng, GOALS).id };
}

export const goalById = (id: string) => GOALS.find((g) => g.id === id)!;
