/**
 * Persistence for bests and achievements. Local only: an online leaderboard would
 * implement the same methods against a server.
 */
import { load, save } from './storage';
import type { ShiftStats } from '../game/systems/scoring';
import { newlyEarned, type Achievement } from '../game/systems/achievements';
import type { CharacterId } from '../game/player/characters';

interface Profile {
  best: Record<string, number>;
  achievements: string[];
  survivedAs: CharacterId[];
}

const KEY = 'kalesh.profile';

export function profile(): Profile {
  const p = load<Profile>(KEY, { best: {}, achievements: [], survivedAs: [] });
  // carry over the personal best saved by the first release
  const old = load('kalesh.best', { score: 0 }).score;
  if (old && p.best.normal === undefined) p.best = { ...p.best, normal: old };
  return p;
}

export const bestKey = (s: Pick<ShiftStats, 'difficulty' | 'daily'>) => (s.daily ? `daily-${s.daily}` : s.difficulty);
export const bestFor = (key: string) => profile().best[key] ?? 0;

export interface Record_ { best: number; isNew: boolean; unlocked: Achievement[] }

/** Save a finished shift. Call exactly once per result. */
export function submit(s: ShiftStats): Record_ {
  const p = profile();
  const key = bestKey(s);
  const isNew = s.score > (p.best[key] ?? 0);
  if (isNew) p.best[key] = s.score;
  if (s.outcome === 'victory' && !p.survivedAs.includes(s.character)) p.survivedAs.push(s.character);
  const unlocked = newlyEarned(s, new Set(p.achievements), new Set(p.survivedAs));
  p.achievements.push(...unlocked.map((a) => a.id));
  save(KEY, p);
  return { best: p.best[key] ?? 0, isNew, unlocked };
}
